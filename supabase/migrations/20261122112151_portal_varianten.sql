-- Kundenportal: Varianten A/B/C einer Offerte (Chris, 1.1.2027: Richtofferten und definitive Offerten «mit
-- Optionen/verschiedenen Varianten»). Die Varianten selbst pflegt der Bereich Offerten (`offerten.varianten`,
-- `offerten.variante`). Hier: was der Kunde davon sieht, dass er eine wählen kann, und dass die Auswahl der
-- Optionen immer zur gewählten Variante passt.
--
-- Regeln:
--   * Der Kunde sieht die Varianten einer Offerte, sobald deren Fassung fürs Portal freigegeben ist: Titel,
--     Leistung, Batterie, Text und Preis inkl. MWST, dazu das PDF jeder Variante, wenn eines hinterlegt ist.
--   * Bei einer Richtofferte sind es Richtpreise zum Vergleichen, wählen lässt sich nichts.
--   * Bei einer Offerte wählt der Kunde eine Variante, solange nichts bestellt, kein Wunsch offen und kein
--     Werkvertrag da ist. Die Wahl tut dasselbe wie im CRM (`offerte_angaben_setzen`): Betrag, Leistung, Batterie
--     und Stückliste der Offerte kommen aus der Variante. Verlauf und Glocke sagen es der zuständigen Person.
--   * «Zusammenstellen» gibt es erst mit gewählter Variante. Der Berater prüft die Regeln einmal für die
--     Komponenten aller Varianten; wechselt die Variante (im Portal oder im CRM), gelten dieselben Regeln für die
--     Komponenten der neuen Variante. Ohne solche Regeln wird die Auswahl beim Wechsel ausgeschaltet, bis jemand
--     sie neu prüft: nie wählt jemand etwas nach Regeln, die für eine andere Stückliste gedacht waren.

/** Die optionalen Komponenten einer Stückliste, so wie Eturnity sie liefert (Schlüssel aus Gruppe und Bezeichnung). */
create or replace function intern.portal_optionen_aus(p_stueckliste jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', x.k, 'name', x.name, 'gruppe', x.gruppe, 'typ', x.typ, 'menge', x.menge,
           'einheit', x.einheit, 'preis_rappen', x.preis, 'preis_inkl_rappen', intern.portal_inkl(x.preis)) order by x.nr),
         '[]'::jsonb)
    from (
      select y.nr, y.name, y.gruppe, y.typ, y.menge, y.einheit, y.preis,
             y.h || case when row_number() over (partition by y.h order by y.nr) > 1
                         then '-' || row_number() over (partition by y.h order by y.nr) else '' end as k
        from (
          select p.nr, trim(p.pos ->> 'bezeichnung') as name, trim(coalesce(p.pos ->> 'gruppe', '')) as gruppe,
                 coalesce(nullif(p.pos ->> 'typ', ''), 'sonst') as typ,
                 p.pos -> 'menge' as menge, p.pos ->> 'einheit' as einheit, (p.pos ->> 'preis_rappen')::bigint as preis,
                 left(md5(lower(trim(coalesce(p.pos ->> 'gruppe', ''))) || '|' || lower(trim(p.pos ->> 'bezeichnung'))), 10) as h
            from jsonb_array_elements(case when jsonb_typeof(p_stueckliste) = 'array' then p_stueckliste else '[]'::jsonb end)
                   with ordinality as p(pos, nr)
           where p.pos ->> 'optional' = 'true'
             and trim(coalesce(p.pos ->> 'bezeichnung', '')) <> ''
             -- Ohne Preis ist nichts wählbar: das Portal erfindet keinen.
             and coalesce(p.pos ->> 'preis_rappen', '') ~ '^[1-9][0-9]{0,11}$'
        ) y
    ) x
$$;

/** Wie bisher, nur über die gemeinsame Rechnung: eine Stelle bestimmt die Schlüssel. */
create or replace function intern.portal_optionen(p_offerte uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select intern.portal_optionen_aus(o.stueckliste) from public.offerten o
                    where o.id = p_offerte and o.geloescht_am is null), '[]'::jsonb)
$$;

/** Die Varianten einer Offerte als kurze Liste (Buchstabe, Titel); leer, wenn es keine gültige Liste gibt. */
create or replace function intern.portal_varianten_kurz(o public.offerten) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce((select jsonb_agg(jsonb_build_object('k', x ->> 'k', 'titel', nullif(trim(x ->> 'titel'), '')) order by n)
                     from jsonb_array_elements(case when jsonb_typeof(o.varianten) = 'array' then o.varianten else '[]'::jsonb end)
                            with ordinality as e(x, n)
                    where nullif(trim(coalesce(x ->> 'k', '')), '') is not null), '[]'::jsonb)
$$;

/** Welche Variante heute in der Offerte steht: die gewählte, sonst die erste (so rechnet auch `offerte_angaben_setzen`). */
create or replace function intern.portal_variante_jetzt(o public.offerten) returns text
language sql immutable set search_path = '' as $$
  select coalesce(o.variante, intern.portal_varianten_kurz(o) -> 0 ->> 'k')
$$;

/**
 * Die optionalen Komponenten über alle Varianten hinweg, jede einmal, mit den Varianten, in denen sie vorkommt.
 * Ohne Varianten genau das, was `portal_optionen` liefert.
 */
create or replace function intern.portal_optionen_alle(o public.offerten) returns jsonb
language sql stable security definer set search_path = '' as $$
  with quellen as (
    select 0 as rang, coalesce(intern.portal_variante_jetzt(o), '') as variante, o.stueckliste as liste
    union all
    select n::int, x ->> 'k', x -> 'stueckliste'
      from jsonb_array_elements(case when jsonb_typeof(o.varianten) = 'array' then o.varianten else '[]'::jsonb end)
             with ordinality as e(x, n)
     where jsonb_typeof(x -> 'stueckliste') = 'array'
       and jsonb_array_length(intern.portal_varianten_kurz(o)) > 1
       and x ->> 'k' is distinct from intern.portal_variante_jetzt(o)
  ), alle as (
    select q.rang, q.variante, e.opt, e.nr
      from quellen q cross join lateral jsonb_array_elements(intern.portal_optionen_aus(q.liste)) with ordinality as e(opt, nr)
  )
  select coalesce(jsonb_agg(case when jsonb_array_length(intern.portal_varianten_kurz(o)) > 1
                                 then y.opt || jsonb_build_object('varianten', y.vs) else y.opt end
                            order by y.rang, y.nr), '[]'::jsonb)
    from (select (array_agg(a.opt order by a.rang, a.nr))[1] as opt, min(a.rang) as rang,
                 (array_agg(a.nr order by a.rang, a.nr))[1] as nr,
                 to_jsonb(array_agg(distinct a.variante order by a.variante)) as vs
            from alle a group by a.opt ->> 'k') y
$$;

/** Was sich wählen lässt: was nichts braucht oder etwas Erreichbares braucht, mit dem es zusammengeht. */
create or replace function intern.portal_wahl_erreichbar(p_ks text[], p_braucht jsonb, p_nicht jsonb) returns text[]
language plpgsql immutable set search_path = '' as $$
declare
  erreichbar text[] := '{}';
  vorher integer := -1;
begin
  while coalesce(array_length(erreichbar, 1), 0) <> vorher loop
    vorher := coalesce(array_length(erreichbar, 1), 0);
    select coalesce(array_agg(k.k), '{}') into erreichbar
      from unnest(p_ks) k(k)
     where k.k = any (erreichbar)
        or jsonb_array_length(coalesce(p_braucht -> k.k, '[]'::jsonb)) = 0
        or exists (select 1 from jsonb_array_elements_text(p_braucht -> k.k) b(k)
                    where b.k = any (erreichbar)
                      and not p_nicht @> jsonb_build_array(jsonb_build_array(least(k.k, b.k), greatest(k.k, b.k))));
  end loop;
  return erreichbar;
end
$$;

/**
 * Die Auswahl, wie sie für eine Stückliste gilt: deren optionale Komponenten und von den geprüften Regeln, was
 * dazu passt. Braucht eine Komponente etwas, das es in dieser Stückliste nicht gibt, ist sie hier nicht wählbar.
 */
create or replace function intern.portal_wahl_ableiten(p_regeln jsonb, p_stueckliste jsonb, p_grund bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  opt jsonb := intern.portal_optionen_aus(p_stueckliste);
  da text[];
  fest text[];
  ks text[];
  braucht jsonb;
  nicht jsonb;
begin
  -- Was in dieser Variante fest dabei ist (gleicher Schlüssel wie bei den Optionen, ohne Zähler).
  select coalesce(array_agg(distinct left(md5(lower(trim(coalesce(p ->> 'gruppe', ''))) || '|' || lower(trim(p ->> 'bezeichnung'))), 10)), '{}')
    into fest
    from jsonb_array_elements(case when jsonb_typeof(p_stueckliste) = 'array' then p_stueckliste else '[]'::jsonb end) p
   where coalesce(p ->> 'optional', '') <> 'true' and trim(coalesce(p ->> 'bezeichnung', '')) <> '';
  -- Wählbar ist hier nur, was nicht mit etwas fest Eingebautem kollidiert (zweiter Speicher neben dem festen).
  select coalesce(array_agg(x ->> 'k'), '{}') into da
    from jsonb_array_elements(opt) x
   where not exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)
                      where (n.paar ->> 0 = x ->> 'k' and split_part(n.paar ->> 1, '-', 1) = any (fest))
                         or (n.paar ->> 1 = x ->> 'k' and split_part(n.paar ->> 0, '-', 1) = any (fest)));
  select coalesce(jsonb_agg(n.paar order by n.paar ->> 0, n.paar ->> 1), '[]'::jsonb) into nicht
    from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)
   where n.paar ->> 0 = any (da) and n.paar ->> 1 = any (da);
  -- «Geht nur mit …»: Ist etwas davon in dieser Variante fest dabei, ist die Bedingung erfüllt. Sonst zählt, was es
  -- hier zu wählen gibt. Bleibt davon nichts, steht ein Schlüssel da, den es nie gibt: so gilt die Komponente als
  -- nicht erreichbar, statt plötzlich frei wählbar zu sein.
  select coalesce(jsonb_object_agg(e.key, coalesce(
           (select jsonb_agg(b.k order by b.k) from jsonb_array_elements_text(e.value) b(k) where b.k = any (da)),
           '["-"]'::jsonb)), '{}'::jsonb) into braucht
    from jsonb_each(coalesce(p_regeln -> 'braucht', '{}'::jsonb)) e
   where e.key = any (da) and jsonb_typeof(e.value) = 'array' and jsonb_array_length(e.value) > 0
     and not exists (select 1 from jsonb_array_elements_text(e.value) b(k) where split_part(b.k, '-', 1) = any (fest));
  ks := intern.portal_wahl_erreichbar(da, braucht, nicht);
  return jsonb_build_object(
    'grund_rappen', p_grund,
    'optionen', coalesce((select jsonb_agg(x order by n) from jsonb_array_elements(opt) with ordinality as e(x, n)
                           where x ->> 'k' = any (ks)), '[]'::jsonb),
    'braucht', coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(braucht) e where e.key = any (ks)), '{}'::jsonb),
    'nicht_mit', coalesce((select jsonb_agg(n.paar order by n.paar ->> 0, n.paar ->> 1) from jsonb_array_elements(nicht) n(paar)
                            where n.paar ->> 0 = any (ks) and n.paar ->> 1 = any (ks)), '[]'::jsonb),
    'empfohlen', coalesce((select jsonb_agg(e.k order by e.k) from jsonb_array_elements_text(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) e(k)
                            where e.k = any (ks)), '[]'::jsonb),
    'zusammen', coalesce((select jsonb_agg(n.paar order by n.paar ->> 0, n.paar ->> 1)
                            from jsonb_array_elements(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) n(paar)
                           where n.paar ->> 0 = any (ks) and n.paar ->> 1 = any (ks)), '[]'::jsonb));
end
$$;

/** Je Variante mit eigener Stückliste: die Schlüssel, die dort nach den heutigen Regeln wählbar sind. */
create or replace function intern.portal_wahl_je_variante(o public.offerten) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(q.k, (
           select coalesce(jsonb_agg(x ->> 'k'), '[]'::jsonb)
             from jsonb_array_elements(intern.portal_wahl_ableiten(
                    coalesce(o.portal_wahl -> 'regeln', o.portal_wahl, '{}'::jsonb), q.liste, 0) -> 'optionen') x)), '{}'::jsonb)
    from (
      select x ->> 'k' as k,
             case when x ->> 'k' = intern.portal_variante_jetzt(o) then o.stueckliste else x -> 'stueckliste' end as liste
        from jsonb_array_elements(case when jsonb_typeof(o.varianten) = 'array' then o.varianten else '[]'::jsonb end) x
       where jsonb_array_length(intern.portal_varianten_kurz(o)) > 1
         and nullif(trim(coalesce(x ->> 'k', '')), '') is not null
    ) q
   where jsonb_typeof(q.liste) = 'array'
$$;

/** Wechselt die Variante einer Offerte, gilt die Auswahl im Portal für die Komponenten der neuen Variante oder gar nicht mehr. */
create or replace function intern.portal_variante_gewechselt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Ohne gewählte Variante zeigt das Portal die Auswahl ohnehin nicht; beim nächsten Wählen wird neu abgeleitet.
  if new.variante is not distinct from old.variante or new.variante is null or not new.portal_wahl ? 'fassung_id' then
    return new;
  end if;
  -- Ableiten geht nur, wenn die neue Variante ihre eigene Stückliste mitbringt (dann ist sie jetzt die der Offerte).
  -- Sonst stünde noch die Stückliste der alten Variante da, und die Optionen gehörten zur falschen.
  if new.portal_wahl ? 'regeln' and jsonb_typeof(new.stueckliste) = 'array'
     and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(new.varianten) = 'array' then new.varianten else '[]'::jsonb end) x
                  where x ->> 'k' = new.variante and jsonb_typeof(x -> 'stueckliste') = 'array') then
    new.portal_wahl := (new.portal_wahl - array['grund_rappen', 'optionen', 'braucht', 'nicht_mit', 'empfohlen', 'zusammen'])
                       || intern.portal_wahl_ableiten(new.portal_wahl -> 'regeln', new.stueckliste, new.betrag_rappen);
  else
    -- Regeln nur für die alte Stückliste geprüft: aus, bis jemand sie neu prüft.
    new.portal_wahl := new.portal_wahl - array['fassung_id', 'geprueft_am', 'geprueft_von'];
  end if;
  return new;
end
$$;
drop trigger if exists portal_variante on public.offerten;
create trigger portal_variante before update of variante on public.offerten
  for each row execute function intern.portal_variante_gewechselt();

CREATE OR REPLACE FUNCTION public.offerte_portal_wahl(p_offerte uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  f uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  return jsonb_build_object(
    -- Mit Varianten: die Komponenten aller Varianten (jede einmal) und die Regeln, wie sie für alle geprüft sind.
    'optionen', intern.portal_optionen_alle(o),
    'braucht', coalesce(o.portal_wahl -> 'regeln' -> 'braucht', o.portal_wahl -> 'braucht', '{}'::jsonb),
    'nicht_mit', coalesce(o.portal_wahl -> 'regeln' -> 'nicht_mit', o.portal_wahl -> 'nicht_mit', '[]'::jsonb),
    'empfohlen', coalesce(o.portal_wahl -> 'regeln' -> 'empfohlen', o.portal_wahl -> 'empfohlen', '[]'::jsonb),
    'varianten', intern.portal_varianten_kurz(o),
    'variante', o.variante,
    -- Je Variante, was der Kunde dort nach den Regeln wählen kann (der Berater sieht, wo etwas wegfällt).
    'je_variante', intern.portal_wahl_je_variante(o),
    -- Varianten derselben Art gehen nie zusammen, ausser der Berater hat das Paar ausdrücklich erlaubt.
    'gleiche_art', intern.portal_gleiche_art(intern.portal_optionen_alle(o)),
    'zusammen', coalesce(o.portal_wahl -> 'regeln' -> 'zusammen', o.portal_wahl -> 'zusammen', '[]'::jsonb),
    'fassung_id', f,
    -- Gilt nur für genau die Fassung, für die sie freigeschaltet wurde.
    'aktiv', f is not null and coalesce(o.portal_wahl ->> 'fassung_id' = f::text, false),
    'geprueft_am', o.portal_wahl -> 'geprueft_am',
    'grund_inkl_rappen', intern.portal_inkl(o.betrag_rappen),
    'vertrag', intern.portal_vertrag_fuer_berater(o, f),
    -- Der letzte Wunsch des Kunden aus dem Portal, solange ihn niemand beantwortet hat.
    'wunsch', (select jsonb_build_object('am', a.erstellt_am, 'text', a.text, 'auswahl', a.wunsch -> 'auswahl',
                      'aufgabe_id', a.aufgabe_id, 'offen', a.beantwortet_am is null)
                 from public.portal_anliegen a
                where a.wunsch ->> 'offerte_id' = o.id::text and a.geloescht_am is null
                order by a.erstellt_am desc limit 1));
end
$function$;

CREATE OR REPLACE FUNCTION public.offerte_portal_wahl_setzen(p_offerte uuid, p_regeln jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  opt jsonb;
  ks text[];
  f uuid;
  braucht jsonb := '{}'::jsonb;
  nicht jsonb := '[]'::jsonb;
  empf jsonb := '[]'::jsonb;
  zus jsonb := '[]'::jsonb;
  r record;
  erreichbar text[] := '{}';
  vorher integer := -1;
  neu jsonb;
  ve jsonb;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if not intern.portal_an(o.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;

  if coalesce((p_regeln ->> 'aus')::boolean, false) then
    -- Ausschalten: die Regeln bleiben als Vorschlag stehen, im Portal gilt wieder nur das Dokument.
    update public.offerten set portal_wahl = portal_wahl - array['fassung_id', 'geprueft_am', 'geprueft_von'] where id = p_offerte;
    return public.offerte_portal_wahl(p_offerte);
  end if;

  -- Mit Varianten prüft der Berater die Regeln einmal für die Komponenten aller Varianten.
  opt := intern.portal_optionen_alle(o);
  if jsonb_array_length(opt) = 0 then raise exception using errcode = 'P0001', message = 'wahl.keine_optionen'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  if f is null then raise exception using errcode = 'P0001', message = 'wahl.keine_fassung'; end if;
  select array_agg(x ->> 'k') into ks from jsonb_array_elements(opt) x;

  -- «Geht nur mit …»: nur bekannte Komponenten, nie sich selbst.
  for r in select e.key as k, e.value as liste from jsonb_each(coalesce(p_regeln -> 'braucht', '{}'::jsonb)) e loop
    if jsonb_typeof(r.liste) <> 'array' or not r.k = any (ks)
       or exists (select 1 from jsonb_array_elements_text(r.liste) b(k) where not b.k = any (ks) or b.k = r.k) then
      raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
    end if;
    if jsonb_array_length(r.liste) > 0 then
      braucht := braucht || jsonb_build_object(r.k, (select jsonb_agg(distinct b.k) from jsonb_array_elements_text(r.liste) b(k)));
    end if;
  end loop;
  -- «Geht nicht zusammen mit …»: Paare, jedes einmal, kleinerer Schlüssel zuerst.
  if jsonb_typeof(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)
                 where jsonb_typeof(n.paar) <> 'array' or jsonb_array_length(n.paar) <> 2
                    or not (n.paar ->> 0) = any (ks) or not (n.paar ->> 1) = any (ks) or n.paar ->> 0 = n.paar ->> 1) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(jsonb_build_array(x.a, x.b) order by x.a, x.b), '[]'::jsonb) into nicht
    from (select distinct least(n.paar ->> 0, n.paar ->> 1) as a, greatest(n.paar ->> 0, n.paar ->> 1) as b
            from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)) x;
  -- Zwei Varianten derselben Art (zwei Speicher, zwei Wechselrichter …) gehen nie zusammen, auch wenn niemand es
  -- ankreuzt. Nur ein Paar, das der Berater ausdrücklich erlaubt (`zusammen`), darf der Kunde beides wählen.
  if jsonb_typeof(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) n(paar)
                 where jsonb_typeof(n.paar) <> 'array' or jsonb_array_length(n.paar) <> 2
                    or not (n.paar ->> 0) = any (ks) or not (n.paar ->> 1) = any (ks) or n.paar ->> 0 = n.paar ->> 1) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(g.paar order by g.paar ->> 0, g.paar ->> 1), '[]'::jsonb) into zus
    from jsonb_array_elements(intern.portal_gleiche_art(opt)) g(paar)
   where not nicht @> jsonb_build_array(g.paar)
     and exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) n(paar)
                  where least(n.paar ->> 0, n.paar ->> 1) = g.paar ->> 0 and greatest(n.paar ->> 0, n.paar ->> 1) = g.paar ->> 1);
  select coalesce(jsonb_agg(x.paar order by x.paar ->> 0, x.paar ->> 1), '[]'::jsonb) into nicht
    from (select n.paar from jsonb_array_elements(nicht) n(paar)
          union
          select g.paar from jsonb_array_elements(intern.portal_gleiche_art(opt)) g(paar)
           where not zus @> jsonb_build_array(g.paar)) x;
  if jsonb_typeof(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements_text(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) e(k) where not e.k = any (ks)) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(distinct e.k), '[]'::jsonb) into empf
    from jsonb_array_elements_text(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) e(k);

  -- Lässt sich jede Komponente überhaupt wählen? Erreichbar ist, was nichts braucht oder etwas Erreichbares braucht,
  -- mit dem es zusammengeht. Ein Kreis («A nur mit B, B nur mit A») bliebe sonst im Portal für immer gesperrt.
  while coalesce(array_length(erreichbar, 1), 0) <> vorher loop
    vorher := coalesce(array_length(erreichbar, 1), 0);
    select coalesce(array_agg(k.k), '{}') into erreichbar
      from unnest(ks) k(k)
     where k.k = any (erreichbar)
        or not braucht ? k.k
        or exists (select 1 from jsonb_array_elements_text(braucht -> k.k) b(k)
                    where b.k = any (erreichbar)
                      and not nicht @> jsonb_build_array(jsonb_build_array(least(k.k, b.k), greatest(k.k, b.k))));
  end loop;
  if coalesce(array_length(erreichbar, 1), 0) <> array_length(ks, 1) then
    raise exception using errcode = 'P0001', message = 'wahl.nie_waehlbar';
  end if;

  -- «Werkvertrag gleich unterschreiben»: nur wenn mitgeschickt, sonst bleibt, was galt.
  ve := case when p_regeln ? 'vertrag' then intern.portal_vertrag_regel(o, p_regeln -> 'vertrag') else o.portal_wahl -> 'vertrag' end;
  if jsonb_array_length(intern.portal_varianten_kurz(o)) > 1 then
    -- Mehrere Varianten: die geprüften Regeln gelten für alle (`regeln`); oben steht, was für die Variante gilt,
    -- die heute in der Offerte steht. Wechselt die Variante, leitet der Trigger `portal_variante` neu ab.
    neu := jsonb_build_object('fassung_id', f, 'geprueft_am', now(), 'geprueft_von', intern.meine_person_id(),
             'regeln', jsonb_build_object('braucht', braucht, 'nicht_mit', nicht, 'empfohlen', empf, 'zusammen', zus))
           || intern.portal_wahl_ableiten(
                jsonb_build_object('braucht', braucht, 'nicht_mit', nicht, 'empfohlen', empf, 'zusammen', zus),
                o.stueckliste, o.betrag_rappen)
           || case when ve is null then '{}'::jsonb else jsonb_build_object('vertrag', ve) end;
  else
    neu := jsonb_build_object('fassung_id', f, 'geprueft_am', now(), 'geprueft_von', intern.meine_person_id(),
      'grund_rappen', o.betrag_rappen, 'optionen', opt, 'braucht', braucht, 'nicht_mit', nicht, 'empfohlen', empf,
      'zusammen', zus) || case when ve is null then '{}'::jsonb else jsonb_build_object('vertrag', ve) end;
  end if;
  update public.offerten set portal_wahl = neu where id = p_offerte;
  -- Wer unterschreiben soll, erfährt es (ausser er schaltet selbst frei).
  if coalesce((ve ->> 'aktiv')::boolean, false) and (ve ->> 'unterzeichner_id')::uuid is distinct from intern.meine_person_id()
     and ve is distinct from o.portal_wahl -> 'vertrag' then
    perform intern.glocke(array[(ve ->> 'unterzeichner_id')::uuid], 'info',
      'Werkvertrag im Portal mit Ihrer Unterschrift', 'Contrat dans le portail avec votre signature',
      'Offerte ' || o.nummer || ': Der Kunde kann den Werkvertrag im Kundenportal abschliessen. Ihre hinterlegte Unterschrift steht dann im Vertrag.',
      'Offre ' || o.nummer || ' : le client peut conclure le contrat dans le portail. Votre signature enregistrée y figurera.',
      '/quotes?offerte=' || o.id);
  end if;
  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
    'Offerte ' || o.nummer || ': Auswahl im Kundenportal freigeschaltet (' || jsonb_array_length(opt) || ' Optionen)',
    jsonb_build_object('portal', true, 'offerte_id', p_offerte, 'fassung_id', f));
  return public.offerte_portal_wahl(p_offerte);
end
$function$;

CREATE OR REPLACE FUNCTION intern.portal_wahl_fuer(p_zugang uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('wahl', coalesce((
    select jsonb_agg(jsonb_build_object(
             'fassung_id', d.id, 'titel', d.titel, 'annahme_bis', d.annahme_bis,
             'grund_inkl_rappen', intern.portal_inkl((o.portal_wahl ->> 'grund_rappen')::bigint),
             'mwst', public.mwst_satz(),
             'optionen', (select jsonb_agg(jsonb_build_object('k', x ->> 'k', 'name', x ->> 'name', 'gruppe', x ->> 'gruppe',
                                   'menge', x -> 'menge', 'einheit', x ->> 'einheit', 'preis_inkl_rappen', x -> 'preis_inkl_rappen',
                                   'braucht', coalesce(o.portal_wahl -> 'braucht' -> (x ->> 'k'), '[]'::jsonb),
                                   'nicht_mit', coalesce((select jsonb_agg(case when n.paar ->> 0 = x ->> 'k' then n.paar -> 1 else n.paar -> 0 end)
                                                            from jsonb_array_elements(o.portal_wahl -> 'nicht_mit') n(paar)
                                                           where n.paar ? (x ->> 'k')), '[]'::jsonb),
                                   'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb) ? (x ->> 'k'))
                                   order by ord)
                            from jsonb_array_elements(o.portal_wahl -> 'optionen') with ordinality as t(x, ord)),
             'vertrag', intern.portal_vertrag_stand(o.id, p_zugang),
             'wunsch', (select jsonb_build_object('id', a.id, 'am', a.erstellt_am, 'auswahl', a.wunsch -> 'auswahl',
                                 'summe_inkl_rappen', a.wunsch -> 'summe_inkl_rappen', 'bemerkung', a.wunsch -> 'bemerkung',
                                 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis,
                                 'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
                                 'beantwortet_von', (select p.name from public.personen p where p.id = a.beantwortet_von))
                          from public.portal_anliegen a
                         where a.fassung_id = d.id and a.wunsch is not null and a.geloescht_am is null
                         order by a.erstellt_am desc limit 1))
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten o on o.id = f.bezug_id and o.geloescht_am is null
     where d.art = 'offerte' and d.offen and o.portal_wahl ->> 'fassung_id' = d.id::text
       and not o.richtofferte
       -- Mit mehreren Varianten gibt es die Auswahl erst, wenn eine gewählt ist: sonst stellte die Kundin etwas
       -- zusammen, ohne zu wissen, für welche Variante.
       and (jsonb_array_length(intern.portal_varianten_kurz(o)) <= 1
            or exists (select 1 from jsonb_array_elements(intern.portal_varianten_kurz(o)) x where x ->> 'k' = o.variante))
       -- Ist die Offerte angenommen oder ein Werkvertrag dazu unterschrieben, der nicht aus dieser Auswahl
       -- entstand (im Büro erstellt), gibt es nichts mehr zusammenzustellen. Sonst stünde Gewähltes als
       -- «nicht bestellt» neben dem unterschriebenen Vertrag.
       and (exists (select 1 from public.werkvertraege w
                     where w.offerte_id = o.id and w.geloescht_am is null and w.portal is not null)
            or (o.status is distinct from 'angenommen'
                and not exists (select 1 from public.werkvertraege w
                                 where w.offerte_id = o.id and w.geloescht_am is null and w.status = 'unterschrieben')))),
    '[]'::jsonb))
$function$;

/** Warum sich die Variante im Portal nicht (mehr) wählen lässt; leer = wählbar. */
create or replace function intern.portal_variante_fest(o public.offerten, p_annahme_bis timestamptz) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when o.richtofferte then 'richtpreis'
    when jsonb_array_length(intern.portal_varianten_kurz(o)) <= 1 then 'keine'
    when o.status in ('angenommen', 'verloren') then 'zu'
    when p_annahme_bis is not null and p_annahme_bis <= now() then 'abgelaufen'
    when exists (select 1 from public.werkvertraege w where w.offerte_id = o.id and w.geloescht_am is null) then 'vertrag'
    when exists (select 1 from public.portal_anliegen a
                  where a.wunsch ->> 'offerte_id' = o.id::text and a.antwort is null and a.geloescht_am is null) then 'wunsch'
    else '' end
$$;

/** Die Varianten der Offerten, die der Zugang im Portal sieht (nur Offerten mit mehr als einer Variante). */
create or replace function intern.portal_varianten_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('varianten', coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'fassung_id', d.id, 'richtpreis', case when o.richtofferte then true end,
             'gewaehlt', (select x ->> 'k' from jsonb_array_elements(intern.portal_varianten_kurz(o)) x
                           where x ->> 'k' = o.variante and not o.richtofferte),
             'fest', nullif(intern.portal_variante_fest(o, d.annahme_bis), ''),
             'mwst', public.mwst_satz(),
             'liste', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                'k', x ->> 'k', 'titel', nullif(trim(x ->> 'titel'), ''),
                                'kwp', case when coalesce(x ->> 'kwp', '') ~ '^[0-9]+([.][0-9]+)?$' then (x ->> 'kwp')::numeric end,
                                'batterie', nullif(trim(x ->> 'batterie'), ''),
                                'text', nullif(left(trim(x ->> 'text'), 600), ''),
                                'preis_inkl_rappen', case when coalesce(x ->> 'betrag_rappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                          then intern.portal_inkl((x ->> 'betrag_rappen')::bigint) end,
                                'pdf', case when exists (
                                         select 1 from public.dokumente k
                                          where k.id::text = x ->> 'dokument_id' and k.geloescht_am is null
                                            and k.bezug_tabelle = 'offerten' and k.bezug_id = o.id and k.mandant = o.mandant
                                            and k.speicher = 'intern' and k.speicher_pfad is not null
                                            and k.mime_typ = 'application/pdf') then true end)) order by n)
                         from jsonb_array_elements(o.varianten) with ordinality as e(x, n)
                        where nullif(trim(coalesce(x ->> 'k', '')), '') is not null)))
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten o on o.id = f.bezug_id and o.geloescht_am is null
     where d.art = 'offerte' and d.offen and jsonb_array_length(intern.portal_varianten_kurz(o)) > 1), '[]'::jsonb))
$$;

create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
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
                 where z.id = p_zugang))
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

/** Der Kunde wählt im Portal eine Variante. Wiederholbar: dieselbe Variante nochmals ändert nichts. */
create or replace function public.portal_variante_waehlen(p_token text, p_fassung uuid, p_k text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  f public.dokument_fassungen;
  o public.offerten;
  gew jsonb;
  jetzt text;
  liste jsonb;
  grund text;
  v_person uuid;
begin
  select x.* into f from intern.portal_dokumente_fuer(z_id) d join public.dokument_fassungen x on x.id = d.id
   where d.id = p_fassung and d.art = 'offerte' and d.offen;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select * into o from public.offerten where id = f.bezug_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select x into gew from jsonb_array_elements(case when jsonb_typeof(o.varianten) = 'array' then o.varianten else '[]'::jsonb end) x
   where x ->> 'k' = p_k limit 1;
  if gew is null then raise exception using errcode = 'P0001', message = 'portal.variante_unbekannt'; end if;
  if o.variante = p_k then return jsonb_build_object('ok', true, 'doppelt', true); end if;
  grund := intern.portal_variante_fest(o, f.annahme_bis);
  if grund <> '' then raise exception using errcode = 'P0001', message = 'portal.variante_fest'; end if;

  -- Wie im CRM: die Variante, die heute in der Offerte steht, behält deren Stückliste, bevor eine andere sie ersetzt.
  jetzt := intern.portal_variante_jetzt(o);
  liste := (select jsonb_agg(case when x ->> 'k' = jetzt and x -> 'stueckliste' is null and o.stueckliste is not null
                                  then x || jsonb_build_object('stueckliste', o.stueckliste) else x end order by n)
              from jsonb_array_elements(o.varianten) with ordinality as e(x, n));
  update public.offerten set
    varianten = liste,
    variante = p_k,
    betrag_rappen = coalesce(nullif(gew ->> 'betrag_rappen', '')::bigint, betrag_rappen),
    leistung_kwp = coalesce(nullif(gew ->> 'kwp', '')::numeric, leistung_kwp),
    batterie = nullif(gew ->> 'batterie', ''),
    stueckliste = case when jsonb_typeof(gew -> 'stueckliste') = 'array' then gew -> 'stueckliste' else stueckliste end
  where id = o.id;

  perform intern.portal_vermerk(z_id, 'kunde', 'variante_gewaehlt',
    jsonb_build_object('offerte_id', o.id, 'fassung_id', f.id, 'variante', p_k));
  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
    format('Offerte %s: Variante %s im Kundenportal gewählt', o.nummer, p_k),
    jsonb_build_object('portal', true, 'offerte_id', o.id, 'variante', p_k));
  v_person := coalesce(o.verantwortlich_id, intern.portal_zustaendig(o.kontakt_id, o.objekt_id));
  if v_person is not null then
    perform intern.glocke(array[v_person], 'info',
      'Variante im Kundenportal gewählt', 'Variante choisie dans le portail client',
      format('Offerte %s: Der Kunde hat Variante %s gewählt. Betrag, Leistung und Stückliste der Offerte sind die dieser Variante.', o.nummer, p_k),
      format('Offre %s : le client a choisi la variante %s. Montant, puissance et liste de pièces de l’offre sont ceux de cette variante.', o.nummer, p_k),
      '/quotes?offerte=' || o.id);
  end if;
  return jsonb_build_object('ok', true);
end
$$;

/** Das PDF einer Variante: nur zu einer Offerte, die der Zugang im Portal sieht. Jedes Öffnen steht im Protokoll. */
create or replace function public.portal_variante_datei(p_token text, p_fassung uuid, p_k text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  o public.offerten;
  k public.dokumente;
begin
  select x.* into o from intern.portal_dokumente_fuer(z_id) d
    join public.dokument_fassungen f on f.id = d.id
    join public.offerten x on x.id = f.bezug_id and x.geloescht_am is null
   where d.id = p_fassung and d.art = 'offerte' and d.offen;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select y.* into k from jsonb_array_elements(case when jsonb_typeof(o.varianten) = 'array' then o.varianten else '[]'::jsonb end) x
    join public.dokumente y on y.id::text = x ->> 'dokument_id'
   where x ->> 'k' = p_k and y.geloescht_am is null and y.bezug_tabelle = 'offerten' and y.bezug_id = o.id
     and y.mandant = o.mandant and y.speicher = 'intern' and y.speicher_pfad is not null and y.mime_typ = 'application/pdf';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  perform intern.portal_vermerk(z_id, 'kunde', 'variante_geoeffnet',
    jsonb_build_object('offerte_id', o.id, 'fassung_id', p_fassung, 'variante', p_k));
  return jsonb_build_object('pfad', k.speicher_pfad, 'titel', format('Offerte %s, Variante %s', o.nummer, p_k));
end
$$;

revoke all on function intern.portal_optionen_aus(jsonb), intern.portal_varianten_kurz(public.offerten),
  intern.portal_variante_jetzt(public.offerten), intern.portal_optionen_alle(public.offerten),
  intern.portal_wahl_erreichbar(text[], jsonb, jsonb), intern.portal_wahl_ableiten(jsonb, jsonb, bigint),
  intern.portal_wahl_je_variante(public.offerten),
  intern.portal_variante_gewechselt(), intern.portal_variante_fest(public.offerten, timestamptz),
  intern.portal_varianten_fuer(uuid) from public, anon, authenticated;
revoke all on function public.portal_variante_waehlen(text, uuid, text), public.portal_variante_datei(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.portal_variante_waehlen(text, uuid, text), public.portal_variante_datei(text, uuid, text)
  to service_role;

select intern.mandatslogik_einrichten();
