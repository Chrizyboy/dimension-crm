-- Richtofferte: «Termin vor Ort ab» aus den Kalendern (Chris 28.12.2026: «mit dem Kalender von mir und Loris
-- vergleichen»). Gleiche Regeln wie der Termin-Link (Raster, Puffer, Vorlauf, Arbeitszeiten, Feiertage, Abwesenheit,
-- Outlook-Einträge, gebuchte Besichtigungen) über intern.termin_freie_zeiten. Wer verglichen wird, steht als Kürzel in
-- einstellungen.richtofferte.termin_personen (Standard Chris und Loris).

-- Belegt ist eine Person über BEIDE Mandate: Outlook-Termine landen beim Abholen im Standard-Mandat, und wer
-- in Halora vor Ort ist, kann nicht gleichzeitig bei Dimension sein. Darum liest intern.termin_belegt ohne
-- Mandats-Regel (Ausnahme in intern.mandatslogik_ausnahme) und gibt nur ja/nein zurück, nie Inhalte.

/** Hat die Person zwischen p_von und p_bis einen Outlook-Termin (nicht «frei») oder eine gebuchte Besichtigung? */
create or replace function intern.termin_belegt(p_person uuid, p_von timestamptz, p_bis timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kalender_eintraege k
                  where k.person_id = p_person and k.geloescht_am is null and k.anzeige_als <> 'free'
                    and k.beginn < p_bis and k.ende > p_von)
      or exists (select 1 from public.verkaufschancen v
                  where v.tour_person_id = p_person and v.geloescht_am is null and v.termin_am is not null
                    and v.stufe = 'termin_vereinbart'
                    and v.termin_am < p_bis and v.termin_am + make_interval(mins => coalesce(v.termin_dauer_min, 60)) > p_von)
$$;
revoke execute on function intern.termin_belegt(uuid, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function intern.mandatslogik_ausnahme(p_oid oid)
returns boolean
language sql
stable
as $$
  select p.proname in ('mandant', 'mandant_setzen', 'meine_mandate', 'mandant_wechseln', 'kunde_mandant_setzen',
                       'mandat_verschieben', 'firma_fuer_beleg', 'marke_im_text',
                       'ausgang_telefon_im_mandat', 'naechste_rechnungsnummer', 'termin_belegt')
      or pg_get_functiondef(p.oid) ~* '(vault\.|\mnet\.|\mcron\.|storage\.|auth\.users|auth\.identities|auth\.sessions|supabase_migrations|(alter|create|drop)\s+(table|policy|trigger|index|function|role))'
    from pg_proc p where p.oid = p_oid
$$;

-- Freie Zeiten wie bisher (Termin-Link), nur «belegt» jetzt über beide Mandate.
create or replace function intern.termin_freie_zeiten(p_person uuid, p_cfg jsonb) returns setof timestamptz
language sql stable security definer set search_path = '' as $$
  with c as (
    select coalesce((p_cfg ->> 'dauer_min')::int, 90) as dauer, coalesce((p_cfg ->> 'raster_min')::int, 30) as raster,
           coalesce((p_cfg ->> 'puffer_min')::int, 30) as puffer, coalesce((p_cfg ->> 'tage')::int, 14) as tage,
           now() + make_interval(hours => coalesce((p_cfg ->> 'vorlauf_stunden')::int, 20)) as ab,
           coalesce((p_cfg ->> 'max_zeiten')::int, 40) as max_zeiten
  ), feiertage as (
    select x::date as tag from public.einstellungen e, jsonb_array_elements_text(
      coalesce(e.wert -> 'feiertage', '[]')) x where e.schluessel in ('verkauf', 'posteingang')
  ), tage as (
    select d::date as tag, extract(isodow from d)::text as wt
      from c, generate_series((now() at time zone 'Europe/Zurich')::date, (now() at time zone 'Europe/Zurich')::date + c.tage, '1 day') d
  ), fenster as (
    select t.tag, (t.tag + (p_cfg -> 'zeiten' -> t.wt ->> 0)::time) at time zone 'Europe/Zurich' as von,
           (t.tag + (p_cfg -> 'zeiten' -> t.wt ->> 1)::time) at time zone 'Europe/Zurich' as bis
      from tage t
     where p_cfg -> 'zeiten' ? t.wt and t.tag not in (select tag from feiertage)
       and not exists (select 1 from public.abwesenheiten a where a.person_id = p_person and a.geloescht_am is null
                         and t.tag between a.von and a.bis)
  ), zeiten as (
    select z as beginn, z + make_interval(mins => c.dauer) as ende, c.puffer, c.ab
      from fenster f, c, generate_series(f.von, f.bis - make_interval(mins => c.dauer), make_interval(mins => c.raster)) z
  )
  select z.beginn from zeiten z
   where z.beginn >= z.ab
     and not intern.termin_belegt(p_person, z.beginn - make_interval(mins => z.puffer), z.ende + make_interval(mins => z.puffer))
   order by z.beginn
   limit (select max_zeiten from c)
$$;

/**
 * Erster freier Besichtigungstermin der Personen aus einstellungen.richtofferte.termin_personen.
 * Gibt Beginn und Name zurück, oder null, wenn in den nächsten Tagen nichts frei ist.
 */
create or replace function public.richtofferte_termin_ab() returns jsonb
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select coalesce((select wert -> 'termin_link' from public.einstellungen where schluessel = 'verkauf'), '{}') as link,
           coalesce((select wert -> 'termin_personen' from public.einstellungen where schluessel = 'richtofferte'),
                    '["chris", "loris"]') as personen
  ), frei as (
    select z as beginn, p.name
      from cfg, public.personen p, intern.termin_freie_zeiten(p.id, cfg.link) z
     where p.geloescht_am is null
       and p.kuerzel in (select jsonb_array_elements_text(cfg.personen))
  )
  select case when auth.uid() is null then null
              else (select jsonb_build_object('beginn', f.beginn, 'name', f.name) from frei f order by f.beginn limit 1)
         end
$$;
revoke execute on function public.richtofferte_termin_ab() from public, anon;
grant execute on function public.richtofferte_termin_ab() to authenticated;

select intern.mandatslogik_einrichten();
