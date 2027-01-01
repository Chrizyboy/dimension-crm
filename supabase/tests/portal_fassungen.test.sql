-- Kundenportal Stufe 1 Teil 2 (Entscheid 0074): feste Fassungen von Offerte und Werkvertrag fürs Portal.
-- Ausführen: npm run db:test
begin;
select plan(21);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'fassung-admin@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'fassung-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'fass_a', 'Frieda Fassung', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'fass_v', 'Vera Verkauf', '00000000-0000-0000-0000-0000000097a2', 'verkauf', '{}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Paula', 'Portal', 'paula@portal-fassung.test', 'halora'),
  ('00000000-0000-0000-0000-0000000097c2', 'Theo', 'Technik', 'theo@portal-fassung.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Fassungsweg 3', '5630', 'Muri', 'halora');
insert into public.offerten (id, nummer, kontakt_id, objekt_id, mandant, status, gueltig_bis) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'halora', 'offeriert', current_date + 14);
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000097f1', 'T97-W1', '00000000-0000-0000-0000-0000000097c1', 'halora', 'erstellt');
insert into storage.objects (bucket_id, name) values
  ('portal', 'halora/offerte-1.pdf'), ('portal', 'halora/offerte-2.pdf'), ('portal', 'halora/vertrag-1.pdf'),
  ('portal', 'dimension/fremd.pdf');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": []}' where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- ---------- Freigeben aus Halora Work ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);

select ok(public.portal_aktiv(), 'Die Akten erfahren, dass das Portal im Mandat Halora an ist');

select throws_ok($$ select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/gibt-es-nicht.pdf', repeat('a', 64), 1000) $$,
  'P0001', 'fassung.datei_fehlt', 'Ohne abgelegte Datei gibt es keine Fassung');
select throws_ok($$ select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'dimension/fremd.pdf', repeat('a', 64), 1000) $$,
  'P0001', 'fassung.datei_fehlt', 'Eine Datei aus dem anderen Mandat zählt nicht');
select throws_ok($$ select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/offerte-1.pdf', 'kaputt', 1000) $$,
  'P0001', 'fassung.datei_fehlt', 'Ohne gültige Prüfsumme keine Fassung');

insert into t values ('f1', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/offerte-1.pdf', repeat('a', 64), 1000));
select ok((select f.fassung = 1 and f.freigegeben_von = '00000000-0000-0000-0000-0000000097b2' and f.mandant = 'halora'
             and f.titel = 'Offerte T97-1'
             and (f.annahme_bis at time zone 'Europe/Zurich')::date = current_date + 14
             from public.dokument_fassungen f where f.id = (select (wert ->> 'id')::uuid from t where name = 'f1')),
  'Verkauf gibt die Offerte frei: Fassung 1, Annahme bis zum Ende der Gültigkeit');
select throws_ok($$ select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/offerte-1.pdf', repeat('b', 64), 1000) $$,
  'P0001', 'fassung.datei_vergeben', 'Dieselbe Datei kann nicht zwei Fassungen tragen');
update public.dokument_fassungen set titel = 'geändert' where bezug_id = '00000000-0000-0000-0000-0000000097e1';
select is((select f.titel from public.dokument_fassungen f where f.id = (select (wert ->> 'id')::uuid from t where name = 'f1')),
  'Offerte T97-1', 'Eine freigegebene Fassung lässt sich in der App nicht ändern');
select throws_ok($$ insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung) values ('werkvertrag', 'werkvertraege', '00000000-0000-0000-0000-0000000097f1', 9) $$,
  '42501', null, 'Von Hand lässt sich keine Fassung anlegen, nur über die Funktion');

insert into t values ('f2', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/offerte-2.pdf', repeat('c', 64), 2000, 'Offerte mit Speicher'));
select ok((select f.zurueckgezogen_am is not null and f.zurueckgezogen_grund = 'Ersetzt durch Fassung 2'
             from public.dokument_fassungen f where f.id = (select (wert ->> 'id')::uuid from t where name = 'f1')),
  'Die neue Fassung zieht die alte mit Vermerk zurück, nie still');
select is((select wert ->> 'fassung' from t where name = 'f2'), '2', 'Die neue Fassung trägt die Nummer 2');

select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f1', 'halora/vertrag-1.pdf', repeat('d', 64), 3000) $$,
  '42501', 'fassung.nicht_berechtigt', 'Den Werkvertrag gibt nicht jede Person frei');
reset role;
select set_config('request.jwt.claims', '', true);
update public.einstellungen set wert = wert || '{"vertrag_freigabe": ["fass_v"]}' where schluessel = 'portal';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
insert into t values ('w1', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f1', 'halora/vertrag-1.pdf', repeat('d', 64), 3000));
select ok((select (f.annahme_bis at time zone 'Europe/Zurich')::date = (now() at time zone 'Europe/Zurich')::date + 30
             from public.dokument_fassungen f where f.id = (select (wert ->> 'id')::uuid from t where name = 'w1')),
  'Wer in den Einstellungen steht, gibt den Werkvertrag frei; Annahmefrist 30 Tage');
select is((select count(*)::int from public.aktivitaeten a where a.kontakt_id = '00000000-0000-0000-0000-0000000097c1'
            and a.geloescht_am is null), 3, 'Jede Freigabe steht im Verlauf des Kunden');

-- ---------- Was der Kunde sieht ----------
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000097c1'));
select ok((select jsonb_array_length(v -> 'dokumente') = 2
             and v -> 'dokumente' @> '[{"art": "offerte", "fassung": 2, "titel": "Offerte mit Speicher", "offen": true}]'
             and v -> 'dokumente' @> '[{"art": "werkvertrag", "fassung": 1}]'
             and not (v -> 'dokumente')::text like '%halora/%' and not (v -> 'dokumente')::text like '%sha256%'
             from public.portal_vorschau((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) v),
  'Vorschau: die gültige Offerte und der Werkvertrag, ohne Pfad und Prüfsumme, die zurückgezogene Fassung nicht');

reset role;
select set_config('request.jwt.claims', '', true);
-- Zweite Person am selben Gebäude mit Rolle «Technik»: sieht keine Preise, also weder Offerte noch Vertrag.
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c2', 'theo@portal-fassung.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'technik', 'halora');
select is((select count(*)::int from intern.portal_dokumente_fuer('00000000-0000-0000-0000-000000009791')), 0,
  'Eine Rolle ohne Preise sieht keine Offerte und keinen Vertrag');

-- ---------- Öffnen im Portal (Edge Function, service_role) ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'paula@portal-fassung.test'));
insert into t values ('an', public.portal_anmelden('halora', 'paula@portal-fassung.test', (select wert ->> 'code' from t where name = 'code')));
select is(jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'dokumente'), 2,
  'Angemeldet sieht die Kundin ihre zwei Dokumente');
select is(public.portal_dokument((select wert ->> 'token' from t where name = 'an'), (select (wert ->> 'id')::uuid from t where name = 'f2')) ->> 'pfad',
  'halora/offerte-2.pdf', 'Das Öffnen gibt dem Server den Pfad für einen kurzlebigen Link');
select throws_ok($$ select public.portal_dokument((select wert ->> 'token' from t where name = 'an'), (select (wert ->> 'id')::uuid from t where name = 'f1')) $$,
  'P0002', 'portal.dokument_unbekannt', 'Die zurückgezogene Fassung lässt sich nicht mehr öffnen');
reset role;
select is((select count(*)::int from intern.portal_protokoll p where p.was = 'dokument_geoeffnet'
            and p.details ->> 'fassung_id' = (select wert ->> 'id' from t where name = 'f2')), 1,
  'Das Öffnen steht im Protokoll');

-- ---------- Zurückziehen ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select throws_ok($$ select public.portal_fassung_zurueckziehen((select (wert ->> 'id')::uuid from t where name = 'f2'), ' ') $$,
  'P0001', 'fassung.grund_fehlt', 'Zurückziehen nur mit Grund');
select public.portal_fassung_zurueckziehen((select (wert ->> 'id')::uuid from t where name = 'f2'), 'Preis wird neu gerechnet');
select is((select jsonb_array_length(v -> 'dokumente') from public.portal_vorschau((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) v), 1,
  'Zurückgezogen: der Kunde sieht nur noch den Werkvertrag');

select * from finish();
rollback;
