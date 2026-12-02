-- Reiter «Plan» in der Zeiterfassung (Chris 2.12.2026: «voll funktionsfähiges Zeiterfassungssystem, mit dem man
-- alles planen kann»). Die Woche fürs ganze Team: Projekte (Einsätze), Service-Termine, Büro/Lager (neue Tabelle
-- `arbeitsplan`), Abwesenheiten und Feiertage. Einteilen dürfen die Zeit-Leitung und wer das Recht «planung» hat;
-- alle sehen den Plan, fremde Abwesenheiten nur als «abwesend» (Chris 2.12.2026). Projekt und Service werden in
-- deren eigenen Daten geplant (einsaetze, service_faelle), damit Projekte und Aftersales dasselbe zeigen.

/** Darf die angemeldete Person andere im Plan einteilen? */
create or replace function intern.plan_darf() returns boolean
language sql stable security definer set search_path = '' as $$
  select intern.zeit_leitung() or intern.hat_recht('planung')
$$;

-- Büro, Lager … (interne Posten aus einstellungen.baustelle) je Person und Tag.
-- Nur beim ersten Mal anlegen, damit die Datei auch als SQL-Datei wiederholbar bleibt (Trigger, Policies).
do $$
begin
  if to_regclass('public.arbeitsplan') is null then
    create table public.arbeitsplan (
      id         uuid primary key default gen_random_uuid(),
      person_id  uuid not null references public.personen (id),
      tag        date not null,
      posten     text not null,
      notiz      text
    );
    perform intern.richte_fachtabelle_ein('arbeitsplan');
  end if;
end
$$;
create unique index if not exists arbeitsplan_einmal on public.arbeitsplan (person_id, tag) where geloescht_am is null;
create index if not exists arbeitsplan_tag_idx on public.arbeitsplan (tag) where geloescht_am is null;

drop policy if exists anlegen on public.arbeitsplan;
drop policy if exists aendern on public.arbeitsplan;
create policy anlegen on public.arbeitsplan for insert to authenticated with check ((select intern.plan_darf()));
create policy aendern on public.arbeitsplan for update to authenticated
  using ((select intern.plan_darf())) with check ((select intern.plan_darf()));

/** Kunde eines Projekts als kurzer Text (Name, sonst Firma). */
create or replace function intern.plan_kunde(p_kontakt uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(trim(coalesce(k.vorname, '') || ' ' || coalesce(k.nachname, '')), ''), k.firma)
    from public.kontakte k where k.id = p_kontakt
$$;

/**
 * Plan eines Zeitraums (höchstens 6 Wochen): Personen mit Tagen (Soll, Feiertag, Abwesenheit) und Einträge
 * (Projekt, Service, Posten). Fremde Abwesenheiten ohne Grund, wenn die Person sie nicht sehen darf.
 */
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
               'tage', (select jsonb_agg(jsonb_build_object('tag', t.tag, 'soll_h', t.soll_h, 'feiertag', t.feiertag,
                                                           'frei_h', t.gutschrift_h) order by t.tag)
                          from intern.zeit_tage(pe.id, p_von, p_bis) t))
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
                                  'ort', o.ort) as e
          from public.einsaetze es
          join public.projekte pr on pr.id = es.projekt_id and pr.geloescht_am is null
          left join public.objekte o on o.id = pr.objekt_id
          cross join lateral unnest(es.personen) x(person_id)
          cross join lateral generate_series(greatest(es.von, p_von), least(es.bis, p_bis), interval '1 day') d
         where es.geloescht_am is null and es.art <> 'geplant' and es.von <= p_bis and es.bis >= p_von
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

/** Was man im Plan wählen kann: laufende Projekte und offene Service-Fälle (nur wer einteilen darf). */
create or replace function public.plan_auswahl()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.plan_darf() then raise exception using errcode = '42501', message = 'zeit.kein_recht'; end if;
  return jsonb_build_object(
    'projekte', coalesce((
      select jsonb_agg(jsonb_build_object('id', pr.id, 'nummer', pr.nummer, 'kunde', intern.plan_kunde(pr.kontakt_id),
                                          'ort', o.ort) order by pr.nummer desc)
        from public.projekte pr left join public.objekte o on o.id = pr.objekt_id
       where pr.geloescht_am is null and pr.status in ('auftrag', 'im_bau')), '[]'),
    'service', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nummer', f.nummer, 'titel', f.titel, 'termin_am', f.termin_am,
                                          'kunde', intern.plan_kunde(f.kontakt_id)) order by f.nummer desc)
        from public.service_faelle f
       where f.geloescht_am is null and f.status not in ('erledigt', 'abgeschlossen')), '[]'));
end
$$;
revoke execute on function public.plan_auswahl() from public, anon;
grant execute on function public.plan_auswahl() to authenticated;

/** Einsätze eines Projekts als Liste für `projekt_zeitplan_speichern` (alle Felder, damit nichts verloren geht). */
create or replace function intern.plan_einsaetze(p_projekt uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', es.id, 'art', es.art, 'von', es.von, 'bis', es.bis,
                                               'personen', to_jsonb(es.personen), 'subunternehmer_id', es.subunternehmer_id,
                                               'notiz', es.notiz, 'taetigkeiten', to_jsonb(es.taetigkeiten)) order by es.von), '[]')
    from public.einsaetze es where es.projekt_id = p_projekt and es.geloescht_am is null
$$;

/** Neue Einsatz-Liste eines Projekts speichern; Bau-Stand bleibt, Regeln wie in der Bauplanung. */
create or replace function intern.plan_projekt_speichern(p_projekt uuid, p_liste jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform public.projekt_zeitplan_speichern(p_projekt, jsonb_build_object(
    'einsaetze', p_liste,
    'bau_status', (select pr.bau_status from public.projekte pr where pr.id = p_projekt)));
end
$$;

/**
 * Einteilen (p: person_id, tag, art projekt|service|posten, ziel = Projekt-/Fall-ID oder Posten, zeit HH:MM für
 * Service). Projekt: Person kommt in den Einsatz an diesem Tag, sonst neuer Eintages-Einsatz. Service: Termin an
 * diesem Tag (bleibt die Uhrzeit, wenn schon an diesem Tag), Person wird Leitung oder kommt ins Team.
 */
create or replace function public.plan_einteilen(p jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_person uuid := (p ->> 'person_id')::uuid;
  v_tag date := (p ->> 'tag')::date;
  v_art text := p ->> 'art';
  v_ziel text := nullif(p ->> 'ziel', '');
  v_liste jsonb;
  v_treffer int;
  f public.service_faelle;
  v_termin timestamptz;
begin
  if not intern.plan_darf() then raise exception using errcode = 'P0001', message = 'zeit.plan_kein_recht'; end if;
  if v_person is null or v_tag is null or v_ziel is null then raise exception using errcode = 'P0001', message = 'zeit.plan_angaben'; end if;

  if v_art = 'posten' then
    if not exists (select 1 from jsonb_array_elements(coalesce(intern.baustelle_cfg() -> 'interne_posten', '[]')) x
                    where x ->> 'schluessel' = v_ziel) then
      raise exception using errcode = 'P0001', message = 'baustelle.zeit_posten_unbekannt';
    end if;
    update public.arbeitsplan set posten = v_ziel, notiz = nullif(trim(p ->> 'notiz'), '')
     where person_id = v_person and tag = v_tag and geloescht_am is null;
    if not found then
      insert into public.arbeitsplan (person_id, tag, posten, notiz) values (v_person, v_tag, v_ziel, nullif(trim(p ->> 'notiz'), ''));
    end if;

  elsif v_art = 'projekt' then
    v_liste := intern.plan_einsaetze(v_ziel::uuid);
    -- Schon ein Einsatz an diesem Tag: Person dazu (falls noch nicht drin), sonst neuer Einsatz für den Tag.
    select count(*) into v_treffer from jsonb_array_elements(v_liste) e
     where e ->> 'art' <> 'geplant' and v_tag between (e ->> 'von')::date and (e ->> 'bis')::date;
    if v_treffer > 0 then
      select jsonb_agg(case when e ->> 'art' <> 'geplant' and v_tag between (e ->> 'von')::date and (e ->> 'bis')::date
                                 and not (e -> 'personen') ? v_person::text
                            then jsonb_set(e, '{personen}', (e -> 'personen') || to_jsonb(v_person::text)) else e end)
        into v_liste from jsonb_array_elements(v_liste) e;
    else
      v_liste := v_liste || jsonb_build_array(jsonb_build_object('art', 'intern', 'von', v_tag, 'bis', v_tag,
                                                                 'personen', jsonb_build_array(v_person)));
    end if;
    perform intern.plan_projekt_speichern(v_ziel::uuid, v_liste);

  elsif v_art = 'service' then
    select * into f from public.service_faelle where id = v_ziel::uuid and geloescht_am is null;
    if not found then raise exception using errcode = 'P0001', message = 'service.nicht_gefunden'; end if;
    v_termin := case when (f.termin_am at time zone 'Europe/Zurich')::date = v_tag then f.termin_am
                     else (v_tag + coalesce(nullif(p ->> 'zeit', '')::time, '08:00'::time)) at time zone 'Europe/Zurich' end;
    perform public.service_einsatz(f.id, v_termin, coalesce(f.dauer_minuten, 120), coalesce(f.person_id, v_person),
      case when f.person_id is null or f.person_id = v_person then f.team else array_append(f.team, v_person) end);

  else
    raise exception using errcode = 'P0001', message = 'zeit.plan_angaben';
  end if;
end
$$;

/**
 * Aus dem Plan nehmen (p: person_id, tag, art, ziel). Projekt: Person nur an diesem Tag raus, ein längerer
 * Einsatz wird dafür geteilt. Service: Person raus; war sie allein, ist der Termin weg.
 */
create or replace function public.plan_entfernen(p jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_person uuid := (p ->> 'person_id')::uuid;
  v_tag date := (p ->> 'tag')::date;
  v_art text := p ->> 'art';
  v_ziel text := nullif(p ->> 'ziel', '');
  v_neu jsonb := '[]';
  e jsonb;
  v_ohne jsonb;
  v_id_frei boolean;
  f public.service_faelle;
begin
  if not intern.plan_darf() then raise exception using errcode = 'P0001', message = 'zeit.plan_kein_recht'; end if;

  if v_art = 'posten' then
    update public.arbeitsplan set geloescht_am = now()
     where person_id = v_person and tag = v_tag and geloescht_am is null;

  elsif v_art = 'projekt' then
    for e in select * from jsonb_array_elements(intern.plan_einsaetze(v_ziel::uuid)) loop
      if e ->> 'art' = 'geplant' or not (v_tag between (e ->> 'von')::date and (e ->> 'bis')::date)
         or not (e -> 'personen') ? v_person::text then
        v_neu := v_neu || jsonb_build_array(e);
        continue;
      end if;
      -- Teilen: vorher (alle), an diesem Tag (ohne die Person), nachher (alle); die ID bleibt beim ersten Teil.
      v_id_frei := true;
      v_ohne := coalesce((select jsonb_agg(x) from jsonb_array_elements(e -> 'personen') x where x #>> '{}' <> v_person::text), '[]');
      if (e ->> 'von')::date < v_tag then
        v_neu := v_neu || jsonb_build_array(jsonb_set(e, '{bis}', to_jsonb(v_tag - 1)));
        v_id_frei := false;
      end if;
      if jsonb_array_length(v_ohne) > 0 or e ->> 'subunternehmer_id' is not null then
        v_neu := v_neu || jsonb_build_array(jsonb_set(jsonb_set(jsonb_set(case when v_id_frei then e else e - 'id' end,
                   '{von}', to_jsonb(v_tag)), '{bis}', to_jsonb(v_tag)), '{personen}', v_ohne));
        v_id_frei := false;
      end if;
      if (e ->> 'bis')::date > v_tag then
        v_neu := v_neu || jsonb_build_array(jsonb_set(case when v_id_frei then e else e - 'id' end, '{von}', to_jsonb(v_tag + 1)));
      end if;
    end loop;
    perform intern.plan_projekt_speichern(v_ziel::uuid, v_neu);

  elsif v_art = 'service' then
    select * into f from public.service_faelle where id = v_ziel::uuid and geloescht_am is null;
    if not found then raise exception using errcode = 'P0001', message = 'service.nicht_gefunden'; end if;
    if f.person_id = v_person and cardinality(f.team) = 0 then
      perform public.service_einsatz(f.id, null, null, null, '{}');
    elsif f.person_id = v_person then
      perform public.service_einsatz(f.id, f.termin_am, f.dauer_minuten, f.team[1], f.team[2:]);
    else
      perform public.service_einsatz(f.id, f.termin_am, f.dauer_minuten, f.person_id, array_remove(f.team, v_person));
    end if;
  end if;
end
$$;

revoke execute on function public.plan_einteilen(jsonb) from public, anon;
revoke execute on function public.plan_entfernen(jsonb) from public, anon;
grant execute on function public.plan_einteilen(jsonb) to authenticated;
grant execute on function public.plan_entfernen(jsonb) to authenticated;
