-- Recht «personal» sieht alle Zeiten, ändert aber nichts für andere (Chris 1.1.2027). Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000fe2a1', 'pn-buch@test.local'),
  ('00000000-0000-0000-0000-0000000fe2a2', 'pn-mit@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, standort_id) values
  ('00000000-0000-0000-0000-0000000fe2b1', 'pn_buch', 'Petra Personal', 'pn-buch@test.local',
   '00000000-0000-0000-0000-0000000fe2a1', 'buchhaltung', '{basis,personal}', 'de', (select id from public.standorte where kuerzel = 'muri')),
  ('00000000-0000-0000-0000-0000000fe2b2', 'pn_mit', 'Max Mitarbeiter', 'pn-mit@test.local',
   '00000000-0000-0000-0000-0000000fe2a2', 'verkauf', '{basis}', 'de', (select id from public.standorte where kuerzel = 'muri'));
insert into public.zeiten (id, person_id, start, stopp, intern) values
  ('00000000-0000-0000-0000-0000000fe2c1', '00000000-0000-0000-0000-0000000fe2b2',
   '2026-12-21T08:00:00+01', '2026-12-21T12:00:00+01', 'buero');
insert into public.abwesenheiten (id, person_id, art, von, bis, status) values
  ('00000000-0000-0000-0000-0000000fe2d1', '00000000-0000-0000-0000-0000000fe2b2', 'ferien', '2027-03-01', '2027-03-05', 'beantragt');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000fe2a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fe2a1', true);

select is((select count(*)::int from public.zeiten where id = '00000000-0000-0000-0000-0000000fe2c1'), 1, 'Personal sieht fremde Zeit');
select is((public.zeiterfassung(2027, '2026-12-28') ->> 'leitung')::boolean, true, 'Personal sieht alle in der Zeiterfassung');
select is((public.zeiterfassung(2027, '2026-12-28') ->> 'aendern')::boolean, false, 'Personal darf dort nichts ändern');
select throws_ok($$ select public.zeit_speichern('{"id": "00000000-0000-0000-0000-0000000fe2c1", "person_id": "00000000-0000-0000-0000-0000000fe2b2", "start": "2026-12-21T08:00:00+01", "stopp": "2026-12-21T13:00:00+01", "intern": "buero"}') $$,
                 'P0001', 'zeit.kein_recht', 'Fremde Zeit ändern geht nicht');
select throws_ok($$ select public.zeit_speichern('{"person_id": "00000000-0000-0000-0000-0000000fe2b2", "start": "2026-12-22T08:00:00+01", "stopp": "2026-12-22T12:00:00+01", "intern": "buero"}') $$,
                 'P0001', 'zeit.kein_recht', 'Für andere erfassen geht nicht');
select throws_ok($$ select public.abwesenheit_entscheiden('00000000-0000-0000-0000-0000000fe2d1', true) $$,
                 '42501', 'zeit.kein_recht', 'Bewilligen geht nicht');
select is(public.zeiten_pruefen(array['00000000-0000-0000-0000-0000000fe2c1'::uuid]), 1, 'Zeiten prüfen (Lohn) geht weiter');

select * from finish();
rollback;
