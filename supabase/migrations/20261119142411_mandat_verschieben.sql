-- Jede Akte von Hand ins andere Mandat verschieben (Chris 16.12.2026, Entscheid 0068).
--
-- «Jeden Kunden, jeden Auftrag, jeden Lead … manuell von Dimension nach Halora. Beim Kunden muss alles Dazugehörige
-- mit.» Ein Auftrag ist eine Kette (Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service), darum wandert
-- immer die ganze Kette: von der gewählten Akte nach oben bis zum Lead, von dort alles, was daran hängt.
-- Kunde und Gebäude: Hat der Kunde im alten Mandat nichts mehr, zieht er mit. Hat er dort noch andere Aufträge
-- (z. B. alte Anlage bei Dimension, neue Batterie bei Halora), bleibt er dort und bekommt im neuen Mandat eine
-- Kopie, damit beide Seiten vollständig bleiben.

/** Fremdschlüssel einer Auftrags-Kette, denen das Verschieben nach oben folgt (Kunde, Gebäude, Firma nicht). */
create or replace function intern.mandat_kette_eltern()
returns table (spalte text, tabelle text)
language sql
immutable
as $$
  select e.spalte, e.tabelle from intern.mandant_eltern() e
   where e.tabelle in ('verkaufschancen', 'offerten', 'projekte', 'anlagen', 'service_faelle', 'rechnungen',
                       'wartungsvertraege', 'grossprojekte', 'ausschreibungen')
$$;

/** Eine Zeile einer Mandatstabelle als JSON (für Kunde/Gebäude einer Akte beim Verschieben). */
create or replace function intern.mandat_zeile(p_tabelle text, p_id uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v jsonb;
begin
  execute format('select to_jsonb(t) from public.%I t where t.id = $1', p_tabelle) into v using p_id;
  return v;
end;
$$;

/**
 * Hängt im alten Mandat noch etwas an Kunde/Gebäude, das nicht mitverschoben wird? Dann bleibt er dort und
 * bekommt im neuen Mandat eine Kopie. Liest die Auswahl aus der Tabelle mandat_wahl von mandat_verschieben.
 */
create or replace function intern.mandat_noch_gebraucht(p_tabelle text, p_id uuid, p_alt text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  t text;
  v_spalte text := case p_tabelle when 'kontakte' then 'kontakt_id' else 'objekt_id' end;
  v_ja boolean;
begin
  foreach t in array intern.mandatstabellen() loop
    continue when t = p_tabelle or t = 'firmen';
    if exists (select 1 from information_schema.columns c
                where c.table_schema = 'public' and c.table_name = t and c.column_name = v_spalte) then
      execute format('select exists (select 1 from public.%I c where c.%I = $1 and c.mandant = $2
                        and not exists (select 1 from pg_temp.mandat_wahl w where w.tabelle = %L and w.id = c.id))',
                     t, v_spalte, t)
        into v_ja using p_id, p_alt;
      if v_ja then
        return true;
      end if;
    end if;
  end loop;
  return false;
end;
$$;

/** Legt eine Kopie von Kunde oder Gebäude im neuen Mandat an (eindeutige Nummern neu) und gibt die neue ID. */
create or replace function intern.mandat_kopie(p_tabelle text, p_id uuid, p_mandant text, p_kontakt uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_spalten text;
  v_neu uuid := gen_random_uuid();
begin
  select string_agg(format('%I', c.column_name), ', ' order by c.ordinal_position) into v_spalten
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = p_tabelle and c.is_generated = 'NEVER' and c.is_identity = 'NO'
     and c.column_name not in ('id', 'mandant', 'kontakt_id', 'kundennummer', 'alt_id', 'abaninja_id',
                               'abmelde_schluessel', 'empfehlungs_code', 'erstellt_am', 'geaendert_am');
  if p_tabelle = 'objekte' then
    execute format('insert into public.objekte (id, mandant, kontakt_id, %s) select $1, $2, coalesce($4, kontakt_id), %s
                      from public.objekte where id = $3', v_spalten, v_spalten)
      using v_neu, p_mandant, p_id, p_kontakt;
  else
    execute format('insert into public.%I (id, mandant, %s) select $1, $2, %s from public.%I where id = $3',
                   p_tabelle, v_spalten, v_spalten, p_tabelle)
      using v_neu, p_mandant, p_id;
  end if;
  return v_neu;
end;
$$;

/**
 * Verschiebt eine Akte (Kunde, Lead, Offerte, Projekt, Werkvertrag, Rechnung, Service-Fall …) mit ihrer ganzen
 * Auftrags-Kette und allem, was daran hängt, ins Mandat p_mandant. Mit p_probe = true wird nur gezählt (für die
 * Rückfrage im Dialog). Antwort: {"zaehler": {tabelle: anzahl}, "kopiert": [{tabelle, name}]}.
 * Nur Administration, die in beiden Mandaten arbeitet. Läuft als «postgres», weil die Mandats-Regel sonst das
 * Schreiben ins andere Mandat verbietet.
 */
create or replace function public.mandat_verschieben(p_tabelle text, p_id uuid, p_mandant text,
                                                     p_probe boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
set client_min_messages = warning
as $f$
declare
  v_ich text[] := (select p.mandate from public.personen p where p.auth_user_id = auth.uid() and p.geloescht_am is null);
  v_alt text;
  t text;
  e record;
  r record;
  n int;
  k int;
  v_neu uuid;
  v_kopiert jsonb := '[]';
  v_zaehler jsonb;
begin
  if not intern.hat_recht('admin') then
    raise exception using errcode = '42501', message = 'mandat.kein_recht';
  end if;
  if not intern.ist_mandatstabelle(p_tabelle) or p_tabelle = 'firmen' then
    raise exception using errcode = 'P0001', message = 'mandat.nicht_erlaubt';
  end if;
  execute format('select mandant from public.%I where id = $1 and geloescht_am is null', p_tabelle) into v_alt using p_id;
  if v_alt is null or not (v_alt = any (v_ich) and p_mandant = any (v_ich)) then
    raise exception using errcode = 'P0001', message = 'mandat.nicht_erlaubt';
  end if;
  if v_alt = p_mandant then
    return jsonb_build_object('zaehler', '{}'::jsonb, 'kopiert', '[]'::jsonb);
  end if;

  create temp table if not exists mandat_wahl (tabelle text, id uuid, primary key (tabelle, id)) on commit drop;
  truncate mandat_wahl;
  insert into mandat_wahl values (p_tabelle, p_id);

  create temp table if not exists mandat_kopien (alt uuid primary key, neu uuid) on commit drop;
  truncate mandat_kopien;

  -- Bis nichts mehr dazukommt:
  -- 1. Nach oben: die Kette bis zum Anfang (Projekt → Offerte → Lead …).
  loop
    n := 0;
    for r in select distinct w.tabelle from mandat_wahl w loop
      for e in select * from intern.mandat_kette_eltern() x
                where exists (select 1 from information_schema.columns c
                               where c.table_schema = 'public' and c.table_name = r.tabelle and c.column_name = x.spalte) loop
        execute format('insert into mandat_wahl select %L, p.id from public.%I c join mandat_wahl w on w.tabelle = %L
                          and w.id = c.id join public.%I p on p.id = c.%I where p.mandant = $1 on conflict do nothing',
                       e.tabelle, r.tabelle, r.tabelle, e.tabelle, e.spalte)
          using v_alt;
        get diagnostics k = row_count;
        n := n + k;
      end loop;
    end loop;

    -- 2. Nach unten: alles, was an der Kette hängt (Fremdschlüssel und Bezüge wie Aufgaben, Dokumente, Verlauf).
    --    Kunde und Gebäude kommen hier nur dazu, wenn die gewählte Akte selbst der Kunde ist (Schritt 3).
    foreach t in array intern.mandatstabellen() loop
      continue when t in ('firmen', 'kontakte');
      for e in select * from intern.mandant_eltern() x
                where x.tabelle <> 'firmen' and exists (select 1 from information_schema.columns c
                   where c.table_schema = 'public' and c.table_name = t and c.column_name = x.spalte) loop
        execute format('insert into mandat_wahl select %L, c.id from public.%I c join mandat_wahl w on w.tabelle = %L
                          and w.id = c.%I where c.mandant = $1 on conflict do nothing', t, t, e.tabelle, e.spalte)
          using v_alt;
        get diagnostics k = row_count;
        n := n + k;
      end loop;
      if exists (select 1 from information_schema.columns c
                  where c.table_schema = 'public' and c.table_name = t and c.column_name = 'bezug_tabelle') then
        execute format('insert into mandat_wahl select %L, c.id from public.%I c join mandat_wahl w
                          on w.tabelle = c.bezug_tabelle and w.id = c.bezug_id where c.mandant = $1 on conflict do nothing',
                       t, t)
          using v_alt;
        get diagnostics k = row_count;
        n := n + k;
      end if;
    end loop;

    -- 3. Kunde und Gebäude der Kette: mitnehmen, wenn im alten Mandat sonst nichts mehr an ihnen hängt.
    for r in select x.tabelle, x.id from (
               select 'objekte' as tabelle, (c.z ->> 'objekt_id')::uuid as id
                 from mandat_wahl w, lateral intern.mandat_zeile(w.tabelle, w.id) c(z)
               union
               select 'kontakte', (c.z ->> 'kontakt_id')::uuid
                 from mandat_wahl w, lateral intern.mandat_zeile(w.tabelle, w.id) c(z)) x
              where x.id is not null
                and not exists (select 1 from mandat_wahl w where w.tabelle = x.tabelle and w.id = x.id) loop
      if not intern.mandat_noch_gebraucht(r.tabelle, r.id, v_alt) then
        execute format('insert into mandat_wahl select %L, id from public.%I where id = $1 and mandant = $2
                          on conflict do nothing', r.tabelle, r.tabelle)
          using r.id, v_alt;
        get diagnostics k = row_count;
        n := n + k;
      end if;
    end loop;
    exit when n = 0;
  end loop;

  select coalesce(jsonb_object_agg(z.tabelle, z.anzahl), '{}') into v_zaehler
    from (select w.tabelle, count(*) as anzahl from mandat_wahl w group by w.tabelle) z;

  -- 4. Was im alten Mandat noch gebraucht wird, wird kopiert (erst Kunden, dann Gebäude).
  for r in select x.tabelle, x.id from (
             select distinct 'kontakte' as tabelle, (c.z ->> 'kontakt_id')::uuid as id, 1 as folge
               from mandat_wahl w, lateral intern.mandat_zeile(w.tabelle, w.id) c(z)
             union
             select distinct 'objekte', (c.z ->> 'objekt_id')::uuid, 2
               from mandat_wahl w, lateral intern.mandat_zeile(w.tabelle, w.id) c(z)) x
            where x.id is not null
              and not exists (select 1 from mandat_wahl w where w.tabelle = x.tabelle and w.id = x.id)
            order by x.folge loop
    execute format('select %s from public.%I where id = $1',
                   case r.tabelle when 'kontakte' then 'coalesce(nullif(firma, ''''), concat_ws('' '', vorname, nachname))'
                                   else 'concat_ws('', '', strasse, ort)' end, r.tabelle)
      into t using r.id;
    v_kopiert := v_kopiert || jsonb_build_object('tabelle', r.tabelle, 'name', t);
    continue when p_probe;
    v_neu := intern.mandat_kopie(r.tabelle, r.id, p_mandant,
                                 (select m.neu from mandat_kopien m
                                   where r.tabelle = 'objekte'
                                     and m.alt = (select o.kontakt_id from public.objekte o where o.id = r.id)));
    insert into mandat_kopien values (r.id, v_neu);
    foreach t in array intern.mandatstabellen() loop
      if exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t
                    and c.column_name = case r.tabelle when 'kontakte' then 'kontakt_id' else 'objekt_id' end) then
        execute format('update public.%I c set %I = $1 from mandat_wahl w where w.tabelle = %L and w.id = c.id
                          and c.%I = $2', t, case r.tabelle when 'kontakte' then 'kontakt_id' else 'objekt_id' end, t,
                       case r.tabelle when 'kontakte' then 'kontakt_id' else 'objekt_id' end)
          using v_neu, r.id;
      end if;
    end loop;
  end loop;

  if not p_probe then
    for r in select distinct w.tabelle from mandat_wahl w loop
      execute format('update public.%I c set mandant = $1 from mandat_wahl w where w.tabelle = %L and w.id = c.id',
                     r.tabelle, r.tabelle)
        using p_mandant;
    end loop;
  end if;
  return jsonb_build_object('zaehler', v_zaehler, 'kopiert', v_kopiert);
end;
$f$;
revoke execute on function public.mandat_verschieben(text, uuid, text, boolean) from public, anon;
grant execute on function public.mandat_verschieben(text, uuid, text, boolean) to authenticated;

/** Kunde mit allem, was daran hängt, ins andere Mandat (Knopf in der Kundenakte). */
create or replace function public.kunde_mandant_setzen(p_kontakt uuid, p_mandant text)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.mandat_verschieben('kontakte', p_kontakt, p_mandant) -> 'zaehler'
$$;

select intern.mandatslogik_einrichten();
