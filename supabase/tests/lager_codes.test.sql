-- Prüft Lager am Handy: gescannte Codes am Artikel merken (vereinheitlicht, nie doppelt, nur angemeldet).
-- Ausführen: npm run db:test
begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000066c0a1', 'lc-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000066c0b1', 'lc_mo', 'Mia Montage', 'lc-montage@test.local',
   '00000000-0000-0000-0000-00000066c0a1', 'montage', '{}');
insert into public.artikel (id, name, kategorie, einheit) values
  ('00000000-0000-0000-0000-00000066c0d1', 'Testschraube A', 'kleinteile', 'Stk'),
  ('00000000-0000-0000-0000-00000066c0d2', 'Testschraube B', 'kleinteile', 'Stk');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000066c0a1", "role": "authenticated"}', true);

select lives_ok($$select public.artikel_code_merken('00000000-0000-0000-0000-00000066c0d1', 'EAN 4019-787 469876')$$,
  'Montage darf einen Code merken');
select lives_ok($$select public.artikel_code_merken('00000000-0000-0000-0000-00000066c0d1', '4019787469876')$$,
  'Gleicher Code nochmals ist kein Fehler');
reset role;
select is((select lager_codes from public.artikel where id = '00000000-0000-0000-0000-00000066c0d1'),
  array['4019787469876']::text[], 'Vereinheitlicht, nicht doppelt');
set local role authenticated;
select throws_ok($$select public.artikel_code_merken('00000000-0000-0000-0000-00000066c0d2', '4019787469876')$$,
  'lager.code_vergeben', 'Ein Code gehört nur einem Artikel');
select throws_ok($$select public.artikel_code_merken('00000000-0000-0000-0000-00000066c0d2', 'x1')$$,
  'lager.code_ungueltig', 'Zu kurzer Code wird abgelehnt');

select * from finish();
rollback;
