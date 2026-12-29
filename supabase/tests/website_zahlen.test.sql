-- Rechner-Zahlen von halora.ch (Chris 29.12.2026): Einlesen nur Server, Neusenden ersetzt den Zeitraum, nur das
-- eigene Mandat, nur wer Werbekosten sehen darf.
-- Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000ec001', 'wz-chris@test.local'),
  ('00000000-0000-0000-0000-0000000ec002', 'wz-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ec011', 'wz_chris', 'Chris Zahlen', '00000000-0000-0000-0000-0000000ec001', 'admin',
   '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ec012', 'wz_verkauf', 'Vera Zahlen', '00000000-0000-0000-0000-0000000ec002',
   'verkauf', '{}', '{halora}', 'halora');

select is(public.website_zahlen_einlesen('halora', current_date - 5, current_date, jsonb_build_array(
  jsonb_build_object('tag', current_date - 1, 'quelle', 'google-ads', 'ereignis', 'rechner_offen', 'anzahl', 10, 'besucher', 8),
  jsonb_build_object('tag', current_date - 1, 'quelle', 'google-ads', 'ereignis', 'rechner_ergebnis', 'anzahl', 6),
  jsonb_build_object('tag', current_date - 1, 'ereignis', 'rechner_abbruch', 'teil', 'solarrechner-dach', 'anzahl', 3),
  jsonb_build_object('tag', current_date - 40, 'ereignis', 'view', 'anzahl', 99))), 3, 'drei Zeilen, ausserhalb weg');
select is(public.website_zahlen_einlesen('halora', current_date - 5, current_date, jsonb_build_array(
  jsonb_build_object('tag', current_date - 1, 'quelle', 'google-ads', 'ereignis', 'rechner_offen', 'anzahl', 12))), 1,
  'Neusenden ersetzt den Zeitraum');
select is((select sum(anzahl)::int from public.website_zahlen where mandant = 'halora'), 12, 'nur noch die neue Zeile');
-- Das Einlesen setzt app.mandant für seine Transaktion; im Test läuft alles in einer, darum zurücksetzen.
select set_config('app.mandant', '', true);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ec001", "role": "authenticated"}', true);
select is((select anzahl::int from public.website_zahlen(current_date - 30, current_date) where ereignis = 'rechner_offen'),
  12, 'Chris sieht die Zahlen');
select throws_ok($$ select public.website_zahlen_einlesen('halora', current_date, current_date, '[]') $$, '42501', null,
  'App darf nicht einlesen');
reset role;
update public.personen set mandant_aktiv = 'dimension' where id = '00000000-0000-0000-0000-0000000ec011';
set local role authenticated;
select is((select count(*)::int from public.website_zahlen(current_date - 30, current_date)), 0, 'Dimension sieht nichts');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ec002", "role": "authenticated"}', true);
select throws_ok($$ select * from public.website_zahlen(current_date - 30, current_date) $$, 'werbung.kein_recht',
  'ohne Recht keine Zahlen');

select * from finish();
rollback;
