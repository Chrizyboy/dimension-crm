-- Korrekturen nach der unabhängigen Prüfung vom 1.1.2027 (Bericht TEAM, Zeiterfassung):
--  - Kachel «Diese Woche» rechnet die ganze Woche, auch über Neujahr (zeit_konto).
--  - Baustelle › Zeiten zeigt dasselbe Soll und denselben Jahres-Saldo wie die Zeiterfassung (zeiten_wochenblatt).
--  - Eine neue Zeit beendet die laufende genau beim neuen Start, ohne Überschneidung (zeit_starten, zeit_team).
--  - Nachtragen prüft: Pause kürzer als die Zeit, höchstens 14 Stunden, nicht in der Zukunft, nicht vor dem Start
--    der Zeiterfassung, keine Überschneidung mit einer anderen Zeit derselben Person (zeit_speichern).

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
    -- Die Woche immer ganz (Montag bis Sonntag), auch über den Jahreswechsel: sonst zeigte die Kachel in der Woche
    -- vom 28.12.2026 «0:00 / 0:00», die Tabelle darunter aber 32 Stunden Soll (Prüfung 1.1.2027, TEAM-02).
    'woche', (select jsonb_build_object(
                'soll_h', round(coalesce(sum(w.soll_h), 0), 2),
                'ist_h', round(coalesce(sum(w.ist_h), 0), 2),
                'gutschrift_h', round(coalesce(sum(w.gutschrift_h), 0), 2))
                from intern.zeit_tage(p_person, p_montag, p_montag + 6) w),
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

/**
 * Zeit starten (p: id, rapport_id, projekt_id, service_fall_id, intern, start, art). Läuft schon eine Zeit, endet
 * sie genau beim neuen Start (vorher eine Minute später, darum zählten zwei Uhren kurz doppelt, TEAM-03). Ohne Ziel
 * kein Start.
 */
create or replace function public.zeit_starten(p jsonb)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid());
  v_person uuid := intern.meine_person_id();
  v_start timestamptz := coalesce(nullif(p ->> 'start', '')::timestamptz, now());
begin
  if v_person is null then raise exception using errcode = 'P0001', message = 'baustelle.keine_person'; end if;
  if exists (select 1 from public.zeiten where id = v_id) then return v_id; end if;
  if v_start > now() + interval '10 minutes' then raise exception using errcode = 'P0001', message = 'baustelle.zeit_zukunft'; end if;
  update public.zeiten set stopp = v_start
   where person_id = v_person and stopp is null and geloescht_am is null and start < v_start;
  -- Nur wenn ein verspäteter Auftrag vom Handy vor einer schon laufenden Zeit beginnt: wie bisher kurz beenden.
  update public.zeiten set stopp = start + interval '1 minute'
   where person_id = v_person and stopp is null and geloescht_am is null and start >= v_start;
  insert into public.zeiten (id, person_id, rapport_id, projekt_id, service_fall_id, intern, start, art)
  values (v_id, v_person, nullif(p ->> 'rapport_id', '')::uuid, nullif(p ->> 'projekt_id', '')::uuid,
          nullif(p ->> 'service_fall_id', '')::uuid, nullif(p ->> 'intern', ''), v_start,
          coalesce(nullif(p ->> 'art', ''), 'arbeit'));
  return v_id;
end
$$;


create or replace function public.zeit_team(p jsonb)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
  v_team uuid[];
  v_zeit timestamptz;
  x jsonb;
  v_person uuid;
  v_id uuid;
  n int := 0;
begin
  if v_ich is null then raise exception using errcode = 'P0001', message = 'baustelle.keine_person'; end if;
  v_team := intern.team_heute(v_ich);
  if p ->> 'aktion' = 'start' then
    v_zeit := coalesce(nullif(p ->> 'start', '')::timestamptz, now());
    if v_zeit > now() + interval '10 minutes' then raise exception using errcode = 'P0001', message = 'baustelle.zeit_zukunft'; end if;
    for x in select * from jsonb_array_elements(coalesce(p -> 'personen', '[]')) loop
      v_person := (x ->> 'person_id')::uuid;
      v_id := coalesce(nullif(x ->> 'id', '')::uuid, gen_random_uuid());
      if not (v_person = any (v_team) or intern.hat_recht('preise')) then
        raise exception using errcode = 'P0001', message = 'baustelle.nicht_im_team';
      end if;
      continue when exists (select 1 from public.zeiten where id = v_id);
      -- Laufende Zeit genau beim neuen Start beenden (ohne Überschneidung, TEAM-03).
      update public.zeiten set stopp = v_zeit
       where person_id = v_person and stopp is null and geloescht_am is null and start < v_zeit;
      update public.zeiten set stopp = start + interval '1 minute'
       where person_id = v_person and stopp is null and geloescht_am is null and start >= v_zeit;
      -- Ziel prüft der Trigger intern.zeit_ziel (ohne Ziel kein Start).
      insert into public.zeiten (id, person_id, rapport_id, projekt_id, service_fall_id, intern, start, art)
      values (v_id, v_person, nullif(p ->> 'rapport_id', '')::uuid, nullif(p ->> 'projekt_id', '')::uuid,
              nullif(p ->> 'service_fall_id', '')::uuid, nullif(p ->> 'intern', ''), v_zeit,
              coalesce(nullif(p ->> 'art', ''), 'arbeit'));
      n := n + 1;
    end loop;
    return n;
  elsif p ->> 'aktion' = 'stopp' then
    v_zeit := coalesce(nullif(p ->> 'stopp', '')::timestamptz, now());
    for x in select * from jsonb_array_elements(coalesce(p -> 'personen', '[]')) loop
      v_person := (x #>> '{}')::uuid;
      if not (v_person = any (v_team) or intern.hat_recht('preise')) then
        raise exception using errcode = 'P0001', message = 'baustelle.nicht_im_team';
      end if;
      update public.zeiten set stopp = greatest(v_zeit, start + interval '1 minute'),
             pause_min = coalesce(nullif(p ->> 'pause_min', '')::int, pause_min)
       where person_id = v_person and stopp is null and geloescht_am is null and start <= v_zeit;
      if found then n := n + 1; end if;
    end loop;
    return n;
  end if;
  raise exception using errcode = 'P0001', message = 'baustelle.aktion_unbekannt';
end
$$;

/**
 * Zeit von Hand erfassen oder korrigieren (p: id, person_id, start, stopp, pause_min, art, projekt_id,
 * service_fall_id, intern, rapport_id, notiz). Für andere Personen nur mit Recht preise (Policy prüft).
 * Abgelehnt wird (Prüfung 1.1.2027, TEAM-02): Pause so lang wie die Zeit oder länger, mehr als 14 Stunden ohne
 * Pause, Beginn in der Zukunft, ein neuer Beginn vor dem Start der Zeiterfassung, und eine Überschneidung mit einer
 * anderen Zeit derselben Person (eine Minute Spielraum, damit ältere, gestempelte Wechsel nicht stören).
 */
create or replace function public.zeit_speichern(p jsonb)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid());
  v_person uuid := coalesce(nullif(p ->> 'person_id', '')::uuid,
                            (select z.person_id from public.zeiten z where z.id = coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid())),
                            intern.meine_person_id());
  v_start timestamptz := (p ->> 'start')::timestamptz;
  v_stopp timestamptz := nullif(p ->> 'stopp', '')::timestamptz;
  v_pause int := coalesce(nullif(p ->> 'pause_min', '')::int, 0);
  v_alt timestamptz := (select z.start from public.zeiten z where z.id = v_id);
  v_alt_stopp timestamptz := (select z.stopp from public.zeiten z where z.id = v_id);
  v_ab date := coalesce((intern.zeit_cfg() ->> 'aktiv_seit')::date, '2026-01-01');
begin
  if v_start is null then raise exception using errcode = 'P0001', message = 'baustelle.zeit_start_fehlt'; end if;
  if v_stopp is not null and v_stopp <= v_start then raise exception using errcode = 'P0001', message = 'baustelle.zeit_stopp_vor_start'; end if;
  if v_pause < 0 then raise exception using errcode = 'P0001', message = 'baustelle.zeit_pause'; end if;
  if v_stopp is not null and v_pause * interval '1 minute' >= v_stopp - v_start then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_pause_zu_lang';
  end if;
  if v_stopp is not null and v_stopp - v_start - v_pause * interval '1 minute' > interval '14 hours' then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_zu_lang';
  end if;
  -- Auch das Ende nicht in der Zukunft, sonst zählt eine danach gestempelte Zeit doppelt (TEAM-03).
  if v_stopp is distinct from v_alt_stopp and v_stopp > now() + interval '10 minutes' then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_zukunft';
  end if;
  if v_start is distinct from v_alt then
    if v_start > now() + interval '10 minutes' then raise exception using errcode = 'P0001', message = 'baustelle.zeit_zukunft'; end if;
    if (v_start at time zone 'Europe/Zurich')::date < v_ab then
      raise exception using errcode = 'P0001', message = 'baustelle.zeit_vor_start';
    end if;
  end if;
  if exists (select 1 from public.zeiten z
              where z.person_id = v_person and z.id <> v_id and z.geloescht_am is null
                -- Kurze Reste (1 Min.) aus verspäteten Handy-Aufträgen sperren das Korrigieren nicht.
                and not (z.stopp is not null and z.stopp - z.start <= interval '1 minute')
                and z.start < coalesce(v_stopp, now()) - interval '1 minute'
                -- Vergessene laufende Zeit zählt wie in zeit_tage höchstens 14 Stunden.
                and coalesce(z.stopp, least(now(), z.start + interval '14 hours')) > v_start + interval '1 minute') then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_ueberschneidung';
  end if;
  insert into public.zeiten as z (id, person_id, start, stopp, pause_min, art, projekt_id, service_fall_id, intern, rapport_id, notiz)
  values (v_id, v_person, v_start, v_stopp, v_pause, coalesce(nullif(p ->> 'art', ''), 'arbeit'),
          nullif(p ->> 'projekt_id', '')::uuid, nullif(p ->> 'service_fall_id', '')::uuid, nullif(p ->> 'intern', ''),
          nullif(p ->> 'rapport_id', '')::uuid, nullif(trim(p ->> 'notiz'), ''))
  on conflict (id) do update set start = excluded.start, stopp = excluded.stopp, pause_min = excluded.pause_min,
     art = excluded.art, projekt_id = excluded.projekt_id, service_fall_id = excluded.service_fall_id,
     intern = excluded.intern,
     -- rapport_id mitgeschickt (auch leer): gilt, sonst bleibt der Rapport-Bezug (z. B. Korrektur nur der Uhrzeit).
     rapport_id = case when p ? 'rapport_id' then excluded.rapport_id else z.rapport_id end, notiz = excluded.notiz;
  return v_id;
end
$$;

create or replace function public.zeiten_wochenblatt(p_montag date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
  v_alle boolean := intern.hat_recht('preise') or intern.hat_recht('finanzen') or intern.zeit_leitung();
  v_soll numeric := coalesce((intern.baustelle_cfg() -> 'zeiten' ->> 'woche_soll_h')::numeric, 42.5);
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
  v_bis date := least(p_montag + 6, v_heute);
  v_jahr int := extract(year from case when v_heute between p_montag and p_montag + 6 then v_heute else p_montag end)::int;
begin
  if v_ich is null and not v_alle then raise exception using errcode = 'P0001', message = 'baustelle.keine_person'; end if;
  if extract(isodow from p_montag) <> 1 then raise exception using errcode = 'P0001', message = 'baustelle.woche_montag'; end if;
  return jsonb_build_object('woche', p_montag, 'woche_soll_h', v_soll, 'personen', coalesce((
    select jsonb_agg(x order by x ->> 'name') from (
      select jsonb_build_object(
        'person_id', pe.id, 'name', pe.name, 'kuerzel', pe.kuerzel, 'standort_id', pe.standort_id,
        'pensum', coalesce(pa.pensum, 100),
        'tage', (select jsonb_agg(jsonb_build_object(
                   'tag', d::date,
                   'stunden', (select round(coalesce(sum(extract(epoch from (z.stopp - z.start)) / 3600.0 - z.pause_min / 60.0), 0)::numeric, 2)
                                 from public.zeiten z where z.person_id = pe.id and z.geloescht_am is null and z.stopp is not null
                                  and (z.start at time zone 'Europe/Zurich')::date = d::date),
                   'pause_min', (select coalesce(sum(z.pause_min), 0) from public.zeiten z where z.person_id = pe.id and z.geloescht_am is null
                                  and (z.start at time zone 'Europe/Zurich')::date = d::date),
                   'laeuft', exists (select 1 from public.zeiten z where z.person_id = pe.id and z.stopp is null and z.geloescht_am is null
                                      and (z.start at time zone 'Europe/Zurich')::date = d::date),
                   'ungeprueft', (select count(*) from public.zeiten z where z.person_id = pe.id and z.geloescht_am is null and z.stopp is not null
                                   and z.freigegeben_am is null and (z.start at time zone 'Europe/Zurich')::date = d::date),
                   'abwesenheit', (select jsonb_build_object('art', a.art, 'halbtag', a.halbtag) from public.abwesenheiten_alle a
                                    where a.person_id = pe.id and d::date between a.von and a.bis limit 1),
                   'einsatz', exists (select 1 from public.einsaetze es where pe.id = any (es.personen) and es.geloescht_am is null
                                       and es.art <> 'geplant' and d::date between es.von and es.bis)
                 ) order by d) from generate_series(p_montag, p_montag + 6, interval '1 day') d),
        -- Dasselbe Jahr wie die Zeiterfassung (liegt heute in der Woche, zählt das Jahr von heute) und dasselbe Soll
        -- mit Feiertagen und Abwesenheiten: vorher zeigte «Baustelle» andere Zahlen (Prüfung 1.1.2027, TEAM-02).
        'saldo_jahr', (intern.zeit_konto(pe.id, v_jahr, p_montag) ->> 'saldo_h')::numeric,
        'soll_h', (select round(coalesce(sum(w.soll_h - w.gutschrift_h), 0), 2) from intern.zeit_tage(pe.id, p_montag, p_montag + 6) w),
        'bestaetigt_am', (select w.bestaetigt_am from public.zeiten_wochen w where w.person_id = pe.id and w.woche = p_montag and w.geloescht_am is null)
      ) as x
        from public.personen pe
        left join public.personal_akten pa on pa.person_id = pe.id and pa.geloescht_am is null
       where pe.aktiv and pe.geloescht_am is null
         and (v_alle or pe.id = v_ich)
         and (pe.id = v_ich
              or exists (select 1 from public.zeiten z where z.person_id = pe.id and z.geloescht_am is null and z.start > p_montag - 90)
              or exists (select 1 from public.einsaetze es where pe.id = any (es.personen) and es.geloescht_am is null
                          and es.von <= p_montag + 6 and es.bis >= p_montag))
    ) y), '[]'));
end
$$;

-- Rapport: Teamleitung startet für mehrere (kopiert aus 20261114002000, nur das Beenden der laufenden Zeit geändert).
/**
 * Teamleitung startet die Zeit für mehrere Personen auf einmal (p: rapport_id, start, personen [{person_id, id, art}]).
 * Erlaubt für alle im Einsatz des Rapports und mit Recht preise. Eine laufende Zeit der Person endet. Wiederholbar.
 */
create or replace function public.zeit_team_starten(p jsonb)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
  r public.rapporte;
  v_team uuid[];
  v_start timestamptz := coalesce(nullif(p ->> 'start', '')::timestamptz, now());
  x jsonb;
  v_person uuid;
  v_id uuid;
  n int := 0;
begin
  if v_ich is null then raise exception using errcode = 'P0001', message = 'baustelle.keine_person'; end if;
  select * into r from public.rapporte where id = nullif(p ->> 'rapport_id', '')::uuid and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'baustelle.rapport_nicht_gefunden'; end if;
  select coalesce(es.personen, '{}') into v_team from public.einsaetze es where es.id = r.einsatz_id;
  v_team := coalesce(v_team, '{}') || r.team || coalesce(r.person_id, v_ich);
  if not (v_ich = any (v_team) or intern.hat_recht('preise')) then
    raise exception using errcode = 'P0001', message = 'baustelle.nicht_im_team';
  end if;
  if v_start > now() + interval '10 minutes' then raise exception using errcode = 'P0001', message = 'baustelle.zeit_zukunft'; end if;
  for x in select * from jsonb_array_elements(coalesce(p -> 'personen', '[]')) loop
    v_person := (x ->> 'person_id')::uuid;
    v_id := coalesce(nullif(x ->> 'id', '')::uuid, gen_random_uuid());
    if not (v_person = any (v_team) or intern.hat_recht('preise')) then
      raise exception using errcode = 'P0001', message = 'baustelle.nicht_im_team';
    end if;
    continue when exists (select 1 from public.zeiten where id = v_id);
    -- Laufende Zeit genau beim neuen Start beenden (ohne Überschneidung, TEAM-03), wie zeit_starten.
    update public.zeiten set stopp = v_start
     where person_id = v_person and stopp is null and geloescht_am is null and start < v_start;
    update public.zeiten set stopp = start + interval '1 minute'
     where person_id = v_person and stopp is null and geloescht_am is null and start >= v_start;
    insert into public.zeiten (id, person_id, rapport_id, projekt_id, start, art)
    values (v_id, v_person, r.id, r.projekt_id, v_start, coalesce(nullif(x ->> 'art', ''), 'arbeit'));
    n := n + 1;
  end loop;
  update public.rapporte set team = (select array_agg(distinct t) from unnest(team || array(
           select (x2 ->> 'person_id')::uuid from jsonb_array_elements(coalesce(p -> 'personen', '[]')) x2)) t)
   where id = r.id;
  return n;
end
$$;

select intern.mandatslogik_einrichten();
