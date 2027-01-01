-- Chris 1.1.2027: «Eine Offerte, bis drei Varianten». Die Wahl bestimmt Betrag, Leistung, Batterie und Stückliste;
-- angenommen wird eine Offerte mit mehreren Varianten nur mit gewählter Variante. Ausführen: npm run db:test
begin;
select plan(8);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000e3a01', 'var-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000e3b01', 'var_admin', 'Vera Variante', '00000000-0000-0000-0000-0000000e3a01', 'admin', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000e3a01", "role": "authenticated"}', true);
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email) values
  ('00000000-0000-0000-0000-0000000e3c01', 'person', 'privat', 'Vito', 'Variante', 'de', 'vito@test.local');
insert into public.offerten (id, nummer, kontakt_id, standort_id, sprache, status, titel, betrag_rappen, leistung_kwp,
  batterie, stueckliste) values
  ('00000000-0000-0000-0000-0000000e3d01', '197001', '00000000-0000-0000-0000-0000000e3c01',
   (select id from public.standorte where kuerzel = 'muri'), 'de', 'offeriert', 'PV 10 kWp', 2000000, 10, null,
   '[{"gruppe": "Solar", "bezeichnung": "Modul A", "menge": 20, "preis_rappen": 500000}]');

-- Variante B aus einem zweiten Eturnity-PDF: A übernimmt die Stückliste der Offerte
select lives_ok($$ select public.offerte_angaben_setzen('00000000-0000-0000-0000-0000000e3d01', '{"varianten": [
  {"k": "A", "titel": "Wie offeriert", "betrag_rappen": 2000000, "kwp": 10, "quelle": "eturnity"},
  {"k": "B", "titel": "12 kWp · 9 kWh", "betrag_rappen": 2900000, "kwp": 12, "batterie": "9 kWh", "quelle": "eturnity",
   "stueckliste": [{"gruppe": "Solar", "bezeichnung": "Modul B", "menge": 24, "preis_rappen": 600000}]}]}') $$,
  'zwei Varianten gespeichert');
select is((select varianten -> 0 -> 'stueckliste' -> 0 ->> 'bezeichnung' from public.offerten
            where id = '00000000-0000-0000-0000-0000000e3d01'), 'Modul A', 'A behält die Stückliste der Offerte');

-- Annehmen ohne Wahl geht nicht
select throws_ok($$ update public.offerten set status = 'angenommen', entscheid = 'angenommen'
  where id = '00000000-0000-0000-0000-0000000e3d01' $$, 'P0001', 'offerte.variante_waehlen', 'ohne Wahl nicht annehmbar');

-- B wählen: Betrag, Leistung, Batterie und Stückliste kommen aus B
select public.offerte_angaben_setzen('00000000-0000-0000-0000-0000000e3d01', '{"variante": "B"}');
select is((select betrag_rappen || '/' || leistung_kwp::float || '/' || batterie from public.offerten
            where id = '00000000-0000-0000-0000-0000000e3d01'), '2900000/12/9 kWh', 'B bestimmt Betrag, Leistung, Batterie');
select is((select stueckliste -> 0 ->> 'bezeichnung' from public.offerten where id = '00000000-0000-0000-0000-0000000e3d01'),
  'Modul B', 'B bestimmt die Stückliste');

-- Zurück zu A: Stückliste wieder die von A, keine Batterie
select public.offerte_angaben_setzen('00000000-0000-0000-0000-0000000e3d01', '{"variante": "A"}');
select is((select stueckliste -> 0 ->> 'bezeichnung' from public.offerten where id = '00000000-0000-0000-0000-0000000e3d01'),
  'Modul A', 'zurück zu A bringt die Stückliste von A zurück');
select is((select batterie from public.offerten where id = '00000000-0000-0000-0000-0000000e3d01'), null,
  'A hat keine Batterie');

-- Mit Wahl annehmbar
select lives_ok($$ update public.offerten set status = 'angenommen', entscheid = 'angenommen'
  where id = '00000000-0000-0000-0000-0000000e3d01' $$, 'mit gewählter Variante annehmbar');

select * from finish();
rollback;
