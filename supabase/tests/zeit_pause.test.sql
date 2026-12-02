-- Prüft den Pause-Knopf (Chris 2.12.2026): Pause/Weiter zählen in pause_min und stehen mit von/bis in pausen;
-- eine offene Pause endet beim Gehen; fremde Zeiten lassen sich nicht pausieren.
-- Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d2a1', 'zp-a@test.local'),
  ('00000000-0000-0000-0000-00000000d2a2', 'zp-b@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, profil) values
  ('00000000-0000-0000-0000-00000000d2b1', 'zp_a', 'Paula Pause', 'zp-a@test.local', '00000000-0000-0000-0000-00000000d2a1', 'verkauf', '{}', 'de', '{}'),
  ('00000000-0000-0000-0000-00000000d2b2', 'zp_b', 'Bruno Büro', 'zp-b@test.local', '00000000-0000-0000-0000-00000000d2a2', 'verkauf', '{}', 'de', '{}');
insert into public.zeiten (id, person_id, intern, start, art) values
  ('00000000-0000-0000-0000-00000000d2d1', '00000000-0000-0000-0000-00000000d2b1', 'buero', now() - interval '4 hours', 'arbeit'),
  ('00000000-0000-0000-0000-00000000d2d2', '00000000-0000-0000-0000-00000000d2b2', 'buero', now() - interval '4 hours', 'arbeit');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000d2a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d2a1', true);

-- Pause von 3 h bis 2 h 45 vorher: 15 Minuten
select lives_ok($$ select public.zeit_pause(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d1', 'zeit', now() - interval '3 hours')) $$, 'Pause beginnt');
select lives_ok($$ select public.zeit_pause(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d1')) $$, 'zweimal Pause schadet nicht');
select public.zeit_weiter(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d1', 'zeit', now() - interval '165 minutes'));
select is((select array[pause_min, jsonb_array_length(pausen)] from public.zeiten where id = '00000000-0000-0000-0000-00000000d2d1'),
  array[15, 1], '15 Minuten Pause gezählt');

-- zweite Pause, offen beim Gehen
select public.zeit_pause(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d1', 'zeit', now() - interval '30 minutes'));
select is((select pause_seit is not null from public.zeiten where id = '00000000-0000-0000-0000-00000000d2d1'), true, 'in Pause');
select public.zeit_stoppen(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d1'));
select is((select array[pause_min, jsonb_array_length(pausen)] from public.zeiten where id = '00000000-0000-0000-0000-00000000d2d1'),
  array[45, 2], 'offene Pause endet beim Gehen');
select is((select pause_seit from public.zeiten where id = '00000000-0000-0000-0000-00000000d2d1'), null, 'keine Pause mehr offen');

select throws_ok($$ select public.zeit_pause(jsonb_build_object('id', '00000000-0000-0000-0000-00000000d2d2')) $$,
  'P0001', 'baustelle.zeit_nicht_gefunden', 'fremde Zeit nicht pausieren');

select * from finish();
rollback;
