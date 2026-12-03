-- Prüft Start je Person und Berufsschule (Chris 2.12.2026): mit zeit_ab zählt das Soll erst ab dann, die Ferien
-- bleiben anteilig ab Eintritt; Berufsschule zählt als gearbeitet, ohne Antrag; der Plan führt den Tag trotzdem als
-- planbar. Ausführen: npm run db:test
begin;
select plan(5);

insert into public.personen (id, kuerzel, name, rolle, rechte, sprache, profil) values
  ('00000000-0000-0000-0000-00000000e5b1', 'zs_a', 'Anna Ab', 'verkauf', '{}', 'de', '{}'),
  ('00000000-0000-0000-0000-00000000e5b2', 'zs_b', 'Leo Lehre', 'verkauf', '{}', 'de', '{}');
insert into public.personal_akten (person_id, eintritt, zeit_ab) values
  ('00000000-0000-0000-0000-00000000e5b1', '2026-08-01', '2027-01-01'),
  ('00000000-0000-0000-0000-00000000e5b2', '2026-09-01', null);
insert into public.abwesenheiten (person_id, art, von, bis) values
  ('00000000-0000-0000-0000-00000000e5b2', 'schule', '2026-11-02', '2026-11-03');

select is((select sum(soll_h) from intern.zeit_tage('00000000-0000-0000-0000-00000000e5b1', '2026-11-02', '2026-11-06')),
  0::numeric, 'vor zeit_ab kein Soll');
select ok((select sum(soll_h) from intern.zeit_tage('00000000-0000-0000-0000-00000000e5b1', '2027-01-04', '2027-01-08')) > 0,
  'ab zeit_ab Soll');
select is((intern.zeit_konto('00000000-0000-0000-0000-00000000e5b1', 2026, '2026-11-02') -> 'ferien' ->> 'anspruch')::numeric,
  10.5, 'Ferien 2026 anteilig ab Eintritt August');
select is((select status from public.abwesenheiten where person_id = '00000000-0000-0000-0000-00000000e5b2'),
  'bewilligt', 'Berufsschule ohne Antrag');
select is((select sum(gutschrift_h) from intern.zeit_tage('00000000-0000-0000-0000-00000000e5b2', '2026-11-02', '2026-11-03')),
  (select sum(soll_h) from intern.zeit_tage('00000000-0000-0000-0000-00000000e5b2', '2026-11-02', '2026-11-03')),
  'Berufsschule zählt als gearbeitet');

select * from finish();
rollback;
