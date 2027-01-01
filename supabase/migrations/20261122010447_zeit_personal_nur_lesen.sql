-- Recht «personal» (Buchhaltung, GL) sieht alle Zeiten und Abwesenheiten, ändert aber nichts für andere
-- (Chris 1.1.2027, Karte «Personal sieht, ändert nicht»; Prüfung TEAM-06). Ändern, bewilligen, Übertrag setzen und
-- für andere erfassen bleibt bei der Zeit-Leitung (einstellungen.zeiterfassung.leitung). «Zeiten prüfen» (Haken für
-- den Lohn) bleibt für «personal» und «finanzen» erlaubt. Funktionen kopiert aus 20261117143318, nur das Recht geändert.

create or replace function intern.abwesenheit_stand() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_darf boolean := intern.zeit_leitung() or auth.uid() is null
                    or coalesce(current_setting('intern.abwesenheit_entscheid', true), '') = 'ja';
begin
  if tg_op = 'INSERT' then
    if new.kurs_id is not null or new.quelle <> 'crm' or not intern.abwesenheit_eigenschaft(new.art, 'bewilligung') then
      new.status := 'bewilligt';
    elsif not v_darf then
      new.status := 'beantragt';
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and not v_darf then
    raise exception using errcode = '42501', message = 'zeit.kein_recht';
  end if;
  if not v_darf and new.status = 'bewilligt' and new.kurs_id is null
     and (new.von, new.bis, new.art, new.halbtag) is distinct from (old.von, old.bis, old.art, old.halbtag)
     and intern.abwesenheit_eigenschaft(new.art, 'bewilligung') then
    new.status := 'beantragt';
    new.entscheid_von := null;
    new.entscheid_am := null;
  end if;
  return new;
end
$$;

create or replace function public.abwesenheit_entscheiden(p_id uuid, p_bewilligt boolean, p_grund text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  a public.abwesenheiten;
begin
  if not intern.zeit_leitung() then
    raise exception using errcode = '42501', message = 'zeit.kein_recht';
  end if;
  if not p_bewilligt and coalesce(trim(p_grund), '') = '' then
    raise exception using errcode = 'P0001', message = 'zeit.grund_fehlt';
  end if;
  perform set_config('intern.abwesenheit_entscheid', 'ja', true);
  update public.abwesenheiten
     set status = case when p_bewilligt then 'bewilligt' else 'abgelehnt' end,
         entscheid_von = intern.meine_person_id(), entscheid_am = now(), entscheid_grund = nullif(trim(p_grund), '')
   where id = p_id and geloescht_am is null
  returning * into a;
  perform set_config('intern.abwesenheit_entscheid', '', true);
  if not found then raise exception using errcode = 'P0002', message = 'zeit.nicht_gefunden'; end if;
  perform intern.zeit_glocke(array[a.person_id], case when p_bewilligt then 'ok' else 'warnung' end,
    case when p_bewilligt then 'Abwesenheit bewilligt' else 'Abwesenheit abgelehnt' end,
    case when p_bewilligt then 'Absence validée' else 'Absence refusée' end,
    intern.zeitraum_text(a.von, a.bis) || coalesce(': ' || a.entscheid_grund, ''),
    intern.zeitraum_text(a.von, a.bis) || coalesce(' : ' || a.entscheid_grund, ''),
    '/time?reiter=abwesenheiten');
end
$$;

create or replace function public.abwesenheit_zurueckziehen(p_id uuid)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  a public.abwesenheiten;
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  select * into a from public.abwesenheiten where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'zeit.nicht_gefunden'; end if;
  if a.kurs_id is not null then raise exception using errcode = 'P0001', message = 'zeit.kurs'; end if;
  if a.person_id = intern.meine_person_id() and a.status = 'bewilligt' and a.von <= v_heute
     and not (intern.zeit_leitung() or intern.hat_recht('planung')) then
    raise exception using errcode = 'P0001', message = 'zeit.schon_begonnen';
  end if;
  update public.abwesenheiten set geloescht_am = now() where id = p_id;
end
$$;

create or replace function public.zeitkonto_setzen(p_person uuid, p_jahr int, p_ferien numeric, p_saldo_min int,
                                                   p_notiz text default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not intern.zeit_leitung() then
    raise exception using errcode = '42501', message = 'zeit.kein_recht';
  end if;
  insert into public.zeitkonten (person_id, jahr, ferien_uebertrag, saldo_uebertrag_min, notiz)
  values (p_person, p_jahr, coalesce(p_ferien, 0), coalesce(p_saldo_min, 0), nullif(trim(p_notiz), ''))
  on conflict (person_id, jahr) do update
    set ferien_uebertrag = excluded.ferien_uebertrag, saldo_uebertrag_min = excluded.saldo_uebertrag_min,
        notiz = excluded.notiz, geloescht_am = null;
end
$$;

create or replace function public.zeiterfassung(p_jahr int, p_montag date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
  v_alle boolean := intern.zeit_leitung() or intern.hat_recht('personal');
  v_standort text := (select s.kuerzel from public.personen p join public.standorte s on s.id = p.standort_id where p.id = v_ich);
begin
  if v_ich is null then raise exception using errcode = '42501', message = 'zeit.kein_recht'; end if;
  if extract(isodow from p_montag) <> 1 then raise exception using errcode = 'P0001', message = 'zeit.woche_montag'; end if;
  return jsonb_build_object(
    'ich', v_ich,
    'leitung', v_alle,
    -- Ändern, bewilligen, für andere erfassen: nur Zeit-Leitung; «personal» sieht nur (Chris 1.1.2027).
    'aendern', intern.zeit_leitung(),
    'jahr', p_jahr,
    'montag', p_montag,
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', pe.id, 'name', pe.name, 'kurzzeichen', pe.kurzzeichen, 'rolle', pe.rolle,
               'standort', (select s.kuerzel from public.standorte s where s.id = pe.standort_id),
               'konto', intern.zeit_konto(pe.id, p_jahr, p_montag),
               'laeuft', (select jsonb_build_object('id', z.id, 'start', z.start, 'art', z.art, 'intern', z.intern,
                                                    'projekt_id', z.projekt_id, 'service_fall_id', z.service_fall_id)
                            from public.zeiten z where z.person_id = pe.id and z.stopp is null and z.geloescht_am is null limit 1),
               'heute_weg', (select a.art from public.abwesenheiten a where a.person_id = pe.id and a.geloescht_am is null
                               and a.status = 'bewilligt' and (now() at time zone 'Europe/Zurich')::date between a.von and a.bis limit 1))
             order by pe.id <> v_ich, pe.name)
        from public.personen pe
       where pe.aktiv and pe.geloescht_am is null
         and (v_alle or pe.id = v_ich or intern.ist_vorgesetzt(pe.id))), '[]'),
    'abwesenheiten', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'person_id', a.person_id, 'art', a.art, 'von', a.von, 'bis', a.bis, 'halbtag', a.halbtag,
               'status', a.status, 'bemerkung', a.bemerkung, 'entscheid_grund', a.entscheid_grund,
               'entscheid_am', a.entscheid_am, 'entscheid_von', (select p.kurzzeichen from public.personen p where p.id = a.entscheid_von),
               'kurs', a.kurs_id is not null, 'erstellt_am', a.erstellt_am)
             order by a.von)
        from public.abwesenheiten a
       where a.geloescht_am is null and a.von <= make_date(p_jahr, 12, 31) and a.bis >= make_date(p_jahr, 1, 1)
         and intern.zeit_sichtbar(a.person_id)), '[]'),
    'offen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'person_id', a.person_id, 'art', a.art, 'von', a.von, 'bis', a.bis, 'halbtag', a.halbtag,
               'status', a.status, 'bemerkung', a.bemerkung, 'entscheid_grund', null, 'entscheid_am', null,
               'entscheid_von', null, 'kurs', false, 'erstellt_am', a.erstellt_am)
             order by a.von)
        from public.abwesenheiten a
       where a.geloescht_am is null and a.status = 'beantragt' and v_alle), '[]'),
    'feiertage', coalesce((
      select jsonb_agg(jsonb_build_object('tag', f.tag, 'de', f.name_de, 'fr', f.name_fr) order by f.tag)
        from intern.feiertage(v_standort, make_date(p_jahr, 1, 1), make_date(p_jahr, 12, 31)) f), '[]'),
    'posten', coalesce(intern.baustelle_cfg() -> 'interne_posten', '[]')
  );
end
$$;

/**
 * Zeiten anderer Personen: wer nur über «personal» oder «finanzen» schreiben dürfte (Policy, z. B. Buchhaltung), darf Start, Stopp, Pause, Ziel,
 * Person und Papierkorb nicht ändern und keine Zeit für andere anlegen. Den Haken «geprüft» setzt er weiter.
 * Gilt nur für direkte Aufrufe (current_user = authenticated); Server-Funktionen wie Teamzeit prüfen selbst.
 */
create or replace function intern.zeit_fremd_schuetzen() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  -- security invoker: in Server-Funktionen (security definer) ist current_user deren Besitzer, nicht «authenticated».
  if current_user <> 'authenticated' or auth.uid() is null
     or new.person_id = intern.meine_person_id() or intern.zeit_leitung() then
    return new;
  end if;
  if tg_op = 'INSERT'
     or (new.start, new.stopp, new.pause_min, new.person_id, new.geloescht_am, new.art, new.projekt_id,
         new.service_fall_id, new.intern, new.rapport_id, new.notiz)
        is distinct from (old.start, old.stopp, old.pause_min, old.person_id, old.geloescht_am, old.art, old.projekt_id,
                          old.service_fall_id, old.intern, old.rapport_id, old.notiz) then
    raise exception using errcode = 'P0001', message = 'zeit.kein_recht';
  end if;
  return new;
end
$$;
-- «zz_»: läuft nach den bestehenden Prüfungen (geprüft, exportiert), deren Meldung genauer ist.
drop trigger if exists zz_fremd_schuetzen on public.zeiten;
create trigger zz_fremd_schuetzen before insert or update on public.zeiten
  for each row execute function intern.zeit_fremd_schuetzen();

select intern.mandatslogik_einrichten();
