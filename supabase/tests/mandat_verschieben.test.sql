-- Jede Akte ins andere Mandat verschieben (Chris 16.12.2026): ganze Auftrags-Kette mit allem, was daran hängt;
-- Kunde zieht mit oder wird kopiert, wenn er im alten Mandat noch andere Aufträge hat. Zeiterfassung und
-- Abwesenheiten gehören der Person und sind in beiden Mandaten gleich.
-- Ausführen: npm run db:test
begin;
select plan(18);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000bd01', 'mv-chris@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-00000000bd11', 'mv_chris', 'Chris Verschieben', '00000000-0000-0000-0000-00000000bd01',
   'admin', '{admin}', '{dimension,halora}', 'dimension');

-- Kunde Komani: Auftrag 1 (Lead › Offerte › Projekt › Rechnung, Aufgabe am Projekt) und ein zweiter Lead.
insert into public.kontakte (id, vorname, nachname) values ('00000000-0000-0000-0000-00000000be01', 'Shpresa', 'Mvtest');
insert into public.objekte (id, kontakt_id, strasse, plz, ort) values
  ('00000000-0000-0000-0000-00000000be02', '00000000-0000-0000-0000-00000000be01', 'Testweg 1', '5630', 'Muri AG');
insert into public.verkaufschancen (id, kontakt_id, objekt_id) values
  ('00000000-0000-0000-0000-00000000be03', '00000000-0000-0000-0000-00000000be01', '00000000-0000-0000-0000-00000000be02'),
  ('00000000-0000-0000-0000-00000000be04', '00000000-0000-0000-0000-00000000be01', null);
insert into public.offerten (id, nummer, kontakt_id, verkaufschance_id, objekt_id) values
  ('00000000-0000-0000-0000-00000000be05', 'MV-1', '00000000-0000-0000-0000-00000000be01',
   '00000000-0000-0000-0000-00000000be03', '00000000-0000-0000-0000-00000000be02');
insert into public.projekte (id, nummer, kontakt_id, offerte_id, objekt_id) values
  ('00000000-0000-0000-0000-00000000be06', 'MV-P1', '00000000-0000-0000-0000-00000000be01',
   '00000000-0000-0000-0000-00000000be05', '00000000-0000-0000-0000-00000000be02');
insert into public.rechnungen (id, art, titel, kontakt_id, projekt_id, firma_id) values
  ('00000000-0000-0000-0000-00000000be07', 'anzahlung', 'Anzahlung', '00000000-0000-0000-0000-00000000be01',
   '00000000-0000-0000-0000-00000000be06', (select id from public.firmen where mandant = 'dimension' limit 1));
insert into public.aufgaben (id, titel, bezug_tabelle, bezug_id) values
  ('00000000-0000-0000-0000-00000000be08', 'Montage planen', 'projekte', '00000000-0000-0000-0000-00000000be06');

-- Kunde mit nur einem Lead
insert into public.kontakte (id, vorname, nachname) values ('00000000-0000-0000-0000-00000000be11', 'Besa', 'Mvtest');
insert into public.verkaufschancen (id, kontakt_id) values
  ('00000000-0000-0000-0000-00000000be12', '00000000-0000-0000-0000-00000000be11');

-- Abwesenheit von Chris (in Dimension erfasst)
insert into public.abwesenheiten (id, person_id, art, von, bis) values
  ('00000000-0000-0000-0000-00000000be21', '00000000-0000-0000-0000-00000000bd11', 'ferien', '2026-12-28', '2026-12-31');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000bd01", "role": "authenticated"}', true);

-- Zeiterfassung in Dimension merken, um sie in Halora zu vergleichen
create temp table t_zeit on commit drop as select public.zeiterfassung(2026, '2026-12-14') as z;

-- Probe: nur zählen
select is(public.mandat_verschieben('projekte', '00000000-0000-0000-0000-00000000be06', 'halora', true) -> 'zaehler',
  '{"projekte": 1, "offerten": 1, "verkaufschancen": 1, "rechnungen": 1, "aufgaben": 1, "objekte": 1, "anfrage_stufen": 1}'::jsonb,
  'Probe zählt die ganze Kette mit Gebäude und Stufen der Anfrage');
select is(public.mandat_verschieben('projekte', '00000000-0000-0000-0000-00000000be06', 'halora', true) -> 'kopiert'
          -> 0 ->> 'name', 'Shpresa Mvtest', 'Probe meldet: Kunde wird kopiert (hat noch einen Lead)');
select is((select mandant from public.projekte where id = '00000000-0000-0000-0000-00000000be06'), 'dimension',
  'Probe ändert nichts');

-- Projekt verschieben
select public.mandat_verschieben('projekte', '00000000-0000-0000-0000-00000000be06', 'halora');
reset role;
select is((select string_agg(mandant, ',' order by n) from (
            select 1 n, mandant from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000be03'
            union all select 2, mandant from public.offerten where id = '00000000-0000-0000-0000-00000000be05'
            union all select 3, mandant from public.projekte where id = '00000000-0000-0000-0000-00000000be06'
            union all select 4, mandant from public.rechnungen where id = '00000000-0000-0000-0000-00000000be07'
            union all select 5, mandant from public.aufgaben where id = '00000000-0000-0000-0000-00000000be08'
            union all select 6, mandant from public.objekte where id = '00000000-0000-0000-0000-00000000be02') x),
  'halora,halora,halora,halora,halora,halora', 'Lead, Offerte, Projekt, Rechnung, Aufgabe, Gebäude bei Halora');
select is((select mandant from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000be04'), 'dimension',
  'anderer Lead bleibt bei Dimension');
select is((select mandant from public.kontakte where id = '00000000-0000-0000-0000-00000000be01'), 'dimension',
  'Kunde bleibt bei Dimension (hat dort noch einen Lead)');
select is((select k.mandant || '/' || k.vorname from public.projekte p join public.kontakte k on k.id = p.kontakt_id
            where p.id = '00000000-0000-0000-0000-00000000be06'), 'halora/Shpresa', 'Projekt zeigt auf die Halora-Kopie');
select ok((select k.kundennummer <> o.kundennummer from public.kontakte k, public.kontakte o
            where o.id = '00000000-0000-0000-0000-00000000be01'
              and k.id = (select kontakt_id from public.projekte where id = '00000000-0000-0000-0000-00000000be06')),
  'Kopie hat eine eigene Kundennummer');
select is((select count(distinct kontakt_id)::int from (
            select kontakt_id from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000be03'
            union all select kontakt_id from public.offerten where id = '00000000-0000-0000-0000-00000000be05'
            union all select kontakt_id from public.objekte where id = '00000000-0000-0000-0000-00000000be02') x
            where kontakt_id <> '00000000-0000-0000-0000-00000000be01'), 1, 'ganze Kette hängt an derselben Kopie');

-- Lead eines Kunden ohne weitere Aufträge: Kunde zieht mit
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000bd01", "role": "authenticated"}', true);
select is(public.mandat_verschieben('verkaufschancen', '00000000-0000-0000-0000-00000000be12', 'halora') -> 'kopiert',
  '[]'::jsonb, 'nichts kopiert');
reset role;
select is((select mandant from public.kontakte where id = '00000000-0000-0000-0000-00000000be11'), 'halora',
  'Kunde zieht mit dem Lead zu Halora');
select is((select count(*)::int from public.kontakte where vorname = 'Besa' and nachname = 'Mvtest'), 1,
  'keine Kopie, kein Doppel');

-- Zurück: Kunde mit allem nach Dimension
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000bd01", "role": "authenticated"}', true);
select public.mandant_wechseln('halora');
select is((public.kunde_mandant_setzen('00000000-0000-0000-0000-00000000be11', 'dimension') ->> 'verkaufschancen')::int, 1,
  'Kundenakte: Kunde samt Lead zurück');
select throws_ok($$ select public.mandat_verschieben('firmen', (select id from public.firmen limit 1), 'dimension') $$,
  'mandat.nicht_erlaubt', 'Firmen werden nicht verschoben');

-- Zeiterfassung und Ferien sind in Halora dieselben
select is((select e from jsonb_array_elements(public.zeiterfassung(2026, '2026-12-14') -> 'personen') e
            where e ->> 'id' = '00000000-0000-0000-0000-00000000bd11'),
          (select e from t_zeit, jsonb_array_elements(z -> 'personen') e
            where e ->> 'id' = '00000000-0000-0000-0000-00000000bd11'),
  'Zeiten, Saldo und Ferienkonto in Halora gleich wie in Dimension');
select is((select count(*)::int from public.abwesenheiten where id = '00000000-0000-0000-0000-00000000be21'), 1,
  'Ferien aus Dimension sind in Halora sichtbar');
reset role;

-- Sammel-Umzug (Deutschschweiz, 18.12.2026): viele Akten in einem Durchgang, ohne Person (SQL-Editor)
select set_config('request.jwt.claims', '', true);
insert into public.kontakte (id, vorname, nachname) values
  ('00000000-0000-0000-0000-00000000bf01', 'Anna', 'Sammel'), ('00000000-0000-0000-0000-00000000bf02', 'Beat', 'Sammel');
insert into public.verkaufschancen (id, kontakt_id) values
  ('00000000-0000-0000-0000-00000000bf11', '00000000-0000-0000-0000-00000000bf01'),
  ('00000000-0000-0000-0000-00000000bf12', '00000000-0000-0000-0000-00000000bf02');
create temp table if not exists mandat_wahl (tabelle text, id uuid, primary key (tabelle, id)) on commit drop;
truncate mandat_wahl;
insert into mandat_wahl values ('verkaufschancen', '00000000-0000-0000-0000-00000000bf11'),
  ('verkaufschancen', '00000000-0000-0000-0000-00000000bf12');
select is((intern.mandat_verschieben_menge('dimension', 'halora') -> 'zaehler' ->> 'kontakte')::int, 2,
  'Sammel-Umzug nimmt beide Kunden mit');
select is((select count(*)::int from public.verkaufschancen
            where id in ('00000000-0000-0000-0000-00000000bf11', '00000000-0000-0000-0000-00000000bf12') and mandant = 'halora'),
  2, 'beide Leads bei Halora');

select * from finish();
rollback;
