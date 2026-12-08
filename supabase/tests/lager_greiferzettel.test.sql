-- Prüft den Greiferzettel aus der Eturnity-Offerte: Artikel per gemerkter Bezeichnung oder Artikelnummer, Platz,
-- frei und zu bestellen; beim Auftrag wird Vorhandenes reserviert; «Bestand stimmt nicht» melden und erledigen.
-- Ausführen: npm run db:test
begin;
select plan(12);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000067c0a1', 'gz-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000067c0b1', 'gz_mo', 'Gina Greifer', 'gz-montage@test.local',
   '00000000-0000-0000-0000-00000067c0a1', 'montage', '{}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache) values
  ('00000000-0000-0000-0000-00000067c0c1', 'person', 'privat', 'Gus', 'Greif', 'de');
insert into public.offerten (id, nummer, kontakt_id, stueckliste) values
  ('00000000-0000-0000-0000-00000067c0f1', 'T67-1', '00000000-0000-0000-0000-00000067c0c1', '[
    {"gruppe": "Anlage", "typ": null, "bezeichnung": "Zorglub Klemme  QZX-7781 schwarz", "menge": 30, "einheit": "St.", "art": "material", "optional": false},
    {"gruppe": "Anlage", "typ": null, "bezeichnung": "Wumpel Haken Spezial", "menge": 10, "einheit": "St.", "art": "material", "optional": false},
    {"gruppe": "Anlage", "typ": null, "bezeichnung": "Montage: Module", "menge": 1, "einheit": "St.", "art": "leistung", "optional": false},
    {"gruppe": "Anlage", "typ": null, "bezeichnung": "Xyloquart Box", "menge": 1, "einheit": "St.", "art": "material", "optional": true}
  ]');
insert into public.artikel (id, name, kategorie, einheit, artikelnummer) values
  ('00000000-0000-0000-0000-00000067c0d1', 'Mittelklemme Testlauf', 'kleinteile', 'Stk', 'QZX-7781'),
  ('00000000-0000-0000-0000-00000067c0d2', 'Dachhaken Testlauf', 'kleinteile', 'Stk', 'QZH-0001');
insert into public.lagerbestand (lagerort_id, artikel_id, menge, lagerplatz) values
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000067c0d1', 12, 'K5B1'),
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000067c0d2', 40, 'R1C1');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000067c0a1", "role": "authenticated"}', true);

select is((select count(*)::int from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1')), 2,
  'Nur Material, ohne Leistungen und Optionen');
select is((select row(artikel_id, sicher, lagerplatz, frei::int, zu_bestellen::int)::text from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1')
            where nr = 1),
  row('00000000-0000-0000-0000-00000067c0d1'::uuid, true, 'K5B1', 12, 18)::text,
  'Artikelnummer im Text findet den Artikel; 12 da, 18 bestellen');
select is((select artikel_id from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1') where nr = 2), null,
  'Unbekannte Bezeichnung bleibt offen');
select is((select zu_bestellen from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1') where nr = 2), 10::numeric,
  'Ohne Artikel ist alles zu bestellen');

select lives_ok($$select public.artikel_eturnity_merken('00000000-0000-0000-0000-00000067c0d2', '  Wumpel  Haken Spezial ')$$,
  'Montage darf eine Bezeichnung zuordnen');
select is((select row(artikel_id, sicher, lagerplatz, zu_bestellen::int)::text from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1')
            where nr = 2),
  row('00000000-0000-0000-0000-00000067c0d2'::uuid, true, 'R1C1', 0)::text, 'Gemerkte Bezeichnung findet den Artikel');

-- Auftrag: Materialliste mit denselben Artikeln, Vorhandenes reserviert.
reset role;
insert into public.projekte (id, nummer, kontakt_id, offerte_id, status, standort_id) values
  ('00000000-0000-0000-0000-00000067c0e1', 'P67', '00000000-0000-0000-0000-00000067c0c1', '00000000-0000-0000-0000-00000067c0f1',
   'auftrag', (select id from public.standorte where kuerzel = 'bulle'));
select is((select array_agg(reserviert order by reihenfolge) from public.projekt_material
            where projekt_id = '00000000-0000-0000-0000-00000067c0e1'), array[12, 10]::numeric[],
  'Beim Auftrag ist reserviert, was im Lager frei ist');
set local role authenticated;
select is((select array_agg(zu_bestellen order by nr) from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1')),
  array[18, 0]::numeric[], 'Reserviertes zählt für den Auftrag, nicht doppelt');

select lives_ok($$select public.lager_bestand_melden('00000000-0000-0000-0000-00000067c0d2', 35, 'Kiste halb leer')$$,
  'Montage meldet: Bestand stimmt nicht');
reset role;
select is((select gemeldet_text from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000067c0d2'),
  'Gezählt 35 Stk · Kiste halb leer', 'Meldung steht am Artikel im Lager');
set local role authenticated;
select ok((select gemeldet from public.offerte_greiferzettel('00000000-0000-0000-0000-00000067c0f1') where nr = 2),
  'Greiferzettel zeigt die Meldung');
reset role;
select public.lager_buchen(jsonb_build_object('art', 'inventur', 'artikel_id', '00000000-0000-0000-0000-00000067c0d2',
  'lagerort_id', (select id from public.lagerorte where name = 'Lager Bulle'), 'menge', 35));
select is((select gemeldet_am from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000067c0d2'), null,
  'Inventur erledigt die Meldung');

select * from finish();
rollback;
