-- Prüft den Reiter «Plan» (Chris 2.12.2026): einteilen nur Zeit-Leitung oder Recht «planung», Büro einmal je Tag,
-- Projekt-Einsatz für einen Tag teilen, fremde Abwesenheit nur als «abwesend».
-- Ausführen: npm run db:test
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e3a1', 'zpl-p@test.local'),
  ('00000000-0000-0000-0000-00000000e3a2', 'zpl-m@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, profil) values
  ('00000000-0000-0000-0000-00000000e3b1', 'zpl_p', 'Petra Plan', 'zpl-p@test.local', '00000000-0000-0000-0000-00000000e3a1', 'projektleitung', '{planung}', 'de', '{}'),
  ('00000000-0000-0000-0000-00000000e3b2', 'zpl_m', 'Mario Monteur', 'zpl-m@test.local', '00000000-0000-0000-0000-00000000e3a2', 'montage', '{}', 'fr', '{}');
insert into public.abwesenheiten (person_id, art, von, bis, status) values
  ('00000000-0000-0000-0000-00000000e3b1', 'krank', '2026-12-10', '2026-12-10', 'bewilligt');

-- Monteur darf nicht einteilen
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000e3a2", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000e3a2', true);
select throws_ok($$ select public.plan_einteilen('{"person_id": "00000000-0000-0000-0000-00000000e3b2", "tag": "2026-12-09", "art": "posten", "ziel": "buero"}') $$,
  'P0001', 'zeit.plan_kein_recht', 'ohne Recht kein Einteilen');
select is((select a ->> 'art' from jsonb_array_elements(public.zeit_plan('2026-12-07', '2026-12-11') -> 'abwesenheiten') a
            where a ->> 'person_id' = '00000000-0000-0000-0000-00000000e3b1'), 'abwesend', 'fremder Grund verdeckt');

-- Projektleitung teilt ein
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000e3a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000e3a1', true);
select lives_ok($$ select public.plan_einteilen('{"person_id": "00000000-0000-0000-0000-00000000e3b2", "tag": "2026-12-09", "art": "posten", "ziel": "buero"}') $$, 'Büro eingeteilt');
select lives_ok($$ select public.plan_einteilen('{"person_id": "00000000-0000-0000-0000-00000000e3b2", "tag": "2026-12-09", "art": "posten", "ziel": "lager"}') $$, 'zweimal: ersetzt');
select is((select count(*)::int from public.arbeitsplan where person_id = '00000000-0000-0000-0000-00000000e3b2' and geloescht_am is null), 1, 'einmal je Tag');
select is((select posten from public.arbeitsplan where person_id = '00000000-0000-0000-0000-00000000e3b2' and geloescht_am is null), 'lager', 'Lager gilt');

select * from finish();
rollback;
