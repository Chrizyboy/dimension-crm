-- Prüft den Artikelstamm: zwei Artikel derselben Ware werden einer (beide Nummern, Bestand, Preis), doppelt
-- erfasster Bestand zählt nur einmal; Greiferzettel findet die weitere Nummer; zusammenlegen nur mit Recht «preise».
-- Ausführen: npm run db:test
begin;
select plan(9);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000094a0a1', 'as-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000094a0b1', 'as_mo', 'Mia Montage', 'as-montage@test.local',
   '00000000-0000-0000-0000-00000094a0a1', 'montage', '{}');
insert into public.lieferanten (id, name) values ('00000000-0000-0000-0000-00000094a0e1', 'Krannich Testlauf');
insert into public.artikel (id, name, kategorie, einheit, artikelnummer) values
  ('00000000-0000-0000-0000-00000094a0d1', 'Klemme Preisliste', 'unterkonstruktion', 'Stk', 'KR-94001'),
  ('00000000-0000-0000-0000-00000094a0d2', 'Klemme Lager', 'kleinteile', 'Stk', 'K2-94001'),
  ('00000000-0000-0000-0000-00000094a0d3', 'Anschlag K2', 'kleinteile', 'Stk', 'K2-94002'),
  ('00000000-0000-0000-0000-00000094a0d4', 'Anschlag Solarstand', 'kleinteile', 'Stk', 'ST-94002');
insert into public.lieferantenpreise (artikel_id, lieferant_id, artikelnummer, ek_rappen) values
  ('00000000-0000-0000-0000-00000094a0d1', '00000000-0000-0000-0000-00000094a0e1', 'KR-94001', 160);
insert into public.lagerbestand (lagerort_id, artikel_id, menge, lagerplatz) values
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000094a0d2', 78, 'R1B1'),
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000094a0d3', 772, 'R1B1'),
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000094a0d4', 772, 'R1B1');

select ok(intern.artikel_zusammenfuehren('00000000-0000-0000-0000-00000094a0d1', '00000000-0000-0000-0000-00000094a0d2') > 0,
  'Lagerartikel in den Preislisten-Artikel gelegt');
select ok(intern.artikel_zusammenfuehren('00000000-0000-0000-0000-00000094a0d3', '00000000-0000-0000-0000-00000094a0d4', true) > 0,
  'Doppelt erfasster Artikel zusammengelegt');
select is((select array_to_string(intern.artikel_nummern('00000000-0000-0000-0000-00000094a0d1'), ',')), 'K2-94001,KR-94001',
  'Beide Nummern am Artikel');
select is((select menge::int from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000094a0d1' and geloescht_am is null), 78,
  'Bestand wandert mit');
select is((select menge::int from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000094a0d3' and geloescht_am is null), 772,
  'Doppelt erfasster Bestand zählt nur einmal');
select isnt((select geloescht_am from public.artikel where id = '00000000-0000-0000-0000-00000094a0d2'), null,
  'Weggelegter Artikel im Papierkorb');
select is((select ekp_rappen from public.lager_uebersicht where artikel_id = '00000000-0000-0000-0000-00000094a0d1'), 160::bigint,
  'EKP kommt aus der Preisliste, wenn keiner geschätzt ist');
select is((select artikel_id from intern.artikel_fuer_position('Klemme K2-94001 schwarz', null)), '00000000-0000-0000-0000-00000094a0d1'::uuid,
  'Greiferzettel findet die weitere Nummer');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000094a0a1", "role": "authenticated"}', true);
select throws_ok($$ select public.artikel_zusammenfuehren('00000000-0000-0000-0000-00000094a0d1', '00000000-0000-0000-0000-00000094a0d3') $$,
  '42501', 'lager.zusammenfuehren_kein_recht', 'Ohne Recht «preise» nicht zusammenlegen');

select * from finish();
rollback;
