-- Grossprojekte Schritt 1 (Entscheid 0073): nächster Schritt mit Datum bei jedem Stufenwechsel, eigener Fund ohne
-- 24-Stunden-Uhr, Website-Anfrage gehört zum Grossprojekt derselben Firma, Frist beim Partner, überfälliger Schritt
-- meldet sich, Dossier nur mit Einverständnis. Alles nur im Mandat der Einstellung (Halora). Seit dem PV-Magnet
-- (Entscheid 0082) legt Übernehmen in keinem Mandat einen Lead an.
-- Ausführen: npm run db:test
begin;
select plan(28);

create temporary table t (name text primary key, id uuid) on commit drop;
grant all on t to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'gp-schritt-halora@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'gp-schritt-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'gp_s1_h', 'Schritt Halora', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'gp_s1_d', 'Schritt Dimension', '00000000-0000-0000-0000-0000000097a2', 'admin', '{admin}', '{dimension,halora}', 'dimension');

select ok((select wert -> 'pipeline' -> 'schritte' -> 'qualifizieren' ->> 'de' from public.einstellungen where schluessel = 'grossprojekte') is not null,
  'Vorgaben für den nächsten Schritt sind Daten in der Einstellung');
select ok(intern.gp_automatik('halora') and not intern.gp_automatik('dimension') and not intern.gp_automatik(null),
  'Automatik gilt nur für die Mandate der Einstellung');
select is(intern.gp_frist(0, date '2027-01-02'), date '2027-01-04', 'Frist am Samstag rückt auf den Montag');

-- ---------- Dimension: alles wie bisher ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
insert into t values ('dim', public.grossprojekt_speichern('{"titel": "Halle Alt", "quell_url": "Test", "plz": "1630",
  "gemeinde": "Bulle", "bauherr": "Halle Alt SA", "bauherr_art": "gewerbe", "nutzung": "industrie", "dachflaeche_m2": 2000}'));
insert into t values ('dim_lead', public.grossprojekt_entscheiden((select id from t where name = 'dim'), 'bewilligen'));
select is((select naechster_schritt from public.grossprojekte where id = (select id from t where name = 'dim')), null,
  'Dimension: Bewilligen setzt keinen Schritt (wie bisher)');
reset role;
select is((select id from t where name = 'dim_lead'), null, 'Dimension: Übernehmen legt auch hier keinen Lead an');

-- ---------- Halora: bewilligt, Stufen ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('gp', public.grossprojekt_speichern('{"titel": "Halle Schritt", "quell_url": "Test", "strasse": "Industriestrasse 12",
  "plz": "5630", "gemeinde": "Muri", "bauherr": "Halle Schritt AG", "bauherr_art": "gewerbe", "nutzung": "industrie", "dachflaeche_m2": 2000}'));
insert into t values ('lead', public.grossprojekt_entscheiden((select id from t where name = 'gp'), 'bewilligen'));
select is((select naechster_schritt from public.grossprojekte where id = (select id from t where name = 'gp')),
  'Eigentümer und Ansprechperson klären', 'Bewilligen setzt den ersten nächsten Schritt');
select ok((select naechster_schritt_am >= current_date + 3 from public.grossprojekte where id = (select id from t where name = 'gp')),
  'mit Datum aus der Vorgabe');
reset role;
select is((select count(*)::int from intern.automation_signale where ereignis = 'lead.neu' and bezug_id = (select id from t where name = 'lead')), 0,
  'Eigener Fund: kein «Neuer Lead», also keine Aufgabe «Erstkontakt innert 24 h»');
update public.grossprojekte set verantwortlich_id = '00000000-0000-0000-0000-0000000097b1' where id = (select id from t where name = 'gp');
set local role authenticated;

select public.grossprojekt_stufe_setzen((select id from t where name = 'gp'), 'erstkontakt');
select is((select naechster_schritt from public.grossprojekte where id = (select id from t where name = 'gp')),
  'Potenzialanalyse senden und das Gespräch suchen', 'Neue Stufe bringt ihren Schritt mit');
select public.grossprojekt_stufe_setzen((select id from t where name = 'gp'), 'besichtigung',
  '{"schritt": "Termin mit Herrn Beispiel", "schritt_am": "2027-02-01"}');
select is((select naechster_schritt || ' ' || naechster_schritt_am from public.grossprojekte where id = (select id from t where name = 'gp')),
  'Termin mit Herrn Beispiel 2027-02-01', 'Ein eigener Schritt geht der Vorgabe vor');

-- ---------- Partner: Einverständnis, Frist, Angebot ----------
select throws_ok($$ insert into public.ausgangskorb (an, art, bezug_tabelle, bezug_id)
  values ('partner@beispiel.test', 'youdera_dossier', 'grossprojekte', (select id from t where name = 'gp')) $$,
  'P0001', 'grossprojekt.einverstaendnis_fehlt', 'Dossier an den Partner nicht ohne Einverständnis');
select public.grossprojekt_akte_setzen((select id from t where name = 'gp'), '{"unterlagen": {"einverstaendnis": "2027-01-04"}}');
select lives_ok($$ insert into public.ausgangskorb (an, art, bezug_tabelle, bezug_id)
  values ('partner@beispiel.test', 'youdera_dossier', 'grossprojekte', (select id from t where name = 'gp')) $$,
  'mit Einverständnis geht das Dossier in den Ausgangskorb');
select public.grossprojekt_akte_setzen((select id from t where name = 'gp'), '{"youdera": {"dossier_am": "2027-01-04"}}');
select is((select youdera ->> 'antwort_bis' from public.grossprojekte where id = (select id from t where name = 'gp')), '2027-01-14',
  'Dossier gesendet: Antwort erwartet in zehn Tagen');
select is((select naechster_schritt || ' ' || naechster_schritt_am from public.grossprojekte where id = (select id from t where name = 'gp')),
  'Bei Youdera nachfragen, falls noch keine Antwort da ist 2027-01-14', 'und Nachfragen ist der nächste Schritt');
select public.grossprojekt_akte_setzen((select id from t where name = 'gp'),
  '{"youdera": {"dossier_am": "2027-01-04", "antwort_bis": "2027-01-14", "angebot_am": "2027-01-11", "preis_rp": 14.5}}');
select is((select naechster_schritt from public.grossprojekte where id = (select id from t where name = 'gp')),
  'Angebot von Youdera mit dem Kunden besprechen', 'Angebot da: mit dem Kunden besprechen');
select is((select youdera ? 'antwort_bis' from public.grossprojekte where id = (select id from t where name = 'gp')), false,
  'die Frist beim Partner ist damit erledigt');

-- ---------- Überfällig meldet sich einmal ----------
reset role;
select set_config('gp.ablauf', 'ja', true);
-- Was sonst schon fällig ist, vorher melden: gezählt wird nur das Projekt dieses Tests.
select public.grossprojekte_melden();
update public.grossprojekte set naechster_schritt_am = current_date - 2 where id = (select id from t where name = 'gp');
select is((public.grossprojekte_melden() ->> 'faellig')::int, 1, 'Überfälliger Schritt: Glocke');
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000097b1'
            and titel_de like 'Grossprojekt braucht dich%' and text_de like 'Halle Schritt AG: %'), 1,
  'an die verantwortliche Person, mit dem Firmennamen');
select is((public.grossprojekte_melden() ->> 'faellig')::int, 0, 'nur einmal pro Datum');

-- ---------- Website-Anfrage derselben Firma ----------
insert into t values ('web_gp', (public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-SCHRITT1", "quelle": "webseite",
    "kontakt": {"vorname": "Bea", "nachname": "Beispiel", "email": "bea@halle-schritt.test", "telefon": "+41 56 000 00 01"},
    "objekt": {"strasse": "Industriestr. 12", "plz": "5630", "ort": "Muri"},
    "lead": {"interesse": ["pv"], "kommentar_kunde": "Bitte um Rückruf"}}'::jsonb) ->> 'verkaufschance_id')::uuid);
select is((select verkaufschance_id from public.grossprojekte where id = (select id from t where name = 'gp')),
  (select id from t where name = 'web_gp'), 'Anfrage zum Grossprojekt in Arbeit: ein Lead, der am Grossprojekt hängt');
select is((select tour_person_id from public.verkaufschancen where id = (select id from t where name = 'web_gp')),
  '00000000-0000-0000-0000-0000000097b1'::uuid, 'und an die verantwortliche Person geht');
select ok((select naechster_schritt like 'Anfrage über die Website beantworten: Bea Beispiel' and naechster_schritt_am = intern.gp_frist(0)
             and kontakte @> '[{"email": "bea@halle-schritt.test"}]'
             from public.grossprojekte where id = (select id from t where name = 'gp')),
  'nächster Schritt heute, die Person steht bei den Kontakten');
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000097b1'
            and titel_de = 'Anfrage über die Website: Halle Schritt AG' and popup), 1, 'Glocke an die verantwortliche Person');
select is(public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-SCHRITT1", "quelle": "webseite",
    "kontakt": {"email": "bea@halle-schritt.test"}, "objekt": {"strasse": "Industriestr. 12", "plz": "5630"}}'::jsonb) ->> 'ergebnis',
  'schon', 'dieselbe Anfrage nochmals: nichts doppelt');

-- Grossprojekt noch in Prüfung: Lead entsteht (die Firma hat angefragt) und wird beim Bewilligen übernommen.
insert into public.grossprojekte (id, titel, quell_url, strasse, plz, gemeinde, bauherr, bauherr_art, mandant)
  values ('00000000-0000-0000-0000-0000000097c1', 'Lager Prüfung', 'Test', 'Bahnhofstrasse 3', '5630', 'Muri', 'Lager Prüfung AG', 'gewerbe', 'halora');
insert into t values ('web_lead', (public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-SCHRITT2", "quelle": "webseite",
    "kontakt": {"vorname": "Paul", "nachname": "Prüfer", "email": "paul@lager-pruefung.test"},
    "objekt": {"strasse": "Bahnhofstrasse 3", "plz": "5630", "ort": "Muri"}, "lead": {"interesse": ["pv"]}}'::jsonb) ->> 'verkaufschance_id')::uuid);
select is((select verkaufschance_id from public.grossprojekte where id = '00000000-0000-0000-0000-0000000097c1'),
  (select id from t where name = 'web_lead'), 'In Prüfung: der neue Lead hängt am Grossprojekt');
select set_config('app.mandant', '', true);
set local role authenticated;
select is(public.grossprojekt_entscheiden('00000000-0000-0000-0000-0000000097c1', 'bewilligen'), (select id from t where name = 'web_lead'),
  'Bewilligen übernimmt ihn statt einen zweiten anzulegen');
select is((select (v.tour_person_id = g.verantwortlich_id)::text from public.grossprojekte g
  join public.verkaufschancen v on v.id = g.verkaufschance_id where g.id = '00000000-0000-0000-0000-0000000097c1'), 'true',
  'Lead der Anfrage und Grossprojekt liegen bei derselben Person');

-- ---------- Abschluss räumt auf ----------
insert into public.aufgaben (id, titel, bezug_tabelle, bezug_id)
  values ('00000000-0000-0000-0000-0000000097d1', 'Rückruf Halle Schritt', 'grossprojekte', (select id from t where name = 'gp'));
select public.grossprojekt_stufe_setzen((select id from t where name = 'gp'), 'verloren', '{"grund": "Dach wird verkauft"}');
select ok((select a.erledigt_am is not null and g.naechster_schritt is null
             from public.aufgaben a, public.grossprojekte g
            where a.id = '00000000-0000-0000-0000-0000000097d1' and g.id = (select id from t where name = 'gp')),
  'Verloren: offene Aufgabe geschlossen, kein nächster Schritt mehr');

select * from finish();
rollback;
