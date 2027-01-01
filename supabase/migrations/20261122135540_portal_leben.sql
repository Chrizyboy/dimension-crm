-- Kundenportal «mit Leben» (Chris, 1.1.2027: «wirkt so leer wie Spital», «auch das Bild vom Berater», «wie im
-- Herstellerportal»), dazu der Zugang ohne Einladungs-Mail für die Offert-Mails (Absprache mit dem Bereich Offerten).
--
--  1. Foto der Ansprechperson: `personen.portrait` (kleines Bild als Daten-Adresse, JPEG oder PNG: Outlook zeigt
--     WebP in Mails oft nicht). Setzen kann es nur die Person
--     selbst (`portrait_setzen`, Trigger `portrait_nur_selbst`); entfernen darf es auch die Administration.
--  2. Live-Werte der Anlage: `intern.anlagen_live` hält je Anlage den letzten Stand vom Hersteller (Leistung Dach,
--     Haus, Speicher, Netz). Geschrieben nur vom Server (`anlage_live_setzen`, service_role), gelesen nur über die
--     Portal-Sicht. Ohne Anbindung steht nichts drin, dann zeigt das Portal auch nichts: nie erfundene Zahlen.
--  3. Die Portal-Sicht liefert neu `live` (je Anlage) und `portraits` (Name → Bild) mit.
--  4. `portal_zugang_anlegen`: Zugang und Rollen wie bei der Einladung, aber ohne Mail. `portal_einladen` ruft es auf,
--     damit beide dieselben Prüfungen haben.

-- ---------- 1. Foto der Ansprechperson ----------
alter table public.personen add column if not exists portrait text;
alter table public.personen drop constraint if exists personen_portrait_form;
alter table public.personen add constraint personen_portrait_form check (
  portrait is null
  or (length(portrait) <= 120000 and portrait ~ '^data:image/(jpeg|png);base64,[A-Za-z0-9+/]+=*$'));
comment on column public.personen.portrait is
  'Eigenes Foto (quadratisch, klein, als Daten-Adresse) für Kundenportal und Kundenmails. Setzt nur die Person selbst über portrait_setzen.';

/** Ein Foto hinterlegt nur die Person selbst. Entfernen dürfen es auch andere mit dem Recht, Personen zu ändern. */
create or replace function intern.portrait_nur_selbst() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
begin
  -- Server-Abläufe ohne angemeldete Person (Sicherung, Import) bleiben unberührt.
  if ich is null or new.portrait is null then return new; end if;
  if tg_op = 'UPDATE' and new.portrait is not distinct from old.portrait then return new; end if;
  if new.id is distinct from ich then
    raise exception using errcode = '42501', message = 'portrait.nur_selbst';
  end if;
  return new;
end
$$;
drop trigger if exists portrait_nur_selbst on public.personen;
create trigger portrait_nur_selbst before insert or update of portrait on public.personen
  for each row execute function intern.portrait_nur_selbst();

/** Eigenes Foto hinterlegen (Daten-Adresse, höchstens rund 90 KB) oder mit null entfernen. */
create or replace function public.portrait_setzen(p_bild text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
begin
  if ich is null then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if p_bild is not null
     and (length(p_bild) > 120000 or p_bild !~ '^data:image/(jpeg|png);base64,[A-Za-z0-9+/]+=*$') then
    raise exception using errcode = 'P0001', message = 'portrait.form';
  end if;
  update public.personen set portrait = p_bild where id = ich;
  return p_bild is not null;
end
$$;
revoke execute on function public.portrait_setzen(text) from public, anon;
grant execute on function public.portrait_setzen(text) to authenticated;

-- ---------- 2. Live-Werte der Anlage ----------
-- Kein Fachdatensatz, sondern ein Zwischenstand, den der Server alle paar Minuten überschreibt: darum im Schema
-- intern, ohne Papierkorb und ohne Protokoll (das Protokoll liefe sonst über).
create table if not exists intern.anlagen_live (
  anlage_id uuid primary key references public.anlagen (id) on delete cascade,
  stand_am timestamptz not null,
  -- Woher die Werte kommen, so wie es der Kunde liest («Huawei FusionSolar»).
  quelle text not null,
  pv_w integer,
  haus_w integer,
  -- positiv: der Speicher lädt, negativ: er gibt ab
  speicher_w integer,
  -- positiv: Einspeisung ins Netz, negativ: Bezug
  netz_w integer,
  speicher_prozent numeric(5, 1) check (speicher_prozent between 0 and 100),
  heute_wh bigint check (heute_wh >= 0),
  geholt_am timestamptz not null default now()
);
revoke all on intern.anlagen_live from public, anon, authenticated;

/**
 * Der Server legt den letzten Stand einer Anlage ab. Werte, die der Hersteller nicht liefert, fehlen einfach.
 * Unmögliches (über 5 MW, Zeitpunkt in der Zukunft) wird abgelehnt, statt es dem Kunden zu zeigen.
 */
create or replace function public.anlage_live_setzen(p_anlage uuid, p_werte jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w jsonb := coalesce(p_werte, '{}');
  am timestamptz := coalesce((w ->> 'stand_am')::timestamptz, now());
  k text;
begin
  if nullif(trim(w ->> 'quelle'), '') is null then
    raise exception using errcode = 'P0001', message = 'live.quelle_fehlt';
  end if;
  if am > now() + interval '10 minutes' then
    raise exception using errcode = 'P0001', message = 'live.zeit';
  end if;
  foreach k in array array['pv_w', 'haus_w', 'speicher_w', 'netz_w'] loop
    if w ->> k is not null and abs((w ->> k)::numeric) > 5000000 then
      raise exception using errcode = 'P0001', message = 'live.wert';
    end if;
  end loop;
  if (w ->> 'pv_w')::numeric < 0 or (w ->> 'haus_w')::numeric < 0 then
    raise exception using errcode = 'P0001', message = 'live.wert';
  end if;
  insert into intern.anlagen_live as l
    (anlage_id, stand_am, quelle, pv_w, haus_w, speicher_w, netz_w, speicher_prozent, heute_wh, geholt_am)
  values (p_anlage, am, left(trim(w ->> 'quelle'), 60),
          round((w ->> 'pv_w')::numeric)::integer, round((w ->> 'haus_w')::numeric)::integer,
          round((w ->> 'speicher_w')::numeric)::integer, round((w ->> 'netz_w')::numeric)::integer,
          round((w ->> 'speicher_prozent')::numeric, 1), round((w ->> 'heute_wh')::numeric)::bigint, now())
  on conflict (anlage_id) do update
    set stand_am = excluded.stand_am, quelle = excluded.quelle, pv_w = excluded.pv_w, haus_w = excluded.haus_w,
        speicher_w = excluded.speicher_w, netz_w = excluded.netz_w, speicher_prozent = excluded.speicher_prozent,
        heute_wh = excluded.heute_wh, geholt_am = now()
    -- Ein älterer Stand überschreibt nie einen neueren (zwei Abholungen können sich kreuzen).
    where l.stand_am <= excluded.stand_am;
end
$$;
revoke execute on function public.anlage_live_setzen(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.anlage_live_setzen(uuid, jsonb) to service_role;

/**
 * Live-Werte für das Portal: nur Anlagen der Gebäude dieses Zugangs, nur der Stand der letzten 24 Stunden.
 * Das Portal lässt die Karte nach 45 Minuten ohne neuen Wert stillstehen und sagt, von wann die Zahlen sind.
 */
create or replace function intern.portal_live_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('live', coalesce((
    select jsonb_object_agg(l.anlage_id, jsonb_strip_nulls(jsonb_build_object(
             'stand_am', l.stand_am, 'quelle', l.quelle, 'pv_w', l.pv_w, 'haus_w', l.haus_w,
             'speicher_w', l.speicher_w, 'netz_w', l.netz_w, 'speicher_prozent', l.speicher_prozent,
             'heute_wh', l.heute_wh)))
      from intern.anlagen_live l
      join public.anlagen a on a.id = l.anlage_id and a.geloescht_am is null
      join public.portal_zugaenge z on z.id = p_zugang and z.geloescht_am is null and z.mandant = a.mandant
     where a.objekt_id in (select h from intern.portal_haeuser(p_zugang) h)
       and l.stand_am > now() - interval '24 hours'), '{}'::jsonb))
$$;
revoke execute on function intern.portal_live_fuer(uuid) from public, anon, authenticated;

-- ---------- 3. Portal-Sicht: Live-Werte und Fotos ----------
/** Fotos der Personen, die in dieser Sicht mit Namen stehen (Ansprechperson, Projektleitung): Name → Bild. */
create or replace function intern.portal_portraits_fuer(p_sicht jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('portraits', coalesce((
    select jsonb_object_agg(p.name, p.portrait)
      from public.personen p
     where p.geloescht_am is null and p.aktiv and p.portrait is not null
       and p.name in (
         select p_sicht #>> '{ansprechperson,name}'
         union
         select x #>> '{zustaendig,name}'
           from jsonb_array_elements(case when jsonb_typeof(p_sicht -> 'projekte') = 'array'
                                          then p_sicht -> 'projekte' else '[]'::jsonb end) x)), '{}'::jsonb))
$$;
revoke execute on function intern.portal_portraits_fuer(jsonb) from public, anon, authenticated;

/** Die ganze Sicht des Portals. Neu mit `live` (je Anlage) und `portraits` (Name → Bild). */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select s.sicht || intern.portal_portraits_fuer(s.sicht)
    from (
      select intern.portal_sicht_mit_dokumenten(p_zugang)
             || jsonb_build_object('vorgaenge', v.liste,
                  'projekte', intern.portal_projekte_aus(p_zugang, v.liste))
             || intern.portal_anliegen_fuer(p_zugang)
             || intern.portal_zugang_fuer(p_zugang)
             || intern.portal_uploads_fuer(p_zugang)
             || intern.portal_termine_fuer(p_zugang)
             || intern.portal_wahl_fuer(p_zugang)
             || intern.portal_varianten_fuer(p_zugang)
             || intern.portal_rechnungen_fuer(p_zugang)
             || coalesce(intern.portal_anlagen_fuer(p_zugang), '{}'::jsonb)
             || intern.portal_live_fuer(p_zugang)
             || intern.portal_protokolle_fuer(p_zugang)
             || intern.portal_maengel_fuer(p_zugang)
             || jsonb_build_object(
                  'kontakt', coalesce(
                    (select intern.portal_kontakt(z.mandant, z.sprache) from public.portal_zugaenge z where z.id = p_zugang),
                    '{}'::jsonb),
                  'ansprechperson', (
                    select jsonb_build_object('name', x.name, 'email', x.email)
                      from public.portal_zugaenge z
                      join public.personen x on x.id = intern.portal_zustaendig(z.kontakt_id, null)
                     where z.id = p_zugang)) as sicht
        from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v) s
$$;

-- ---------- 4. Zugang ohne Einladungs-Mail ----------
/**
 * Legt den Zugang zum Kundenportal an (oder nimmt den bestehenden) und gibt die Rolle an den Gebäuden des Kunden,
 * ohne eine Mail vorzubereiten. Gedacht für Mails, die den Link zum Portal schon selbst tragen (Offert-Mail).
 * Dieselben Prüfungen wie bei der Einladung; wiederholbar.
 */
create or replace function public.portal_zugang_anlegen(p_kontakt uuid, p_objekt uuid default null, p_rolle text default 'eigentuemer')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  k public.kontakte;
  z public.portal_zugaenge;
  neu boolean := false;
  o uuid;
begin
  select * into k from public.kontakte where id = p_kontakt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.kontakt_unbekannt'; end if;
  if not intern.portal_an(k.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  if nullif(trim(k.email), '') is null then raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt'; end if;
  if not exists (select 1 from public.auswahlwerte where liste = 'portal_rolle' and schluessel = p_rolle and aktiv and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'portal.rolle_unbekannt';
  end if;
  if p_objekt is not null and not exists (select 1 from public.objekte where id = p_objekt and geloescht_am is null) then
    raise exception using errcode = 'P0002', message = 'portal.objekt_unbekannt';
  end if;

  select * into z from public.portal_zugaenge where kontakt_id = k.id and geloescht_am is null order by erstellt_am limit 1;
  if found and z.status = 'gesperrt' then raise exception using errcode = 'P0001', message = 'portal.gesperrt'; end if;
  if not found then
    if exists (select 1 from public.portal_zugaenge where lower(email) = lower(trim(k.email)) and geloescht_am is null) then
      raise exception using errcode = 'P0001', message = 'portal.mail_vergeben';
    end if;
    insert into public.portal_zugaenge (kontakt_id, email, telefon, sprache)
    values (k.id, lower(trim(k.email)), nullif(trim(k.telefon), ''), case when k.sprache = 'fr' then 'fr' else 'de' end)
    returning * into z;
    neu := true;
  end if;

  for o in select ob.id from public.objekte ob
            where ob.geloescht_am is null and (ob.id = p_objekt or (p_objekt is null and ob.kontakt_id = k.id))
  loop
    insert into public.portal_rollen (zugang_id, objekt_id, rolle) values (z.id, o, p_rolle)
    on conflict (zugang_id, objekt_id) where geloescht_am is null and objekt_id is not null
    do update set rolle = excluded.rolle, gueltig_bis = null;
  end loop;
  if neu then
    perform intern.portal_vermerk(z.id, 'halora', 'zugang_angelegt', jsonb_build_object('rolle', p_rolle, 'objekt_id', p_objekt));
  end if;
  return jsonb_build_object('zugang_id', z.id, 'neu', neu);
end
$$;
revoke execute on function public.portal_zugang_anlegen(uuid, uuid, text) from public, anon;
grant execute on function public.portal_zugang_anlegen(uuid, uuid, text) to authenticated;

/** Einladung ins Portal: Zugang wie oben, dazu die Einladungs-Mail im Ausgangskorb (wartet auf Freigabe). */
create or replace function public.portal_einladen(p_kontakt uuid, p_objekt uuid default null, p_rolle text default 'eigentuemer')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  k public.kontakte;
  z public.portal_zugaenge;
  ich public.personen;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  sprache text;
  absender text;
  link text;
  text_ text;
  aus uuid;
  zugang uuid;
begin
  -- Erst anlegen, dann lesen: in einer einzigen Abfrage sähe das Lesen die eben angelegte Zeile noch nicht.
  zugang := (public.portal_zugang_anlegen(p_kontakt, p_objekt, p_rolle) ->> 'zugang_id')::uuid;
  select * into z from public.portal_zugaenge where id = zugang;
  select * into k from public.kontakte where id = p_kontakt;
  sprache := case when k.sprache = 'fr' then 'fr' else 'de' end;

  select * into ich from public.personen where id = intern.meine_person_id();
  absender := coalesce(cfg -> 'absender' ->> k.mandant, 'Halora Energie');
  link := coalesce(cfg -> 'url' ->> k.mandant, '');
  if link = '' then raise exception using errcode = 'P0001', message = 'portal.url_fehlt'; end if;
  text_ := replace(replace(replace(replace(cfg -> 'einladung' -> sprache ->> 'text',
    '{name}', intern.kontaktname(k)), '{link}', link), '{person}', coalesce(ich.name, absender)), '{absender}', absender);
  aus := public.ausgang_anlegen(jsonb_build_object('kanal', 'mail', 'art', 'portal_einladung', 'an', z.email,
    'betreff', replace(cfg -> 'einladung' -> sprache ->> 'betreff', '{absender}', absender),
    'text', text_, 'sprache', sprache, 'kontakt_id', k.id,
    'bezug_tabelle', 'portal_zugaenge', 'bezug_id', z.id,
    'schluessel', 'portal_einladung:' || z.id || ':' || current_date));
  update public.portal_zugaenge
     set eingeladen_am = now(), eingeladen_von = ich.id, einladung_ausgang_id = aus
   where id = z.id;
  perform intern.portal_vermerk(z.id, 'halora', 'eingeladen', jsonb_build_object('rolle', p_rolle, 'objekt_id', p_objekt));
  perform intern.vermerke(k.id, null, null, 'Einladung ins Kundenportal vorbereitet (wartet auf Freigabe)',
    jsonb_build_object('portal', true));
  return jsonb_build_object('zugang_id', z.id, 'ausgang_id', aus);
end
$$;
revoke execute on function public.portal_einladen(uuid, uuid, text) from public, anon;
grant execute on function public.portal_einladen(uuid, uuid, text) to authenticated;

select intern.mandatslogik_einrichten();
