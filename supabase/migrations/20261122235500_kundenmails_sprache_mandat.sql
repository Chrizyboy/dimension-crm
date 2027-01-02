-- Halora nur noch Deutsch (Chris 01.01.2027, Karte «Halora nur noch Deutsch», Entscheid 0091): Kundenmails und
-- SMS, die die Datenbank selbst schreibt, nehmen die Sprache über intern.mandat_sprache. Die Sprache am Kontakt
-- bleibt stehen (Französisch ist nur ausgeblendet). Nur die Zeilen mit der Sprache sind geändert.

CREATE OR REPLACE FUNCTION intern.automation_kontakt(p_kontakt uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'id', k.id, 'anrede', k.anrede, 'vorname', k.vorname, 'nachname', k.nachname, 'firma', k.firma,
    'name', coalesce(nullif(concat_ws(' ', k.vorname, k.nachname), ''), k.firma),
    'email', nullif(trim(k.email), ''), 'telefon', nullif(trim(k.telefon), ''), 'sprache', intern.mandat_sprache(k.sprache, k.mandant),
    'werbesperre', k.werbesperre, 'kundennummer', k.kundennummer,
    'hat_wartungsvertrag', exists (select 1 from public.wartungsvertraege w where w.kontakt_id = k.id
                                     and w.geloescht_am is null and w.status = 'aktiv'),
    'ort', (select o.ort from public.objekte o where o.kontakt_id = k.id and o.geloescht_am is null
             order by o.erstellt_am desc limit 1))
  from public.kontakte k where k.id = p_kontakt
$function$;

CREATE OR REPLACE FUNCTION public.bewertung_senden(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  b public.bewertungsanfragen;
  k public.kontakte;
  e jsonb := coalesce((select wert from public.einstellungen where schluessel = 'empfehlung'), '{}');
  link text;
  spr text;
  v_empf text := '';
  v_id uuid;
  ich uuid := intern.meine_person_id();
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'empfehlung.kein_recht'; end if;
  select * into b from public.bewertungsanfragen where id = p_id and geloescht_am is null for update;
  if not found or b.status <> 'bereit' then raise exception using errcode = 'P0001', message = 'empfehlung.nicht_bereit'; end if;
  select * into k from public.kontakte where id = b.kontakt_id;
  if coalesce(k.werbesperre, false) then raise exception using errcode = 'P0001', message = 'empfehlung.werbesperre'; end if;
  if k.email is null then raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt'; end if;
  spr := intern.mandat_sprache(k.sprache, k.mandant);
  link := intern.bewertung_link(spr);
  if link is null then raise exception using errcode = 'P0001', message = 'empfehlung.kein_bewertungslink'; end if;
  if exists (select 1 from public.projekte where id = b.projekt_id and unterzeichnet_am is not null) then
    v_empf := intern.empfehlung_text(e #>> array['mail', spr, 'empfehlung'], jsonb_build_object(
      'Gutschrift', intern.chf_text(coalesce((e ->> 'gutschrift_rappen')::bigint, 0)),
      'Empfehlungslink', replace(coalesce(e ->> 'link', ''), '{Code}', public.empfehlungs_code(k.id))));
  end if;
  v_id := public.ausgang_anlegen(jsonb_build_object(
    'art', 'bewertung', 'an', k.email, 'sprache', spr, 'kontakt_id', k.id, 'projekt_id', b.projekt_id,
    'bezug_tabelle', 'bewertungsanfragen', 'bezug_id', b.id, 'schluessel', 'bewertung:' || b.id, 'freigeben', true,
    'betreff', e #>> array['mail', spr, 'betreff'],
    'text', intern.empfehlung_text(e #>> array['mail', spr, 'text'], jsonb_build_object(
      'Anrede', intern.anrede_text(k.vorname, k.nachname, spr), 'Bewertungslink', link, 'Empfehlung', v_empf,
      'Absender', coalesce((select name from public.personen where id = ich), '')))));
  update public.bewertungsanfragen set status = 'gesendet', ausgang_id = v_id, entschieden_von = ich, entschieden_am = now()
   where id = p_id;
  return v_id;
end
$function$;

CREATE OR REPLACE FUNCTION intern.empfehlung_bei_vertrag()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e jsonb := coalesce((select wert from public.einstellungen where schluessel = 'empfehlung'), '{}');
  emp public.empfehlungen;
  k public.kontakte;
  betrag bigint := coalesce((e ->> 'gutschrift_rappen')::bigint, 0);
  spr text;
  v_ausgang uuid;
  v_wer uuid[] := intern.automation_empfaenger('["rolle:buchhaltung", "rolle:admin"]'::jsonb, '{}'::jsonb);
  v_vorher text;
begin
  -- Auch beim Anlegen: «Auftrag erstellen» legt das Projekt gleich mit Unterschrift an. Übernommenes (alt_id) nie.
  if new.unterzeichnet_am is null or new.verkaufschance_id is null or new.alt_id is not null then return new; end if;
  if tg_op = 'UPDATE' and old.unterzeichnet_am is not null then return new; end if;
  select * into emp from public.empfehlungen where verkaufschance_id = new.verkaufschance_id and status = 'lead'
     and geloescht_am is null;
  if not found then return new; end if;
  select * into k from public.kontakte where id = emp.empfehler_id;
  spr := intern.mandat_sprache(k.sprache, k.mandant);
  if k.email is not null and not coalesce(k.werbesperre, false) then
    -- Absender ist die verantwortliche Person, nicht wer gerade unterschreibt: wie bei Automationen erlaubt.
    v_vorher := current_setting('intern.automation', true);
    perform set_config('intern.automation', 'an', true);
    v_ausgang := public.ausgang_anlegen(jsonb_build_object(
      'art', 'empfehlung_dank', 'an', k.email, 'sprache', spr, 'kontakt_id', k.id,
      'absender_person_id', coalesce(new.verantwortlich_id, v_wer[1]),
      'bezug_tabelle', 'empfehlungen', 'bezug_id', emp.id, 'schluessel', 'empfehlung_dank:' || emp.id,
      'betreff', e #>> array['dank_mail', spr, 'betreff'],
      'text', intern.empfehlung_text(e #>> array['dank_mail', spr, 'text'], jsonb_build_object(
        'Anrede', intern.anrede_text(k.vorname, k.nachname, spr), 'Gutschrift', intern.chf_text(betrag),
        'Absender', coalesce((select name from public.personen where id = coalesce(new.verantwortlich_id, v_wer[1])), '')))));
    perform set_config('intern.automation', coalesce(v_vorher, ''), true);
  end if;
  update public.empfehlungen set status = 'auftrag', projekt_id = new.id, gutschrift_rappen = betrag,
         gutschrift_am = new.unterzeichnet_am, dank_ausgang_id = v_ausgang
   where id = emp.id;
  insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id)
  select 'Gutschrift Empfehlung vormerken: ' || intern.kontaktname(k), intern.chf_text(betrag) || ' für die Empfehlung von '
           || coalesce(new.nummer, '') || '. Mit der nächsten Wartung oder Rechnung verrechnen, dann unter Marketing › Empfehlungen als ausbezahlt markieren.',
         (now() at time zone 'Europe/Zurich')::date + 7, x, 'kontakte', k.id
    from unnest(v_wer) x;
  return new;
end
$function$;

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
    -- Die offene Aufgabe zur Terminanfrage ist damit erledigt.
    update public.aufgaben
       set erledigt_am = now(), erledigt_von = intern.meine_person_id(), erledigt_notiz = 'Termin vereinbart'
     where erledigt_am is null and geloescht_am is null and titel ilike 'Terminanfrage%'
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

CREATE OR REPLACE FUNCTION public.sms_erinnerungen(p_datum date)
 RETURNS TABLE(verkaufschance_id uuid, kontakt_id uuid, name text, telefon text, handy boolean, sprache text, termin_am timestamp with time zone, text text, schluessel text, ausgang_id uuid, ausgang_status text, ausgang_fehler text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with v as (select wert from public.einstellungen where schluessel = 'sms_erinnerung' and geloescht_am is null)
  select g.verkaufschance_id, g.kontakt_id, g.name, g.telefon, intern.ist_handy(g.telefon), intern.mandat_sprache(g.sprache, (select kk.mandant from public.kontakte kk where kk.id = g.kontakt_id)),
         g.termin_am,
         replace(replace(replace(replace(
           coalesce(case when intern.mandat_sprache(g.sprache, (select kk.mandant from public.kontakte kk where kk.id = g.kontakt_id)) = 'fr' then v.wert ->> 'text_fr' else v.wert ->> 'text_de' end, ''),
           '{name}', g.name),
           '{datum}', to_char(p_datum, 'DD.MM.YYYY')),
           '{zeit}', to_char(g.termin_am at time zone 'Europe/Zurich', 'HH24:MI')),
           '{person}', coalesce(split_part(p.name, ' ', 1), '')),
         'sms_erinnerung:' || g.verkaufschance_id || ':' || to_char(g.termin_am at time zone 'Europe/Zurich', 'YYYY-MM-DD"T"HH24:MI'),
         a.id, a.status, a.fehler
    from public.verkauf_geschaefte g
    cross join v
    left join public.personen p on p.id = coalesce(g.termin_person_id, g.person_id)
    left join lateral (
      select x.id, x.status, x.fehler from public.ausgangskorb x
       where x.schluessel = 'sms_erinnerung:' || g.verkaufschance_id || ':' || to_char(g.termin_am at time zone 'Europe/Zurich', 'YYYY-MM-DD"T"HH24:MI')
         and x.status <> 'verworfen' and x.geloescht_am is null
       order by x.erstellt_am desc limit 1) a on true
   where g.stand = 'termin' and g.verkaufschance_id is not null
     and (g.termin_am at time zone 'Europe/Zurich')::date = p_datum
   order by g.termin_am
$function$;

CREATE OR REPLACE FUNCTION public.termin_link_senden(p_verkaufschance uuid, p_kanal text DEFAULT 'sms'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v public.verkaufschancen;
  k public.kontakte;
  ich public.personen;
  cfg jsonb := (select wert -> 'termin_link' from public.einstellungen where schluessel = 'verkauf');
  sprache text;
  seite text;
  link text;
  text_ text;
  an text;
  aus uuid;
begin
  select * into v from public.verkaufschancen where id = p_verkaufschance and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if v.stufe not in ('neu', 'offen', 'warten') then raise exception using errcode = 'P0001', message = 'termin_link.stand'; end if;
  if v.tour_person_id is null then raise exception using errcode = 'P0001', message = 'stand.person_fehlt'; end if;
  if p_kanal not in ('sms', 'mail') then raise exception using errcode = 'P0001', message = 'ausgang.kanal'; end if;
  select * into k from public.kontakte where id = v.kontakt_id;
  an := case when p_kanal = 'sms' then nullif(k.telefon, '') else nullif(k.email, '') end;
  if an is null then raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  sprache := intern.mandat_sprache(k.sprache, v.mandant);
  -- Seite je Mandat: Dimension wie bisher `url`, andere Mandate nur mit eigener Seite.
  seite := case when coalesce(v.mandant, 'dimension') = 'dimension' then cfg -> 'url' ->> sprache
                else cfg -> 'url_mandate' -> v.mandant ->> sprache end;
  if nullif(seite, '') is null then raise exception using errcode = 'P0001', message = 'termin_link.keine_seite'; end if;

  if v.termin_link is null or coalesce(v.termin_link_bis, 'infinity') <= now() then
    v.termin_link := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_');
  end if;
  update public.verkaufschancen
     set termin_link = v.termin_link,
         termin_link_bis = now() + make_interval(days => coalesce((cfg ->> 'gueltig_tage')::int, 21))
   where id = v.id;

  link := seite || '?t=' || v.termin_link;
  -- Vorlage nennt Dimension Solaire: im anderen Mandat dessen Firma (vor dem Einsetzen, Eingesetztes bleibt).
  text_ := replace(replace(replace(intern.marke_im_text(cfg -> 'sms' ->> sprache, v.mandant),
    '{name}', intern.kontaktname(k)), '{link}', link),
    '{verkaeufer}', coalesce(ich.name, intern.marke_im_text('Dimension Solaire', v.mandant)));
  aus := public.ausgang_anlegen(jsonb_build_object('kanal', p_kanal, 'art', 'termin_link', 'an', an,
    'betreff', case when sprache = 'fr' then 'Votre rendez-vous de visite' else 'Ihr Termin für die Besichtigung' end,
    'text', text_, 'sprache', sprache, 'kontakt_id', k.id, 'verkaufschance_id', v.id,
    'schluessel', 'termin_link:' || v.id || ':' || current_date || ':' || p_kanal));
  perform intern.vermerke(k.id, v.id, null, 'Termin-Link vorbereitet (' || p_kanal || ', wartet auf Freigabe)',
    jsonb_build_object('termin_link', true));
  return jsonb_build_object('link', link, 'ausgang_id', aus);
end
$function$;

CREATE OR REPLACE FUNCTION intern.wartung_ankuendigung_anlegen(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  w public.wartungsvertraege;
  k public.kontakte;
  v_cfg jsonb := (select wert from public.einstellungen where schluessel = 'wartung_pakete');
  v_sprache text;
  v_vorlage jsonb;
  v_werte jsonb;
  v_id uuid;
begin
  select * into w from public.wartungsvertraege where id = p_id and geloescht_am is null for update;
  if not found or w.termin_von is null or w.angekuendigt_am is not null then return null; end if;
  select * into k from public.kontakte where id = w.kontakt_id;
  if nullif(trim(k.email), '') is null then return null; end if;
  v_sprache := intern.mandat_sprache(coalesce(w.sprache, k.sprache), w.mandant);
  v_vorlage := v_cfg -> 'ankuendigung' -> v_sprache;
  v_werte := jsonb_build_object(
    'name', intern.wartung_kundenname(k), 'nummer', coalesce(w.nummer, ''),
    'paket', coalesce((select p ->> 'name' from jsonb_array_elements(v_cfg -> 'pakete') p where p ->> 'id' = w.paket), ''),
    'datum', to_char(w.termin_von at time zone 'Europe/Zurich', 'DD.MM.YYYY'),
    'zeit', to_char(w.termin_von at time zone 'Europe/Zurich', 'HH24:MI') || '–'
            || to_char(w.termin_bis at time zone 'Europe/Zurich', 'HH24:MI'),
    'person', coalesce((select split_part(name, ' ', 1) from public.personen where id = w.termin_person_id), ''));
  insert into public.ausgangskorb (kanal, art, an, betreff, text, absender_person_id, sprache, kontakt_id, projekt_id,
                                   bezug_tabelle, bezug_id, schluessel, status)
  values ('mail', 'wartung_ankuendigung', k.email, intern.wartung_fuelle(v_vorlage ->> 'betreff', v_werte),
          intern.wartung_fuelle(v_vorlage ->> 'text', v_werte), coalesce(w.termin_geplant_von, w.termin_person_id),
          v_sprache, w.kontakt_id, w.projekt_id, 'wartungsvertraege', w.id,
          'wartung-ankuendigung-' || w.id || '-' || to_char(w.termin_von at time zone 'Europe/Zurich', 'YYYYMMDD'), 'wartet')
  on conflict do nothing
  returning id into v_id;
  update public.wartungsvertraege set angekuendigt_am = now() where id = w.id;
  return v_id;
end
$function$;

CREATE OR REPLACE FUNCTION public.ausgang_rahmen(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a public.ausgangskorb;
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'kundenmail'), '{}'::jsonb);
  pid uuid;
  p jsonb;
  url text;
begin
  select * into a from public.ausgangskorb where id = p_id;
  if a.id is null or a.kanal <> 'mail' or a.kontakt_id is null or coalesce(a.html, '') <> '' then return null; end if;
  if not coalesce(cfg -> 'mandate', '[]'::jsonb) ? coalesce(a.mandant, '') then return null; end if;
  if coalesce(cfg -> 'ohne_rahmen', '[]'::jsonb) ? coalesce(a.art, '') then return null; end if;
  -- Geschäftspartner (Adressbuch-Rolle) sind keine Kunden: Lieferant, Elektriker, Vermittler …
  if exists (select 1 from public.kontakt_rollen r where r.kontakt_id = a.kontakt_id and r.geloescht_am is null) then
    return null;
  end if;

  -- Wer zuständig ist, sagt das Portal; sonst die Person, aus deren Postfach die Mail geht.
  pid := coalesce(intern.portal_zustaendig(a.kontakt_id, null), a.absender_person_id, a.freigegeben_von);
  select jsonb_strip_nulls(jsonb_build_object(
           'name', x.name,
           'position', nullif(trim(x.profil ->> 'position'), ''),
           'email', x.email,
           'telefon', coalesce(nullif(trim(x.profil ->> 'mobil'), ''), nullif(trim(x.profil ->> 'telefon'), '')),
           -- Spalte portrait kommt mit dem Kundenportal (PR 233); über to_jsonb läuft es vorher und nachher.
           'portrait', to_jsonb(x) ->> 'portrait'))
    into p
    from public.personen x
   where x.id = pid and x.geloescht_am is null;

  url := nullif(trim((select e.wert -> 'url' ->> a.mandant from public.einstellungen e where e.schluessel = 'portal')), '');
  -- Die Einladung selbst enthält den Link schon: kein zweiter Knopf.
  if url is null or url !~ '^https://[^\s<>"]+$' or not intern.portal_an(a.mandant) or a.art = 'portal_einladung'
     or not exists (select 1 from public.portal_zugaenge z
                     where z.kontakt_id = a.kontakt_id and z.geloescht_am is null
                       and z.status in ('aktiv', 'eingeladen') and z.mandant = a.mandant
                       and lower(z.email) = lower(trim(a.an))) then
    url := null;
  end if;

  return jsonb_strip_nulls(jsonb_build_object(
    'mandant', a.mandant,
    'sprache', intern.mandat_sprache(a.sprache, a.mandant),
    'person', p,
    'firma', intern.portal_kontakt(a.mandant, intern.mandat_sprache(a.sprache, a.mandant)),
    'portal', case when url is not null then jsonb_build_object('url', rtrim(url, '/') || '/#unterlagen') end));
end
$function$;

CREATE OR REPLACE FUNCTION public.wartung_angebot_senden(p_anlagen uuid[], p_paket text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_cfg jsonb := (select wert from public.einstellungen where schluessel = 'wartung_pakete');
  r record;
  v_paket jsonb;
  v_preis int;
  v_vorlage jsonb;
  v_werte jsonb;
  v_ausgang uuid;
  v_n int := 0;
  -- Tag in der Schweiz, nicht der Datenbank (UTC): kurz nach Mitternacht wäre «heute» sonst noch gestern.
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  for r in select * from public.wartung_ohne_vertrag where anlage_id = any (p_anlagen) loop
    r.sprache := intern.mandat_sprache(r.sprache, (select kk.mandant from public.kontakte kk where kk.id = r.kontakt_id));
    continue when nullif(trim(r.email), '') is null;
    continue when r.angebot_am is not null and (r.angebot_am at time zone 'Europe/Zurich')::date = v_heute;
    select p into v_paket from jsonb_array_elements(v_cfg -> 'pakete') p where p ->> 'id' = coalesce(p_paket, r.paket);
    if v_paket is null then raise exception using errcode = 'P0001', message = 'wartung.paket_unbekannt'; end if;
    v_preis := public.wartung_tarif(v_paket ->> 'id', r.leistung_kwp);
    continue when v_preis is null; -- über 100 kWp: Preis auf Anfrage, Offerte von Hand
    v_vorlage := v_cfg -> 'angebot' -> r.sprache;
    v_werte := jsonb_build_object(
      'name', r.kunde, 'paket', v_paket ->> 'name',
      'preis', replace(to_char(v_preis / 100.0, 'FM999,999,990.00'), ',', ''''),
      'kwp', trim(to_char(r.leistung_kwp, 'FM9990.0')),
      'ibn', to_char(r.ibn_am, 'MM.YYYY'),
      'leistungen', (select string_agg('– ' || (l ->> r.sprache), E'\n') from jsonb_array_elements(v_paket -> 'leistungen') l));
    v_ausgang := public.ausgang_anlegen(jsonb_build_object(
      'kanal', 'mail', 'art', 'wartung_angebot', 'an', r.email, 'sprache', r.sprache, 'kontakt_id', r.kontakt_id,
      'projekt_id', r.projekt_id, 'bezug_tabelle', 'anlagen', 'bezug_id', r.anlage_id,
      'schluessel', 'wartung-angebot-' || r.anlage_id || '-' || to_char(v_heute, 'YYYYMMDD'),
      'betreff', intern.wartung_fuelle(v_vorlage ->> 'betreff', v_werte),
      'text', intern.wartung_fuelle(v_vorlage ->> 'text', v_werte),
      'freigeben', true));
    insert into public.wartung_angebote (anlage_id, kontakt_id, paket, preis_netto_rappen, ausgang_id)
    values (r.anlage_id, r.kontakt_id, v_paket ->> 'id', v_preis, v_ausgang);
    v_n := v_n + 1;
  end loop;
  return v_n;
end
$function$;

select intern.mandatslogik_einrichten();
