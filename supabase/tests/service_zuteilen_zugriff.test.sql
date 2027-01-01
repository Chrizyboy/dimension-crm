-- Service-Fälle nur an Personen mit Zugriff auf Aftersales zuteilen (Chris 1.1.2027). Ausführen: npm run db:test
begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000fe3a1', 'sz-chef@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, standort_id, bereiche) values
  ('00000000-0000-0000-0000-0000000fe3b1', 'sz_chef', 'Sara Service', 'sz-chef@test.local',
   '00000000-0000-0000-0000-0000000fe3a1', 'verkauf', '{basis}', 'de', (select id from public.standorte where kuerzel = 'muri'), '{}'),
  ('00000000-0000-0000-0000-0000000fe3b2', 'sz_mit', 'Mia Mitarbeit', null, null, 'monteur', '{basis}', 'de',
   (select id from public.standorte where kuerzel = 'muri'), '{}'),
  ('00000000-0000-0000-0000-0000000fe3b3', 'sz_frei', 'Fred Freigabe', null, null, 'monteur', '{basis}', 'de',
   (select id from public.standorte where kuerzel = 'muri'), '{fieldwork,aftersales}');
insert into public.kontakte (id, art, nachname) values ('00000000-0000-0000-0000-0000000fe3c1', 'person', 'Erfunden');
insert into public.service_faelle (id, nummer, kontakt_id, titel) values
  ('00000000-0000-0000-0000-0000000fe3d1', 'S-SZ-1', '00000000-0000-0000-0000-0000000fe3c1', 'Wechselrichter piept');

select ok(not intern.sieht_bereich('00000000-0000-0000-0000-0000000fe3b2', 'aftersales'), 'Monteur-Rolle ohne Aftersales');
select ok(intern.sieht_bereich('00000000-0000-0000-0000-0000000fe3b3', 'aftersales'), 'eigene Freigabe zählt');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000fe3a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fe3a1', true);

select ok(not exists (select 1 from public.service_personen() where id = '00000000-0000-0000-0000-0000000fe3b2'),
          'ohne Zugriff nicht zur Wahl');
select throws_ok($$ select public.service_zuteilen('00000000-0000-0000-0000-0000000fe3d1', '00000000-0000-0000-0000-0000000fe3b2') $$,
                 'P0001', 'service.person_ohne_zugriff', 'Zuteilen ohne Zugriff geht nicht');
select lives_ok($$ select public.service_zuteilen('00000000-0000-0000-0000-0000000fe3d1', '00000000-0000-0000-0000-0000000fe3b3') $$,
                'Zuteilen mit Zugriff geht');

select * from finish();
rollback;
