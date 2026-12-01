-- Prüft den Abwesenheitskalender (Chris 1.12.2026): Feiertage je Standort auch im Folgejahr, Abwesenheiten über
-- den Jahreswechsel, nur sichtbare. Ausführen: npm run db:test
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000fe1a1', 'zk-ma@test.local'),
  ('00000000-0000-0000-0000-0000000fe1a2', 'zk-bu@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, sprache, standort_id) values
  ('00000000-0000-0000-0000-0000000fe1b1', 'zk_ma', 'Mara Muri', '00000000-0000-0000-0000-0000000fe1a1', 'verkauf', '{}', 'de',
   (select id from public.standorte where kuerzel = 'muri')),
  ('00000000-0000-0000-0000-0000000fe1b2', 'zk_bu', 'Boris Bulle', '00000000-0000-0000-0000-0000000fe1a2', 'montage', '{}', 'fr',
   (select id from public.standorte where kuerzel = 'bulle'));
insert into public.abwesenheiten (person_id, art, von, bis, status) values
  ('00000000-0000-0000-0000-0000000fe1b2', 'ferien', '2026-12-21', '2027-01-08', 'bewilligt');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000fe1a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fe1a1', true);

select ok(public.zeit_kalender('2027-01-01', '2027-01-31') -> 'feiertage'
          @> '[{"tag": "2027-01-01", "standort": "muri"}, {"tag": "2027-01-01", "standort": "bulle"}]',
          'Neujahr 2027 für Muri und Bulle');
select ok(public.zeit_kalender('2027-01-01', '2027-01-31') -> 'feiertage' @> '[{"tag": "2027-01-02", "standort": "muri"}]',
          'Berchtoldstag 2027 auch am Samstag als Feiertag');
select is(jsonb_array_length(public.zeit_kalender('2027-01-01', '2027-01-31') -> 'abwesenheiten'), 0,
          'Fremde Ferien ohne Recht nicht sichtbar');
select throws_ok($$ select public.zeit_kalender('2027-01-01', '2027-06-30') $$, 'P0001', 'zeit.zeitraum',
                 'Höchstens zwei Monate');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000fe1a2", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fe1a2', true);
select is(jsonb_array_length(public.zeit_kalender('2027-01-01', '2027-01-31') -> 'abwesenheiten'), 1,
          'Eigene Ferien über den Jahreswechsel im Januar sichtbar');
select is(jsonb_array_length(public.zeit_kalender('2026-12-01', '2026-12-31') -> 'abwesenheiten'), 1,
          'und im Dezember');

select * from finish();
rollback;
