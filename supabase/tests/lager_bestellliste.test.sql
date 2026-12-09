-- Prüft Bestellliste und «Bestand prüfen»: aus dem Greiferzettel wird die Bestellliste (wiederholbar), Häkchen
-- bestellt/eingetroffen, Zählen bei 10 oder weniger bucht nur bei Abweichung und fragt danach erst wieder bei Änderung.
-- Ausführen: npm run db:test
begin;
select plan(12);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000071c0a1', 'bl-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000071c0b1', 'bl_mo', 'Bea Liste', 'bl-montage@test.local',
   '00000000-0000-0000-0000-00000071c0a1', 'montage', '{}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache) values
  ('00000000-0000-0000-0000-00000071c0c1', 'person', 'privat', 'Bo', 'Bestell', 'de');
insert into public.artikel (id, name, kategorie, einheit, artikelnummer) values
  ('00000000-0000-0000-0000-00000071c0d1', 'Schraube BL-Test', 'kleinteile', 'Stk', 'QBL-7001');
insert into public.lagerbestand (lagerort_id, artikel_id, menge, lagerplatz) values
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000071c0d1', 8, 'K5A1');
insert into public.offerten (id, nummer, kontakt_id, status, betrag_rappen, stueckliste) values
  ('00000000-0000-0000-0000-00000071c0f1', 'T71-1', '00000000-0000-0000-0000-00000071c0c1', 'offen', 1000000,
   '[{"typ": "modul", "bezeichnung": "Modul BL-Test 450", "menge": 20, "einheit": "St.", "art": "material"},
     {"typ": "kleinteile", "bezeichnung": "Schraube BL-Test", "menge": 30, "einheit": "St.", "art": "material"}]');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000071c0a1", "role": "authenticated"}', true);

select is(public.bestellliste_erstellen('00000000-0000-0000-0000-00000071c0f1'), 2, 'zwei Zeilen zu bestellen');
select is(public.bestellliste_erstellen('00000000-0000-0000-0000-00000071c0f1'), 0, 'wiederholbar, nichts doppelt');
select is((select menge from public.bestellliste() where bezeichnung = 'Schraube BL-Test'), 22.000, 'fehlende Menge');
select public.bestellliste_setzen((select id from public.bestellliste() where bezeichnung = 'Modul BL-Test 450'), true, null, null);
select isnt((select bestellt_am from public.bestellliste() where bezeichnung = 'Modul BL-Test 450'), null, 'bestellt');
select public.bestellliste_setzen((select id from public.bestellliste() where bezeichnung = 'Modul BL-Test 450'), null, true, null);
select is((select count(*)::int from public.bestellliste() where bezeichnung = 'Modul BL-Test 450'), 0, 'eingetroffen ist erledigt');
select is((select count(*)::int from public.bestellliste(true) where bezeichnung = 'Modul BL-Test 450'), 1, 'mit «alle» sichtbar');

-- Die Übersicht liest Artikel (Recht «preise»), darum hier ohne Rolle.
reset role;
select is((select pruefen from public.lager_uebersicht where artikel_id = '00000000-0000-0000-0000-00000071c0d1'), true,
  '8 Stück: prüfen');
set local role authenticated;
select is((select count(*)::int from public.lager_pruefen_offen(array['00000000-0000-0000-0000-00000071c0d1']::uuid[])), 1,
  'Zettel fragt nach');
select is(public.lager_bestand_pruefen('00000000-0000-0000-0000-00000071c0d1', 8) ->> 'korrigiert', 'false', 'stimmt');
-- Die Übersicht liest Artikel (Recht «preise»), darum hier ohne Rolle.
reset role;
select is((select pruefen from public.lager_uebersicht where artikel_id = '00000000-0000-0000-0000-00000071c0d1'), false,
  'nach dem Zählen nicht mehr fragen');
set local role authenticated;
select is(public.lager_bestand_pruefen('00000000-0000-0000-0000-00000071c0d1', 6) ->> 'korrigiert', 'true', 'angepasst');
select public.bestellliste_nachbestellen('00000000-0000-0000-0000-00000071c0d1');
select is((select count(*)::int from public.bestellliste() where quelle = 'lager'
            and artikel_id = '00000000-0000-0000-0000-00000071c0d1'), 1, 'nachbestellen fürs Lager');

select * from finish();
rollback;
