-- Ausschreibungen für Halora (Prüfung 01.01.2027, Befunde AUS-01 bis AUS-18 und Chris' Regeln):
-- Treffer ohne Login im Mandat aus einstellungen.ausschreibungen.mandant (Standard halora), Anschreiben mit Signatur
-- und Vorlagen des Mandats, Zuschlag an die eigene Firma wird nie zur Absage, Nachweise der Firma des Mandats,
-- Frist-Aufgaben bei der verantwortlichen Person und zu bei Abschluss, Offerte und Projekt bei derselben Person,
-- Zuschlag/Absage nur Bewilligende oder Verantwortliche, Elektro-Gesamtlose immer beobachten, Vertretung erst bei
-- Abwesenheit, Sperre endet mit «nicht teilnehmen».



-- Mandat und Texte je Mandat (Dimension behält seine Texte, Halora bekommt eigene).
update public.einstellungen
   set wert = wert
     || jsonb_build_object('mandant', coalesce(wert ->> 'mandant', 'halora'))
     -- Gebiet nur um Muri (Chris 01.01.2027): ohne Westschweiz.
     || jsonb_strip_nulls(jsonb_build_object('standorte', '["muri"]'::jsonb,
          -- Fehlt eine Liste, bleibt sie leer (null = kein Filter), statt alles auszuschliessen.
          'kantone', case when wert ? 'kantone' then coalesce((select jsonb_agg(k) from jsonb_array_elements_text(wert -> 'kantone') k
                                where k not in ('FR', 'VD', 'NE', 'VS', 'JU', 'GE')), '[]') end,
          'amtsblatt_rubriken', case when wert ? 'amtsblatt_rubriken' then coalesce((select jsonb_agg(r)
                                  from jsonb_array_elements_text(wert -> 'amtsblatt_rubriken') r
                                 where r not in ('BP-VS', 'BP-FR', 'BP-VD', 'BP-NE')), '[]') end))
     || jsonb_build_object('mandate', coalesce(wert -> 'mandate', '{}') || jsonb_build_object('halora',
          coalesce(wert #> '{mandate,halora}', jsonb_build_object(
            'signatur', jsonb_build_object(
              'de', E'Freundliche Grüsse\n\nChris Rosenberg\nGeschäftsführer\nHalora Energie AG\nAarauerstrasse 7, 5630 Muri AG\n+41 56 675 87 45 · info@halora.ch',
              'fr', E'Meilleures salutations\n\nChris Rosenberg\nDirecteur\nHalora Energie AG\nAarauerstrasse 7, 5630 Muri AG\n+41 56 675 87 45 · info@halora.ch'),
            'vorlagen', (select jsonb_object_agg(s, (select jsonb_object_agg(k,
                              replace(replace(v #>> '{}', 'Dimension Solaire', 'Halora Energie'), 'Dimension', 'Halora'))
                             from jsonb_each(wert #> array['vorlagen', s]) x(k, v)))
                           from jsonb_object_keys(wert -> 'vorlagen') s)))))
 where schluessel = 'ausschreibungen' and wert ? 'vorlagen';

create or replace function intern.as_cfg_mandat(p_mandant text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  -- Einstellungen mit den Texten des Mandats (Signatur, Vorlagen) darüber gelegt.
  select intern.as_cfg() || coalesce(intern.as_cfg() #> array['mandate', p_mandant], '{}')
$$;

-- AUS-01: Monitor und Zeitplan haben kein Login; ihre Treffer gehören ins Mandat der Ausschreibungen.
create or replace function intern.as_mandat_vorgeben()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.mandant, '') = '' and auth.uid() is null and nullif(current_setting('app.mandant', true), '') is null then
    new.mandant := coalesce(nullif(intern.as_cfg() ->> 'mandant', ''), 'halora');
  end if;
  return new;
end
$$;
drop trigger if exists a0_as_mandat on public.ausschreibungen;
create trigger a0_as_mandat before insert on public.ausschreibungen
  for each row execute function intern.as_mandat_vorgeben();


-- AUS-04: Nachweise der Firma des Mandats.
CREATE OR REPLACE FUNCTION intern.as_firma(a ausschreibungen)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- Firma des Standorts, wenn sie zum Mandat gehört (Dimension hat zwei Firmen), sonst die erste Firma des Mandats.
  select coalesce((select f.id from public.standorte s join public.firmen f on f.id = s.firma_id
                    where s.id = a.standort_id and f.mandant = a.mandant and f.geloescht_am is null),
                  (select f.id from public.firmen f where f.mandant = a.mandant and f.geloescht_am is null
                    order by f.erstellt_am, f.id limit 1),
                  (select s.firma_id from public.standorte s where s.id = a.standort_id),
                  (select s.firma_id from public.standorte s where s.kuerzel = 'muri'),
                  (select id from public.firmen order by erstellt_am limit 1))
$function$;

-- AUS-03: Zuschlag an die eigene Firma (jedes Mandat) ist nie eine Absage.
CREATE OR REPLACE FUNCTION intern.as_zuschlag(a ausschreibungen, p jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  k jsonb;
  wir boolean := false;
begin
  -- Schon entschieden (simap liest dieselbe Meldung mehrmals): nichts mehr ändern.
  if a.spur = 'angebot' and a.status in ('zuschlag', 'absage') then return; end if;
  for k in select * from jsonb_array_elements(coalesce(p -> 'kontakte', '[]')) loop
    perform intern.as_kontakt_anlegen(a.id, k, p ->> 'quell_url');
    wir := wir or lower(coalesce(k ->> 'name', '') || ' ' || coalesce(k ->> 'firma', '')) like any (array['%dimension solaire%', '%halora%'] ||
                 array(select '%' || lower(x.name) || '%' from public.firmen x where x.mandant = a.mandant and x.geloescht_am is null));
  end loop;
  update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = a.id and aufgehoben_am is null;
  if a.spur = 'angebot' and a.status in ('teilnahme', 'kalkulation', 'eingereicht') and wir then
    -- AUS-03: Zuschlag an uns nie still buchen; er läuft mit Öffnungsprotokoll über «Zuschlag erfassen» (legt das Projekt an).
    -- Nur beim ersten Lesen (simap liefert die Meldung mehrmals), auch wenn die Aufgabe schon erledigt ist.
    if not exists (select 1 from public.aufgaben x where x.bezug_tabelle = 'ausschreibungen' and x.bezug_id = a.id
                     and x.titel = 'Zuschlag erfassen: ' || a.nummer and x.geloescht_am is null) then
      perform intern.as_vermerk(a.id, 'Zuschlag an uns publiziert: bitte Zuschlag erfassen');
      perform intern.aufgabe_einmal(coalesce(a.verantwortlich_id, (intern.as_personen('bewilligen'))[1]),
        'Zuschlag erfassen: ' || a.nummer, current_date, 'ausschreibungen', a.id, a.titel);
    end if;
  elsif a.spur = 'angebot' and a.status in ('teilnahme', 'kalkulation', 'eingereicht') then
    update public.ausschreibungen set status = case when wir then 'zuschlag' else 'absage' end where id = a.id;
    perform intern.as_vermerk(a.id, case when wir then 'Zuschlag erhalten' else 'Zuschlag an eine andere Firma' end);
    if a.offerte_id is not null then
      update public.offerten set status = case when wir then 'angenommen' else 'verloren' end,
             entscheid = case when wir then 'angenommen' else 'verloren' end, entscheid_am = current_date,
             verlustgrund = case when wir then null else 'Zuschlag an andere Firma' end
       where id = a.offerte_id;
    end if;
  elsif not wir and a.status not in ('verworfen', 'archiviert') then
    update public.ausschreibungen set spur = 'akquise', art = 'zuschlag', ausloeser = null, status = 'kontakt_fehlt',
           publiziert_am = coalesce(nullif(p ->> 'publiziert_am', '')::date, publiziert_am)
     where id = a.id;
    perform intern.as_vermerk(a.id, 'Zuschlag publiziert: Spur Akquise (Gewinner anschreiben)');
    perform intern.akquise_vorbereiten(a.id);
  end if;
end
$function$;

-- AUS-02: Betreff, Text und Leitfaden aus den Vorlagen des Mandats.
CREATE OR REPLACE FUNCTION intern.anschreiben_vorbereiten(p_kontakt uuid, p_art text DEFAULT 'erst'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  k public.ausschreibung_kontakte;
  a public.ausschreibungen;
  c jsonb;
  v jsonb;
  w jsonb;
  v_kanal text;
  v_id uuid;
begin
  select * into k from public.ausschreibung_kontakte where id = p_kontakt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'ausschreibung.unbekannt'; end if;
  select * into a from public.ausschreibungen where id = k.ausschreibung_id;
  c := intern.as_cfg_mandat(a.mandant);
  if nullif(trim(k.quelle_link), '') is null then raise exception using errcode = 'P0001', message = 'ausschreibung.quelle_fehlt'; end if;
  if intern.gesperrt(k.email, coalesce(k.firma, k.name)) is not null then
    raise exception using errcode = 'P0001', message = 'ausschreibung.gesperrt';
  end if;
  if exists (select 1 from public.anschreiben where dossier_kontakt_id = k.id and art = p_art
              and status <> 'abgelehnt' and geloescht_am is null) then
    raise exception using errcode = 'P0001',
      message = case when p_art = 'nachfassen' then 'ausschreibung.nur_einmal_nachfassen' else 'ausschreibung.schon_entwurf' end;
  end if;
  if p_art = 'nachfassen' and not exists (select 1 from public.anschreiben where dossier_kontakt_id = k.id and art = 'erst'
                                           and status = 'versendet' and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'ausschreibung.erst_senden';
  end if;
  v_kanal := intern.as_kanal(k);
  v := c -> 'vorlagen' -> k.sprache;
  w := jsonb_build_object('projekt', a.titel, 'gemeinde', coalesce(a.gemeinde, ''), 'nummer', a.nummer,
         'firma', coalesce(k.firma, k.name),
         'anrede', case when k.art = 'privat' then case when k.sprache = 'fr' then 'Bonjour ' else 'Guten Tag ' end || k.name
                        else v ->> 'anrede_firma' end);
  insert into public.anschreiben (ausschreibung_id, dossier_kontakt_id, kanal, art, sprache, an, betreff, text)
  values (a.id, k.id, v_kanal, p_art, k.sprache,
    case v_kanal when 'mail' then k.email when 'anruf' then k.telefon
                 else concat_ws(', ', coalesce(k.firma, k.name), k.strasse, concat_ws(' ', k.plz, k.ort)) end,
    intern.as_text(v ->> case when p_art = 'nachfassen' then 'nachfassen_betreff' else 'betreff' end, w),
    intern.as_text(v ->> case when v_kanal = 'anruf' then 'anruf' when p_art = 'nachfassen' then 'nachfassen'
                              when a.art = 'zuschlag' then 'zuschlag' else 'baugesuch' end, w))
  returning id into v_id;
  update public.ausschreibungen set status = case when p_art = 'nachfassen' then 'nachfassen' else 'entwurf' end
   where id = a.id and status in ('kontakt_fehlt', 'entwurf', 'versendet', 'pruefen', 'beobachten', 'spaeter');
  perform intern.as_vermerk(a.id, case when p_art = 'nachfassen' then 'Nachfassen vorbereitet' else 'Entwurf bereit' end
    || ' (' || v_kanal || ', ' || coalesce(k.firma, k.name) || ')', jsonb_build_object('anschreiben_id', v_id));
  return v_id;
end
$function$;

-- AUS-02: Signatur des Mandats.
CREATE OR REPLACE FUNCTION public.anschreiben_volltext(p_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case when s.kanal = 'anruf' then s.text
         else concat_ws(E'\n\n', s.text, intern.as_cfg_mandat(a.mandant) -> 'signatur' ->> s.sprache, intern.as_cfg_mandat(a.mandant) -> 'ps' ->> s.sprache) end
    from public.anschreiben s join public.ausschreibungen a on a.id = s.ausschreibung_id where s.id = p_id
$function$;

-- AUS-05: nur die Firma des Mandats; fehlende Nachweise heissen «fehlt».
CREATE OR REPLACE FUNCTION public.nachweise_melden()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  f record;
  n record;
  p uuid;
  bis date;
  v uuid;
  neu int := 0;
begin
  if auth.uid() is not null and not intern.hat_recht('admin') then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;
  for f in select id, name from public.firmen where geloescht_am is null
             and mandant = coalesce(nullif(c ->> 'mandant', ''), 'halora') loop
    for n in select x ->> 'art' art, x ->> 'de' de from jsonb_array_elements(coalesce(c -> 'nachweise', '[]')) x loop
      select max(gueltig_bis) into bis from public.firmen_nachweise
       where firma_id = f.id and art = n.art and geloescht_am is null;
      continue when bis is not null and bis > current_date + coalesce((c ->> 'nachweise_vorlauf_tage')::int, 30);
      foreach p in array intern.as_nachweis_personen() loop
        select id into v from public.aufgaben where person_id = p and bezug_id = f.id
           and titel in ('Nachweis erneuern: ' || n.de || ' (' || f.name || ')', 'Nachweis fehlt: ' || n.de || ' (' || f.name || ')')
           and erledigt_am is null and geloescht_am is null;
        if v is null then
          perform intern.aufgabe_einmal(p, case when bis is null then 'Nachweis fehlt: ' else 'Nachweis erneuern: ' end || n.de || ' (' || f.name || ')',
            case when bis is null then current_date else least(bis, current_date + 7) end, 'firmen', f.id,
            case when bis is null then 'Fehlt noch. Für Ausschreibungen nötig.' else 'Gültig bis ' || to_char(bis, 'DD.MM.YYYY') end);
          neu := neu + 1;
        end if;
        v := null;
      end loop;
    end loop;
  end loop;
  return neu;
end
$function$;

-- AUS-06/AUS-10: Fristen wirklich 7 Tage, überfällige extra; Nachweise «laufen ab» und «fehlen» getrennt.
CREATE OR REPLACE FUNCTION public.ausschreibungen_tagesbericht()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'neu_heute', (select count(*) from public.ausschreibungen where erstellt_am >= current_date and geloescht_am is null
                    and haupt_id is null and status <> 'verworfen'),
    'pruefen', (select count(*) from public.ausschreibungen where status = 'pruefen' and geloescht_am is null and haupt_id is null),
    'gng', (select count(*) from public.ausschreibungen where status = 'pruefen' and spur = 'angebot' and geloescht_am is null
              and haupt_id is null),
    'pruefung', (select count(*) from public.ausschreibungen a where a.status in ('teilnahme', 'kalkulation') and a.geloescht_am is null
                   and a.pruefung_am is null and coalesce(a.angebot_rappen, a.schaetzung_rappen, 0)
                       >= coalesce((intern.as_cfg() ->> 'pruefen_ab_rappen')::bigint, 10000000)),
    'bewilligen', (select count(*) from public.anschreiben where status = 'entwurf' and geloescht_am is null),
    'senden', (select count(*) from public.anschreiben where status = 'bewilligt' and geloescht_am is null),
    'antworten', (select count(*) from public.ausschreibungen where status = 'antwort' and geloescht_am is null),
    'kontakt_fehlt', (select count(*) from public.ausschreibungen where status = 'kontakt_fehlt' and geloescht_am is null
                        and haupt_id is null),
    'fristen', (select count(*) from public.ausschreibungen where geloescht_am is null
                  and status in ('pruefen', 'teilnahme', 'kalkulation') and frist between current_date and current_date + 7),
    'fristen_ueberfaellig', (select count(*) from public.ausschreibungen where geloescht_am is null and haupt_id is null
                  and spur = 'angebot' and status in ('teilnahme', 'kalkulation')
                  and coalesce((frist_eingabe at time zone 'Europe/Zurich')::date, frist) < current_date),
    'eingereicht_rappen', (select coalesce(sum(angebot_rappen), 0) from public.ausschreibungen
                             where status = 'eingereicht' and geloescht_am is null),
    'quellen_still', (select count(*) from (select quelle from public.quellen_laeufe where geloescht_am is null group by quelle
                        having coalesce(max(beginn) filter (where ok), '-infinity') < now() - interval '2 days') x),
    'nachweise_ablauf', (select count(*) from jsonb_array_elements(coalesce(intern.as_cfg() -> 'nachweise', '[]')) n
                           cross join public.firmen f
                           cross join lateral (select max(gueltig_bis) bis from public.firmen_nachweise x
                                                where x.firma_id = f.id and x.art = n ->> 'art' and x.geloescht_am is null) g
                          where f.geloescht_am is null and g.bis >= current_date
                            and g.bis < current_date + coalesce((intern.as_cfg() ->> 'nachweise_vorlauf_tage')::int, 30)),
    'nachweise_fehlen', (select count(*) from jsonb_array_elements(coalesce(intern.as_cfg() -> 'nachweise', '[]')) n
                           cross join public.firmen f
                           cross join lateral (select max(gueltig_bis) bis from public.firmen_nachweise x
                                                where x.firma_id = f.id and x.art = n ->> 'art' and x.geloescht_am is null) g
                          where f.geloescht_am is null and (g.bis is null or g.bis < current_date)),
    'darf_bewilligen', intern.as_darf('bewilligen'),
    'darf_senden', intern.as_darf('senden'),
    'darf_pruefen', intern.as_darf('pruefen'))
$function$;

CREATE OR REPLACE FUNCTION intern.as_fristen(a ausschreibungen)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  f record;
  p uuid;
  t int;
  wer uuid[];
begin
  for f in select * from (values ('fragen', 'Fragefrist', 'Questions', a.frist_fragen::timestamptz),
                                 ('begehung', 'Begehung', 'Visite', a.frist_begehung),
                                 ('eingabe', 'Eingabe', 'Dépôt', coalesce(a.frist_eingabe, a.frist::timestamptz))) x(art, de, fr, zeit)
            where zeit is not null loop
    -- AUS-12: eine Person, die verantwortliche des Dossiers (sonst wer bewilligt).
    wer := case when a.verantwortlich_id is not null then array[a.verantwortlich_id] else intern.as_personen('bewilligen') end;
    -- Wechselt die verantwortliche Person, gehen Einträge und Erinnerungen der bisherigen weg.
    update public.kalender_eintraege set geloescht_am = now()
     where quelle = 'crm' and extern_id = 'as:' || a.id || ':' || f.art and geloescht_am is null;
    update public.aufgaben set erledigt_am = now()
     where bezug_tabelle = 'ausschreibungen' and bezug_id = a.id and erledigt_am is null and geloescht_am is null
       and titel ~ ('^' || f.de || ' in \d+ Tagen: ') and not (person_id = any (wer));
    foreach p in array wer loop
      insert into public.kalender_eintraege (person_id, beginn, ende, ganztags, betreff, ort, plz, anzeige_als, quelle, extern_id)
      values (p, (f.zeit at time zone 'Europe/Zurich')::date::timestamp at time zone 'Europe/Zurich',
              ((f.zeit at time zone 'Europe/Zurich')::date + 1)::timestamp at time zone 'Europe/Zurich', true,
              f.de || ': ' || a.nummer || ' ' || left(a.titel, 80), a.gemeinde, a.plz, 'free', 'crm', 'as:' || a.id || ':' || f.art);
      for t in select jsonb_array_elements_text(coalesce(c -> 'erinnern_tage', '[7, 2]'))::int loop
        continue when f.zeit::date - t < current_date;
        perform intern.aufgabe_einmal(p, f.de || ' in ' || t || ' Tagen: ' || a.nummer, f.zeit::date - t,
          'ausschreibungen', a.id, a.titel);
      end loop;
    end loop;
  end loop;
end
$function$;


-- AUS-12: Ist das Dossier erledigt (eingereicht, nicht teilnehmen, Zuschlag, Absage …), sind Frist-Erinnerungen überholt.
create or replace function intern.as_fristen_schliessen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and new.status in ('eingereicht', 'nicht_teilnehmen', 'verworfen', 'zuschlag', 'absage', 'archiviert') then
    update public.aufgaben set erledigt_am = now()
     where bezug_tabelle = 'ausschreibungen' and bezug_id = new.id and erledigt_am is null and geloescht_am is null
       and titel ~ '^(Fragefrist|Begehung|Eingabe) in \d+ Tagen: ';
    update public.kalender_eintraege set geloescht_am = now()
     where quelle = 'crm' and extern_id like 'as:' || new.id || ':%' and geloescht_am is null;
  end if;
  return new;
end
$$;
drop trigger if exists fristen_schliessen on public.ausschreibungen;
create trigger fristen_schliessen after update of status on public.ausschreibungen
  for each row execute function intern.as_fristen_schliessen();


CREATE OR REPLACE FUNCTION public.ausschreibung_gng(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a public.ausschreibungen;
  c jsonb := intern.as_cfg() -> 'gng';
  teile jsonb := '[]';
  p int;
  summe int := 0;
  n int;
  g int;
  e int;
  fehlen text[];
  ref_kwp numeric;
  v_bereich text := 'vergabestelle';
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'ausschreibung.kein_recht'; end if;
  select * into a from public.ausschreibungen where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'ausschreibung.unbekannt'; end if;

  p := least(20, greatest(0, a.punkte * 2));
  teile := teile || jsonb_build_object('teil', 'thema', 'punkte', p, 'max', 20, 'wert', a.begruendung);
  summe := summe + p;

  p := case when a.leistung_kwp is null then 8 when a.leistung_kwp >= 100 then 15 when a.leistung_kwp >= 30 then 10 else 3 end;
  teile := teile || jsonb_build_object('teil', 'groesse', 'punkte', p, 'max', 15, 'wert', a.leistung_kwp);
  summe := summe + p;

  p := case when a.fahrzeit_min is null then 8 when a.fahrzeit_min <= 20 then 15 when a.fahrzeit_min <= 40 then 10
            when a.fahrzeit_min <= 60 then 5 else 0 end;
  teile := teile || jsonb_build_object('teil', 'distanz', 'punkte', p, 'max', 15, 'wert', a.fahrzeit_min);
  summe := summe + p;

  ref_kwp := coalesce(a.eignung_ref_kwp, a.leistung_kwp * 0.5, 0);
  select count(*) into n from public.submission_referenzen
   where freigegeben and geloescht_am is null and coalesce(leistung_kwp, 0) >= ref_kwp
     and coalesce(jahr, 0) >= extract(year from current_date)::int - 5;
  p := case when n >= coalesce((c ->> 'referenzen')::int, 3) then 20 when n > 0 then 10 else 0 end;
  teile := teile || jsonb_build_object('teil', 'eignung', 'punkte', p, 'max', 20, 'wert', n, 'kwp', ref_kwp);
  summe := summe + p;

  -- AUS-13: Quote bei dieser Vergabestelle; gibt es dort noch keinen Entscheid, die Quote im Kanton (so beschriftet).
  select count(*) filter (where status = 'zuschlag'), count(*) into g, e from public.ausschreibungen
   where geloescht_am is null and status in ('zuschlag', 'absage') and id <> a.id
     and lower(trim(coalesce(vergabestelle, ''))) = lower(trim(coalesce(a.vergabestelle, '-')))
     and coalesce(entscheid_datum, eingereicht_am, erstellt_am::date)
         >= current_date - make_interval(months => coalesce((c ->> 'monate_quote')::int, 24));
  if e = 0 then
    v_bereich := 'kanton';
    select count(*) filter (where status = 'zuschlag'), count(*) into g, e from public.ausschreibungen
     where geloescht_am is null and status in ('zuschlag', 'absage') and id <> a.id
       and kanton is not distinct from a.kanton
       and coalesce(entscheid_datum, eingereicht_am, erstellt_am::date)
           >= current_date - make_interval(months => coalesce((c ->> 'monate_quote')::int, 24));
  end if;
  p := case when e = 0 then 8 else round(15 * least(1, (g::numeric / e) / 0.4))::int end;
  teile := teile || jsonb_build_object('teil', 'quote', 'punkte', p, 'max', 15, 'gewonnen', g, 'entschieden', e, 'bereich', v_bereich);
  summe := summe + p;

  fehlen := intern.as_nachweise_fehlen(intern.as_firma(a), coalesce(a.frist_eingabe::date, a.frist));
  p := greatest(0, 15 - 5 * cardinality(fehlen));
  teile := teile || jsonb_build_object('teil', 'nachweise', 'punkte', p, 'max', 15, 'fehlen', to_jsonb(fehlen));
  summe := summe + p;

  return jsonb_build_object('punkte', summe, 'teile', teile,
    'empfehlung', case when summe >= coalesce((c ->> 'go')::int, 65) then 'go'
                       when summe >= coalesce((c ->> 'pruefen')::int, 45) then 'pruefen' else 'nogo' end);
end
$function$;

-- AUS-16: Leads aus Anschreiben zählen, wie sie beim Senden entstehen.
CREATE OR REPLACE FUNCTION public.ausschreibungen_auswertung(p_von date, p_bis date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with s as (
    select * from public.ausschreibungen
     where geloescht_am is null and haupt_id is null and spur = 'angebot' and erstellt_am::date between p_von and p_bis)
  select jsonb_build_object(
    'gemeldet', (select count(*) from public.ausschreibungen where geloescht_am is null and haupt_id is null
                   and erstellt_am::date between p_von and p_bis),
    'submissionen', (select count(*) from s),
    'go', (select count(*) from s where gng_entscheid = 'go'),
    'nogo', (select count(*) from s where gng_entscheid = 'nogo'),
    'eingereicht', (select count(*) from s where eingereicht_am is not null),
    'gewonnen', (select count(*) from s where status = 'zuschlag'),
    'gewonnen_rappen', (select coalesce(sum(zuschlag_rappen), 0) from s where status = 'zuschlag'),
    'offen_rappen', (select coalesce(sum(angebot_rappen), 0) from s where status = 'eingereicht'),
    'abstand_prozent', (select round(avg((angebot_rappen - zuschlag_rappen) * 100.0 / nullif(zuschlag_rappen, 0)), 1)
                          from s where status = 'absage' and zuschlag_rappen is not null and angebot_rappen is not null),
    'kantone', coalesce((select jsonb_agg(jsonb_build_object('kanton', k, 'eingereicht', e, 'gewonnen', g) order by e desc)
                           from (select coalesce(kanton, '–') k, count(*) filter (where eingereicht_am is not null) e,
                                        count(*) filter (where status = 'zuschlag') g
                                   from s group by 1) x where e > 0), '[]'),
    'nogo_gruende', coalesce((select jsonb_agg(jsonb_build_object('grund', gng_grund, 'anzahl', n) order by n desc)
                                from (select gng_grund, count(*) n from s where gng_entscheid = 'nogo' group by 1) x), '[]'),
    'anschreiben', (select count(*) from public.anschreiben where geloescht_am is null and status = 'versendet'
                      and versendet_am::date between p_von and p_bis),
    'leads', (select count(distinct verkaufschance_id) from public.anschreiben where geloescht_am is null
                and status = 'versendet' and verkaufschance_id is not null and versendet_am::date between p_von and p_bis))
$function$;

CREATE OR REPLACE FUNCTION intern.as_speichern(p jsonb, p_hand boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  b record;
  a public.ausschreibungen;
  v_art text := coalesce(nullif(p ->> 'art', ''), 'ausschreibung');
  v_plz text := nullif(substring(coalesce(p ->> 'plz', '') from '\d{4}'), '');
  v_kanton text := upper(nullif(trim(p ->> 'kanton'), ''));
  v_std text;
  v_fz int;
  v_spur record;
  v_haupt uuid;
  v_status text;
  v_grund text;
  v_frist date := coalesce(nullif(p ->> 'frist_eingabe', '')::timestamptz::date, nullif(p ->> 'frist', '')::date);
  v_id uuid;
  k jsonb;
begin
  select * into b from intern.as_bewerten(concat_ws(' ', p ->> 'titel', p ->> 'beschreibung'),
    coalesce(array(select jsonb_array_elements_text(p -> 'cpv')), '{}'));

  -- Bekannt? Dann ergänzen (Korrektur, Zuschlag, aus Vorankündigung wird Ausschreibung).
  select * into a from public.ausschreibungen
   where quelle = p ->> 'quelle' and quell_id = p ->> 'quell_id' and geloescht_am is null;
  if found then
    if v_art = 'zuschlag' and a.art <> 'zuschlag' then
      perform intern.as_zuschlag(a, p);
      return jsonb_build_object('aktion', 'aktualisiert', 'id', a.id);
    end if;
    if v_art = 'ausschreibung' and a.art = 'vorankuendigung' and a.spur = 'beobachten' then
      update public.ausschreibungen set art = 'ausschreibung', spur = 'angebot', status = 'pruefen', ausloeser = null
       where id = a.id;
      perform intern.as_vermerk(a.id, 'Ausschreibung publiziert: Spur Angebot');
    end if;
    if (nullif(p ->> 'frist_eingabe', '') is not null and a.frist_eingabe is not null
        and (p ->> 'frist_eingabe')::timestamptz <> a.frist_eingabe)
       or (coalesce((p ->> 'korrigiert')::boolean, false) and a.korrigiert_am is null) then
      update public.ausschreibungen
         set frist_eingabe = coalesce(nullif(p ->> 'frist_eingabe', '')::timestamptz, frist_eingabe),
             frist_fragen = coalesce(nullif(p ->> 'frist_fragen', '')::date, frist_fragen),
             frist_begehung = coalesce(nullif(p ->> 'frist_begehung', '')::timestamptz, frist_begehung),
             frist = coalesce(v_frist, frist), korrigiert_am = now(), rohdaten = coalesce(p -> 'rohdaten', rohdaten)
       where id = a.id;
      perform intern.as_vermerk(a.id, 'Korrektur in der Quelle: Angaben und Fristen nachgeführt',
        jsonb_build_object('frist_eingabe_vorher', a.frist_eingabe, 'frist_eingabe', p ->> 'frist_eingabe'));
      perform intern.aufgabe_einmal(x, 'Korrektur prüfen: ' || a.nummer, current_date, 'ausschreibungen', a.id)
         from unnest(intern.as_personen('bewilligen')) x
        where a.status in ('pruefen', 'teilnahme', 'kalkulation');
      return jsonb_build_object('aktion', 'aktualisiert', 'id', a.id);
    end if;
    return jsonb_build_object('aktion', 'unveraendert', 'id', a.id);
  end if;

  -- Neu: relevant und im Einzugsgebiet?
  -- Von Hand Erfasstes wird nie still verworfen: es landet zum Prüfen in der Liste.
  if not p_hand and (b.punkte = 0 or b.aus) then
    return jsonb_build_object('aktion', 'uebersprungen', 'grund', 'nicht_relevant');
  end if;
  if v_art = 'ausschreibung' and b.planer then v_art := 'planermandat';
  -- Elektro ohne PV ist ein Gesamtlos; mit PV nur, wenn es ausdrücklich ein Gesamtlos ist (Chris: dann beobachten).
  elsif v_art = 'ausschreibung' and b.elektro
        and (not b.pv or concat_ws(' ', p ->> 'titel', p ->> 'beschreibung') ~* '(gesamtlos|[bc][kf][pc]\s*23([^0-9]|$)|lot\s+(unique\s+)?[ée]lectricit)') then
    v_art := 'elektro_gesamtlos';
  end if;
  if v_kanton is null and v_plz is not null then
    select kanton into v_kanton from public.plz_verzeichnis where plz = v_plz;
  end if;
  if not p_hand and v_kanton is not null and not (c -> 'kantone') ? v_kanton then
    return jsonb_build_object('aktion', 'uebersprungen', 'grund', 'ausserhalb');
  end if;
  -- Gebiet nur ab den Standorten in den Regeln (Halora: nur Muri, Chris 01.01.2027).
  v_std := coalesce(case when jsonb_array_length(coalesce(c -> 'standorte', '[]')) = 1 then c -> 'standorte' ->> 0 end,
                    public.standort_fuer_plz(v_plz),
                    case when v_kanton in ('FR', 'VD', 'NE', 'JU', 'GE', 'VS') then 'bulle' else 'muri' end);
  select min(intern.fahrzeit_min(s.plz, v_plz)) into v_fz from public.standorte s
   where s.geloescht_am is null and (c -> 'standorte' is null or c -> 'standorte' ? s.kuerzel);
  select * into v_spur from intern.as_spur(v_art);
  v_status := v_spur.status;
  if not p_hand and v_fz > coalesce((c ->> 'fahrzeit_max')::int, 60) then
    v_status := 'verworfen';
    v_grund := 'Ausserhalb des Einzugsgebiets (' || v_fz || ' Min.)';
  end if;

  -- Doppelt? Gleiche Gemeinde und Parzelle oder sehr ähnliche Bauherrschaft in den letzten zwei Jahren.
  select coalesce(x.haupt_id, x.id) into v_haupt from public.ausschreibungen x
   where x.geloescht_am is null and lower(x.gemeinde) = lower(trim(p ->> 'gemeinde'))
     and x.erstellt_am > now() - interval '24 months'
     and ((nullif(trim(p ->> 'parzelle'), '') is not null and x.parzelle = trim(p ->> 'parzelle'))
       or (nullif(trim(p ->> 'bauherr'), '') is not null and x.bauherr is not null
           and public.similarity(lower(x.bauherr), lower(trim(p ->> 'bauherr'))) > 0.6))
   order by x.erstellt_am limit 1;

  insert into public.ausschreibungen (quelle, quell_id, quell_url, art, spur, status, prioritaet, punkte, begruendung,
    titel, beschreibung, gemeinde, plz, kanton, standort_id, sprache, fahrzeit_min, vergabestelle, frist, frist_fragen,
    frist_begehung, frist_eingabe, publiziert_am, parzelle, bauherr, bauherr_art, ausloeser, beobachten_seit, grund,
    haupt_id, rohdaten)
  values (p ->> 'quelle', p ->> 'quell_id', p ->> 'quell_url', v_art, v_spur.spur, v_status,
    intern.as_prioritaet(b.punkte, v_frist), b.punkte, b.begruendung, left(coalesce(nullif(trim(p ->> 'titel'), ''), '–'), 500),
    p ->> 'beschreibung', nullif(trim(p ->> 'gemeinde'), ''), v_plz, v_kanton, (select id from public.standorte where kuerzel = v_std),
    coalesce(nullif(p ->> 'sprache', ''), (select sprache from public.standorte where kuerzel = v_std), 'de'), v_fz,
    nullif(trim(p ->> 'vergabestelle'), ''), v_frist, nullif(p ->> 'frist_fragen', '')::date,
    nullif(p ->> 'frist_begehung', '')::timestamptz, nullif(p ->> 'frist_eingabe', '')::timestamptz,
    coalesce(nullif(p ->> 'publiziert_am', '')::date, current_date), nullif(trim(p ->> 'parzelle'), ''),
    nullif(trim(p ->> 'bauherr'), ''), nullif(p ->> 'bauherr_art', ''), v_spur.ausloeser,
    case when v_spur.spur = 'beobachten' then current_date end, v_grund, v_haupt, p -> 'rohdaten')
  returning id into v_id;

  for k in select * from jsonb_array_elements(coalesce(p -> 'kontakte', '[]')) loop
    perform intern.as_kontakt_anlegen(v_id, k, p ->> 'quell_url');
  end loop;
  perform intern.as_vermerk(v_id, concat_ws(' · ', 'Gefunden: ' || (p ->> 'quelle'), b.begruendung, v_grund),
    jsonb_build_object('punkte', b.punkte));

  -- Vergabestelle bis zum Zuschlag nicht anschreiben (für alle Module).
  if v_spur.spur in ('angebot', 'beobachten') and nullif(trim(p ->> 'vergabestelle'), '') is not null
     and v_status <> 'verworfen' then
    insert into public.kontaktsperren (art, wert, grund, ausschreibung_id)
    values ('name', trim(p ->> 'vergabestelle'), 'Vergabestelle bis zum Zuschlag (' ||
      (select nummer from public.ausschreibungen where id = v_id) || ')', v_id);
  end if;
  if v_spur.spur = 'akquise' and v_status <> 'verworfen' then
    if v_haupt is not null then
      update public.ausschreibungen set status = 'beobachten', spur = 'beobachten', grund = 'Gehört zu einem bestehenden Dossier'
       where id = v_id;
    else
      perform intern.akquise_vorbereiten(v_id);
    end if;
  end if;
  return jsonb_build_object('aktion', 'neu', 'id', v_id, 'haupt', v_haupt);
end
$function$;

CREATE OR REPLACE FUNCTION public.ausschreibungen_pruefen()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  a public.ausschreibungen;
  s public.anschreiben;
  q record;
  n_spaeter int := 0;
  n_ausloeser int := 0;
  n_archiv int := 0;
  n_nachfassen int := 0;
  n_erinnert int := 0;
  n_alarm int := 0;
  p uuid;
begin
  if auth.uid() is not null and not intern.hat_recht('admin') then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;

  for a in select * from public.ausschreibungen where status = 'spaeter' and wiedervorlage_am <= current_date
             and geloescht_am is null loop
    update public.ausschreibungen set status = intern.as_grundstatus(a), wiedervorlage_am = null where id = a.id;
    perform intern.as_vermerk(a.id, 'Wiedervorlage: wieder zum Entscheiden');
    n_spaeter := n_spaeter + 1;
  end loop;

  -- Auslöser «Datum» erreicht: in die Spur Akquise. Ohne Auslöser nach x Monaten archivieren.
  for a in select * from public.ausschreibungen where spur = 'beobachten' and status = 'beobachten' and geloescht_am is null loop
    if a.ausloeser = 'datum' and a.ausloeser_am <= current_date then
      update public.ausschreibungen set spur = 'akquise', status = 'kontakt_fehlt', ausloeser = null where id = a.id;
      perform intern.as_vermerk(a.id, 'Auslöser erreicht (Datum): Spur Akquise');
      perform intern.akquise_vorbereiten(a.id);
      n_ausloeser := n_ausloeser + 1;
    elsif coalesce(a.beobachten_seit, a.erstellt_am::date)
          < current_date - make_interval(months => coalesce((c ->> 'beobachten_monate')::int, 6)) then
      update public.ausschreibungen set status = 'archiviert',
             grund = 'Kein Auslöser nach ' || coalesce((c ->> 'beobachten_monate')::int, 6) || ' Monaten' where id = a.id;
      perform intern.as_vermerk(a.id, 'Archiviert: kein Auslöser');
      n_archiv := n_archiv + 1;
    end if;
  end loop;

  -- Einmal nachfassen, wenn nach n Arbeitstagen keine Antwort kam (Mail und Brief; Anrufe nicht).
  for s in select x.* from public.anschreiben x join public.ausschreibungen d on d.id = x.ausschreibung_id
            where x.art = 'erst' and x.status = 'versendet' and x.antwort_am is null and x.kanal <> 'anruf'
              and d.status = 'versendet' and x.geloescht_am is null
              and intern.arbeitstage_plus(x.versendet_am::date, coalesce((c ->> 'nachfassen_arbeitstage')::int, 5)) <= current_date
              and not exists (select 1 from public.anschreiben y where y.dossier_kontakt_id = x.dossier_kontakt_id
                                and y.art = 'nachfassen' and y.geloescht_am is null) loop
    begin
      perform intern.anschreiben_vorbereiten(s.dossier_kontakt_id, 'nachfassen');
      n_nachfassen := n_nachfassen + 1;
    exception when sqlstate 'P0001' then
      null; -- inzwischen gesperrt: nicht nachfassen
    end;
  end loop;

  -- Erinnern: Entwürfe und Prüf-Fälle, die zu lange warten (nach 2 Arbeitstagen oder bei naher Frist).
  for a in select x.* from public.ausschreibungen x
            where x.geloescht_am is null and x.haupt_id is null
              and (x.status = 'pruefen' or (x.status in ('entwurf', 'nachfassen')
                   and exists (select 1 from public.anschreiben y where y.ausschreibung_id = x.id and y.status = 'entwurf'))) loop
    -- Vertretung nur, wenn alle Bewilligenden heute abwesend sind (oder keine erfasst ist); sonst nur sie (Chris 01.01.2027).
    for p in select unnest(case when exists (select 1 from unnest(intern.as_personen('bewilligen')) b where not intern.abwesend(b))
                                then intern.as_personen('bewilligen') else intern.as_personen('bewilligen_vertretung') end)
              where intern.arbeitstage_plus(a.geaendert_am::date, coalesce((c ->> 'bewilligen_erinnern_arbeitstage')::int, 2)) <= current_date
                 or (a.frist is not null and a.frist - current_date < coalesce((c ->> 'frist_beide_tage')::int, 7)) loop
      if intern.aufgabe_einmal(p, case when a.status = 'pruefen' then 'Entscheiden: ' else 'Bewilligen: ' end || a.nummer,
           current_date, 'ausschreibungen', a.id, a.titel) is not null then
        n_erinnert := n_erinnert + 1;
      end if;
    end loop;
  end loop;

  -- Quellen-Kontrolle: eine Quelle, die schon lief, aber seit x Tagen keinen erfolgreichen Lauf hat → Alarm.
  for q in select l.quelle, max(l.beginn) filter (where l.ok) as zuletzt_ok from public.quellen_laeufe l
            where l.geloescht_am is null group by l.quelle loop
    if q.zuletzt_ok is null or q.zuletzt_ok < now() - make_interval(days => coalesce((c ->> 'quelle_still_tage')::int, 2)) then
      foreach p in array intern.as_personen('alarm') loop
        perform intern.aufgabe_einmal(p, 'Quelle prüfen: ' || q.quelle || ' liefert nichts mehr', current_date,
          'quellen_laeufe', null, 'Letzter erfolgreicher Lauf: ' || coalesce(to_char(q.zuletzt_ok at time zone 'Europe/Zurich', 'DD.MM.YYYY HH24:MI'), 'nie'));
      end loop;
      n_alarm := n_alarm + 1;
    end if;
  end loop;

  return jsonb_build_object('spaeter', n_spaeter, 'ausloeser', n_ausloeser, 'archiviert', n_archiv,
    'nachfassen', n_nachfassen, 'erinnert', n_erinnert, 'quellen_alarm', n_alarm);
end
$function$;

-- AUS-15/AUS-33/AUS-38: Offerte und Projekt bei der verantwortlichen Person, Zuschlag nur durch Berechtigte.
CREATE OR REPLACE FUNCTION public.ausschreibung_entscheiden(p_id uuid, p_entscheid text, p_angaben jsonb DEFAULT '{}'::jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  a public.ausschreibungen;
  v_grund text := nullif(trim(coalesce(p_angaben ->> 'grund', '')), '');
  d date := nullif(p_angaben ->> 'datum', '')::date;
  v_betrag bigint := nullif(p_angaben ->> 'betrag_rappen', '')::bigint;
  v_kontakt uuid;
  v_offerte uuid;
  v_projekt uuid;
  v_status text;
  v_nogo text := nullif(p_angaben ->> 'nogo', '');
  v_ohne text := nullif(trim(coalesce(p_angaben ->> 'ohne_protokoll', '')), '');
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'ausschreibung.kein_recht'; end if;
  if p_entscheid in ('teilnehmen', 'nicht_teilnehmen', 'eingereicht', 'verwerfen') and not intern.as_darf('bewilligen') then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;
  select * into a from public.ausschreibungen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'ausschreibung.unbekannt'; end if;
  -- Zuschlag und Absage legen Projekt bzw. Verlust an: nur Bewilligende oder die verantwortliche Person.
  if p_entscheid in ('zuschlag', 'absage') and not intern.as_darf('bewilligen')
     and a.verantwortlich_id is distinct from intern.meine_person_id() then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;

  case p_entscheid
    when 'teilnehmen' then
      if a.spur <> 'angebot' then raise exception using errcode = 'P0001', message = 'ausschreibung.falsche_spur'; end if;
      v_kontakt := a.vergabestelle_kontakt_id;
      if v_kontakt is null then
        v_kontakt := intern.as_kontakt_finden(null, a.vergabestelle);
        if v_kontakt is null then
          insert into public.kontakte (art, kontaktart, firma, sprache, notiz)
          values ('firma', 'firma', coalesce(a.vergabestelle, 'Vergabestelle ' || a.nummer), a.sprache,
                  'Vergabestelle aus ' || a.nummer || '. Fragen nur über das simap-Forum.')
          returning id into v_kontakt;
        end if;
      end if;
      v_offerte := coalesce(a.offerte_id, public.offerte_anlegen(jsonb_build_object(
        'kontakt_id', v_kontakt, 'standort_id', a.standort_id, 'titel', 'Submission: ' || left(a.titel, 200),
        'verantwortlich_id', coalesce(a.verantwortlich_id, intern.meine_person_id()))));
      update public.offerten set art = 'submission',
             leistung_kwp = coalesce(leistung_kwp, a.leistung_kwp)
       where id = v_offerte;
      update public.ausschreibungen set status = 'teilnahme', entscheid_von = intern.meine_person_id(), entscheid_am = now(),
             vergabestelle_kontakt_id = v_kontakt, offerte_id = v_offerte,
             gng_entscheid = 'go', gng_grund = v_grund, gng_von = intern.meine_person_id(), gng_am = now(),
             gng_vorschlag = public.ausschreibung_gng(p_id),
             verantwortlich_id = coalesce(verantwortlich_id, intern.meine_person_id())
       where id = p_id returning * into a;
      perform intern.as_fristen(a);
      v_status := 'teilnahme';
    when 'nicht_teilnehmen', 'verwerfen' then
      if p_entscheid = 'nicht_teilnehmen' then
        if v_nogo is null or not (coalesce(c -> 'nogo_gruende', '[]') ? v_nogo) then
          raise exception using errcode = 'P0001', message = 'ausschreibung.nogo_fehlt';
        end if;
        update public.ausschreibungen set gng_entscheid = 'nogo', gng_grund = v_nogo, gng_von = intern.meine_person_id(),
               gng_am = now(), gng_vorschlag = public.ausschreibung_gng(p_id)
         where id = p_id;
        v_grund := coalesce(v_grund, v_nogo);
      end if;
      update public.ausschreibungen set status = case when p_entscheid = 'verwerfen' then 'verworfen' else 'nicht_teilnehmen' end,
             grund = intern.pflicht(v_grund, 'ausschreibung.grund_fehlt'), entscheid_von = intern.meine_person_id(), entscheid_am = now()
       where id = p_id returning status into v_status;
      update public.anschreiben set status = 'abgelehnt', abgelehnt_grund = v_grund
       where ausschreibung_id = p_id and status in ('entwurf', 'bewilligt');
      -- Wir bieten nicht mit: die Vergabestelle ist nicht mehr gesperrt.
      update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = p_id and aufgehoben_am is null;
      if a.offerte_id is not null then
        update public.offerten set status = 'verloren', entscheid = 'verloren', entscheid_am = current_date,
               verlustgrund = 'Nicht eingereicht: ' || v_grund
         where id = a.offerte_id and status not in ('angenommen', 'verloren');
      end if;
    when 'spaeter' then
      if d is null or d <= current_date then raise exception using errcode = 'P0001', message = 'ausschreibung.datum_fehlt'; end if;
      update public.ausschreibungen set status = 'spaeter', wiedervorlage_am = d, grund = v_grund where id = p_id;
      v_status := 'spaeter';
    when 'kalkulation' then
      if a.status not in ('teilnahme', 'kalkulation') then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_teilnehmen'; end if;
      update public.ausschreibungen set status = 'kalkulation' where id = p_id;
      v_status := 'kalkulation';
    when 'eingereicht' then
      if a.offerte_id is null then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_teilnehmen'; end if;
      v_betrag := coalesce(v_betrag, a.angebot_rappen);
      if v_betrag is null or v_betrag <= 0 then raise exception using errcode = 'P0001', message = 'ausschreibung.betrag_fehlt'; end if;
      if v_betrag >= coalesce((c ->> 'pruefen_ab_rappen')::bigint, 10000000) and a.pruefung_am is null then
        raise exception using errcode = 'P0001', message = 'ausschreibung.pruefung_fehlt';
      end if;
      update public.ausschreibungen set status = 'eingereicht', eingereicht_am = coalesce(d, current_date), angebot_rappen = v_betrag,
             eingereicht_form = intern.pflicht(nullif(p_angaben ->> 'form', ''), 'ausschreibung.form_fehlt'),
             checkliste = checkliste || jsonb_build_object('versand', jsonb_build_object('am', now(), 'von', intern.meine_person_id()))
       where id = p_id;
      update public.offerten set status = 'offeriert', angebot_am = coalesce(d, current_date),
             betrag_rappen = coalesce(betrag_rappen, v_betrag)
       where id = a.offerte_id;
      v_status := 'eingereicht';
    when 'zuschlag', 'absage' then
      if a.status <> 'eingereicht' then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_eingeben'; end if;
      if v_ohne is null and not exists (select 1 from public.ausschreibung_angebote
                                          where ausschreibung_id = p_id and wir and geloescht_am is null) then
        raise exception using errcode = 'P0001', message = 'ausschreibung.protokoll_fehlt';
      end if;
      update public.ausschreibungen set status = p_entscheid, entscheid_datum = coalesce(d, current_date), ohne_protokoll = v_ohne,
             zuschlag_rappen = case when p_entscheid = 'zuschlag' then coalesce(v_betrag, angebot_rappen)
                                    else coalesce(v_betrag, (select min(betrag_rappen) from public.ausschreibung_angebote x
                                                               where x.ausschreibung_id = p_id and x.geloescht_am is null and not x.wir)) end,
             gewinner = case when p_entscheid = 'zuschlag' then null
                             else coalesce(nullif(trim(p_angaben ->> 'gewinner'), ''),
                                           (select anbieter from public.ausschreibung_angebote x
                                             where x.ausschreibung_id = p_id and x.geloescht_am is null and not x.wir
                                             order by rang limit 1)) end,
             beschwerde_bis = case when p_entscheid = 'absage'
                                   then coalesce(d, current_date) + coalesce((c ->> 'beschwerde_tage')::int, 20) end
       where id = p_id returning * into a;
      if p_entscheid = 'zuschlag' then
        update public.offerten set betrag_rappen = coalesce(a.zuschlag_rappen, betrag_rappen) where id = a.offerte_id;
        -- Projekt wie bei jedem Auftrag (Vergabestelle ist schon Kunde der Offerte); kein Werkvertrag, es gilt der Vertrag der Vergabestelle.
        v_projekt := public.auftrag_erstellen(a.offerte_id, jsonb_build_object(
          'vertragswert_rappen', round(coalesce(a.zuschlag_rappen, a.angebot_rappen) * (1 + public.mwst_satz() / 100))::bigint,
          'unterzeichnet_am', a.entscheid_datum, 'werkvertrag', false));
        update public.projekte set verantwortlich_id = coalesce(a.verantwortlich_id, verantwortlich_id) where id = v_projekt;
        update public.ausschreibungen set projekt_id = v_projekt where id = p_id;
        update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = p_id and aufgehoben_am is null;
      else
        update public.offerten set status = 'verloren', entscheid = 'verloren', entscheid_am = a.entscheid_datum,
               verlustgrund = coalesce(v_grund, 'Zuschlag an ' || coalesce(a.gewinner, 'andere Firma'))
         where id = a.offerte_id;
        update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = p_id and aufgehoben_am is null;
      end if;
      v_status := p_entscheid;
    when 'beobachten' then
      update public.ausschreibungen set spur = 'beobachten', status = 'beobachten', beobachten_seit = current_date,
             ausloeser = coalesce(nullif(p_angaben ->> 'ausloeser', ''), 'datum'), ausloeser_am = d
       where id = p_id;
      if coalesce(nullif(p_angaben ->> 'ausloeser', ''), 'datum') = 'datum' and d is null then
        raise exception using errcode = 'P0001', message = 'ausschreibung.datum_fehlt';
      end if;
      v_status := 'beobachten';
    when 'akquise' then
      update public.ausschreibungen set spur = 'akquise', status = 'kontakt_fehlt', ausloeser = null where id = p_id;
      perform intern.akquise_vorbereiten(p_id);
      select status into v_status from public.ausschreibungen where id = p_id;
    when 'angebot' then
      update public.ausschreibungen set spur = 'angebot', status = 'pruefen', ausloeser = null where id = p_id;
      v_status := 'pruefen';
    when 'wieder_oeffnen' then
      v_status := intern.as_grundstatus(a);
      update public.ausschreibungen set status = v_status, grund = null, wiedervorlage_am = null,
             gng_entscheid = case when v_status = 'pruefen' then null else gng_entscheid end
       where id = p_id;
      -- Wieder im Angebot: Vergabestelle bis zum Zuschlag wieder sperren.
      if a.spur = 'angebot' and nullif(trim(a.vergabestelle), '') is not null
         and not exists (select 1 from public.kontaktsperren x where x.ausschreibung_id = p_id and x.aufgehoben_am is null) then
        insert into public.kontaktsperren (art, wert, grund, ausschreibung_id)
        values ('name', trim(a.vergabestelle), 'Vergabestelle bis zum Zuschlag (' || a.nummer || ')', p_id);
      end if;
    else
      raise exception using errcode = 'P0001', message = 'ausschreibung.unbekannt';
  end case;
  perform intern.as_vermerk(p_id, concat_ws(' · ', 'Entscheid: ' || p_entscheid, v_grund, d::text, p_angaben ->> 'form',
    case when v_betrag is not null then 'CHF ' || replace(to_char(v_betrag / 100.0, 'FM999,999,999,990.00'), ',', '''') end),
    jsonb_build_object('entscheid', p_entscheid, 'projekt_id', v_projekt));
  return v_status;
end
$function$;


-- Jede angeschriebene Person bekommt einen Kontakt (auch wenn sie am Lead des Dossiers hängt).
create or replace function intern.as_kontakt_sichern(p_dossier_kontakt uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.ausschreibung_kontakte;
  a public.ausschreibungen;
  v_kontakt uuid;
begin
  select * into k from public.ausschreibung_kontakte where id = p_dossier_kontakt;
  if k.kontakt_id is not null then return k.kontakt_id; end if;
  select * into a from public.ausschreibungen where id = k.ausschreibung_id;
  insert into public.kontakte (art, kontaktart, vorname, nachname, firma, email, telefon, sprache, notiz)
  values (case when k.art = 'privat' then 'person' else 'firma' end,
    case when k.art = 'privat' then 'privat' else 'firma' end,
    null, case when k.art = 'privat' then k.name end, case when k.art = 'privat' then k.firma else coalesce(k.firma, k.name) end,
    k.email, k.telefon, k.sprache, 'Aus Ausschreibung ' || a.nummer || ', Quelle: ' || k.quelle_link)
  returning id into v_kontakt;
  update public.ausschreibung_kontakte set kontakt_id = v_kontakt where id = k.id;
  return v_kontakt;
end
$$;

-- Chris 01.01.2027: ein Lead je Dossier, bei Andy.
CREATE OR REPLACE FUNCTION intern.as_lead(s anschreiben)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  k public.ausschreibung_kontakte;
  a public.ausschreibungen;
  v_kontakt uuid;
  v_lead uuid;
begin
  select * into k from public.ausschreibung_kontakte where id = s.dossier_kontakt_id;
  select * into a from public.ausschreibungen where id = s.ausschreibung_id;
  v_kontakt := intern.as_kontakt_sichern(k.id);
  v_lead := public.lead_anlegen(jsonb_build_object(
    'kontakt_id', v_kontakt,
    'objekt', jsonb_build_object('plz', coalesce(a.plz, k.plz), 'ort', coalesce(a.gemeinde, k.ort)),
    'lead', jsonb_build_object('quelle', 'ausschreibung', 'standort_id', a.standort_id,
      -- Chris 01.01.2027: der Lead aus einem Anschreiben liegt bei Andy (wer bewilligt), nicht nach Verkaufsregel.
      'tour_person_id', coalesce((intern.as_personen('bewilligen'))[1], a.verantwortlich_id),
      'notiz_intern', a.nummer || ': ' || a.titel || coalesce(E'\n' || a.quell_url, ''))));
  update public.verkaufschancen
     set stufe = 'angeschrieben',
         wiedervorlage_am = intern.arbeitstage_plus(current_date, coalesce((intern.as_cfg() ->> 'nachfassen_arbeitstage')::int, 5)),
         wiedervorlage_grund = 'Nachfassen ' || a.nummer
   where id = v_lead;
  -- Lead im Papierkorb zählt nicht mehr: der neue wird der Lead des Dossiers.
  update public.ausschreibungen x set verkaufschance_id = v_lead
   where x.id = a.id and (x.verkaufschance_id is null or not exists (select 1 from public.verkaufschancen v
                          where v.id = x.verkaufschance_id and v.geloescht_am is null));
  return v_lead;
end
$function$;

CREATE OR REPLACE FUNCTION public.anschreiben_senden(p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.anschreiben;
  k public.ausschreibung_kontakte;
  v_lead uuid;
  v_ausgang uuid;
  v_aufgabe uuid;
  n int := 0;
begin
  if not intern.as_darf('senden') then raise exception using errcode = '42501', message = 'ausschreibung.kein_recht'; end if;
  for s in select * from public.anschreiben where id = any (p_ids) and status = 'bewilligt' and geloescht_am is null
            order by bewilligt_am for update loop
    select * into k from public.ausschreibung_kontakte where id = s.dossier_kontakt_id;
    if intern.gesperrt(k.email, coalesce(k.firma, k.name)) is not null then
      raise exception using errcode = 'P0001', message = 'ausschreibung.gesperrt';
    end if;
    -- Ein Lead je Dossier (Chris 01.01.2027): weitere Angeschriebene desselben Bauprojekts hängen am selben Lead.
    v_lead := coalesce((select x.verkaufschance_id from public.ausschreibungen x
                         join public.verkaufschancen v on v.id = x.verkaufschance_id and v.geloescht_am is null
                        where x.id = s.ausschreibung_id),
                       (select y.verkaufschance_id from public.anschreiben y
                         join public.verkaufschancen v on v.id = y.verkaufschance_id and v.geloescht_am is null
                         where y.dossier_kontakt_id = s.dossier_kontakt_id limit 1),
                       intern.as_lead(s));
    perform intern.as_kontakt_sichern(k.id);
    -- Hatte eine andere Person des Dossiers abgesagt, ist der gemeinsame Lead mit diesem Anschreiben wieder offen.
    update public.verkaufschancen
       set stufe = 'angeschrieben', verlustgrund = null, wiedervorlage_grund = 'Nachfassen ' || (select nummer from public.ausschreibungen where id = s.ausschreibung_id),
           wiedervorlage_am = intern.arbeitstage_plus(current_date, coalesce((intern.as_cfg() ->> 'nachfassen_arbeitstage')::int, 5))
     where id = v_lead and stufe = 'kein_interesse';
    v_ausgang := null;
    v_aufgabe := null;
    if s.kanal = 'mail' then
      v_ausgang := public.ausgang_anlegen(jsonb_build_object(
        'kanal', 'mail', 'art', 'ausschreibung', 'an', s.an, 'betreff', s.betreff, 'text', public.anschreiben_volltext(s.id),
        'sprache', s.sprache, 'kontakt_id', (select kontakt_id from public.ausschreibung_kontakte where id = k.id),
        'verkaufschance_id', v_lead, 'bezug_tabelle', 'anschreiben', 'bezug_id', s.id,
        'schluessel', 'anschreiben:' || s.id, 'freigeben', true));
    elsif s.kanal = 'anruf' then
      v_aufgabe := intern.aufgabe_einmal(intern.meine_person_id(), 'Anrufen: ' || coalesce(k.firma, k.name)
        || ' ' || coalesce(k.telefon, '') || ' (' || (select nummer from public.ausschreibungen where id = s.ausschreibung_id) || ')',
        current_date, 'anschreiben', s.id, s.text);
    end if;
    update public.anschreiben set status = 'versendet', versendet_von = intern.meine_person_id(), versendet_am = now(),
           verkaufschance_id = v_lead, ausgang_id = v_ausgang, aufgabe_id = v_aufgabe
     where id = s.id;
    update public.ausschreibungen set status = case when s.art = 'nachfassen' then 'nachfassen' else 'versendet' end
     where id = s.ausschreibung_id and status in ('bewilligt', 'entwurf', 'nachfassen', 'kein_interesse');
    perform intern.as_vermerk(s.ausschreibung_id,
      case s.kanal when 'mail' then 'Mail gesendet an ' when 'brief' then 'Brief gedruckt für ' else 'Anruf geplant: ' end
      || coalesce(k.firma, k.name) || case when s.art = 'nachfassen' then ' (Nachfassen)' else '' end,
      jsonb_build_object('anschreiben_id', s.id, 'verkaufschance_id', v_lead));
    perform intern.vermerke((select kontakt_id from public.ausschreibung_kontakte where id = k.id), v_lead, null,
      'Angeschrieben (' || s.kanal || '): ' || s.betreff, jsonb_build_object('anschreiben_id', s.id));
    n := n + 1;
  end loop;
  return n;
end
$function$;

-- Chris 01.01.2027: Baugesuche von Firmen laufen nur über Grossprojekte. Nimmt Grossprojekte die Meldung auf
-- (Firma, nicht ausgeschlossen), gibt es hier kein Anschreiben und keinen zweiten Weg zur selben Firma.
create or replace function public.ausschreibung_einlesen(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb := intern.as_speichern(p);
  g uuid;
  v_id uuid := case when r ->> 'aktion' = 'neu' then (r ->> 'id')::uuid end;
begin
  begin
    g := intern.gp_aus_meldung(p, v_id);
  exception when others then
    raise warning 'grossprojekt: %', sqlerrm;
  end;
  if v_id is not null and g is not null and coalesce(p ->> 'art', '') = 'baugesuch'
     and exists (select 1 from public.grossprojekte x where x.id = g and x.ausschluss is null and x.geloescht_am is null
                   and coalesce(x.bauherr_art, 'unbekannt') not in ('privat', 'landwirtschaft', 'gemeinde', 'kanton', 'kirche')) then
    update public.anschreiben set status = 'abgelehnt', abgelehnt_grund = 'Läuft über Grossprojekte'
     where ausschreibung_id = v_id and status in ('entwurf', 'bewilligt');
    update public.ausschreibungen set status = 'verworfen', grund = 'Firma: läuft über Grossprojekte'
     where id = v_id and status not in ('verworfen', 'archiviert');
    update public.aufgaben set erledigt_am = now()
     where bezug_tabelle = 'ausschreibungen' and bezug_id = v_id and titel like 'Kontakt suchen:%' and erledigt_am is null;
    perform intern.as_vermerk(v_id, 'Läuft über Grossprojekte', jsonb_build_object('grossprojekt_id', g));
  end if;
  return r || case when g is not null then jsonb_build_object('grossprojekt', g) else '{}' end;
end
$$;

-- Ein Lead je Dossier: Antworten mehrerer Personen zusammen auswerten.
CREATE OR REPLACE FUNCTION intern.as_antwort(p_id uuid, p_art text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.anschreiben;
  k public.ausschreibung_kontakte;
  offen boolean;
begin
  if p_art not in ('interesse', 'kein_interesse', 'keine_werbung') then
    raise exception using errcode = 'P0001', message = 'ausschreibung.unbekannt';
  end if;
  update public.anschreiben set antwort_am = coalesce(antwort_am, now()), antwort_art = p_art
   where id = p_id and status = 'versendet' returning * into s;
  if not found then raise exception using errcode = 'P0001', message = 'ausschreibung.nicht_aenderbar'; end if;
  select * into k from public.ausschreibung_kontakte where id = s.dossier_kontakt_id;
  -- Ein Lead je Dossier: eine Absage schliesst ihn nur, wenn keine andere angeschriebene Person mehr offen ist oder Interesse hat.
  offen := exists (select 1 from public.anschreiben y where y.ausschreibung_id = s.ausschreibung_id and y.id <> s.id
                     and y.dossier_kontakt_id <> s.dossier_kontakt_id and y.status = 'versendet' and y.geloescht_am is null
                     and (y.antwort_am is null or y.antwort_art = 'interesse'));
  update public.ausschreibungen set status = case when p_art = 'interesse' then 'lead' else 'kein_interesse' end
   where id = s.ausschreibung_id and (p_art = 'interesse' or not offen);
  if p_art = 'interesse' then
    -- Der Lead gehört zur Person, die Interesse hat (nicht zu einer, die abgesagt hat).
    update public.verkaufschancen set stufe = 'neu', verlustgrund = null, wiedervorlage_am = null, wiedervorlage_grund = null,
           kontakt_id = coalesce(k.kontakt_id, kontakt_id)
     where id = s.verkaufschance_id and stufe in ('angeschrieben', 'kein_interesse');
  elsif not offen then
    update public.verkaufschancen set stufe = 'kein_interesse',
           verlustgrund = case when p_art = 'keine_werbung' then 'Keine Werbung erwünscht' else 'Kein Interesse (Ausschreibung)' end,
           wiedervorlage_am = null
     where id = s.verkaufschance_id and stufe in ('angeschrieben', 'neu', 'offen', 'warten');
  end if;
  if p_art = 'keine_werbung' then
    if k.email is not null and intern.gesperrt(k.email, null) is null then
      insert into public.kontaktsperren (art, wert, grund) values ('email', lower(k.email), 'Keine Werbung erwünscht');
    elsif k.email is null and intern.gesperrt(null, coalesce(k.firma, k.name)) is null then
      insert into public.kontaktsperren (art, wert, grund) values ('name', coalesce(k.firma, k.name), 'Keine Werbung erwünscht');
    end if;
    update public.kontakte set werbesperre = true where id = k.kontakt_id;
  end if;
  -- Ein offener Nachfass-Entwurf ist nach einer Antwort überflüssig.
  update public.anschreiben set status = 'abgelehnt', abgelehnt_grund = 'Antwort erhalten'
   where dossier_kontakt_id = k.id and art = 'nachfassen' and status in ('entwurf', 'bewilligt');
  perform intern.as_vermerk(s.ausschreibung_id, 'Antwort: ' || case p_art when 'interesse' then 'Interesse, Lead an den Verkauf'
    when 'kein_interesse' then 'kein Interesse' else 'keine Werbung (gesperrt)' end);
end
$function$;

-- Neuer Nachweis erledigt «Nachweis erneuern» und «Nachweis fehlt».
CREATE OR REPLACE FUNCTION public.firmen_nachweis_speichern(p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v uuid;
  art text := intern.pflicht(nullif(p ->> 'art', ''), 'ausschreibung.art_fehlt');
  aus date := coalesce(nullif(p ->> 'ausgestellt_am', '')::date, current_date);
  monate int;
  f public.firmen;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'ausschreibung.kein_recht'; end if;
  select * into f from public.firmen where id = (p ->> 'firma_id')::uuid and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'ausschreibung.unbekannt'; end if;
  select (x ->> 'monate')::int into monate from jsonb_array_elements(coalesce(intern.as_cfg() -> 'nachweise', '[]')) x
   where x ->> 'art' = art;
  if monate is null then raise exception using errcode = 'P0001', message = 'ausschreibung.art_fehlt'; end if;
  insert into public.firmen_nachweise (firma_id, art, ausgestellt_am, gueltig_bis, datei_pfad, notiz)
  values (f.id, art, aus, coalesce(nullif(p ->> 'gueltig_bis', '')::date, (aus + make_interval(months => monate))::date),
          nullif(p ->> 'datei_pfad', ''), nullif(trim(p ->> 'notiz'), ''))
  returning id into v;
  update public.aufgaben set erledigt_am = now()
   where bezug_id = f.id and bezug_tabelle = 'firmen' and erledigt_am is null and geloescht_am is null
     and (titel like 'Nachweis erneuern: ' || coalesce((select x ->> 'de' from jsonb_array_elements(intern.as_cfg() -> 'nachweise') x
                                                        where x ->> 'art' = art), art) || ' (%'
          or titel like 'Nachweis fehlt: ' || coalesce((select x ->> 'de' from jsonb_array_elements(intern.as_cfg() -> 'nachweise') x
                                                        where x ->> 'art' = art), art) || ' (%');
  return v;
end
$function$;

-- Zuschlag/Absage und verantwortliche Person nur durch Bewilligende oder die verantwortliche Person (auch bei direktem
-- Schreiben); Monitor und Zeitplan ohne Login dürfen weiter.
create or replace function intern.as_rechte_pruefen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ich uuid := intern.meine_person_id();
begin
  if ich is null or intern.as_darf('bewilligen') then return new; end if;
  if new.status in ('zuschlag', 'absage') and new.status is distinct from old.status
     and old.verantwortlich_id is distinct from ich then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;
  if new.verantwortlich_id is distinct from old.verantwortlich_id
     and (old.verantwortlich_id is null or old.verantwortlich_id is distinct from ich) then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;
  return new;
end
$$;
drop trigger if exists rechte_pruefen on public.ausschreibungen;
create trigger rechte_pruefen before update of status, verantwortlich_id on public.ausschreibungen
  for each row execute function intern.as_rechte_pruefen();

-- Neue verantwortliche Person: Fristen (Kalender und Erinnerungen) ziehen mit.
create or replace function intern.as_fristen_nachziehen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.verantwortlich_id is distinct from old.verantwortlich_id and new.status in ('teilnahme', 'kalkulation') then
    perform intern.as_fristen(new);
  end if;
  return new;
end
$$;
drop trigger if exists fristen_nachziehen on public.ausschreibungen;
create trigger fristen_nachziehen after update of verantwortlich_id on public.ausschreibungen
  for each row execute function intern.as_fristen_nachziehen();

-- Nimmt Grossprojekte eine umgeleitete Firmen-Meldung später nicht (z. B. Dach zu klein), kommt das Dossier zurück.
create or replace function intern.as_gp_zurueck()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.ausschreibungen;
begin
  select * into a from public.ausschreibungen
   where id = new.ausschreibung_id and status = 'verworfen' and grund = 'Firma: läuft über Grossprojekte' and geloescht_am is null;
  if found then
    update public.ausschreibungen set status = 'kontakt_fehlt', grund = null where id = a.id;
    perform intern.as_vermerk(a.id, 'Grossprojekte nimmt es nicht (' || coalesce(new.ausschluss, 'gelöscht') || '): zurück in die Akquise');
    perform intern.akquise_vorbereiten(a.id);
  end if;
  return new;
end
$$;
drop trigger if exists as_zurueck on public.grossprojekte;
-- Ohne Spaltenliste: «ausschluss» setzt der Trigger «vorbereiten», nie das UPDATE selbst.
create trigger as_zurueck after update on public.grossprojekte
  for each row when (new.ausschreibung_id is not null and ((old.ausschluss is null and new.ausschluss is not null)
                     or (old.geloescht_am is null and new.geloescht_am is not null)))
  execute function intern.as_gp_zurueck();

-- Bestehende Dossiers: nach «nicht teilnehmen» oder «verwerfen» ist die Vergabestelle frei.
update public.kontaktsperren k set aufgehoben_am = now()
  from public.ausschreibungen a
 where a.id = k.ausschreibung_id and k.aufgehoben_am is null and a.status in ('nicht_teilnehmen', 'verworfen');

select intern.mandatslogik_einrichten();
