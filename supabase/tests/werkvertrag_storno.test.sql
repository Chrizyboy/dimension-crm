-- Werkvertrag stornieren oder in den Papierkorb legen: im Mandat Halora nur die Zeichnenden (Chris, 1.1.2027,
-- Karte «Wähle, wer einen Werkvertrag stornieren oder löschen darf.»: «Nur du und Andreas»).
-- Ohne Regel (Dimension) bleibt es wie bisher. Ausführen: npm run db:test
begin;
select plan(19);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000092a1', 'ws-admin@test.local'),
  ('00000000-0000-0000-0000-0000000092a2', 'ws-zeichner@test.local'),
  ('00000000-0000-0000-0000-0000000092a3', 'ws-berater@test.local'),
  ('00000000-0000-0000-0000-0000000092a4', 'ws-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000092b1', 'ws_a', 'Anna Admin', '00000000-0000-0000-0000-0000000092a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000092b2', 'ws_z', 'Zeno Zeichner', '00000000-0000-0000-0000-0000000092a2', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000092b3', 'ws_b', 'Beat Berater', '00000000-0000-0000-0000-0000000092a3', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000092b4', 'ws_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000092a4', 'verkauf', '{}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000092c1', 'Petra', 'Probe', 'petra@storno.test', 'halora'),
  ('00000000-0000-0000-0000-0000000092c2', 'Denis', 'Dimension', 'denis@storno.test', 'dimension');
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status, unterschrieben_am) values
  ('00000000-0000-0000-0000-0000000092f1', 'T92-W1', '00000000-0000-0000-0000-0000000092c1', 'halora', 'entwurf', null),
  ('00000000-0000-0000-0000-0000000092f2', 'T92-W2', '00000000-0000-0000-0000-0000000092c1', 'halora', 'unterschrieben', current_date),
  ('00000000-0000-0000-0000-0000000092f3', 'T92-W3', '00000000-0000-0000-0000-0000000092c2', 'dimension', 'erstellt', null),
  ('00000000-0000-0000-0000-0000000092f4', 'T92-W4', '00000000-0000-0000-0000-0000000092c2', 'dimension', 'unterschrieben', current_date),
  ('00000000-0000-0000-0000-0000000092f5', 'T92-W5', '00000000-0000-0000-0000-0000000092c1', 'halora', 'erstellt', null);
update public.einstellungen e
   set wert = e.wert || jsonb_build_object('mandate', coalesce(e.wert -> 'mandate', '{}'::jsonb) || jsonb_build_object(
         'halora', coalesce(e.wert -> 'mandate' -> 'halora', '{}'::jsonb) || '{"zeichner": ["ws_z"]}'::jsonb,
         'dimension', coalesce(e.wert -> 'mandate' -> 'dimension', '{}'::jsonb) - 'zeichner'))
 where e.schluessel = 'werkvertrag';

-- ---------- Wer nicht zeichnet ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a3", "role": "authenticated"}', true);
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f2', 'storniert', '{"grund": "Kunde will nicht mehr"}') $$,
  '42501', 'werkvertrag.storno_nur_zeichner', 'Der Berater kann einen unterschriebenen Vertrag nicht stornieren');
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f1', 'storniert', '{"grund": "falsch angelegt"}') $$,
  '42501', 'werkvertrag.storno_nur_zeichner', 'und auch einen Entwurf nicht');
select throws_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f1') $$,
  'P0001', 'werkvertrag.loeschen_nur_zeichner', 'In den Papierkorb legen kann er ihn nicht');
select is(intern.papierkorb_sperre('werkvertraege', '00000000-0000-0000-0000-0000000092f1'),
  'werkvertrag.loeschen_nur_zeichner', 'Die Sperre sagt es schon vor dem Versuch');
select throws_ok($$ update public.werkvertraege set geloescht_am = now() where id = '00000000-0000-0000-0000-0000000092f1' $$,
  '42501', 'werkvertrag.loeschen_nur_zeichner', 'auch nicht am Papierkorb vorbei');
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f1', 'erstellt') $$,
  'Alles andere geht für ihn wie bisher: Entwurf wird «erstellt»');

-- Auch die Administration nicht: Es zählt nur, wer zeichnet.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a1", "role": "authenticated"}', true);
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f2', 'storniert', '{"grund": "Test"}') $$,
  '42501', 'werkvertrag.storno_nur_zeichner', 'Die Administration kann nicht stornieren');
select throws_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f2') $$,
  'P0001', 'werkvertrag.loeschen_nur_zeichner', 'und nichts in den Papierkorb legen');
reset role;
select is((select count(*)::int from public.werkvertraege where id in ('00000000-0000-0000-0000-0000000092f1',
    '00000000-0000-0000-0000-0000000092f2') and geloescht_am is null and status <> 'storniert'), 2,
  'Beide Verträge sind unverändert da');

-- ---------- Die Zeichnenden ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a2", "role": "authenticated"}', true);
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f2', 'storniert') $$,
  'P0001', 'stand.grund_fehlt', 'Auch wer zeichnet, storniert nur mit Grund');
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f2', 'storniert', '{"grund": "Kunde tritt zurück"}') $$,
  'Zeno storniert den unterschriebenen Vertrag');
select is(intern.papierkorb_sperre('werkvertraege', '00000000-0000-0000-0000-0000000092f5'), null,
  'Für Zeno ist der Papierkorb offen');
select lives_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f5') $$,
  'Zeno legt einen Vertrag in den Papierkorb');
select lives_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f2') $$,
  'auch einen, der unterschrieben war, ohne Administration zu sein');
reset role;
select is((select count(*)::int from public.werkvertraege where id in ('00000000-0000-0000-0000-0000000092f2',
    '00000000-0000-0000-0000-0000000092f5') and geloescht_am is not null), 2, 'Beide liegen im Papierkorb');

-- ---------- Ohne angemeldete Person (Sicherung, Zeitplan) greift die Regel nicht ----------
select lives_ok($$ update public.werkvertraege set geloescht_am = null where id = '00000000-0000-0000-0000-0000000092f5' $$,
  'Wiederherstellen durch den Server bleibt möglich');

-- ---------- Mandat ohne Regel (Dimension Solaire) arbeitet wie bisher ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a4", "role": "authenticated"}', true);
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000092f3', 'storniert', '{"grund": "Kunde sagt ab"}') $$,
  'Ohne Regel storniert der Verkauf wie bisher');
select lives_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f3') $$,
  'und legt in den Papierkorb');
select throws_ok($$ select public.papierkorb_legen('werkvertraege', '00000000-0000-0000-0000-0000000092f4') $$,
  'P0001', 'papierkorb.nur_admin', 'Unterschriebenes dort weiterhin nur die Administration');

select * from finish();
rollback;
