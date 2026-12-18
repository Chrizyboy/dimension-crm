-- Mandate auch in Server-Funktionen (Entscheid 0068).
--
-- Rund 570 SECURITY-DEFINER-Funktionen laufen als Eigentümer «postgres», und der umgeht jede Zugriffsregel (RLS).
-- Statt jede Funktion von Hand um einen Mandats-Filter zu ergänzen, gehören sie einer eigenen Rolle «mandatslogik»
-- ohne BYPASSRLS. Für diese Rolle gilt auf jeder Tabelle eine offene Regel («logik», alles erlaubt, wie bisher)
-- plus die Mandats-Regel: im Mandat der angemeldeten Person nur deren Daten, ohne Person (Zeitplan, Website,
-- Edge Functions) alles. So filtert jede Liste, Kennzahl und Akte automatisch nach Mandat.
-- Ausnahmen bleiben bei «postgres»: Funktionen, die Tresor, pg_net, cron, Speicher, auth-Tabellen oder DDL brauchen
-- (sie lesen keine Bewegungsdaten für Personen). Neue Funktionen: am Ende einer Migration
-- `select intern.mandatslogik_einrichten();` aufrufen; der Test mandate.test.sql prüft das.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'mandatslogik') then
    create role mandatslogik nologin nobypassrls;
  end if;
end;
$$;
-- Damit «postgres» Funktionen der Rolle weiter ersetzen (create or replace) und ihr übergeben darf.
grant mandatslogik to postgres;
-- auth.uid() und das Schema auth darf «postgres» nicht weitergeben. Mitgliedschaft in service_role bringt diese
-- Rechte (Schema-Rechte werden vererbt), aber NICHT dessen BYPASSRLS (Rollen-Attribute werden nie vererbt).
grant service_role to mandatslogik;

/** Rechte, Regeln und Eigentum für «mandatslogik». Wiederholbar; nach neuen Tabellen/Funktionen erneut aufrufen. */
create or replace function intern.mandatslogik_einrichten()
returns void
language plpgsql
as $$
declare
  r record;
begin
  grant usage on schema public, intern, extensions to mandatslogik;
  -- Eigentümer einer Funktion braucht CREATE im Schema (Postgres-Regel für ALTER FUNCTION … OWNER).
  grant create on schema public, intern to mandatslogik;
  grant all on all tables in schema public, intern to mandatslogik;
  grant all on all sequences in schema public, intern to mandatslogik;
  grant execute on all functions in schema public, intern, extensions to mandatslogik;

  -- Offene Regel je Tabelle mit RLS; Mandats-Regel zusätzlich auf den Mandatstabellen.
  for r in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
  loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = r.relname and policyname = 'logik') then
      execute format('create policy logik on public.%I for all to mandatslogik using (true) with check (true)', r.relname);
    end if;
    if intern.ist_mandatstabelle(r.relname) then
      execute format('drop policy if exists mandat_logik on public.%I', r.relname);
      execute format('create policy mandat_logik on public.%I as restrictive for all to mandatslogik
                        using (intern.im_mandat(mandant)) with check (intern.im_mandat(mandant))', r.relname);
    end if;
  end loop;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'personen' and policyname = 'mandat_logik') then
    create policy mandat_logik on public.personen as restrictive for select to mandatslogik
      using (intern.mandant() is null or intern.mandant() = any (mandate) or auth_user_id = auth.uid());
  end if;

  -- Eigentum der Definer-Funktionen (ausser Systemzugriffe und die Mandats-Grundfunktionen selbst).
  for r in
    select p.oid::regprocedure as f
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.prosecdef and n.nspname in ('public', 'intern') and p.prokind = 'f'
       and pg_get_userbyid(p.proowner) = 'postgres'
       and not intern.mandatslogik_ausnahme(p.oid)
  loop
    execute format('alter function %s owner to mandatslogik', r.f);
  end loop;
end;
$$;

/** Funktionen, die bei «postgres» bleiben müssen (Systemzugriffe, DDL, Mandats-Grundfunktionen). */
create or replace function intern.mandatslogik_ausnahme(p_oid oid)
returns boolean
language sql
stable
as $$
  select p.proname in ('mandant', 'mandant_setzen', 'meine_mandate', 'mandant_wechseln', 'kunde_mandant_setzen',
                       'mandat_verschieben')
      or pg_get_functiondef(p.oid) ~* '(vault\.|\mnet\.|\mcron\.|storage\.|auth\.users|auth\.identities|auth\.sessions|supabase_migrations|(alter|create|drop)\s+(table|policy|trigger|index|function|role))'
    from pg_proc p where p.oid = p_oid
$$;

/**
 * Verschiebt einen Kunden mit allem, was an ihm hängt (Gebäude, Leads, Offerten, Projekte, Verträge, Rechnungen,
 * Service, Aufgaben, Dokumente …), in ein anderes Mandat. Nur Administration, die in beiden Mandaten arbeitet.
 * Folgt den Fremdschlüsseln aus intern.mandant_eltern() und den Bezügen (bezug_tabelle/bezug_id), bis nichts mehr
 * nachkommt. Läuft als «postgres», weil die Mandats-Regel sonst das Schreiben ins andere Mandat verbietet.
 */
create or replace function public.kunde_mandant_setzen(p_kontakt uuid, p_mandant text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_ich text[] := (select p.mandate from public.personen p where p.auth_user_id = auth.uid() and p.geloescht_am is null);
  v_alt text := (select k.mandant from public.kontakte k where k.id = p_kontakt and k.geloescht_am is null);
  t text;
  e record;
  n int;
  k int;
  v_zaehler jsonb := '{}';
begin
  if not intern.hat_recht('admin') then
    raise exception using errcode = '42501', message = 'mandat.kein_recht';
  end if;
  if v_alt is null or not (v_alt = any (v_ich) and p_mandant = any (v_ich)) then
    raise exception using errcode = 'P0001', message = 'mandat.nicht_erlaubt';
  end if;
  if v_alt = p_mandant then
    return '{}';
  end if;
  update public.kontakte set mandant = p_mandant where id = p_kontakt;
  v_zaehler := jsonb_build_object('kontakte', 1);
  loop
    n := 0;
    foreach t in array intern.mandatstabellen() loop
      for e in select * from intern.mandant_eltern() x
                where x.tabelle <> 'firmen' and exists (select 1 from information_schema.columns c
                   where c.table_schema = 'public' and c.table_name = t and c.column_name = x.spalte) loop
        execute format('update public.%I c set mandant = $1 from public.%I e
                         where c.%I = e.id and e.mandant = $1 and c.mandant = $2 and e.id is not null', t, e.tabelle, e.spalte)
          using p_mandant, v_alt;
        get diagnostics k = row_count;
        n := n + k;
        if k > 0 then
          v_zaehler := jsonb_set(v_zaehler, array[t], to_jsonb(coalesce((v_zaehler ->> t)::int, 0) + k));
        end if;
      end loop;
      if exists (select 1 from information_schema.columns c
                  where c.table_schema = 'public' and c.table_name = t and c.column_name = 'bezug_tabelle') then
        for e in select unnest(intern.mandatstabellen()) as tabelle loop
          execute format('update public.%I c set mandant = $1 from public.%I e
                           where c.bezug_tabelle = %L and c.bezug_id = e.id and e.mandant = $1 and c.mandant = $2',
                         t, e.tabelle, e.tabelle)
            using p_mandant, v_alt;
          get diagnostics k = row_count;
          n := n + k;
          if k > 0 then
            v_zaehler := jsonb_set(v_zaehler, array[t], to_jsonb(coalesce((v_zaehler ->> t)::int, 0) + k));
          end if;
        end loop;
      end if;
    end loop;
    exit when n = 0;
  end loop;
  return v_zaehler;
end;
$f$;
revoke execute on function public.kunde_mandant_setzen(uuid, text) from public, anon;
grant execute on function public.kunde_mandant_setzen(uuid, text) to authenticated;

-- Website-Anfragen und Störungsmeldungen kommen ohne Person (Edge Function mit Dienstschlüssel). Das Mandat
-- bestimmt die Edge Function aus dem Schlüssel der Website (p.mandant) und setzt es hier für die ganze Abfrage,
-- damit Dubletten-Suche, Zuordnung und neue Datensätze im richtigen Mandat landen.
alter function public.lead_aus_website(jsonb) rename to lead_aus_website_kern;
alter function public.lead_aus_website_kern(jsonb) set schema intern;
alter function public.service_aus_website(jsonb) rename to service_aus_website_kern;
alter function public.service_aus_website_kern(jsonb) set schema intern;

create or replace function public.lead_aus_website(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.mandant', coalesce((select m.schluessel from public.mandanten m where m.schluessel = p ->> 'mandant'),
                                             'dimension'), true);
  return intern.lead_aus_website_kern(p - 'mandant');
end;
$$;

create or replace function public.service_aus_website(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.mandant', coalesce((select m.schluessel from public.mandanten m where m.schluessel = p ->> 'mandant'),
                                             'dimension'), true);
  return intern.service_aus_website_kern(p - 'mandant');
end;
$$;
revoke execute on function public.lead_aus_website(jsonb), public.service_aus_website(jsonb) from public, anon, authenticated;
grant execute on function public.lead_aus_website(jsonb), public.service_aus_website(jsonb) to service_role;

-- Reihenfolge fest vorgeben: mit den Mandats-Regeln wählt Postgres einen anderen Plan, «beste zuerst» hing
-- bisher nur am zufälligen Plan.
CREATE OR REPLACE FUNCTION public.grossprojekt_recherche_offen(p_limit integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ids uuid[];
begin
  -- Hängengebliebene (Abbruch des Zeitplans) nach einer Stunde wieder freigeben.
  update public.grossprojekte set recherche_stand = 'wartet'
   where recherche_stand = 'laeuft' and coalesce(recherche_am, erstellt_am) < now() - interval '1 hour';
  select coalesce(array_agg(id), '{}') into v_ids from (
    select id from public.grossprojekte
     where recherche_stand = 'wartet' and geloescht_am is null and stand in ('pruefen', 'beobachten')
     order by punkte desc, erstellt_am limit greatest(p_limit, 0)) x;
  update public.grossprojekte set recherche_stand = 'laeuft', recherche_am = now() where id = any (v_ids);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', g.id, 'titel', g.titel, 'sprache', g.sprache, 'strasse', g.strasse, 'plz', g.plz,
      'gemeinde', g.gemeinde, 'kanton', g.kanton, 'parzelle', g.parzelle, 'egid', g.egid, 'nutzung', g.nutzung,
      'bauherr', g.bauherr, 'bauherr_art', g.bauherr_art, 'beschreibung', g.beschreibung, 'quelle', g.quelle,
      'quell_url', g.quell_url, 'dachflaeche_m2', g.dachflaeche_m2, 'heizung', g.heizung,
      'heizung_jahr', g.heizung_jahr, 'baujahr', g.baujahr, 'wohnungen', g.wohnungen, 'art', g.art,
      'schaetzung', g.schaetzung, 'standort', s.name, 'grundflaeche_m2', g.grundflaeche_m2,
      'pv_bestand_kw', g.pv_bestand_kw, 'eignung', g.eignung - 'pruefungen') order by g.punkte desc, g.erstellt_am)
      from public.grossprojekte g left join public.standorte s on s.id = g.standort_id
     where g.id = any (v_ids)), '[]');
end
$function$;

select intern.mandatslogik_einrichten();
