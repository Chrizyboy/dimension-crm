-- Prüfrunde 6 (Kundin N2): «Termin vereinbart» beantwortet die Terminanfrage aus dem Kundenportal mit dem Datum.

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
  anl record;
  am timestamptz;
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
  elsif p_ergebnis = 'termin' then
    -- Prüfrunde 5 (K5-01): Termin bei einem Lead, der schon bei der Offerte ist (z. B. nach einer Terminanfrage aus
    -- dem Kundenportal). Der Stand bleibt, aber der Termin wird gespeichert; bisher ging er verloren.
    if nullif(p_angaben ->> 'termin_am', '') is null then raise exception using message = 'stand.termin_fehlt'; end if;
    if (p_angaben ->> 'termin_am')::timestamptz < now() - interval '10 minutes' then
      raise exception using message = 'stand.datum_vergangen';
    end if;
    if nullif(p_angaben ->> 'person_id', '') is null then raise exception using message = 'stand.person_fehlt'; end if;
    update public.verkaufschancen
       set termin_am = (p_angaben ->> 'termin_am')::timestamptz,
           termin_dauer_min = coalesce(nullif(p_angaben ->> 'dauer_min', '')::int, termin_dauer_min, 60),
           tour_person_id = coalesce(tour_person_id, (p_angaben ->> 'person_id')::uuid)
     where id = v.id;
    perform intern.vermerke(v.kontakt_id, v.id, null,
      'Termin vereinbart: ' || to_char((p_angaben ->> 'termin_am')::timestamptz at time zone 'Europe/Zurich', 'DD.MM.YYYY HH24:MI'),
      jsonb_build_object('termin_am', p_angaben ->> 'termin_am'));
    -- Prüfrunde 6 (Kundin N2): Eine offene Terminanfrage aus dem Kundenportal ist mit dem Termin beantwortet. Die
    -- Kundin bekommt das Datum als Antwort im Portal (mit der üblichen Hinweis-Mail); bisher blieb die Anfrage offen
    -- und sperrte den Termin mit einer Meldung, die an einen Ort zeigte, den es in der Aufgabe nicht gibt.
    am := (p_angaben ->> 'termin_am')::timestamptz;
    for anl in
      select a.id, z.sprache
        from public.portal_anliegen a
        join public.dokument_fassungen f on f.id = a.fassung_id
        join public.offerten o on o.id = f.bezug_id and o.verkaufschance_id = v.id
        left join public.portal_zugaenge z on z.id = a.zugang_id
       where a.zweck = 'termin' and a.antwort is null and a.geloescht_am is null
    loop
      perform public.portal_anliegen_beantworten(anl.id, case when anl.sprache = 'fr'
        then 'Nous vous confirmons volontiers le rendez-vous chez vous : '
             || (array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'])[extract(dow from am at time zone 'Europe/Zurich')::int + 1]
             || ' ' || to_char(am at time zone 'Europe/Zurich', 'DD.MM.YYYY') || ', '
             || to_char(am at time zone 'Europe/Zurich', 'HH24"h"MI') || '.'
        else 'Gerne bestätigen wir Ihnen den Termin bei Ihnen vor Ort: '
             || (array['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'])[extract(dow from am at time zone 'Europe/Zurich')::int + 1]
             || ', ' || to_char(am at time zone 'Europe/Zurich', 'DD.MM.YYYY') || ', '
             || to_char(am at time zone 'Europe/Zurich', 'HH24.MI') || ' Uhr.' end, true);
    end loop;
    -- Die offene Aufgabe zur Terminanfrage ist damit erledigt (ausser sie wartet noch auf eine andere Antwort).
    update public.aufgaben
       set erledigt_am = now(), erledigt_von = intern.meine_person_id(), erledigt_notiz = 'Termin vereinbart'
     where erledigt_am is null and geloescht_am is null and titel ilike 'Terminanfrage%'
       and not exists (select 1 from public.portal_anliegen a where a.aufgabe_id = aufgaben.id and a.antwort is null
                          and a.geloescht_am is null and a.art in ('frage', 'nachricht') and a.wunsch is null)
       and ((bezug_tabelle = 'verkaufschancen' and bezug_id = v.id)
         or (bezug_tabelle = 'offerten'
             and bezug_id in (select o.id from public.offerten o where o.verkaufschance_id = v.id)));
  end if;

  -- SMS-Entwurf nach «nicht erreicht»: wartet im Ausgangskorb, bis die Person ihn freigibt.
  if p_ergebnis in ('nicht_erreicht', 'combox') and coalesce((p_angaben ->> 'sms')::boolean, false) then
    select * into k from public.kontakte where id = v.kontakt_id;
    select * into ich from public.personen where id = intern.meine_person_id();
    sms := cfg -> 'sms_nicht_erreicht' ->> intern.mandat_sprache(k.sprache, k.mandant);
    -- Vorlage nennt Dimension Solaire: im anderen Mandat dessen Namen. Ans Festnetz geht keine SMS.
    sms := intern.marke_im_text(sms, v.mandant);
    if sms is not null and nullif(k.telefon, '') is not null and not intern.nur_festnetz(k.telefon) and not exists (
      select 1 from public.ausgangskorb a where a.schluessel = 'nicht_erreicht:' || v.id || ':' || current_date
         and a.status <> 'verworfen' and a.geloescht_am is null) then
      sms := replace(replace(replace(sms,
        '{name}', intern.kontaktname(k)),
        '{telefon}', coalesce(nullif(ich.profil ->> 'telefon', ''), cfg ->> ('telefon_' || intern.mandat_sprache(k.sprache, k.mandant)), '')),
        '{verkaeufer}', coalesce(ich.name, 'Dimension Solaire'));
      perform public.ausgang_anlegen(jsonb_build_object('kanal', 'sms', 'art', 'nicht_erreicht', 'an', k.telefon,
        'text', sms, 'sprache', intern.mandat_sprache(k.sprache, k.mandant), 'kontakt_id', k.id, 'verkaufschance_id', v.id,
        'schluessel', 'nicht_erreicht:' || v.id || ':' || current_date));
    end if;
  end if;
  return neu;
end
$function$;

select intern.mandatslogik_einrichten();
