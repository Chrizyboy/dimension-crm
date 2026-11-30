-- Prüft Lager Muri (Entscheid 0066): Lager mit 56 Lagerplätzen, Bestellungen in Muri weiter an die Baustelle,
-- Reservieren und Ausbuchen im Lager des Projekts, EKP und Lagerwert, Import der Lagertabelle (Probelauf, Übernehmen,
-- wiederholbar) und nur mit Recht «preise».
-- Ausführen: npm run db:test
begin;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000065a0a1', 'lm-lager@test.local'),
  ('00000000-0000-0000-0000-00000065a0a2', 'lm-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000065a0b1', 'lm_ek', 'Lia Muri', 'lm-lager@test.local', '00000000-0000-0000-0000-00000065a0a1', 'projektleitung', '{preise}'),
  ('00000000-0000-0000-0000-00000065a0b2', 'lm_mo', 'Max Montage', 'lm-montage@test.local', '00000000-0000-0000-0000-00000065a0a2', 'montage', '{}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache) values
  ('00000000-0000-0000-0000-00000065a0c1', 'person', 'privat', 'Hans', 'Meier', 'de');
insert into public.projekte (id, nummer, kontakt_id, status, standort_id) values
  ('00000000-0000-0000-0000-00000065a0e1', 'PLM-1', '00000000-0000-0000-0000-00000065a0c1', 'auftrag',
   (select id from public.standorte where kuerzel = 'muri'));

select is((select count(*)::int from public.lagerplaetze p join public.lagerorte lo on lo.id = p.lagerort_id
            where lo.name = 'Lager Muri'), 56, 'Lager Muri mit 56 Lagerplätzen (Regal UK + WR: 3 Tablare × 2 Seiten × 6)');
select is(intern.projekt_lagerort('00000000-0000-0000-0000-00000065a0e1'), null::uuid,
  'Bestellungen für Muri gehen weiter auf die Baustelle');
select is(intern.projekt_lager('00000000-0000-0000-0000-00000065a0e1'),
  (select id from public.lagerorte where name = 'Lager Muri'), 'Reserviert wird im Lager Muri');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000065a0a1", "role": "authenticated"}', true);

create temp table t_lm (r jsonb) on commit drop;
insert into t_lm select public.lager_import((select id from public.lagerorte where name = 'Lager Muri'), $j${
  "plaetze": [{"code": "x1", "bereich": "Test", "beschreibung": "Testplatz"}],
  "artikel": [
    {"artikelnummer": "LM-MOD-1", "name": "Testmodul Muri", "lagerplatz": "M1", "einheit": "Stk", "ekp_rappen": 12000,
     "mindestmenge": 10, "kategorie": "Module", "inventur": 36},
    {"artikelnummer": "LM-KAB-1", "name": "Testkabel", "lagerplatz": "Z9", "einheit": "m", "inventur": 100}],
  "bewegungen": [{"datum": "2026-11-20", "artikelnummer": "LM-MOD-1", "menge": -6, "wer": "CR"},
                 {"datum": "2026-11-20", "artikelnummer": "GIBTS-NICHT", "menge": 2}],
  "reservierungen": [{"auftrag": "PLM-1", "artikelnummer": "LM-MOD-1", "menge": 20, "status": "geplant"},
                     {"auftrag": "P-UNBEKANNT", "artikelnummer": "LM-MOD-1", "menge": 1}]}$j$, true);
select is((select (r ->> 'artikel_neu')::int + (r ->> 'reserviert')::int from t_lm), 3, 'Probelauf zählt Artikel und Reservierung');
select is((select jsonb_array_length(r -> 'probleme') from t_lm), 3, 'Probelauf meldet Platz, Artikel und Auftrag');
select is((select count(*)::int from public.artikel where artikelnummer = 'LM-MOD-1'), 0, 'Probelauf speichert nichts');

select lives_ok($$ select public.lager_import((select id from public.lagerorte where name = 'Lager Muri'), $j${
  "artikel": [{"artikelnummer": "LM-MOD-1", "name": "Testmodul Muri", "lagerplatz": "m1", "ekp_rappen": 12000,
               "mindestmenge": 10, "kategorie": "Module", "inventur": 36}],
  "bewegungen": [{"datum": "2026-11-20", "artikelnummer": "LM-MOD-1", "menge": -6, "wer": "CR"}],
  "reservierungen": [{"auftrag": "PLM-1", "artikelnummer": "LM-MOD-1", "menge": 20, "status": "geplant"}]}$j$, false) $$,
  'Import übernommen');
select is((select row(menge, reserviert, frei, lagerplatz, lagerplatz_bereich, ekp_rappen, lagerwert_rappen)::text
             from public.lager_uebersicht where artikelnummer = 'LM-MOD-1'),
  '(30.000,20.000,10.000,M1,Modulpaletten,12000,360000)', 'Bestand = Inventur + Bewegungen, Lagerwert = Bestand × EKP');
select is((select kategorie from public.artikel where artikelnummer = 'LM-MOD-1'), 'module', 'Kategorie aus der Tabelle');

select is((select (r ->> 'bewegungen_doppelt')::int + (r ->> 'inventur')::int * 10 + (r ->> 'reserviert')::int * 100
             from (select public.lager_import((select id from public.lagerorte where name = 'Lager Muri'), $j${
  "artikel": [{"artikelnummer": "LM-MOD-1", "name": "Testmodul Muri", "inventur": 50}],
  "bewegungen": [{"datum": "2026-11-20", "artikelnummer": "LM-MOD-1", "menge": -6, "wer": "CR"}],
  "reservierungen": [{"auftrag": "PLM-1", "artikelnummer": "LM-MOD-1", "menge": 20, "status": "geplant"}]}$j$, false) as r) x),
  1, 'Zweiter Import: nichts doppelt, keine zweite Inventur');
select is((select menge from public.lager_uebersicht where artikelnummer = 'LM-MOD-1'), 30.000::numeric(12, 3), 'Bestand unverändert');

-- Reservieren ohne Lagerort: Lager des Projekts
select lives_ok($$ select public.lager_buchen(jsonb_build_object('art', 'reservierung', 'menge', 5,
  'projekt_material_id', (select id from public.projekt_material where projekt_id = '00000000-0000-0000-0000-00000065a0e1'))) $$,
  'Reservieren ohne Lagerort');
select is((select row(reserviert, unter_mindest)::text from public.lager_uebersicht where artikelnummer = 'LM-MOD-1'),
  '(25.000,t)', 'Im Lager Muri reserviert, Warnung unter Mindestbestand');

-- Ausbuchen beim Abschluss: Reservierung geliefert, Minus gebucht
select is(public.projekt_ruesten('00000000-0000-0000-0000-00000065a0e1', jsonb_build_array(jsonb_build_object(
  'id', (select id from public.projekt_material where projekt_id = '00000000-0000-0000-0000-00000065a0e1'),
  'menge', 22, 'lagerort_id', (select id from public.lagerorte where name = 'Lager Muri')))), 1, 'Ausbuchen');
select is((select row(menge, reserviert)::text from public.lager_uebersicht where artikelnummer = 'LM-MOD-1'),
  '(8.000,3.000)', 'Bestand minus, Reservierung entsprechend kleiner');
select is((select row(reserviert, entnommen)::text from public.projekt_material where projekt_id = '00000000-0000-0000-0000-00000065a0e1'),
  '(3.000,22.000)', 'Materialzeile: geliefert');

-- Ohne Recht «preise» kein Import
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000065a0a2", "role": "authenticated"}', true);
select throws_ok($$ select public.lager_import((select id from public.lagerorte where name = 'Lager Muri'), '{}', true) $$,
  'P0001', 'einkauf.kein_recht', 'Import nur mit Recht «preise»');
select is((select count(*)::int from public.lager_uebersicht where artikelnummer = 'LM-MOD-1'), 0,
  'Ohne Recht «preise» kein EKP und kein Lager (Artikel geschützt)');

select * from finish();
rollback;
