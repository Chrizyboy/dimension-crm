-- Lager Muri (Übergabe Lagerplanung, Chris 30.11.2026): zweites Lager neben Bulle, feste Lagerplätze als Daten
-- (K/S/M/E/U/T), Einstandspreis (EKP) und Lagerwert, Import der bisherigen Lagertabelle (Artikel, Lagerplätze,
-- Bewegungen, Reservierungen). Bestand, Reservierung und Ausbuchen laufen wie bisher über `lager_buchen`.

-- Bestellungen für Projekte gehen weiter wie bisher: in Bulle ans Lager, in Muri direkt auf die Baustelle. Das Lager
-- Muri dient dem Bestand (Reservieren, Ausbuchen, Inventur), Bestellungen dorthin nur von Hand («Nachbestellen»).
alter table public.lagerorte add column if not exists ware_hierhin boolean not null default true;
comment on column public.lagerorte.ware_hierhin is
  'Bestellungen für Projekte am Standort gehen an dieses Lager (sonst direkt auf die Baustelle).';

insert into public.lagerorte (standort_id, name, adresse, ware_hierhin)
select s.id, 'Lager Muri', null, false
  from public.standorte s
 where s.kuerzel = 'muri'
   and not exists (select 1 from public.lagerorte lo where lo.standort_id = s.id and lo.geloescht_am is null);

/** Lager am Standort des Projekts, an das Bestellungen gehen (heute Bulle); sonst null = auf die Baustelle. */
create or replace function intern.projekt_lagerort(p_projekt uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select lo.id
    from public.projekte pr
    left join public.offerten o on o.id = pr.offerte_id
    left join public.kontakte k on k.id = pr.kontakt_id
    join public.standorte s on s.id = coalesce(pr.standort_id, o.standort_id,
      (select id from public.standorte where kuerzel = case when coalesce(pr.vertrag_sprache, k.sprache) = 'fr' then 'bulle' else 'muri' end))
    join public.lagerorte lo on lo.standort_id = s.id and lo.aktiv and lo.ware_hierhin and lo.geloescht_am is null
   where pr.id = p_projekt
   order by lo.erstellt_am
   limit 1
$$;

/** Lager am Standort des Projekts, aus dem reserviert und ausgebucht wird (Muri oder Bulle). */
create or replace function intern.projekt_lager(p_projekt uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select lo.id
    from public.projekte pr
    left join public.offerten o on o.id = pr.offerte_id
    left join public.kontakte k on k.id = pr.kontakt_id
    join public.standorte s on s.id = coalesce(pr.standort_id, o.standort_id,
      (select id from public.standorte where kuerzel = case when coalesce(pr.vertrag_sprache, k.sprache) = 'fr' then 'bulle' else 'muri' end))
    join public.lagerorte lo on lo.standort_id = s.id and lo.aktiv and lo.geloescht_am is null
   where pr.id = p_projekt
   order by lo.erstellt_am
   limit 1
$$;

-- EKP für Lagerwert und Planung. Liegt am Artikel, den nur das Recht «preise» lesen darf.
alter table public.artikel add column if not exists lager_ekp_rappen bigint check (lager_ekp_rappen >= 0);
comment on column public.artikel.lager_ekp_rappen is 'Einstandspreis im Lager (EKP) in Rappen, für Lagerwert und Auftragsplanung.';

alter table public.lagerbestand add column if not exists notiz text;
alter table public.lagerbewegungen add column if not exists import_schluessel text;
create index if not exists lagerbewegungen_import_idx on public.lagerbewegungen (import_schluessel)
  where import_schluessel is not null;

-- Lagerplätze je Lager (Code wie «S3» oder «U1»). Lagerbestand.lagerplatz enthält den Code.
create table public.lagerplaetze (
  id           uuid primary key default gen_random_uuid(),
  lagerort_id  uuid not null references public.lagerorte (id),
  code         text not null check (code <> ''),
  bereich      text,
  beschreibung text,
  hubwagen     text,
  reihenfolge  int not null default 0
);
select intern.richte_fachtabelle_ein('lagerplaetze');
create unique index lagerplaetze_code_idx on public.lagerplaetze (lagerort_id, upper(code)) where geloescht_am is null;

insert into public.lagerplaetze (lagerort_id, code, bereich, beschreibung, hubwagen, reihenfolge)
select lo.id, v.code, v.bereich, v.beschreibung, v.hubwagen, v.r
  from public.lagerorte lo
  join public.standorte s on s.id = lo.standort_id and s.kuerzel = 'muri'
 cross join (values
   ('K1', 'Kabelwand', 'Kabelwand vorne links, Spalte 1', 'nein', 10),
   ('K2', 'Kabelwand', 'Kabelwand vorne links, Spalte 2', 'nein', 11),
   ('K3', 'Kabelwand', 'Kabelwand vorne links, Spalte 3', 'nein', 12),
   ('K4', 'Kabelwand', 'Kabelwand vorne links, Spalte 4', 'nein', 13),
   ('K5', 'Kabelwand', 'Kabelwand vorne links, Spalte 5', 'nein', 14),
   ('S1', 'Schienenregal', 'Kragarmregal links, Ebene 1 (unten)', 'nein', 20),
   ('S2', 'Schienenregal', 'Kragarmregal links, Ebene 2', 'nein', 21),
   ('S3', 'Schienenregal', 'Kragarmregal links, Ebene 3', 'nein', 22),
   ('S4', 'Schienenregal', 'Kragarmregal links, Ebene 4', 'nein', 23),
   ('S5', 'Schienenregal', 'Kragarmregal links, Ebene 5', 'nein', 24),
   ('S6', 'Schienenregal', 'Kragarmregal links, Ebene 6', 'nein', 25),
   ('S7', 'Schienenregal', 'Kragarmregal links, Ebene 7 (oben)', 'nein', 26),
   ('M1', 'Modulpaletten', 'Modulpalette Mitte vorne', 'ja', 30),
   ('M2', 'Modulpaletten', 'Modulpalette Mitte hinten', 'ja', 31),
   ('E1', 'Steine', 'Bodenfach Kleinteilregal, am Gangende', 'ja', 40),
   ('E2', 'Steine', 'Bodenfach Kleinteilregal, neben E1', 'nur wenn M2 leer', 41),
   ('T1', 'Regal Kleinteile', 'Regal hinten, Ebene 1 über den Steinen', 'nein', 200),
   ('T2', 'Regal Kleinteile', 'Regal hinten, Ebene 2', 'nein', 201),
   ('T3', 'Regal Kleinteile', 'Regal hinten, Ebene 3', 'nein', 202),
   ('T4', 'Regal Kleinteile', 'Regal hinten, Ebene 4', 'nein', 203)
 ) as v(code, bereich, beschreibung, hubwagen, r)
 where lo.geloescht_am is null
   and not exists (select 1 from public.lagerplaetze p where p.lagerort_id = lo.id and p.geloescht_am is null);

-- Regal UK + WR (Chris 30.11.2026): 3 Tablare, je Seite A (vorne) und B (hinten) bis 6 Plätze, Code U<Tablar>-<Seite><Platz>.
insert into public.lagerplaetze (lagerort_id, code, bereich, beschreibung, hubwagen, reihenfolge)
select lo.id, format('U%s-%s%s', t, sd, pl), 'Regal UK + WR',
       format('Regal rechts, Tablar %s (1 = unten), Seite %s, Platz %s', t, sd, pl), 'nein',
       100 + t * 20 + (case sd when 'A' then 0 else 10 end) + pl
  from public.lagerorte lo
  join public.standorte s on s.id = lo.standort_id and s.kuerzel = 'muri'
 cross join generate_series(1, 3) t
 cross join (values ('A'), ('B')) as seite(sd)
 cross join generate_series(1, 6) pl
 where lo.geloescht_am is null;

-- Lager-Übersicht wie bisher, dazu EKP, Lagerwert, Bereich des Lagerplatzes und Bemerkung (am Ende angehängt).
create or replace view public.lager_uebersicht with (security_invoker = true) as
select lb.id, lb.lagerort_id, lo.name as lagerort, lb.artikel_id, a.name as artikel, a.artikelnummer, a.kategorie,
       a.einheit, lb.menge, lb.reserviert, lb.menge - lb.reserviert as frei, lb.mindestmenge,
       coalesce((select sum(greatest(p.menge - p.geliefert_menge, 0))
                   from public.bestellpositionen p join public.bestellungen b on b.id = p.bestellung_id
                  where p.artikel_id = lb.artikel_id and b.lagerort_id = lb.lagerort_id and p.projekt_material_id is null
                    and p.geloescht_am is null and b.geloescht_am is null
                    and b.status in ('entwurf', 'freigegeben', 'bestellt', 'teilgeliefert')), 0) as unterwegs,
       (lb.mindestmenge is not null and lb.menge - lb.reserviert < lb.mindestmenge) as unter_mindest,
       lb.geaendert_am,
       lb.lagerplatz,
       a.lager_ekp_rappen as ekp_rappen,
       case when a.lager_ekp_rappen is not null then round(greatest(lb.menge, 0) * a.lager_ekp_rappen)::bigint end
         as lagerwert_rappen,
       (select lp.bereich from public.lagerplaetze lp
         where lp.lagerort_id = lb.lagerort_id and upper(lp.code) = upper(lb.lagerplatz) and lp.geloescht_am is null
         limit 1) as lagerplatz_bereich,
       lb.notiz
  from public.lagerbestand lb
  join public.lagerorte lo on lo.id = lb.lagerort_id
  join public.artikel a on a.id = lb.artikel_id
 where lb.geloescht_am is null;
grant select on public.lager_uebersicht to authenticated;

/** Kategorie aus dem Text der Lagertabelle (Präfix der Artikelnummer oder Kategorie-Spalte). */
create or replace function intern.lager_kategorie(p_kategorie text, p_nummer text) returns text
language sql immutable set search_path = '' as $$
  select case
    when s ~ '(^mod|modul)' then 'module'
    when s ~ '(^wr|wechselrichter|onduleur)' then 'wechselrichter'
    when s ~ '(^uk|^sch|unterkonstruktion|schiene|rail|^ste|stein|ballast|pierre)' then 'unterkonstruktion'
    when s ~ '(batter|speicher)' then 'batteriespeicher'
    else 'kabel_montagezubehör'
  end
  from (select lower(concat_ws(' ', nullif(trim(p_kategorie), ''), nullif(trim(p_nummer), ''))) as s) x
$$;

/**
 * Lagertabelle importieren (nur Recht «preise», weil EKP und Artikel darin stehen).
 * p: {plaetze: [{code, bereich, beschreibung, hubwagen}],
 *     artikel: [{artikelnummer, name, lagerplatz, einheit, ekp_rappen, mindestmenge, kategorie, inventur, lieferant, bemerkung}],
 *     bewegungen: [{datum, artikelnummer, lagerplatz, auftrag, menge, wer, bemerkung}],
 *     reservierungen: [{auftrag, artikelnummer, menge, datum, status}]}
 * Wiederholbar: Lagerplätze und Artikel werden nachgeführt, die Inventur-Menge nur beim ersten Mal gebucht
 * (danach zählt die Inventur im CRM), Bewegungen nur einmal (Schlüssel aus Datum, Artikel, Auftrag, Menge),
 * Reservierungen nur bis zur Menge der Tabelle. Mit p_probe = true wird nur gezählt, nichts gespeichert.
 * Gibt die Zahlen und eine Liste der Zeilen mit Problemen zurück.
 */
create or replace function public.lager_import(p_lagerort uuid, p jsonb, p_probe boolean default true) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  x jsonb;
  i int;
  v_code text;
  v_nr text;
  v_art public.artikel;
  v_lief uuid;
  z public.lagerbestand;
  v_menge numeric;
  v_ekp bigint;
  v_schluessel text;
  v_projekt uuid;
  m public.projekt_material;
  v_status text;
  v_fehlt numeric;
  n jsonb := jsonb_build_object('plaetze_neu', 0, 'plaetze_geaendert', 0, 'artikel_neu', 0, 'artikel_vorhanden', 0,
                                'inventur', 0, 'bewegungen', 0, 'bewegungen_doppelt', 0, 'reserviert', 0, 'geliefert', 0);
  v_probleme jsonb := '[]';
begin
  if not intern.hat_recht('preise') then
    raise exception using errcode = 'P0001', message = 'einkauf.kein_recht';
  end if;
  if not exists (select 1 from public.lagerorte where id = p_lagerort and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'einkauf.artikel_fehlt';
  end if;

  begin
    -- 1) Lagerplätze
    i := 0;
    for x in select * from jsonb_array_elements(coalesce(p -> 'plaetze', '[]')) loop
      i := i + 1;
      v_code := upper(trim(coalesce(x ->> 'code', '')));
      continue when v_code = '';
      update public.lagerplaetze set
        bereich = coalesce(nullif(trim(x ->> 'bereich'), ''), bereich),
        beschreibung = coalesce(nullif(trim(x ->> 'beschreibung'), ''), beschreibung),
        hubwagen = coalesce(nullif(trim(x ->> 'hubwagen'), ''), hubwagen)
       where lagerort_id = p_lagerort and upper(code) = v_code and geloescht_am is null
         and (bereich, beschreibung, hubwagen) is distinct from
             (coalesce(nullif(trim(x ->> 'bereich'), ''), bereich), coalesce(nullif(trim(x ->> 'beschreibung'), ''), beschreibung),
              coalesce(nullif(trim(x ->> 'hubwagen'), ''), hubwagen));
      if found then
        n := jsonb_set(n, '{plaetze_geaendert}', to_jsonb((n ->> 'plaetze_geaendert')::int + 1));
      elsif not exists (select 1 from public.lagerplaetze where lagerort_id = p_lagerort and upper(code) = v_code and geloescht_am is null) then
        insert into public.lagerplaetze (lagerort_id, code, bereich, beschreibung, hubwagen, reihenfolge)
        values (p_lagerort, v_code, nullif(trim(x ->> 'bereich'), ''), nullif(trim(x ->> 'beschreibung'), ''),
                nullif(trim(x ->> 'hubwagen'), ''), 1000 + i);
        n := jsonb_set(n, '{plaetze_neu}', to_jsonb((n ->> 'plaetze_neu')::int + 1));
      end if;
    end loop;

    -- 2) Artikel: bestehende (gleiche Artikelnummer) behalten Name und Kategorie aus der Preisliste.
    i := 0;
    for x in select * from jsonb_array_elements(coalesce(p -> 'artikel', '[]')) loop
      i := i + 1;
      v_nr := nullif(trim(x ->> 'artikelnummer'), '');
      if v_nr is null and nullif(trim(x ->> 'name'), '') is null then continue; end if;
      v_art := null;
      select * into v_art from public.artikel
       where geloescht_am is null
         and (case when v_nr is not null then lower(artikelnummer) = lower(v_nr) else lower(name) = lower(trim(x ->> 'name')) end)
       order by archiviert_am nulls first, erstellt_am limit 1;
      v_ekp := nullif(x ->> 'ekp_rappen', '')::bigint;
      if v_art.id is null then
        if nullif(trim(x ->> 'name'), '') is null then
          v_probleme := v_probleme || jsonb_build_object('blatt', 'artikel', 'zeile', i, 'text', 'ohne_bezeichnung', 'wert', v_nr);
          continue;
        end if;
        insert into public.artikel (artikelnummer, name, kategorie, einheit, quelle, lager_ekp_rappen)
        values (v_nr, trim(x ->> 'name'), intern.lager_kategorie(x ->> 'kategorie', v_nr),
                coalesce(nullif(trim(x ->> 'einheit'), ''), 'Stk'), 'lager', v_ekp)
        returning * into v_art;
        n := jsonb_set(n, '{artikel_neu}', to_jsonb((n ->> 'artikel_neu')::int + 1));
      else
        n := jsonb_set(n, '{artikel_vorhanden}', to_jsonb((n ->> 'artikel_vorhanden')::int + 1));
        if v_ekp is not null then
          update public.artikel set lager_ekp_rappen = v_ekp where id = v_art.id and lager_ekp_rappen is distinct from v_ekp;
        end if;
      end if;
      if nullif(trim(x ->> 'lieferant'), '') is not null and v_art.bevorzugter_lieferant_id is null then
        select id into v_lief from public.lieferanten
         where geloescht_am is null and lower(name) = lower(trim(x ->> 'lieferant')) limit 1;
        if v_lief is not null then
          update public.artikel set bevorzugter_lieferant_id = v_lief where id = v_art.id;
        else
          v_probleme := v_probleme || jsonb_build_object('blatt', 'artikel', 'zeile', i, 'text', 'lieferant_unbekannt',
                                                         'wert', trim(x ->> 'lieferant'));
        end if;
      end if;
      z := intern.lager_zeile(p_lagerort, v_art.id);
      update public.lagerbestand set
        lagerplatz = coalesce(nullif(upper(trim(x ->> 'lagerplatz')), ''), lagerplatz),
        mindestmenge = case when x ? 'mindestmenge' and nullif(x ->> 'mindestmenge', '') is not null
                            then (x ->> 'mindestmenge')::numeric else mindestmenge end,
        notiz = coalesce(nullif(trim(x ->> 'bemerkung'), ''), notiz)
       where id = z.id;
      if nullif(trim(x ->> 'lagerplatz'), '') is not null and not exists (
          select 1 from public.lagerplaetze where lagerort_id = p_lagerort and upper(code) = upper(trim(x ->> 'lagerplatz'))
             and geloescht_am is null) then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'artikel', 'zeile', i, 'text', 'platz_unbekannt',
                                                       'wert', upper(trim(x ->> 'lagerplatz')));
      end if;
      -- Erstinventur nur, solange für diesen Artikel in diesem Lager noch nichts gebucht ist.
      v_menge := nullif(x ->> 'inventur', '')::numeric;
      if v_menge is not null and v_menge >= 0 and not exists (
          select 1 from public.lagerbewegungen where lagerort_id = p_lagerort and artikel_id = v_art.id and geloescht_am is null) then
        perform public.lager_buchen(jsonb_build_object('art', 'inventur', 'lagerort_id', p_lagerort, 'artikel_id', v_art.id,
                                                       'menge', v_menge, 'notiz', 'Erstinventur (Import)'));
        n := jsonb_set(n, '{inventur}', to_jsonb((n ->> 'inventur')::int + 1));
      end if;
    end loop;

    -- 3) Bewegungen (+ Eingang, − Entnahme), jede nur einmal.
    i := 0;
    for x in select * from jsonb_array_elements(coalesce(p -> 'bewegungen', '[]')) loop
      i := i + 1;
      v_menge := nullif(x ->> 'menge', '')::numeric;
      continue when v_menge is null or v_menge = 0;
      select a.* into v_art from public.artikel a
       where a.geloescht_am is null and lower(a.artikelnummer) = lower(trim(x ->> 'artikelnummer')) limit 1;
      if not found then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'bewegungen', 'zeile', i, 'text', 'artikel_unbekannt',
                                                       'wert', x ->> 'artikelnummer');
        continue;
      end if;
      v_schluessel := concat_ws('|', 'import', x ->> 'datum', lower(v_art.artikelnummer), upper(trim(coalesce(x ->> 'auftrag', ''))),
                                v_menge::text, trim(coalesce(x ->> 'bemerkung', '')));
      if exists (select 1 from public.lagerbewegungen where lagerort_id = p_lagerort and import_schluessel = v_schluessel
                    and geloescht_am is null) then
        n := jsonb_set(n, '{bewegungen_doppelt}', to_jsonb((n ->> 'bewegungen_doppelt')::int + 1));
        continue;
      end if;
      z := intern.lager_zeile(p_lagerort, v_art.id);
      if z.menge + v_menge < z.reserviert then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'bewegungen', 'zeile', i, 'text', 'zu_wenig',
                                                       'wert', v_art.artikelnummer);
        continue;
      end if;
      select id into v_projekt from public.projekte
       where geloescht_am is null and upper(nummer) = upper(trim(coalesce(x ->> 'auftrag', ''))) limit 1;
      update public.lagerbestand set menge = menge + v_menge where id = z.id;
      insert into public.lagerbewegungen (lagerort_id, artikel_id, art, menge, projekt_id, zeitpunkt, person_id, notiz,
                                          import_schluessel)
      values (p_lagerort, v_art.id, case when v_menge > 0 then 'eingang' else 'entnahme' end, v_menge, v_projekt,
              coalesce(nullif(x ->> 'datum', '')::date::timestamptz, now()), intern.meine_person_id(),
              nullif(concat_ws(' · ', 'Import', nullif(trim(x ->> 'auftrag'), ''), nullif(trim(x ->> 'wer'), ''),
                               nullif(trim(x ->> 'bemerkung'), '')), ''),
              v_schluessel);
      n := jsonb_set(n, '{bewegungen}', to_jsonb((n ->> 'bewegungen')::int + 1));
    end loop;

    -- 4) Reservierungen: Auftrag = Projektnummer. «geplant» reserviert, «geliefert» bucht aus, «storniert» nichts.
    i := 0;
    for x in select * from jsonb_array_elements(coalesce(p -> 'reservierungen', '[]')) loop
      i := i + 1;
      v_status := lower(trim(coalesce(x ->> 'status', 'geplant')));
      v_menge := nullif(x ->> 'menge', '')::numeric;
      continue when v_status like 'storn%' or v_menge is null or v_menge <= 0;
      select id into v_projekt from public.projekte
       where geloescht_am is null and upper(nummer) = upper(trim(coalesce(x ->> 'auftrag', ''))) limit 1;
      if v_projekt is null then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'reservierungen', 'zeile', i, 'text', 'auftrag_unbekannt',
                                                       'wert', x ->> 'auftrag');
        continue;
      end if;
      select a.* into v_art from public.artikel a
       where a.geloescht_am is null and lower(a.artikelnummer) = lower(trim(x ->> 'artikelnummer')) limit 1;
      if not found then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'reservierungen', 'zeile', i, 'text', 'artikel_unbekannt',
                                                       'wert', x ->> 'artikelnummer');
        continue;
      end if;
      select * into m from public.projekt_material
       where projekt_id = v_projekt and artikel_id = v_art.id and geloescht_am is null order by erstellt_am limit 1;
      if not found then
        insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, einheit, quelle, reihenfolge)
        values (v_projekt, v_art.id, v_art.name, v_menge, v_art.einheit, 'hand', 1000)
        returning * into m;
      elsif m.menge < v_menge then
        update public.projekt_material set menge = v_menge where id = m.id returning * into m;
      end if;
      begin
        if v_status like 'geliefert%' then
          v_fehlt := v_menge - m.entnommen;
          if v_fehlt > 0 then
            perform public.lager_buchen(jsonb_build_object('art', 'entnahme', 'lagerort_id', p_lagerort,
              'projekt_material_id', m.id, 'menge', v_fehlt, 'notiz', 'Import'));
            n := jsonb_set(n, '{geliefert}', to_jsonb((n ->> 'geliefert')::int + 1));
          end if;
        else
          v_fehlt := v_menge - m.reserviert - m.entnommen;
          if v_fehlt > 0 then
            perform public.lager_buchen(jsonb_build_object('art', 'reservierung', 'lagerort_id', p_lagerort,
              'projekt_material_id', m.id, 'menge', v_fehlt, 'notiz', 'Import'));
            n := jsonb_set(n, '{reserviert}', to_jsonb((n ->> 'reserviert')::int + 1));
          end if;
        end if;
      exception when sqlstate 'P0001' then
        v_probleme := v_probleme || jsonb_build_object('blatt', 'reservierungen', 'zeile', i, 'text', 'zu_wenig',
                                                       'wert', v_art.artikelnummer);
      end;
    end loop;

    if p_probe then
      raise exception using errcode = 'LP001', message = 'probe';
    end if;
  exception when sqlstate 'LP001' then
    -- Probelauf: alles zurück, die Zahlen bleiben.
    null;
  end;
  return n || jsonb_build_object('probleme', v_probleme, 'probe', p_probe);
end
$$;

revoke execute on function public.lager_import(uuid, jsonb, boolean) from public, anon;
grant execute on function public.lager_import(uuid, jsonb, boolean) to authenticated;

-- Lager buchen wie bisher; ohne Lagerort nimmt eine Buchung zu einer Materialzeile das Lager am Standort des Projekts
-- (Muri oder Bulle), sonst das erste Lager.
/**
 * Lager buchen (p: art, lagerort_id, artikel_id, menge, projekt_material_id, notiz). Arten wie bisher (eingang,
 * korrektur, inventur, reservierung, freigabe, entnahme) und neu «rueckgabe»: Rest von der Baustelle zurück ins
 * Lager; mit Materialzeile wird deren Entnahme entsprechend kleiner.
 */
create or replace function public.lager_buchen(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_art text := p ->> 'art';
  v_menge numeric := coalesce(nullif(p ->> 'menge', '')::numeric, 0);
  v_artikel uuid := nullif(p ->> 'artikel_id', '')::uuid;
  v_lager uuid := nullif(p ->> 'lagerort_id', '')::uuid;
  m public.projekt_material;
  z public.lagerbestand;
  v_aus_res numeric := 0;
  v_zurueck numeric := 0;
  v_buchung numeric;
begin
  if v_art not in ('eingang', 'korrektur', 'inventur', 'reservierung', 'freigabe', 'entnahme', 'rueckgabe') then
    raise exception using errcode = 'P0001', message = 'einkauf.art_ungueltig';
  end if;
  if p ? 'projekt_material_id' and nullif(p ->> 'projekt_material_id', '') is not null then
    select * into m from public.projekt_material where id = (p ->> 'projekt_material_id')::uuid and geloescht_am is null for update;
    if not found then raise exception using errcode = 'P0001', message = 'einkauf.material_fehlt'; end if;
    v_artikel := coalesce(v_artikel, m.artikel_id);
    if m.artikel_id is distinct from v_artikel then raise exception using errcode = 'P0001', message = 'einkauf.material_fehlt'; end if;
  elsif v_art in ('reservierung', 'freigabe') then
    raise exception using errcode = 'P0001', message = 'einkauf.material_fehlt';
  end if;
  v_lager := coalesce(v_lager, intern.projekt_lager(m.projekt_id),
                      (select id from public.lagerorte where aktiv and geloescht_am is null order by erstellt_am limit 1));
  if v_artikel is null or v_lager is null then raise exception using errcode = 'P0001', message = 'einkauf.artikel_fehlt'; end if;
  if (v_art = 'korrektur' and v_menge = 0) or (v_art = 'inventur' and v_menge < 0)
     or (v_art not in ('korrektur', 'inventur') and v_menge <= 0) then
    raise exception using errcode = 'P0001', message = 'einkauf.menge_ungueltig';
  end if;

  z := intern.lager_zeile(v_lager, v_artikel);
  v_buchung := case v_art when 'inventur' then v_menge - z.menge when 'entnahme' then -v_menge else v_menge end;
  if v_art = 'reservierung' and v_menge > z.menge - z.reserviert then
    raise exception using errcode = 'P0001', message = 'einkauf.lager_zu_wenig';
  end if;
  if v_art = 'freigabe' and v_menge > least(m.reserviert, z.reserviert) then
    raise exception using errcode = 'P0001', message = 'einkauf.mehr_als_reserviert';
  end if;
  if v_art = 'entnahme' then
    v_aus_res := least(v_menge, coalesce(m.reserviert, 0), z.reserviert);
    if v_menge - v_aus_res > z.menge - z.reserviert then raise exception using errcode = 'P0001', message = 'einkauf.lager_zu_wenig'; end if;
  end if;
  if v_art = 'rueckgabe' and m.id is not null then
    -- Mehr zurück als entnommen geht nicht (sonst stimmt die Materialliste nicht mehr).
    if v_menge > m.entnommen then raise exception using errcode = 'P0001', message = 'einkauf.mehr_als_entnommen'; end if;
    v_zurueck := v_menge;
  end if;
  if v_art in ('korrektur', 'inventur') and z.menge + v_buchung < z.reserviert then
    raise exception using errcode = 'P0001', message = 'einkauf.unter_reserviert';
  end if;

  update public.lagerbestand set
    menge = menge + case when v_art in ('eingang', 'korrektur', 'inventur', 'entnahme', 'rueckgabe') then v_buchung else 0 end,
    reserviert = reserviert + case v_art when 'reservierung' then v_menge when 'freigabe' then -v_menge
                                         when 'entnahme' then -v_aus_res else 0 end
   where id = z.id;
  if m.id is not null then
    update public.projekt_material set
      reserviert = reserviert + case v_art when 'reservierung' then v_menge when 'freigabe' then -v_menge
                                           when 'entnahme' then -v_aus_res else 0 end,
      entnommen = entnommen + case when v_art = 'entnahme' then v_menge else 0 end - v_zurueck
     where id = m.id;
  end if;
  if v_buchung <> 0 or v_art in ('reservierung', 'freigabe') then
    insert into public.lagerbewegungen (lagerort_id, artikel_id, art, menge, projekt_id, person_id, notiz)
    values (v_lager, v_artikel, case when v_art = 'inventur' then 'korrektur' else v_art end, v_buchung, m.projekt_id,
            intern.meine_person_id(),
            nullif(trim(concat_ws(' · ', case when v_art = 'inventur' then 'Inventur' end, nullif(trim(p ->> 'notiz'), ''))), ''));
  end if;
  perform intern.material_stand_setzen(m.projekt_id);
end
$$;

-- Bestellvorschlag wie bisher; reserviert auch aus dem Lager Muri, bestellt aber weiter an die Baustelle.
/**
 * Bestellvorschlag für ein Projekt: was fehlt, wird zuerst aus dem freien Lager am Standort reserviert (Muri oder
 * Bulle),
 * der Rest kommt als Entwurf zum günstigsten Lieferanten. Nichts geht hinaus, bevor jemand freigibt.
 * Gibt {reserviert, bestellungen, ohne_lieferant} zurück.
 */
create or replace function public.bestellvorschlag(p_projekt uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_lager uuid := intern.projekt_lager(p_projekt);
  v_ziel uuid := intern.projekt_lagerort(p_projekt);
  m record;
  z public.lagerbestand;
  l record;
  v_rest numeric;
  v_nimm numeric;
  v_res int := 0;
  v_ohne int := 0;
  v_best uuid[] := '{}';
  v_id uuid;
begin
  if not intern.hat_recht('preise') then raise exception using errcode = 'P0001', message = 'einkauf.kein_recht'; end if;
  if not exists (select 1 from public.projekte where id = p_projekt and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'projekt.nicht_gefunden';
  end if;
  for m in select * from public.projekt_material_stand
            where projekt_id = p_projekt and fehlt > 0 order by reihenfolge loop
    v_rest := m.fehlt;
    if m.artikel_id is null then v_ohne := v_ohne + 1; continue; end if;
    if v_lager is not null then
      select * into z from public.lagerbestand where lagerort_id = v_lager and artikel_id = m.artikel_id
         and geloescht_am is null for update;
      v_nimm := least(v_rest, greatest(coalesce(z.menge - z.reserviert, 0), 0));
      if v_nimm > 0 then
        update public.lagerbestand set reserviert = reserviert + v_nimm where id = z.id;
        update public.projekt_material set reserviert = reserviert + v_nimm where id = m.id;
        insert into public.lagerbewegungen (lagerort_id, artikel_id, art, menge, projekt_id, person_id)
        values (v_lager, m.artikel_id, 'reservierung', v_nimm, p_projekt, intern.meine_person_id());
        v_rest := v_rest - v_nimm;
        v_res := v_res + 1;
      end if;
    end if;
    if v_rest <= 0 then continue; end if;
    select * into l from intern.lieferant_fuer(m.artikel_id);
    if l.lieferant_id is null then
      select bevorzugter_lieferant_id as lieferant_id, null::text as artikelnummer, null::bigint as ek_rappen into l
        from public.artikel where id = m.artikel_id;
    end if;
    if l.lieferant_id is null then v_ohne := v_ohne + 1; continue; end if;
    v_id := intern.in_entwurf_legen(l.lieferant_id, p_projekt, v_ziel, m.id, m.artikel_id, m.bezeichnung, v_rest, m.einheit,
      coalesce(l.artikelnummer, m.artikelnummer), l.ek_rappen);
    if not v_id = any (v_best) then v_best := v_best || v_id; end if;
  end loop;
  perform intern.material_stand_setzen(p_projekt);
  return jsonb_build_object('reserviert', v_res, 'bestellungen', to_jsonb(v_best), 'ohne_lieferant', v_ohne);
end
$$;
