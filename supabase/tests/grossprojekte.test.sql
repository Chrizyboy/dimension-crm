-- Prüft Phase 8c mit dem PV-Magnet (Entscheid 0082): Punkte nur für PV (Grösse, Eigenverbrauch, wer entscheidet,
-- Anlass, Nähe) und Ausschlüsse (zu klein, öffentlich), Schätzung, Treffer aus Meldungen des Ausschreibungs-Monitors
-- (nur grosse, nicht öffentliche Gebäude), von Hand erfassen, Gebäudedaten (von Hand Eingetragenes bleibt), Stand nur
-- über die Abläufe, Übernehmen nur Andy/Vertretung und ohne Lead, Lead erst mit «An Verkauf übergeben», Verwerfen mit
-- Grund, Wiedervorlage und eine gebündelte Glocke.
-- Ausführen: npm run db:test
begin;
select plan(63);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000008c1', 'gp-andy@test.local'),
  ('00000000-0000-0000-0000-0000000008c2', 'gp-vera@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000008d1', 'gp_andy', 'Andy Test', '00000000-0000-0000-0000-0000000008c1', 'mitarbeit', '{}'),
  ('00000000-0000-0000-0000-0000000008d2', 'gp_vera', 'Vera Test', '00000000-0000-0000-0000-0000000008c2', 'verkauf', '{}');
update public.einstellungen set wert = wert || '{"bewilligen": ["gp_andy"], "bewilligen_vertretung": []}'
 where schluessel = 'grossprojekte';

create temporary table t (name text primary key, id uuid) on commit drop;
grant all on t to authenticated;

-- Punkte und Ausschlüsse (Server ohne Login)
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, gemeinde, bauherr, bauherr_art, nutzung, dachflaeche_m2, stromertrag_kwh,
  heizung, heizung_jahr)
values ('Gewerbehalle Test', 'suche', 'https://test/1', '5630', 'Muri AG', 'Muster Metallbau AG', 'gewerbe', 'industrie', 1800, 330000,
  'oel', 1998)
returning id) insert into t select 'gross', id from n;
select cmp_ok((select punkte from public.grossprojekte where id = (select id from t where name = 'gross')), '>=', 70,
  'Industriedach einer Firma (324 kWp) ab Muri: mindestens 70 Punkte');
select is((select art from public.grossprojekte where id = (select id from t where name = 'gross')), 'pv', 'nur PV zählt');
select is((select string_agg(d ->> 'was', ',' order by d ->> 'was') from public.grossprojekte g, jsonb_array_elements(g.punkte_details) d
  where g.id = (select id from t where name = 'gross') and d ->> 'was' <> 'youdera'), 'anlass,eigenverbrauch,entscheid,groesse,naehe',
  'Aufschlüsselung: Grösse, Eigenverbrauch, wer entscheidet, Anlass, Nähe (keine Heizungs-Punkte mehr)');
select matches((select nummer from public.grossprojekte where id = (select id from t where name = 'gross')), '^GP-\d{4}-\d{4}$',
  'bekommt eine GP-Nummer');
select is((select schaetzung ->> 'kwp' from public.grossprojekte where id = (select id from t where name = 'gross')), '324',
  'kWp aus der Fläche (1''800 m² × 0.18)');
select is((select (schaetzung ->> 'investition_rappen')::bigint from public.grossprojekte where id = (select id from t where name = 'gross')),
  32400000::bigint, 'Investition nach Staffel (über 300 kWp CHF 1''000 pro kWp)');
select ok((select (schaetzung ->> 'preis_rp_kwh')::numeric between 5 and 20 from public.grossprojekte
  where id = (select id from t where name = 'gross')), 'Contracting-Preis in plausibler Grösse');
select is((select fahrzeit_min is not null and standort_id is not null from public.grossprojekte
  where id = (select id from t where name = 'gross')), true, 'Fahrzeit und Standort aus der PLZ');

with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, nutzung, dachflaeche_m2, heizung) values
  ('EFH', 'suche', 'x', '1630', 'efh', 120, 'oel') returning id) insert into t select 'efh', id from n;
select is((select punkte || '/' || ausschluss from public.grossprojekte where id = (select id from t where name = 'efh')), '0/efh',
  'Einfamilienhaus: 0 Punkte, ausgeschlossen');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, nutzung, dachflaeche_m2, geschuetzt) values
  ('Schloss', 'suche', 'x', '1630', 'verwaltung', 2000, true) returning id) insert into t select 'schloss', id from n;
select is((select ausschluss from public.grossprojekte where id = (select id from t where name = 'schloss')), 'geschuetzt',
  'geschütztes Gebäude ausgeschlossen');
select is((select string_agg(mandant, '/' order by titel) from public.grossprojekte
  where id in ((select id from t where name = 'gross'), (select id from t where name = 'efh'))), 'dimension/halora',
  'ohne Login: Fund um Muri ins Mandat Halora, um Bulle zu Dimension');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, nutzung, dachflaeche_m2) values
  ('St. Moritz', 'suche', 'x', '7500', 'gewerbe', 2000) returning id) insert into t select 'genf', id from n;
select is((select ausschluss from public.grossprojekte where id = (select id from t where name = 'genf')), 'fahrzeit',
  'mehr als 2 Stunden Fahrt: ausgeschlossen');
update public.grossprojekte set heizung = 'gas', heizung_jahr = extract(year from current_date)::int - 3
 where id = (select id from t where name = 'gross');
select is((select d ->> 'wert' from public.grossprojekte g, jsonb_array_elements(g.punkte_details) d
  where g.id = (select id from t where name = 'gross') and d ->> 'was' = 'anlass'), 'fossil',
  'fossile Heizung ist ein Anlass (bald Wärmepumpe, mehr Strom)');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, bauherr_art, nutzung, dachflaeche_m2) values
  ('Kleine Halle', 'suche', 'x', '5630', 'gewerbe', 'gewerbe', 300) returning id) insert into t select 'klein', id from n;
select is((select punkte || '/' || ausschluss from public.grossprojekte where id = (select id from t where name = 'klein')), '0/zu_klein',
  '300 m² (54 kWp) ist kein Grossauftrag (Grenze 75 kWp)');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, bauherr_art, nutzung, dachflaeche_m2) values
  ('Lagerhalle wenig Strom', 'suche', 'x', '5630', 'gewerbe', 'gewerbe', 600),
  ('Kühlhalle viel Strom', 'suche', 'x', '5630', 'gewerbe', 'kuehlung', 600) returning id, titel)
insert into t select case when titel like 'Lager%' then 'wenig' else 'viel' end, id from n;
select is((select punkte || '/' || ausschluss from public.grossprojekte where id = (select id from t where name = 'wenig')),
  '0/wenig_verbrauch', '108 kWp, aber wenig Verbrauch (geschätzt 80''000 kWh): kein Grossprojekt');
select is((select ausschluss from public.grossprojekte where id = (select id from t where name = 'viel')), null,
  'gleich gross mit Kühlung (viel Verbrauch): Grossprojekt');
select is((select eignung ->> 'verbrauch_quelle' from public.grossprojekte where id = (select id from t where name = 'viel')),
  'schaetzung', 'am Fund steht, dass der Verbrauch geschätzt ist');

select is((select d ->> 'wert' from intern.gp_vorbereitet(jsonb_populate_record(null::public.grossprojekte,
  '{"quelle": "suche", "plz": "1630", "bauherr_art": "unbekannt", "nutzung": "landwirtschaft", "dachflaeche_m2": 1200}'), true) b,
  jsonb_array_elements(b.punkte_details) d where d ->> 'was' = 'entscheid'), 'landwirtschaft',
  'Hof aus der Dachsuche: der Bauer entscheidet selbst');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, bauherr_art, nutzung, dachflaeche_m2) values
  ('Gewerbe 1500', 'suche', 'x', '1630', 'gewerbe', 'gewerbe', 1500) returning id) insert into t select 'mittel', id from n;
select is((select ausschluss from public.grossprojekte where id = (select id from t where name = 'mittel')), null,
  'Gewerbedach 1''500 m² (270 kWp) zählt ganz, auch wenn der Betrieb wenig Strom braucht');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, bauherr_art, nutzung, dachflaeche_m2) values
  ('Schulhaus', 'suche', 'x', '1630', 'gemeinde', 'schule', 3000) returning id) insert into t select 'schule', id from n;
select is((select ausschluss from public.grossprojekte where id = (select id from t where name = 'schule')), 'oeffentlich',
  'Gemeinde-Bau: läuft über Ausschreibungen, nicht hier');

-- Treffer aus dem Ausschreibungs-Monitor
select is(public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b0", "art": "baugesuch",
  "titel": "Neubau Überbauung mit 24 Wohnungen", "gemeinde": "Wohlen AG", "plz": "5610",
  "bauherr": "Wohnbaugenossenschaft Test", "quell_url": "https://amtsblattportal.ch/test/gp-b0"}') ->> 'grossprojekt', null,
  'Wohnüberbauung ist kein Betriebsbau: bleibt draussen');
select is(public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b00", "art": "baugesuch",
  "titel": "Installation einer Wärmepumpe", "gemeinde": "Wohlen AG", "plz": "5610",
  "bauherr": "Muster Hans", "quell_url": "https://amtsblattportal.ch/test/gp-b00"}') ->> 'grossprojekt', null,
  '«Installation» ist kein Stall: Stichworte nur am Wortanfang');
select isnt(public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b01", "art": "baugesuch",
  "titel": "Neubau Lagerhalle mit Garage", "gemeinde": "Villars-sur-Glâne", "plz": "1752",
  "bauherr": "Transport Test SA", "quell_url": "https://amtsblattportal.ch/test/gp-b01"}') ->> 'grossprojekt', null,
  'Ausschluss nur als ganzes Wort: «Villars» ist keine Villa, Garage wirft die Halle nicht hinaus');
select isnt((public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b1", "art": "baugesuch",
  "titel": "Neubau Gewerbehalle mit Büro und 24 Wohnungen", "gemeinde": "Wohlen AG", "plz": "5610",
  "bauherr": "Wohnbaugenossenschaft Test", "quell_url": "https://amtsblattportal.ch/test/gp-b1"}') ->> 'grossprojekt'), null,
  'Gewerbehalle im Amtsblatt wird Grossprojekt');
select is((select bauherr_art || '/' || wohnungen from public.grossprojekte where quell_id = 'gp-b1'),
  'genossenschaft/24', 'Art der Bauherrschaft, Nutzung und Wohnungen aus dem Text');
select isnt((select ausschreibung_id from public.grossprojekte where quell_id = 'gp-b1'), null, 'mit Dossier des Ausschreibungs-Monitors verknüpft');
select isnt((public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b2", "art": "baugesuch",
  "titel": "Heizungsersatz Ölheizung durch Wärmepumpe, Gewerbehaus", "gemeinde": "Bulle", "plz": "1630",
  "bauherr": "Muster SA", "quell_url": "https://test/gp-b2"}') ->> 'grossprojekt'), null,
  'Heizungsersatz ohne PV-Wort wird trotzdem Grossprojekt');
select is((select heizungsersatz from public.grossprojekte where quell_id = 'gp-b2'), true, 'Heizungsersatz erkannt');
select is(public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b4", "art": "baugesuch",
  "titel": "Heizungsersatz Wohnhaus", "gemeinde": "Bulle", "plz": "1630", "quell_url": "https://test/gp-b4"}') ->> 'grossprojekt',
  null, 'reiner Heizungsersatz ohne grosses Gebäude wird kein Grossprojekt mehr');
select is(public.ausschreibung_einlesen('{"quelle": "simap", "quell_id": "gp-b5", "art": "ausschreibung",
  "titel": "Neubau Werkhof", "gemeinde": "Muri AG", "plz": "5630", "vergabestelle": "Gemeinde Muri",
  "quell_url": "https://test/gp-b5"}') ->> 'grossprojekt', null, 'Ausschreibung einer Gemeinde bleibt bei den Ausschreibungen');
select is(public.ausschreibung_einlesen('{"quelle": "amtsblatt", "quell_id": "gp-b3", "art": "baugesuch",
  "titel": "Neubau Einfamilienhaus mit Garage", "gemeinde": "Bulle", "plz": "1630", "quell_url": "https://test/gp-b3"}') ->> 'grossprojekt',
  null, 'Einfamilienhaus wird kein Grossprojekt');
select is((select count(*)::int from public.grossprojekte where quell_id = 'gp-b1'), 1, 'gleiche Meldung nur einmal');

-- Gebäudedaten: leere Felder füllen, von Hand Eingetragenes bleibt
select public.grossprojekt_anreichern((select id from public.grossprojekte where quell_id = 'gp-b1'),
  '{"dachflaeche_m2": 1300, "dach_klasse": 4, "stromertrag_kwh": 220000, "heizung": "oel", "wohnungen": 99, "egid": "123"}', 'Test');
select is((select dachflaeche_m2 || '/' || wohnungen || '/' || egid from public.grossprojekte where quell_id = 'gp-b1'), '1300/24/123',
  'Dach ergänzt, Wohnungen aus dem Text bleiben');
select isnt((select angereichert_am from public.grossprojekte where quell_id = 'gp-b1'), null, 'Zeitpunkt der Anreicherung');

-- Als Vera (Verkauf): erfassen ja, Stand direkt ändern nein, bewilligen nein, verwerfen nur mit Grund
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c2", "role": "authenticated"}', true);
select throws_ok($$ select public.grossprojekt_speichern('{"titel": "Ohne Quelle"}') $$, 'P0001', 'grossprojekt.quelle_fehlt',
  'ohne Fundort wird nichts gespeichert');
insert into t select 'hand', public.grossprojekt_speichern('{"titel": "Schulhaus Test", "quell_url": "Gespräch Gemeinde",
  "plz": "1630", "gemeinde": "Bulle", "bauherr": "Commune de Test", "bauherr_art": "gemeinde", "nutzung": "schule",
  "dachflaeche_m2": "900", "heizung": "gas"}');
select is((select stand from public.grossprojekte where id = (select id from t where name = 'hand')), 'pruefen', 'von Hand erfasst: zum Prüfen');
select throws_ok($$ update public.grossprojekte set stand = 'bewilligt' where id = (select id from t where name = 'hand') $$,
  '42501', 'grossprojekt.nur_ablauf', 'Stand nie direkt über die Tabelle');
select throws_ok($$ select public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'bewilligen') $$,
  '42501', 'grossprojekt.nur_andy', 'Verkauf darf nicht bewilligen');
select throws_ok($$ select public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'verwerfen') $$,
  'P0001', 'grossprojekt.grund_fehlt', 'Verwerfen braucht einen Grund');
reset role;
update public.grossprojekte set verantwortlich_id = '00000000-0000-0000-0000-0000000008d1' where id = (select id from t where name = 'hand');
set local role authenticated;
select throws_ok($$ select public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'verwerfen',
  '{"grund": "passt nicht"}') $$, '42501', 'grossprojekt.nicht_bewilligen', 'Nein sagt nicht der Verkauf, sondern wer übernimmt');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c1", "role": "authenticated"}', true);
select public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'beobachten',
  jsonb_build_object('wiedervorlage_am', current_date - 1, 'grund', 'Baubewilligung abwarten'));
select is((select stand from public.grossprojekte where id = (select id from t where name = 'hand')), 'beobachten', 'beobachten');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c2", "role": "authenticated"}', true);

select throws_ok($$ select public.grossprojekt_an_verkauf((select id from t where name = 'hand')) $$,
  'P0001', 'grossprojekt.nicht_bewilligt', 'An Verkauf erst, wenn übernommen');

-- Als Andy: übernehmen ohne Lead, an Verkauf übergeben legt ihn an
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c1", "role": "authenticated"}', true);
select is(public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'bewilligen'), null,
  'Übernehmen legt keinen Lead an (Tagesgeschäft bleibt frei)');
select is((select stand || '/' || coalesce(verkaufschance_id::text, '-') from public.grossprojekte
  where id = (select id from t where name = 'hand')), 'bewilligt/-', 'in Arbeit, ohne Lead');
insert into t select 'lead', public.grossprojekt_an_verkauf((select id from t where name = 'hand'));
select is((select quelle || '/' || stufe from public.verkaufschancen where id = (select id from t where name = 'lead')),
  'grossprojekt/neu', 'An Verkauf übergeben: Lead mit Quelle «Grossprojekt»');
select is((select (verkaufschance_id = (select id from t where name = 'lead'))::text from public.grossprojekte
  where id = (select id from t where name = 'hand')), 'true', 'und mit dem Grossprojekt verknüpft, zweiter Klick gibt denselben');
select is(public.grossprojekt_an_verkauf((select id from t where name = 'hand')), (select id from t where name = 'lead'),
  'zweiter Klick gibt denselben Lead');
select is((select (v.tour_person_id = g.verantwortlich_id)::text from public.grossprojekte g
  join public.verkaufschancen v on v.id = g.verkaufschance_id where g.id = (select id from t where name = 'hand')), 'true',
  'Lead geht an die verantwortliche Person, nicht an den Verkauf der PLZ');
select throws_ok($$ select public.grossprojekt_entscheiden((select id from t where name = 'hand'), 'verwerfen',
  '{"grund": "x"}') $$, 'P0001', 'grossprojekt.schon_lead', 'mit Lead: nicht mehr verwerfen');
select public.grossprojekt_verantwortlich_setzen((select id from t where name = 'hand'), '00000000-0000-0000-0000-0000000008d2');
select is((select v.tour_person_id from public.verkaufschancen v where v.id = (select id from t where name = 'lead')),
  '00000000-0000-0000-0000-0000000008d2'::uuid, 'neue verantwortliche Person: der Lead wandert mit');
reset role;
update public.verkaufschancen set tour_person_id = '00000000-0000-0000-0000-0000000008d1' where id = (select id from t where name = 'lead');
select is((select verantwortlich_id from public.grossprojekte where id = (select id from t where name = 'hand')),
  '00000000-0000-0000-0000-0000000008d1'::uuid, 'Lead neu zugeteilt: das Grossprojekt folgt (ein Geschäft, eine Person)');
update public.verkaufschancen set geloescht_am = now() where id = (select id from t where name = 'lead');
select is((select verkaufschance_id from public.grossprojekte where id = (select id from t where name = 'hand')), null,
  'Lead im Papierkorb hängt nicht mehr am Grossprojekt');
update public.verkaufschancen set geloescht_am = null where id = (select id from t where name = 'lead');
select is((select verkaufschance_id from public.grossprojekte where id = (select id from t where name = 'hand')),
  (select id from t where name = 'lead'), 'wiederhergestellt: hängt wieder am Grossprojekt');
set local role authenticated;
select throws_ok($$ update public.grossprojekte set verantwortlich_id = '00000000-0000-0000-0000-0000000008c1'
  where id = (select id from t where name = 'hand') $$, '42501', 'grossprojekt.nur_ablauf',
  'verantwortliche Person nur über den Knopf (Recht geprüft), nicht direkt');
select public.grossprojekt_entscheiden((select id from t where name = 'schule'), 'bewilligen');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c2", "role": "authenticated"}', true);
select throws_ok($$ select public.grossprojekt_entscheiden((select id from t where name = 'schule'), 'verwerfen',
  '{"grund": "x"}') $$, '42501', 'grossprojekt.nicht_bewilligen', 'Übernommenes darf nicht jede Person zurücknehmen');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008c1", "role": "authenticated"}', true);
select throws_ok($$ select public.grossprojekt_an_verkauf((select id from t where name = 'schule')) $$,
  'P0001', 'grossprojekt.bauherr_fehlt', 'An Verkauf braucht die Firma');
select public.grossprojekt_entscheiden((select id from t where name = 'schule'), 'verwerfen', '{"grund": "Gemeinde"}');
select is((select stand from public.grossprojekte where id = (select id from t where name = 'schule')), 'verworfen',
  'übernommen ohne Lead: Nein geht noch');

-- Zeitplan (ohne Login): Wiedervorlage und Glocke einmal pro Treffer
reset role;
select set_config('request.jwt.claims', '', true);
select set_config('gp.ablauf', 'ja', true);
update public.grossprojekte set stand = 'beobachten', wiedervorlage_am = current_date - 1,
       entschieden_von = '00000000-0000-0000-0000-0000000008d2' where id = (select id from t where name = 'gross');
select set_config('gp.ablauf', '', true);
select cmp_ok((public.grossprojekte_melden() ->> 'wieder')::int, '>=', 1, 'fällige Wiedervorlage wieder zum Prüfen');
select is((select count(*)::int from public.benachrichtigungen
  where person_id = '00000000-0000-0000-0000-0000000008d1'
    and (titel_de like 'Neues Grossprojekt%' or titel_de like '% neue Grossprojekte%')), 2,
  'Andy bekommt je Mandat eine Glocke für alle neuen Treffer zusammen');
select is((select count(*)::int from public.benachrichtigungen
  where person_id = '00000000-0000-0000-0000-0000000008d1'
    and (titel_de like 'Neues Grossprojekt%' or titel_de like '% neue Grossprojekte%') and titel_de like '% · Halora Energie'), 1,
  'mit dem Namen des Mandats im Titel');
select is((public.grossprojekte_melden() ->> 'gemeldet')::int, 0, 'zweiter Lauf meldet nichts doppelt');
select cmp_ok((select count(*)::int from public.benachrichtigungen where titel_de like 'Grossprojekt wieder da%'
  and person_id = '00000000-0000-0000-0000-0000000008d2'), '>=', 1,
  'Wiedervorlage meldet sich');
with n as (insert into public.grossprojekte (titel, quelle, quell_url, plz, bauherr_art, nutzung) values
  ('Ohne Dach', 'suche', 'x', '1630', 'gewerbe', 'kuehlung') returning id) insert into t select 'ohnedach', id from n;
select cmp_ok((select punkte from public.grossprojekte where id = (select id from t where name = 'ohnedach')), '<',
  (select (wert ->> 'melden_ab')::int from public.einstellungen where schluessel = 'grossprojekte'),
  'ohne Dach (Grösse offen) nie über der Glocken-Schwelle');

select * from finish();
rollback;
