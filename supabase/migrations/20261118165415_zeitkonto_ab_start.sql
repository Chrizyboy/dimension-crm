-- Zeitkonto erst ab Start der Zeiterfassung (Chris 2.12.2026, Andys Zeiten nachtragen).
-- Das Soll zählt erst ab einstellungen.zeiterfassung.aktiv_seit (bzw. Eintritt), das Ist bisher aber das ganze Jahr.
-- Wer frühere Zeiten nachträgt (z. B. Andys Excel-Liste ab Juni), hätte sonst jede Stunde vor dem Start als
-- Überstunde. Jetzt zählen Ist und Saldo ab demselben Tag wie das Soll; frühere Zeiten bleiben in Woche und Kalender
-- sichtbar, ihr Saldo gehört in den Übertrag (Reiter Team).

create or replace function intern.zeit_konto(p_person uuid, p_jahr int, p_montag date)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with h as (select (now() at time zone 'Europe/Zurich')::date as heute),
  jahr as (select * from intern.zeit_tage(p_person, make_date(p_jahr, 1, 1), make_date(p_jahr, 12, 31))),
  pe as (
    select a.eintritt, a.austritt,
           coalesce(a.ferientage, (intern.zeit_cfg() ->> 'ferientage')::numeric, 25) as ferien_jahr,
           coalesce(k.ferien_uebertrag, 0) as ferien_uebertrag, coalesce(k.saldo_uebertrag_min, 0) as saldo_uebertrag_min,
           greatest(coalesce((intern.zeit_cfg() ->> 'aktiv_seit')::date, '2026-01-01'), coalesce(a.eintritt, '2000-01-01')) as ab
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
