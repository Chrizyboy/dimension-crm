-- Zeiterfassung: Start je Person, Berufsschule, Bauplanung im Plan (Chris 2.12.2026).
-- 1. personal_akten.zeit_ab: ab wann Soll und Saldo einer Person zählen (z. B. 1.1.2027 für alle, die bisher nichts
--    erfasst haben). Gilt zusätzlich zu einstellungen.zeiterfassung.aktiv_seit und Eintritt; das Ferienkonto bleibt
--    anteilig ab Eintritt. Nur Recht «personal» ändert es (wie die übrige Anstellung).
-- 2. Abwesenheits-Art «schule» (Berufsschule): zählt als gearbeitet, ohne Antrag, nicht vom Ferienkonto.
-- 3. Plan: auch vorläufig geplante Einsätze der Bauplanung (art «geplant») zeigen, als «vorläufig» markiert, und
--    Arbeitstage vor dem Start der Zeiterfassung trotzdem als planbar führen.

alter table public.personal_akten add column if not exists zeit_ab date;
comment on column public.personal_akten.zeit_ab is
  'Start der Zeiterfassung für diese Person (Soll/Saldo ab diesem Tag). Leer = einstellungen.zeiterfassung.aktiv_seit.';

insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge, farbe, eigenschaften) values
  ('abwesenheit', 'schule', 'Berufsschule', 'École professionnelle', 45, 'neutral',
   '{"bewilligung": false, "soll": true, "ferien": false}')
on conflict (liste, schluessel) do update set eigenschaften = excluded.eigenschaften;

create or replace function intern.personal_akte_selbst() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- personal_gespraech_speichern setzt das nächste Gespräch auch für Vorgesetzte (Flag nur für diese Transaktion).
  if intern.hat_recht('personal') or coalesce(auth.role(), '') = 'service_role' or auth.uid() is null
     or current_setting('intern.personal_funktion', true) = 'ja' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.notiz := null; new.eintritt := null; new.austritt := null; new.pensum := null;
    new.vorgesetzt_id := null; new.funktion := null; new.vertragsart := null; new.befristet_bis := null;
    new.probezeit_bis := null; new.kuendigungsfrist_monate := null; new.wochenstunden := null;
    new.ferientage := null; new.vertrag_unterschrieben_am := null; new.austrittsgrund := null;
    new.naechstes_gespraech := null; new.zeit_ab := null;
  else
    new.notiz := old.notiz; new.eintritt := old.eintritt; new.austritt := old.austritt; new.pensum := old.pensum;
    new.vorgesetzt_id := old.vorgesetzt_id; new.funktion := old.funktion; new.vertragsart := old.vertragsart;
    new.befristet_bis := old.befristet_bis; new.probezeit_bis := old.probezeit_bis;
    new.kuendigungsfrist_monate := old.kuendigungsfrist_monate; new.wochenstunden := old.wochenstunden;
    new.ferientage := old.ferientage; new.vertrag_unterschrieben_am := old.vertrag_unterschrieben_am;
    new.austrittsgrund := old.austrittsgrund; new.naechstes_gespraech := old.naechstes_gespraech;
    new.zeit_ab := old.zeit_ab;
    new.geloescht_am := old.geloescht_am;
  end if;
  return new;
end
$$;


create or replace function intern.zeit_tage(p_person uuid, p_von date, p_bis date)
returns table (tag date, soll_h numeric, ist_h numeric, feiertag text, art text, gutschrift_h numeric, ferientag numeric)
language sql stable security definer set search_path = '' as $$
  with pe as (
    select pr.id, s.kuerzel as standort, a.eintritt, a.austritt,
           coalesce(a.wochenstunden,
                    coalesce((intern.zeit_cfg() ->> 'wochenstunden')::numeric, 42.5) * coalesce(a.pensum, 100) / 100.0) as woche_h,
           greatest(coalesce((intern.zeit_cfg() ->> 'aktiv_seit')::date, '2026-01-01'), coalesce(a.eintritt, '2000-01-01'),
                    coalesce(a.zeit_ab, '2000-01-01')) as ab
      from public.personen pr
      left join public.standorte s on s.id = pr.standort_id
      left join public.personal_akten a on a.person_id = pr.id and a.geloescht_am is null
     where pr.id = p_person
  ), tage as (
    select d::date as tag from generate_series(p_von, p_bis, interval '1 day') d
  ), fei as materialized (
    -- Feiertage einmal für den ganzen Zeitraum statt für jeden Tag einzeln (Tempo: ein Jahr = 365 Aufrufe).
    select distinct on (x.tag) x.tag, x.name_de
      from pe, intern.feiertage(pe.standort, p_von, p_bis) x
     order by x.tag
  ), ist as (
    select (z.start at time zone 'Europe/Zurich')::date as tag,
           sum(extract(epoch from (coalesce(z.stopp, least(now(), z.start + interval '14 hours')) - z.start)) / 3600.0
               - z.pause_min / 60.0) as h
      from public.zeiten z
     where z.person_id = p_person and z.geloescht_am is null
       and z.start >= p_von::timestamp at time zone 'Europe/Zurich'
       and z.start < (p_bis + 1)::timestamp at time zone 'Europe/Zurich'
     group by 1
  )
  select t.tag,
         round(case when soll_tag then pe.woche_h / 5 else 0 end, 4),
         round(coalesce(ist.h, 0)::numeric, 4),
         f.name_de,
         ab.art,
         round(case when soll_tag and ab.art is not null and intern.abwesenheit_eigenschaft(ab.art, 'soll')
                    then pe.woche_h / 5 * case when ab.halbtag then 0.5 else 1 end else 0 end, 4),
         -- Ferientage zählen auch vor dem Start der Zeiterfassung (Ferienkonto gilt fürs ganze Jahr).
         case when arbeitstag and ab.art is not null and intern.abwesenheit_eigenschaft(ab.art, 'ferien')
              then case when ab.halbtag then 0.5 else 1 end else 0 end
    from tage t
    cross join pe
    left join fei f on f.tag = t.tag
    left join lateral (select a.art, a.halbtag from public.abwesenheiten a
                        where a.person_id = p_person and a.geloescht_am is null and a.status = 'bewilligt'
                          and t.tag between a.von and a.bis
                        order by a.halbtag, a.von limit 1) ab on true
    left join ist on ist.tag = t.tag
    cross join lateral (select extract(isodow from t.tag) < 6 and f.tag is null
                               and t.tag >= coalesce(pe.eintritt, '2000-01-01')
                               and (pe.austritt is null or t.tag <= pe.austritt) as arbeitstag) w
    cross join lateral (select w.arbeitstag and t.tag >= pe.ab as soll_tag) s
$$;


create or replace function intern.zeit_konto(p_person uuid, p_jahr int, p_montag date)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with h as (select (now() at time zone 'Europe/Zurich')::date as heute),
  jahr as (select * from intern.zeit_tage(p_person, make_date(p_jahr, 1, 1), make_date(p_jahr, 12, 31))),
  pe as (
    select a.eintritt, a.austritt,
           coalesce(a.ferientage, (intern.zeit_cfg() ->> 'ferientage')::numeric, 25) as ferien_jahr,
           coalesce(k.ferien_uebertrag, 0) as ferien_uebertrag, coalesce(k.saldo_uebertrag_min, 0) as saldo_uebertrag_min,
           greatest(coalesce((intern.zeit_cfg() ->> 'aktiv_seit')::date, '2026-01-01'), coalesce(a.eintritt, '2000-01-01'),
                    coalesce(a.zeit_ab, '2000-01-01')) as ab
      from public.personen pr
      left join public.personal_akten a on a.person_id = pr.id and a.geloescht_am is null
      left join public.zeitkonten k on k.person_id = pr.id and k.jahr = p_jahr and k.geloescht_am is null
     where pr.id = p_person
  ), anspruch as (
    -- Anteilig nach Monaten im Jahr (Eintritt/Austritt), auf halbe Tage gerundet.
    select round(pe.ferien_jahr * (
             (extract(month from least(coalesce(pe.austritt, make_date(p_jahr, 12, 31)), make_date(p_jahr, 12, 31)))
              - extract(month from greatest(coalesce(pe.eintritt, make_date(p_jahr, 1, 1)), make_date(p_jahr, 1, 1))) + 1)
             / 12.0) * 2) / 2 as tage
      from pe
  )
  select jsonb_build_object(
    'soll_h', round(sum(j.soll_h) filter (where j.tag <= h.heute), 2),
    'ist_h', round(sum(j.ist_h) filter (where j.tag <= h.heute and j.tag >= pe.ab), 2),
    'gutschrift_h', round(sum(j.gutschrift_h) filter (where j.tag <= h.heute), 2),
    'saldo_h', round(coalesce(sum(j.ist_h + j.gutschrift_h - j.soll_h) filter (where j.tag <= h.heute and j.tag >= pe.ab), 0)
                     + max(pe.saldo_uebertrag_min) / 60.0, 2),
    'saldo_uebertrag_h', round(max(pe.saldo_uebertrag_min) / 60.0, 2),
    'woche', jsonb_build_object(
      'soll_h', round(coalesce(sum(j.soll_h) filter (where j.tag between p_montag and p_montag + 6), 0), 2),
      'ist_h', round(coalesce(sum(j.ist_h) filter (where j.tag between p_montag and p_montag + 6), 0), 2),
      'gutschrift_h', round(coalesce(sum(j.gutschrift_h) filter (where j.tag between p_montag and p_montag + 6), 0), 2)),
    'ferien', jsonb_build_object(
      'anspruch', max(anspruch.tage),
      'uebertrag', max(pe.ferien_uebertrag),
      'bezogen', coalesce(sum(j.ferientag) filter (where j.tag <= h.heute), 0),
      'geplant', coalesce(sum(j.ferientag) filter (where j.tag > h.heute), 0),
      'beantragt', (select coalesce(sum(case when a.halbtag then 0.5 else 1 end), 0)
                      from public.abwesenheiten a
                      join lateral generate_series(greatest(a.von, make_date(p_jahr, 1, 1)), least(a.bis, make_date(p_jahr, 12, 31)), interval '1 day') d on true
                     where a.person_id = p_person and a.geloescht_am is null and a.status = 'beantragt'
                       and intern.abwesenheit_eigenschaft(a.art, 'ferien') and extract(isodow from d) < 6
                       and not exists (select 1 from intern.feiertage(
                         (select s.kuerzel from public.personen pp join public.standorte s on s.id = pp.standort_id where pp.id = p_person),
                         d::date, d::date))),
      'rest', max(anspruch.tage) + max(pe.ferien_uebertrag) - coalesce(sum(j.ferientag), 0))
  )
  from jahr j, h, pe, anspruch
$$;


create or replace function public.zeit_plan(p_von date, p_bis date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
begin
  if v_ich is null then raise exception using errcode = '42501', message = 'zeit.kein_recht'; end if;
  if p_bis < p_von or p_bis - p_von > 42 then raise exception using errcode = 'P0001', message = 'zeit.zeitraum'; end if;
  return jsonb_build_object(
    'ich', v_ich,
    'darf', intern.plan_darf(),
    'leitung', intern.zeit_leitung(),
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', pe.id, 'name', pe.name, 'kurzzeichen', pe.kurzzeichen,
               'standort', (select s.kuerzel from public.standorte s where s.id = pe.standort_id),
               -- Arbeitstag auch vor dem Start der Zeiterfassung (zeit_ab): planen geht schon vorher.
               'tage', (select jsonb_agg(jsonb_build_object(
                                 'tag', t.tag, 'feiertag', t.feiertag, 'frei_h', t.gutschrift_h,
                                 'soll_h', case when t.soll_h > 0 then t.soll_h
                                                when extract(isodow from t.tag) < 6 and t.feiertag is null
                                                     and t.tag >= coalesce(ak.eintritt, '2000-01-01')
                                                     and (ak.austritt is null or t.tag <= ak.austritt) then 0.01
                                                else 0 end) order by t.tag)
                          from intern.zeit_tage(pe.id, p_von, p_bis) t
                          left join public.personal_akten ak on ak.person_id = pe.id and ak.geloescht_am is null))
             order by pe.name)
        from public.personen pe
       where pe.aktiv and pe.geloescht_am is null), '[]'),
    'abwesenheiten', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', case when intern.zeit_sichtbar(a.person_id) then a.id end,
               'person_id', a.person_id,
               'art', case when intern.zeit_sichtbar(a.person_id) then a.art else 'abwesend' end,
               'von', a.von, 'bis', a.bis, 'halbtag', a.halbtag, 'status', a.status))
        from public.abwesenheiten a
       where a.geloescht_am is null and a.status <> 'abgelehnt' and a.von <= p_bis and a.bis >= p_von), '[]'),
    'eintraege', coalesce((
      select jsonb_agg(e) from (
        -- Projekte: ein Eintrag je Person und Tag des Einsatzes (nur Mo–Fr).
        select jsonb_build_object('art', 'projekt', 'person_id', x.person_id, 'tag', d::date, 'ziel', es.projekt_id,
                                  'einsatz_id', es.id, 'nummer', pr.nummer, 'kunde', intern.plan_kunde(pr.kontakt_id),
                                  'ort', o.ort, 'vorlaeufig', es.art = 'geplant') as e
          from public.einsaetze es
          join public.projekte pr on pr.id = es.projekt_id and pr.geloescht_am is null
          left join public.objekte o on o.id = pr.objekt_id
          cross join lateral unnest(es.personen) x(person_id)
          cross join lateral generate_series(greatest(es.von, p_von), least(es.bis, p_bis), interval '1 day') d
         where es.geloescht_am is null and es.von <= p_bis and es.bis >= p_von
           and extract(isodow from d) < 6
        union all
        select jsonb_build_object('art', 'service', 'person_id', x.person_id, 'tag', st.datum, 'ziel', st.id,
                                  'nummer', st.nummer, 'kunde', st.kunde, 'ort', st.ort,
                                  'zeit', to_char(st.termin_am at time zone 'Europe/Zurich', 'HH24:MI'))
          from public.service_termine st
          cross join lateral unnest(st.personen) x(person_id)
         where st.datum between p_von and p_bis
        union all
        select jsonb_build_object('art', 'posten', 'person_id', ap.person_id, 'tag', ap.tag, 'ziel', ap.posten,
                                  'id', ap.id, 'notiz', ap.notiz)
          from public.arbeitsplan ap
         where ap.geloescht_am is null and ap.tag between p_von and p_bis
      ) q), '[]'),
    'posten', coalesce(intern.baustelle_cfg() -> 'interne_posten', '[]')
  );
end
$$;

revoke execute on function public.zeit_plan(date, date) from public, anon;
grant execute on function public.zeit_plan(date, date) to authenticated;
