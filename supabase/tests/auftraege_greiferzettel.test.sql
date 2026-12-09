-- Prüft das Übernehmen bestehender Offerten als Aufträge (laufend oder schon gebaut) und den Greiferzettel beim
-- Auftrag: Liste aus der Offerte, Artikel von Hand dazu (mit Reservierung) und wieder weg.
-- Ausführen: npm run db:test
begin;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000068c0a1', 'au-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000068c0b1', 'au_mo', 'Anton Auftrag', 'au-montage@test.local',
   '00000000-0000-0000-0000-00000068c0a1', 'montage', '{}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache) values
  ('00000000-0000-0000-0000-00000068c0c1', 'person', 'privat', 'Ada', 'Auftrag', 'de');
insert into public.artikel (id, name, kategorie, einheit, artikelnummer) values
  ('00000000-0000-0000-0000-00000068c0d1', 'Klemme Auftragstest', 'kleinteile', 'Stk', 'QAU-1001'),
  ('00000000-0000-0000-0000-00000068c0d2', 'Kabelbinder Auftragstest', 'kleinteile', 'Stk', 'QAU-1002');
insert into public.lagerbestand (lagerort_id, artikel_id, menge, lagerplatz) values
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000068c0d1', 50, 'K5B1'),
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000068c0d2', 100, 'K7J1');
insert into public.offerten (id, nummer, kontakt_id, status, entscheid, entscheid_am, betrag_rappen, stueckliste) values
  ('00000000-0000-0000-0000-00000068c0f1', 'T68-1', '00000000-0000-0000-0000-00000068c0c1', 'angenommen', 'angenommen',
   '2026-11-20', 1000000, '[{"gruppe": "Anlage", "bezeichnung": "Klemme QAU-1001", "menge": 20, "einheit": "St.", "art": "material", "optional": false}]'),
  ('00000000-0000-0000-0000-00000068c0f2', 'T68-2', '00000000-0000-0000-0000-00000068c0c1', 'angenommen', 'angenommen',
   '2025-05-02', 2000000, '[{"gruppe": "Anlage", "bezeichnung": "Klemme QAU-1001", "menge": 30, "einheit": "St.", "art": "material", "optional": false}]'),
  ('00000000-0000-0000-0000-00000068c0f3', 'T68-3', '00000000-0000-0000-0000-00000068c0c1', 'offeriert', null, null, 500000, '[]');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000068c0a1", "role": "authenticated"}', true);

select is(public.auftraege_uebernehmen(array['00000000-0000-0000-0000-00000068c0f1', '00000000-0000-0000-0000-00000068c0f3']::uuid[]), 1,
  'Nur angenommene Offerten werden Aufträge');
reset role;
select is((select row(nummer, status, unterzeichnet_am, vertragswert_rappen)::text from public.projekte
            where offerte_id = '00000000-0000-0000-0000-00000068c0f1'),
  row('T68-1', 'auftrag', '2026-11-20'::date, 1081000::bigint)::text, 'Auftrag mit Nummer, Datum und Wert inkl. MWST');
select is((select count(*)::int from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-00000068c0f1'), 0, 'Kein Zahlungsplan für übernommene Aufträge');
select is((select reserviert from public.projekt_material m join public.projekte p on p.id = m.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-00000068c0f1'), 20::numeric, 'Laufender Auftrag reserviert im Lager');
set local role authenticated;
select is(public.auftraege_uebernehmen(array['00000000-0000-0000-0000-00000068c0f1']::uuid[]), 0, 'Zweimal übernehmen gibt keinen zweiten Auftrag');

select is(public.auftraege_uebernehmen(array['00000000-0000-0000-0000-00000068c0f2']::uuid[], true), 1, 'Schon gebaut übernehmen');
reset role;
select is((select row(p.status, (select count(*) from public.projekt_material m where m.projekt_id = p.id))::text
             from public.projekte p where p.offerte_id = '00000000-0000-0000-0000-00000068c0f2'),
  row('abgeschlossen', 0::bigint)::text, 'Gebaute Aufträge sind abgeschlossen und reservieren nichts');

-- Greiferzettel beim Auftrag und Artikel von Hand.
set local role authenticated;
select is((select row(lagerplatz, menge::int, reserviert::int, zu_bestellen::int)::text
             from public.projekt_greiferzettel((select id from public.projekte where offerte_id = '00000000-0000-0000-0000-00000068c0f1'))),
  row('K5B1', 20, 20, 0)::text, 'Greiferzettel zeigt Platz und Reserviertes');
select lives_ok($$select public.projekt_material_hinzufuegen(
    (select id from public.projekte where offerte_id = '00000000-0000-0000-0000-00000068c0f1'), '00000000-0000-0000-0000-00000068c0d2', 15)$$,
  'Montage setzt einen Artikel aus dem Lager dazu');
select is((select row(von_hand, lagerplatz, reserviert::int)::text
             from public.projekt_greiferzettel((select id from public.projekte where offerte_id = '00000000-0000-0000-0000-00000068c0f1'))
            where artikel_id = '00000000-0000-0000-0000-00000068c0d2'),
  row(true, 'K7J1', 15)::text, 'Von Hand dazu und gleich reserviert');
select public.projekt_material_entfernen((select material_id from public.projekt_greiferzettel(
  (select id from public.projekte where offerte_id = '00000000-0000-0000-0000-00000068c0f1')) where von_hand));
reset role;
select is((select reserviert::int from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000068c0d2'), 0,
  'Entfernen gibt die Reservierung zurück');

select * from finish();
rollback;
