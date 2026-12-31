-- Kundenportal: Offerte zum Zusammenstellen (Chris 31.12.2026: «Optionen aus Eturnity»).
--
-- Wählbar ist im Portal nur, was in der Eturnity-Offerte als optionale Komponente steht, mit deren Preis. Was
-- zusammengehört, kreuzt der Berater im CRM an («geht nur mit …», «geht nicht zusammen mit …») und schaltet die
-- Auswahl für die freigegebene Fassung frei. Ohne dieses Freischalten zeigt das Portal die Offerte wie bisher:
-- so kann niemand etwas wählen, das nicht zusammengeht, nur weil eine Regel fehlt.
--
-- Die Auswahl der Kundin ist ein Wunsch: daraus entsteht eine Aufgabe für die zuständige Person. Verbindlich wird
-- erst die angepasste Offerte. Die Regeln prüft die Datenbank beim Senden nochmals, nicht nur die Seite.

alter table public.offerten add column if not exists portal_wahl jsonb not null default '{}'::jsonb;
comment on column public.offerten.portal_wahl is
  'Auswahl im Kundenportal: {fassung_id, geprueft_am, geprueft_von, grund_rappen, optionen[], braucht{}, nicht_mit[], empfohlen[]}. Nur über offerte_portal_wahl_setzen.';
alter table public.portal_anliegen add column if not exists wunsch jsonb;
comment on column public.portal_anliegen.wunsch is
  'Wunsch zur Offerte aus dem Portal: {offerte_id, auswahl[], optionen[], grund_inkl_rappen, summe_inkl_rappen, bemerkung, letzte_id}.';

/** Betrag inkl. MWST, auf Rappen gerundet. */
create or replace function intern.portal_inkl(p_rappen bigint) returns bigint
language sql stable security definer set search_path = '' as $$
  select round(p_rappen * (1 + public.mwst_satz() / 100))::bigint
$$;

/** «CHF 7'459.20» */
create or replace function intern.portal_chf(p_rappen bigint) returns text
language sql immutable set search_path = '' as $$
  select 'CHF ' || replace(to_char(p_rappen / 100.0, 'FM999,999,999,990.00'), ',', '''')
$$;

/**
 * Die optionalen Komponenten einer Offerte, so wie Eturnity sie liefert. Der Schlüssel entsteht aus Gruppe und
 * Bezeichnung: liest man dieselbe Offerte nochmals ein, bleiben die angekreuzten Regeln bei ihrer Komponente.
 */
create or replace function intern.portal_optionen(p_offerte uuid) returns jsonb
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
            from public.offerten o
            cross join lateral jsonb_array_elements(
                         case when jsonb_typeof(o.stueckliste) = 'array' then o.stueckliste else '[]'::jsonb end)
                         with ordinality as p(pos, nr)
           where o.id = p_offerte and o.geloescht_am is null
             and p.pos ->> 'optional' = 'true'
             and trim(coalesce(p.pos ->> 'bezeichnung', '')) <> ''
             -- Ohne Preis ist nichts wählbar: das Portal erfindet keinen.
             and coalesce(p.pos ->> 'preis_rappen', '') ~ '^[1-9][0-9]{0,11}$'
        ) y
    ) x
$$;

/**
 * Paare von Komponenten derselben Art: zwei Speicher, zwei Wechselrichter, zwei Modul-Typen, zwei Unterkonstruktionen.
 * Das sind Varianten, von denen der Kunde nur eine nehmen kann. Kleinerer Schlüssel zuerst.
 */
create or replace function intern.portal_gleiche_art(p_optionen jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(least(a ->> 'k', b ->> 'k'), greatest(a ->> 'k', b ->> 'k'))
                            order by least(a ->> 'k', b ->> 'k'), greatest(a ->> 'k', b ->> 'k')), '[]'::jsonb)
    from jsonb_array_elements(p_optionen) with ordinality as x(a, i)
    join jsonb_array_elements(p_optionen) with ordinality as y(b, j) on i < j
   where a ->> 'typ' = b ->> 'typ' and a ->> 'typ' in ('batterie', 'wechselrichter', 'modul', 'unterkonstruktion')
$$;

/** Die Fassung der Offerte, die gerade im Portal gilt (oder nichts). */
create or replace function intern.portal_offerte_fassung(p_offerte uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select f.id from public.dokument_fassungen f
   where f.art = 'offerte' and f.bezug_id = p_offerte and f.freigegeben_am is not null
     and f.zurueckgezogen_am is null and f.geloescht_am is null
   order by f.fassung desc limit 1
$$;

/**
 * Prüft eine Auswahl gegen die Regeln. Leer = in Ordnung, sonst der Grund.
 * «braucht» heisst: mindestens eine der genannten Komponenten ist auch gewählt.
 */
create or replace function intern.portal_wahl_pruefen(p_wahl jsonb, p_auswahl text[]) returns text
language sql immutable set search_path = '' as $$
  select case
    when exists (select 1 from unnest(p_auswahl) a(k)
                  where not exists (select 1 from jsonb_array_elements(p_wahl -> 'optionen') o where o ->> 'k' = a.k))
      then 'unbekannt'
    when (select count(*) <> count(distinct a.k) from unnest(p_auswahl) a(k)) then 'doppelt'
    when exists (select 1 from unnest(p_auswahl) a(k)
                  where jsonb_array_length(coalesce(p_wahl -> 'braucht' -> a.k, '[]'::jsonb)) > 0
                    and not exists (select 1 from jsonb_array_elements_text(p_wahl -> 'braucht' -> a.k) b(k)
                                     where b.k = any (p_auswahl)))
      then 'braucht'
    when exists (select 1 from jsonb_array_elements(coalesce(p_wahl -> 'nicht_mit', '[]'::jsonb)) n(paar)
                  where n.paar ->> 0 = any (p_auswahl) and n.paar ->> 1 = any (p_auswahl))
      then 'nicht_mit'
    else '' end
$$;

/** Was der Berater zu einer Offerte sieht: die optionalen Komponenten, die Regeln und ob die Auswahl gilt. */
create or replace function public.offerte_portal_wahl(p_offerte uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  o public.offerten;
  f uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  return jsonb_build_object(
    'optionen', intern.portal_optionen(p_offerte),
    'braucht', coalesce(o.portal_wahl -> 'braucht', '{}'::jsonb),
    'nicht_mit', coalesce(o.portal_wahl -> 'nicht_mit', '[]'::jsonb),
    'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb),
    -- Varianten derselben Art gehen nie zusammen, ausser der Berater hat das Paar ausdrücklich erlaubt.
    'gleiche_art', intern.portal_gleiche_art(intern.portal_optionen(p_offerte)),
    'zusammen', coalesce(o.portal_wahl -> 'zusammen', '[]'::jsonb),
    'fassung_id', f,
    -- Gilt nur für genau die Fassung, für die sie freigeschaltet wurde.
    'aktiv', f is not null and coalesce(o.portal_wahl ->> 'fassung_id' = f::text, false),
    'geprueft_am', o.portal_wahl -> 'geprueft_am',
    'grund_inkl_rappen', intern.portal_inkl(o.betrag_rappen));
end
$$;
revoke execute on function public.offerte_portal_wahl(uuid) from public, anon;
grant execute on function public.offerte_portal_wahl(uuid) to authenticated;

/**
 * Schaltet die Auswahl im Portal für die freigegebene Fassung frei (oder aus). `p_regeln`:
 * {braucht: {k: [k…]}, nicht_mit: [[k, k]…], empfohlen: [k…], zusammen: [[k, k]…]} oder {aus: true}.
 * Regeln, mit denen sich etwas gar nie wählen liesse, werden abgelehnt.
 */
create or replace function public.offerte_portal_wahl_setzen(p_offerte uuid, p_regeln jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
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

  opt := intern.portal_optionen(p_offerte);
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

  neu := jsonb_build_object('fassung_id', f, 'geprueft_am', now(), 'geprueft_von', intern.meine_person_id(),
    'grund_rappen', o.betrag_rappen, 'optionen', opt, 'braucht', braucht, 'nicht_mit', nicht, 'empfohlen', empf,
    'zusammen', zus);
  update public.offerten set portal_wahl = neu where id = p_offerte;
  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
    'Offerte ' || o.nummer || ': Auswahl im Kundenportal freigeschaltet (' || jsonb_array_length(opt) || ' Optionen)',
    jsonb_build_object('portal', true, 'offerte_id', p_offerte, 'fassung_id', f));
  return public.offerte_portal_wahl(p_offerte);
end
$$;
revoke execute on function public.offerte_portal_wahl_setzen(uuid, jsonb) from public, anon;
grant execute on function public.offerte_portal_wahl_setzen(uuid, jsonb) to authenticated;

/**
 * Neue Fassung derselben Offerte: Sind Komponenten und Preise unverändert, gilt die freigeschaltete Auswahl weiter.
 * Sonst ist sie aus, bis der Berater sie für die neue Fassung wieder freischaltet (die Regeln bleiben als Vorschlag).
 */
create or replace function intern.portal_wahl_bei_fassung() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o public.offerten;
begin
  if new.art <> 'offerte' or new.freigegeben_am is null then return new; end if;
  select * into o from public.offerten where id = new.bezug_id for update;
  if not found or not o.portal_wahl ? 'fassung_id' then return new; end if;
  if o.portal_wahl -> 'optionen' = intern.portal_optionen(o.id) and (o.portal_wahl ->> 'grund_rappen')::bigint = o.betrag_rappen then
    update public.offerten set portal_wahl = jsonb_set(portal_wahl, '{fassung_id}', to_jsonb(new.id)) where id = o.id;
  else
    update public.offerten set portal_wahl = portal_wahl - array['fassung_id', 'geprueft_am', 'geprueft_von'] where id = o.id;
  end if;
  return new;
end
$$;
drop trigger if exists zz_wahl on public.dokument_fassungen;
create trigger zz_wahl after insert on public.dokument_fassungen
  for each row execute function intern.portal_wahl_bei_fassung();

/**
 * Was die Kundensicht zur Auswahl bekommt: je offene Offerte mit freigeschalteter Auswahl die Komponenten mit Preis
 * inkl. MWST, die Regeln und der letzte Wunsch dazu. Nur für Personen, die die Offerte sehen (Rolle mit Preisen).
 */
create or replace function intern.portal_wahl_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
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
     where d.art = 'offerte' and d.offen and o.portal_wahl ->> 'fassung_id' = d.id::text), '[]'::jsonb))
$$;

/**
 * Wunsch zur Offerte aus dem Portal: «bitte mit diesen Optionen». Wiederholbar (dieselbe ID = dieselbe Antwort).
 * Solange ein Wunsch zur selben Fassung unbeantwortet ist, ändert ein neuer diesen Wunsch, statt eine zweite Aufgabe
 * anzulegen. Eine leere Auswahl gibt es nur so: «doch ohne Zusätze».
 */
create or replace function public.portal_offerte_wunsch(p_token text, p_id uuid, p_fassung uuid, p_auswahl text[],
  p_bemerkung text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  o public.offerten;
  f public.dokument_fassungen;
  alt public.portal_anliegen;
  wahl jsonb;
  auswahl text[] := coalesce(p_auswahl, '{}');
  bem text := nullif(trim(coalesce(p_bemerkung, '')), '');
  grund text;
  teile text;
  summe bigint;
  satz text;
  w jsonb;
  r jsonb;
  v_name text;
  v_aufgabe uuid;
  v_person uuid;
  v_vorher uuid;
  fr boolean;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 96));
  -- Dieselbe Sendung nochmals (Doppelklick, Funkloch): nichts Neues.
  select * into alt from public.portal_anliegen a
   where a.zugang_id = z_id and (a.id = p_id or a.wunsch ->> 'letzte_id' = p_id::text) limit 1;
  if found then
    return jsonb_build_object('ok', true, 'id', alt.id, 'doppelt', true, 'rueckmeldung_bis', alt.rueckmeldung_bis,
      'summe_inkl_rappen', alt.wunsch -> 'summe_inkl_rappen');
  end if;
  if exists (select 1 from public.portal_anliegen a where a.id = p_id) then
    raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt';
  end if;

  select * into z from public.portal_zugaenge where id = z_id;
  select x.* into f from intern.portal_dokumente_fuer(z_id) d join public.dokument_fassungen x on x.id = d.id
   where d.id = p_fassung and d.art = 'offerte';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if f.annahme_bis is not null and f.annahme_bis <= now() then
    raise exception using errcode = 'P0001', message = 'portal.offerte_abgelaufen';
  end if;
  select * into o from public.offerten where id = f.bezug_id and geloescht_am is null;
  if not found or o.portal_wahl ->> 'fassung_id' is distinct from f.id::text then
    raise exception using errcode = 'P0001', message = 'portal.wahl_aus';
  end if;
  -- Angenommen (auch im Portal bestellt) oder verloren: an der Auswahl gibt es nichts mehr zu wünschen.
  if o.status in ('angenommen', 'verloren') then raise exception using errcode = 'P0001', message = 'portal.offerte_zu'; end if;
  wahl := o.portal_wahl;
  if char_length(coalesce(bem, '')) > 500 then raise exception using errcode = 'P0001', message = 'portal.anliegen_text'; end if;
  grund := intern.portal_wahl_pruefen(wahl, auswahl);
  if grund <> '' then raise exception using errcode = 'P0001', message = 'portal.wahl_ungueltig'; end if;

  -- Ein Wunsch je Fassung ist offen: der zweite (auch von einer anderen Person am selben Haus) ändert den ersten.
  perform pg_advisory_xact_lock(hashtextextended('portal_wunsch:' || f.id, 0));
  select * into alt from public.portal_anliegen a
   where a.fassung_id = f.id and a.wunsch is not null and a.antwort is null and a.geloescht_am is null
   order by a.erstellt_am desc limit 1 for update;
  if alt.id is null and cardinality(auswahl) = 0 then
    raise exception using errcode = 'P0001', message = 'portal.wahl_leer';
  end if;

  fr := z.sprache = 'fr';
  select coalesce(string_agg(x ->> 'name' || ' (+ ' || intern.portal_chf((x ->> 'preis_inkl_rappen')::bigint) || ')', ', ' order by ord), ''),
         intern.portal_inkl((wahl ->> 'grund_rappen')::bigint) + coalesce(sum((x ->> 'preis_inkl_rappen')::bigint), 0)
    into teile, summe
    from jsonb_array_elements(wahl -> 'optionen') with ordinality as t(x, ord)
   where x ->> 'k' = any (auswahl);
  if summe is null then summe := intern.portal_inkl((wahl ->> 'grund_rappen')::bigint); end if;
  satz := case
    when cardinality(auswahl) = 0 and fr then 'Offre ' || o.nummer || ' : finalement sans option, telle que proposée.'
    when cardinality(auswahl) = 0 then 'Offerte ' || o.nummer || ': doch ohne Zusätze, so wie offeriert.'
    when fr then 'Souhait pour l''offre ' || o.nummer || ' (version ' || f.fassung || ') : avec ' || teile
                 || '. Nouveau prix selon le portail : ' || intern.portal_chf(summe) || ', TVA incluse.'
    else 'Wunsch zur Offerte ' || o.nummer || ' (Fassung ' || f.fassung || '): bitte mit ' || teile
         || '. Neuer Preis laut Portal: ' || intern.portal_chf(summe) || ', inkl. MWST.' end
    || case when bem is null then '' when fr then ' Remarque : ' || bem else ' Bemerkung: ' || bem end;
  w := jsonb_build_object('offerte_id', o.id, 'auswahl', to_jsonb(auswahl),
    'optionen', (select coalesce(jsonb_agg(x order by ord), '[]'::jsonb)
                   from jsonb_array_elements(wahl -> 'optionen') with ordinality as t(x, ord) where x ->> 'k' = any (auswahl)),
    'grund_inkl_rappen', intern.portal_inkl((wahl ->> 'grund_rappen')::bigint), 'summe_inkl_rappen', summe,
    'bemerkung', bem, 'letzte_id', p_id);
  select intern.kontaktname(k) into v_name from public.kontakte k where k.id = z.kontakt_id;

  if alt.id is not null then
    update public.portal_anliegen set text = satz, wunsch = w where id = alt.id;
    update public.aufgaben set text = satz where id = alt.aufgabe_id and erledigt_am is null;
    perform intern.vermerke(z.kontakt_id, o.verkaufschance_id, null, 'Wunsch im Kundenportal geändert: ' || left(satz, 500),
      jsonb_build_object('portal', true, 'anliegen_id', alt.id, 'offerte_id', o.id));
    perform intern.portal_vermerk(z_id, 'kunde', 'wunsch_geaendert', jsonb_build_object('id', alt.id));
    v_aufgabe := alt.aufgabe_id;
    r := jsonb_build_object('ok', true, 'id', alt.id, 'doppelt', false, 'geaendert', true, 'rueckmeldung_bis', alt.rueckmeldung_bis);
  else
    r := public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', satz, null, f.id);
    if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
    update public.portal_anliegen set wunsch = w where id = p_id;
    select a.aufgabe_id into v_aufgabe from public.portal_anliegen a where a.id = p_id;
  end if;

  -- Die Aufgabe gehört zur Offerte und zu der Person, die sie betreut. Wer die Glocke zur Nachricht schon hat,
  -- bekommt keine zweite; bei einem geänderten Wunsch läutet sie nochmals.
  select t.person_id into v_vorher from public.aufgaben t where t.id = v_aufgabe;
  update public.aufgaben
     set titel = left('Wunsch zur Offerte ' || o.nummer || ' (Kundenportal): ' || v_name, 200),
         person_id = coalesce(o.verantwortlich_id, person_id), bezug_tabelle = 'offerten', bezug_id = o.id
   where id = v_aufgabe
  returning person_id into v_person;
  if v_person is not null and (alt.id is not null or v_person is distinct from v_vorher) then
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (v_person, 'info', 'Wunsch zur Offerte ' || o.nummer || ': ' || v_name,
      'Souhait pour l''offre ' || o.nummer || ' : ' || v_name, left(satz, 300), left(satz, 300), '/tasks?aufgabe=' || v_aufgabe);
  end if;
  return r || jsonb_build_object('summe_inkl_rappen', summe);
end
$$;
revoke execute on function public.portal_offerte_wunsch(text, uuid, uuid, text[], text) from public, anon, authenticated;
grant execute on function public.portal_offerte_wunsch(text, uuid, uuid, text[], text) to service_role;

/** Die ganze Kundensicht, jetzt mit der Auswahl zur Offerte. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
         || intern.portal_wahl_fuer(p_zugang)
$$;

select intern.mandatslogik_einrichten();
