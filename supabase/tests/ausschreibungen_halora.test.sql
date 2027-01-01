-- Prüft Ausschreibungen für Halora (Prüfung 01.01.2027): Monitor-Treffer im Mandat Halora, Anschreiben mit
-- Halora-Texten, Zuschlag an Halora nie als Absage, Nachweise der Halora-Firma, Frist-Aufgaben bei einer Person
-- und zu nach dem Abschluss, Offerte bei der verantwortlichen Person, Zuschlag nur durch Berechtigte, Gesamtlos
-- beobachten, Sperre endet mit «nicht teilnehmen».
-- Ausführen: npm run db:test
begin;
select plan(25);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000a50a1', 'ash-andy@test.local'),
  ('00000000-0000-0000-0000-0000000a50a2', 'ash-vera@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000a50b1', 'ash_andy', 'Andy Halora', '00000000-0000-0000-0000-0000000a50a1', 'mitarbeit', '{}',
   '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000a50b2', 'ash_vera', 'Vera Halora', '00000000-0000-0000-0000-0000000a50a2', 'mitarbeit', '{}',
   '{halora}', 'halora');
update public.einstellungen set wert = wert || '{"mandant": "halora", "bewilligen": ["ash_andy"], "bewilligen_vertretung": [],
  "senden": ["ash_andy"], "senden_vertretung": [], "nachweise_zustaendig": ["ash_andy"]}' where schluessel = 'ausschreibungen';

create temporary table t (name text primary key, id uuid) on commit drop;
grant all on t to authenticated;

-- Monitor ohne Login
insert into t select 'a', (public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-1", "art": "ausschreibung",
  "titel": "Photovoltaikanlage Schulhaus Halodorf", "plz": "5630", "vergabestelle": "Gemeinde Halodorf",
  "frist_eingabe": "2099-03-15T12:00:00+01", "quell_url": "https://www.simap.ch/ash"}') ->> 'id')::uuid;
select is((select mandant from public.ausschreibungen where id = (select id from t where name = 'a')), 'halora',
  'Monitor-Treffer ohne Login landet im Mandat Halora');

insert into t select 'g', (public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-2", "art": "ausschreibung",
  "titel": "Gesamtlos Elektroinstallationen (BKP 23) Neubau Schulhaus inkl. Photovoltaik", "plz": "5630", "vergabestelle": "Gemeinde Halodorf",
  "frist_eingabe": "2099-03-20T12:00:00+01", "quell_url": "https://www.simap.ch/ash2"}') ->> 'id')::uuid;
select is((select spur from public.ausschreibungen where id = (select id from t where name = 'g')), 'beobachten',
  'Elektro-Gesamtlos mit PV wird beobachtet');
insert into t select 'p', (public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-4", "art": "ausschreibung",
  "titel": "Photovoltaikanlage Turnhalle inkl. Elektroinstallation", "plz": "5630", "vergabestelle": "Gemeinde Halodorf",
  "frist_eingabe": "2099-03-22T12:00:00+01", "quell_url": "https://www.simap.ch/ash4"}') ->> 'id')::uuid;
select is((select spur from public.ausschreibungen where id = (select id from t where name = 'p')), 'angebot',
  'PV-Ausschreibung mit Elektroinstallation bleibt ein Angebot');

insert into t select 'f', (public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "ash-3", "art": "baugesuch",
  "titel": "Neubau Produktionshalle mit Photovoltaikanlage 300 kWp", "plz": "5630", "gemeinde": "Muri AG", "bauherr": "Halo Metall AG",
  "bauherr_art": "firma", "quell_url": "https://amtsblatt.example/ash3"}') ->> 'id')::uuid;
select is((select status || ' / ' || grund from public.ausschreibungen where id = (select id from t where name = 'f')),
  'verworfen / Firma: läuft über Grossprojekte', 'Baugesuch einer Firma läuft nur über Grossprojekte');
select ok(not exists (select 1 from public.anschreiben where ausschreibung_id = (select id from t where name = 'f')),
  'kein Anschreiben an die Firma');
update public.grossprojekte set nutzung = 'efh' where ausschreibung_id = (select id from t where name = 'f');
select is((select status in ('kontakt_fehlt', 'entwurf') from public.ausschreibungen where id = (select id from t where name = 'f')), true,
  'Nimmt Grossprojekte es nicht, kommt das Dossier zurück in die Akquise');
select ok(not (intern.as_cfg() -> 'kantone') ? 'FR' and (intern.as_cfg() -> 'kantone') ? 'AG', 'Gebiet ohne Westschweiz');

select is((select f.name from public.firmen f where f.id = intern.as_firma((select a from public.ausschreibungen a
  where a.id = (select id from t where name = 'a')))), 'Halora Energie AG', 'Nachweise der Halora-Firma');

select alike(intern.as_cfg_mandat('halora') -> 'signatur' ->> 'de', '%Halora Energie AG%', 'Signatur Halora');
select unalike(intern.as_cfg_mandat('halora') #>> '{vorlagen,de,betreff}', '%Dimension%', 'Betreff ohne Dimension');
select alike(intern.as_cfg_mandat('dimension') -> 'signatur' ->> 'de', '%Dimension Solaire%', 'Dimension behält seine Texte');

-- Vera (ohne Regel-Rolle) darf nicht teilnehmen, Andy schon; Offerte und Frist-Aufgaben bei Andy
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a50a1", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ausschreibung_entscheiden((select id from t where name = 'a'), 'teilnehmen'), 'teilnahme', 'Andy nimmt teil');
reset role;
select is((select o.verantwortlich_id from public.offerten o join public.ausschreibungen a on a.offerte_id = o.id
            where a.id = (select id from t where name = 'a')), '00000000-0000-0000-0000-0000000a50b1'::uuid,
  'Submissions-Offerte bei der verantwortlichen Person');
select ok(not exists (select 1 from public.aufgaben where bezug_id = (select id from t where name = 'a')
            and titel like 'Eingabe in %' and person_id <> '00000000-0000-0000-0000-0000000a50b1' and erledigt_am is null),
  'Frist-Aufgaben nur bei der verantwortlichen Person');

-- Eingereicht: Frist-Aufgaben sind erledigt
update public.ausschreibungen set angebot_rappen = 5000000 where id = (select id from t where name = 'a');
set local role authenticated;
select is(public.ausschreibung_entscheiden((select id from t where name = 'a'), 'eingereicht', '{"form": "post"}'), 'eingereicht',
  'Andy reicht ein');
reset role;
select ok(not exists (select 1 from public.aufgaben where bezug_id = (select id from t where name = 'a')
            and titel like 'Eingabe in %' and erledigt_am is null), 'Frist-Aufgaben nach der Eingabe erledigt');

-- Vera darf keinen Zuschlag eintragen
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a50a2", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(format($$ select public.ausschreibung_entscheiden(%L, 'zuschlag', '{"ohne_protokoll": "test"}') $$,
  (select id from t where name = 'a')), '42501', 'ausschreibung.kein_recht', 'Zuschlag nur durch Berechtigte');
select throws_ok(format($$ update public.ausschreibungen set verantwortlich_id = '00000000-0000-0000-0000-0000000a50b2' where id = %L $$,
  (select id from t where name = 'a')), '42501', 'ausschreibung.kein_recht', 'Verantwortung nicht selbst übernehmen');
select throws_ok(format($$ update public.ausschreibungen set status = 'absage' where id = %L $$,
  (select id from t where name = 'a')), '42501', 'ausschreibung.kein_recht', 'Absage auch direkt nur durch Berechtigte');
reset role;
select set_config('request.jwt.claims', '', true);

-- Monitor meldet Zuschlag an Halora: keine Absage, Aufgabe «Zuschlag erfassen»
select public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-1", "art": "zuschlag",
  "titel": "Photovoltaikanlage Schulhaus Halodorf", "plz": "5630",
  "kontakte": [{"firma": "Halora Energie AG", "rolle": "gewinner"}], "quell_url": "https://www.simap.ch/ash"}');
select is((select status from public.ausschreibungen where id = (select id from t where name = 'a')), 'eingereicht',
  'Zuschlag an Halora wird nie zur Absage');
select ok(exists (select 1 from public.aufgaben where bezug_id = (select id from t where name = 'a')
            and titel like 'Zuschlag erfassen:%' and erledigt_am is null), 'Aufgabe «Zuschlag erfassen»');

-- Nachweise nur für die Halora-Firma, fehlende heissen «fehlt»
select public.nachweise_melden();
select ok(not exists (select 1 from public.aufgaben where titel like 'Nachweis%(Dimension Solaire%' and erledigt_am is null
            and person_id = '00000000-0000-0000-0000-0000000a50b1'), 'keine Nachweis-Aufgaben für Dimension');
select ok(exists (select 1 from public.aufgaben where titel like 'Nachweis fehlt:%(Halora Energie AG)' and erledigt_am is null
            and person_id = '00000000-0000-0000-0000-0000000a50b1'), 'fehlende Nachweise heissen «fehlt»');

-- Neuer Nachweis erledigt «Nachweis fehlt»
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a50a1", "role": "authenticated"}', true);
set local role authenticated;
select public.firmen_nachweis_speichern(jsonb_build_object('firma_id', (select id from public.firmen where name = 'Halora Energie AG'),
  'art', intern.as_cfg() -> 'nachweise' -> 0 ->> 'art'));
reset role;
select set_config('request.jwt.claims', '', true);
select ok(not exists (select 1 from public.aufgaben where titel = 'Nachweis fehlt: ' || (intern.as_cfg() -> 'nachweise' -> 0 ->> 'de')
            || ' (Halora Energie AG)' and erledigt_am is null), 'neuer Nachweis erledigt «Nachweis fehlt»');

-- Absage an eine andere Firma bleibt, auch wenn die Meldung nochmals kommt
update public.ausschreibungen set status = 'eingereicht', angebot_rappen = 100 where id = (select id from t where name = 'p');
select public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-4", "art": "zuschlag", "titel": "Photovoltaikanlage Turnhalle",
  "plz": "5630", "kontakte": [{"firma": "Andere Solar GmbH", "rolle": "gewinner"}], "quell_url": "https://www.simap.ch/ash4"}');
update public.ausschreibungen set art = 'ausschreibung' where id = (select id from t where name = 'p');
select public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "ash-4", "art": "zuschlag", "titel": "Photovoltaikanlage Turnhalle",
  "plz": "5630", "kontakte": [{"firma": "Andere Solar GmbH", "rolle": "gewinner"}], "quell_url": "https://www.simap.ch/ash4"}');
select is((select spur || ' / ' || status from public.ausschreibungen where id = (select id from t where name = 'p')),
  'angebot / absage', 'Absage bleibt beim zweiten Lesen');

select * from finish();
rollback;
