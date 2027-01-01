-- «Kontakt erfassen» am Lead: das mit dem Kunden vereinbarte Rückruf-Datum gilt (Prüfung 1.1.2027, VERKAUF-17).
--
-- Warum: Stand der Lead schon auf «Später kontaktieren», kehrte `setze_stand` gleich zurück (gleicher Stand),
-- und das neue Datum ging verloren; die Wiedervorlage blieb auf dem alten Datum «Nicht erreicht». Und ein
-- «Nicht erreicht»/«Combox» zog einen später vereinbarten Rückruf auf den nächsten Arbeitstag vor.
--
-- Neu:
-- - «Rückruf vereinbart»/«Meldet sich» mit Datum setzt das Datum auch, wenn der Lead schon wartet.
-- - «Nicht erreicht»/«Combox» verschiebt eine spätere, vereinbarte Wiedervorlage nicht nach vorne.
-- - Eine interne Notiz stellt einen neuen Lead nicht mehr auf «offen».
-- - Ein Eintrag ohne Ergebnis und ohne Text wird nicht gespeichert (`kontakt.leer`, VERKAUF-18): er würde
--   sonst als «erster Kontakt» zählen und den Lead auf «offen» stellen.

CREATE OR REPLACE FUNCTION public.lead_kontakt_erfassen(p_verkaufschance uuid, p_art text, p_richtung text DEFAULT NULL::text, p_ergebnis text DEFAULT NULL::text, p_text text DEFAULT NULL::text, p_angaben jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v public.verkaufschancen;
  neu uuid;
  offen boolean;
  d date := nullif(p_angaben ->> 'datum', '')::date;
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'verkauf'), '{}');
  k public.kontakte;
  ich public.personen;
  sms text;
begin
  if nullif(p_ergebnis, '') is null and nullif(trim(coalesce(p_text, '')), '') is null then
    raise exception using message = 'kontakt.leer';
  end if;
  select * into v from public.verkaufschancen where id = p_verkaufschance and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  offen := v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart')
           and not exists (select 1 from public.offerten o where o.verkaufschance_id = v.id and o.geloescht_am is null);

  insert into public.aktivitaeten (art, richtung, ergebnis, text, person_id, kontakt_id, verkaufschance_id, zeitpunkt)
  values (p_art, p_richtung, nullif(p_ergebnis, ''), nullif(trim(coalesce(p_text, '')), ''), intern.meine_person_id(),
          v.kontakt_id, v.id, coalesce(nullif(p_angaben ->> 'zeitpunkt', '')::timestamptz, now()))
  returning id into neu;

  if offen then
    if p_ergebnis = 'termin' then
      perform public.setze_stand(v.id, 'termin', p_angaben);
    elsif p_ergebnis in ('rueckruf', 'meldet_sich') and d is not null and v.stufe = 'warten' then
      -- Schon «Später kontaktieren»: setze_stand liesse den gleichen Stand unverändert, darum das Datum direkt.
      if d <= current_date then raise exception using message = 'stand.datum_vergangen'; end if;
      update public.verkaufschancen
         set wiedervorlage_am = d, wiedervorlage_grund = coalesce(nullif(trim(p_angaben ->> 'grund'), ''), wiedervorlage_grund)
       where id = v.id;
      perform intern.vermerke(v.kontakt_id, v.id, null, 'Rückruf verschoben auf ' || to_char(d, 'DD.MM.YYYY'),
        jsonb_build_object('wiedervorlage_am', d));
    elsif p_ergebnis in ('rueckruf', 'meldet_sich') and d is not null then
      perform public.setze_stand(v.id, 'lead_spaeter', p_angaben);
    elsif p_ergebnis in ('kein_interesse', 'ungueltig') then
      perform public.setze_stand(v.id, 'kein', p_angaben);
      if nullif(p_angaben ->> 'wiedervorlage_am', '') is not null then
        update public.verkaufschancen set wiedervorlage_am = (p_angaben ->> 'wiedervorlage_am')::date,
               wiedervorlage_grund = coalesce(p_angaben ->> 'grund', wiedervorlage_grund)
         where id = v.id;
      end if;
    elsif p_ergebnis = 'will_preis' then
      perform public.setze_stand(v.id, 'offerte', p_angaben || jsonb_build_object('richtofferte', true,
        'notiz', coalesce(nullif(trim(p_angaben ->> 'notiz'), ''), nullif(trim(coalesce(p_text, '')), ''),
                          'Kunde will zuerst einen Preis, Offerte ohne Besuch')));
    elsif p_ergebnis in ('nicht_erreicht', 'combox') and d is not null then
      update public.verkaufschancen
         set stufe = case when stufe = 'neu' then 'offen' else stufe end,
             -- Ein später vereinbarter Rückruf bleibt stehen; nur ein früheres oder fehlendes Datum rückt nach.
             wiedervorlage_am = case when wiedervorlage_am > d and wiedervorlage_grund is distinct from 'Nicht erreicht'
                                     then wiedervorlage_am else d end,
             wiedervorlage_grund = case when wiedervorlage_am > d and wiedervorlage_grund is distinct from 'Nicht erreicht'
                                        then wiedervorlage_grund else 'Nicht erreicht' end
       where id = v.id;
    elsif v.stufe = 'neu' and p_art <> 'notiz' then
      -- Eine interne Notiz ist kein Kontakt mit dem Kunden: der Lead bleibt «neu».
      update public.verkaufschancen set stufe = 'offen' where id = v.id;
    end if;
  end if;

  -- SMS-Entwurf nach «nicht erreicht»: wartet im Ausgangskorb, bis die Person ihn freigibt.
  if p_ergebnis in ('nicht_erreicht', 'combox') and coalesce((p_angaben ->> 'sms')::boolean, false) then
    select * into k from public.kontakte where id = v.kontakt_id;
    select * into ich from public.personen where id = intern.meine_person_id();
    sms := cfg -> 'sms_nicht_erreicht' ->> coalesce(nullif(k.sprache, ''), 'de');
    -- Vorlage nennt Dimension Solaire: im anderen Mandat dessen Namen. Ans Festnetz geht keine SMS.
    sms := intern.marke_im_text(sms, v.mandant);
    if sms is not null and nullif(k.telefon, '') is not null and not intern.nur_festnetz(k.telefon) and not exists (
      select 1 from public.ausgangskorb a where a.schluessel = 'nicht_erreicht:' || v.id || ':' || current_date
         and a.status <> 'verworfen' and a.geloescht_am is null) then
      sms := replace(replace(replace(sms,
        '{name}', intern.kontaktname(k)),
        '{telefon}', coalesce(nullif(ich.profil ->> 'telefon', ''), cfg ->> ('telefon_' || coalesce(k.sprache, 'de')), '')),
        '{verkaeufer}', coalesce(ich.name, 'Dimension Solaire'));
      perform public.ausgang_anlegen(jsonb_build_object('kanal', 'sms', 'art', 'nicht_erreicht', 'an', k.telefon,
        'text', sms, 'sprache', coalesce(k.sprache, 'de'), 'kontakt_id', k.id, 'verkaufschance_id', v.id,
        'schluessel', 'nicht_erreicht:' || v.id || ':' || current_date));
    end if;
  end if;
  return neu;
end
$function$;

select intern.mandatslogik_einrichten();
