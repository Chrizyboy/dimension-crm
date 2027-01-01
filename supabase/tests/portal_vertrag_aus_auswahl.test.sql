-- Kundenportal: Der Werkvertrag entsteht sofort aus der Auswahl und wird im Portal unterschrieben (Entscheid 0079).
-- Zahlungsbedingung und wer für Halora unterschreibt, legt die Beraterin beim Freischalten fest; die hinterlegte
-- Unterschrift gibt nur die Person selbst frei. Ausführen: npm run db:test
begin;
select plan(49);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;
insert into t values ('zeichnung', '{"striche": [[40, 200, 120, 80, 200, 220, 300, 60, 380, 210, 470, 120], [500, 150, 620, 150, 700, 90, 760, 200]]}');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000093a1', 'vertrag-admin@test.local'),
  ('00000000-0000-0000-0000-0000000093a2', 'vertrag-zeichner@test.local'),
  ('00000000-0000-0000-0000-0000000093a3', 'vertrag-berater@test.local'),
  ('00000000-0000-0000-0000-0000000093a4', 'vertrag-finanzen@test.local'),
  ('00000000-0000-0000-0000-0000000093a5', 'vertrag-finanzen-ds@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000093b1', 'vt_a', 'Anna Admin', '00000000-0000-0000-0000-0000000093a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000093b2', 'vt_z', 'Zeno Zeichner', '00000000-0000-0000-0000-0000000093a2', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000093b3', 'vt_b', 'Beat Berater', '00000000-0000-0000-0000-0000000093a3', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  -- Die Buchhaltung arbeitet gerade im anderen Mandat: Die Anzahlung entsteht trotzdem im Mandat des Vertrags.
  ('00000000-0000-0000-0000-0000000093b4', 'vt_f', 'Frieda Finanzen', '00000000-0000-0000-0000-0000000093a4', 'buchhaltung', '{finanzen}', '{dimension,halora}', 'dimension'),
  -- Buchhaltung nur für Dimension Solaire: sieht Halora nicht.
  ('00000000-0000-0000-0000-0000000093b5', 'vt_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000093a5', 'buchhaltung', '{finanzen}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant) values
  ('00000000-0000-0000-0000-0000000093c1', 'Petra', 'Probe', 'petra@portal-vertrag.test', '+41 79 555 01 93', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000093d1', '00000000-0000-0000-0000-0000000093c1', 'Vertragsweg 3', '5630', 'Muri', 'halora');
insert into public.offerten (id, nummer, kontakt_id, objekt_id, titel, status, betrag_rappen, verantwortlich_id, mandant, stueckliste) values
  ('00000000-0000-0000-0000-0000000093e1', 'T93-O1', '00000000-0000-0000-0000-0000000093c1',
   '00000000-0000-0000-0000-0000000093d1', 'Solaranlage Probe', 'offeriert', 3000000, '00000000-0000-0000-0000-0000000093b3', 'halora',
   '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Solarmodul 450 W", "menge": 24, "einheit": "St.", "preis_rappen": 3000000, "optional": false},
     {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 7 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 520000, "optional": true},
     {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 10 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 690000, "optional": true},
     {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Notstrom-Umschaltung", "menge": 1, "einheit": "St.", "preis_rappen": 135000, "optional": true}]');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/v1.pdf'), ('portal', 'halora/v2.pdf'),
  ('unterschriften', '00000000-0000-0000-0000-0000000093b2/unterschrift.png');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": [], "codes_pro_stunde": 20, "vertrag": {"unterzeichner": ["vt_z"]}}',
                        '{unterschrift,aktiv}', 'true')
 where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';
-- Dieselbe Auswahl wie beim Auftrag im CRM (Chris, 1.1.2027): 50/30/20, 70/30 oder eigene Raten, höchstens 4.
update public.einstellungen set wert = wert || '{"kondition_pv": "normal", "konditionen": ["normal", "70_30", "eigene"], "max_raten": 4}' where schluessel = 'werkvertrag';

-- ---------- Die eigene Unterschrift fürs Portal erlaubt nur die Person selbst ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a2", "role": "authenticated"}', true);
select ok((select public.unterschrift_portal() = '{"hinterlegt": true, "erlaubt": false, "vorgesehen": true}'::jsonb),
  'Hinterlegt, aber noch nicht fürs Portal erlaubt');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a3", "role": "authenticated"}', true);
select throws_ok($$ select public.unterschrift_portal_setzen(true) $$, 'P0001', 'unterschrift.fehlt',
  'Ohne hinterlegte Unterschrift gibt es nichts zu erlauben');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000093c1'));
insert into t values ('f1', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000093e1', 'halora/v1.pdf', repeat('a', 64), 1000));
insert into t values ('w0', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1', '{}'));
insert into t values ('k7', (select wert -> 'optionen' -> 0 -> 'k' from t where name = 'w0')),
  ('k10', (select wert -> 'optionen' -> 1 -> 'k' from t where name = 'w0')),
  ('kn', (select wert -> 'optionen' -> 2 -> 'k' from t where name = 'w0'));
select ok((select wert -> 'vertrag' @> '{"aktiv": false, "darf": true, "unterschrift_an": true, "vorschlag": "normal"}'
             and wert -> 'vertrag' -> 'unterzeichner' @> '[{"name": "Zeno Zeichner", "hinterlegt": true, "bereit": false}]'
             and jsonb_array_length(wert -> 'vertrag' -> 'unterzeichner') = 1 from t where name = 'w0'),
  'Die Beraterin sieht, wer für Halora unterschreiben kann und wem noch das Einverständnis fehlt');
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "70_30", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2"}}') $$,
  'P0001', 'wahl.unterschrift_fehlt', 'Ohne Einverständnis der Person lässt sich nicht freischalten');

-- Ohne «Werkvertrag gleich unterschreiben» bleibt die Auswahl ein Wunsch.
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'petra@portal-vertrag.test'));
insert into t values ('an', public.portal_anmelden('halora', 'petra@portal-vertrag.test', (select wert ->> 'code' from t where name = 'code')));
select ok((select v -> 'wahl' -> 0 -> 'vertrag' = 'null'::jsonb from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Nicht eingeschaltet: die Kundensicht weiss nichts von einem Vertrag');
select throws_ok($$ select public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009300', (select (wert ->> 'id')::uuid from t where name = 'f1'), '{}') $$,
  'P0001', 'portal.vertrag_aus', 'und es entsteht auch keiner');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a2", "role": "authenticated"}', true);
select ok((select (public.unterschrift_portal_setzen(true) ->> 'erlaubt')::boolean), 'Die Person erlaubt es selbst');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a3", "role": "authenticated"}', true);
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "70_30", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2"}}') $$,
  '42501', 'fassung.nicht_berechtigt', 'Einschalten darf nur, wer auch einen Werkvertrag fürs Portal freigeben darf');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a1", "role": "authenticated"}', true);
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "anzahlung", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2"}}') $$,
  'P0001', 'auftrag.anzahlung_fehlt', 'Die Zahlungsbedingung wird geprüft, bevor etwas gilt');
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "70_30", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b1"}}') $$,
  'P0001', 'wahl.unterzeichner_fehlt', 'Unterschreiben kann nur, wer dafür in den Einstellungen steht');
-- Eigene Raten: geprüft wie beim Auftrag, gespeichert mit Bezeichnung und Prozent.
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "eigene", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2",
      "raten": [{"text": "60 % bei Vertragsunterzeichnung", "prozent": 60}, {"text": "30 % nach Inbetriebnahme", "prozent": 30}]}}') $$,
  'P0001', 'auftrag.raten_summe', 'Eigene Raten müssen zusammen 100 % ergeben');
insert into t values ('we', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1',
    '{"vertrag": {"aktiv": true, "kondition": "eigene", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2",
      "raten": [{"text": "60 % bei Vertragsunterzeichnung", "prozent": 60}, {"text": "40 % nach Inbetriebnahme", "prozent": 40}]}}'));
select ok((select wert -> 'vertrag' ->> 'kondition' = 'eigene' and jsonb_array_length(wert -> 'vertrag' -> 'raten') = 2
             and wert -> 'vertrag' -> 'raten' -> 1 ->> 'text' = '40 % nach Inbetriebnahme' from t where name = 'we'),
  'Eigene Raten sind gespeichert, wie sie im Vertrag stehen sollen');
select ok((select wert -> 'vertrag' -> 'konditionen' = '["normal", "70_30", "eigene"]'::jsonb
             and (wert -> 'vertrag' ->> 'max_raten')::int = 4 from t where name = 'we'),
  'Die App erfährt, welche Zahlungsbedingungen zur Auswahl stehen und wie viele Raten höchstens gehen');
insert into t values ('w1', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1', (select jsonb_build_object(
  'braucht', jsonb_build_object((select wert #>> '{}' from t where name = 'kn'),
               jsonb_build_array((select wert from t where name = 'k7'), (select wert from t where name = 'k10'))),
  'vertrag', '{"aktiv": true, "kondition": "70_30", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2"}'::jsonb))));
select ok((select wert -> 'vertrag' @> '{"aktiv": true, "kondition": "70_30", "unterzeichner_id": "00000000-0000-0000-0000-0000000093b2"}'
             from t where name = 'w1'), 'Eingeschaltet mit Zahlungsbedingung und der Person, die für Halora unterschreibt');
select ok((select (w -> 'vertrag' ->> 'aktiv')::boolean
             from public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000093e1', (select jsonb_build_object(
               'braucht', jsonb_build_object((select wert #>> '{}' from t where name = 'kn'),
                 jsonb_build_array((select wert from t where name = 'k7'), (select wert from t where name = 'k10'))))) ) w),
  'Regeln später ändern lässt die Vertrags-Angaben stehen');

-- ---------- Der Kunde wählt und bekommt seinen Werkvertrag ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000093b2'
            and titel_de = 'Werkvertrag im Portal mit Ihrer Unterschrift'), 2,
  'Wer unterschreiben soll, erfährt es über die Glocke, auch wenn sich die Bedingungen ändern (eigene Raten, dann 70/30)');
select ok((select v -> 'wahl' -> 0 -> 'vertrag' @> '{"moeglich": true, "fuer_halora": "Zeno Zeichner"}'
             and v -> 'wahl' -> 0 -> 'vertrag' -> 'fassung_id' = 'null'::jsonb
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Die Kundensicht zeigt: der Werkvertrag lässt sich gleich unterschreiben');
select throws_ok($$ select public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009301', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k7'), (select wert #>> '{}' from t where name = 'k10')]) $$,
  'P0001', 'portal.wahl_ungueltig', 'Zwei Speicher zusammen gibt es auch im Vertrag nicht');
insert into t values ('v1', public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009301', (select (wert ->> 'id')::uuid from t where name = 'f1'),
  array[(select wert #>> '{}' from t where name = 'k10'), (select wert #>> '{}' from t where name = 'kn')], 'Bitte vor dem Sommer'));
select ok((select wert @> '{"ok": true, "fertig": false, "mandant": "halora", "unterzeichner": "Zeno Zeichner"}'
             and wert ->> 'pfad' = 'halora/werkvertrag/' || (wert ->> 'werkvertrag_id') || '/00000000-0000-0000-0000-000000009301-1.pdf'
             and (wert ->> 'summe_inkl_rappen')::bigint = intern.portal_inkl(3000000) + intern.portal_inkl(690000) + intern.portal_inkl(135000)
             from t where name = 'v1'),
  'Der Vertrag ist angelegt: Preis = Offerte plus die zwei gewählten Zusätze, inkl. MWST');
select ok((select jsonb_array_length(wert -> 'zeile' -> 'zahlungsplan') = 2
             and (select sum((x ->> 'betrag_rappen')::bigint) from jsonb_array_elements(wert -> 'zeile' -> 'zahlungsplan') x) = (wert ->> 'summe_inkl_rappen')::bigint
             and wert -> 'zeile' ->> 'nummer' = 'T93-O1' and wert -> 'zeile' ->> 'objekt_strasse' = 'Vertragsweg 3'
             and jsonb_array_length(wert -> 'stueckliste') = 4 and wert ? 'einstellung' from t where name = 'v1'),
  'Der Portal-Server bekommt alles fürs PDF: Zeile, Raten nach der gewählten Bedingung, Stückliste, Einstellung');
select ok((select w.status = 'erstellt' and w.projekt_id is null and w.mandant = 'halora'
             and w.angaben -> 'gewaehlt' = '["Batteriespeicher 10 kWh", "Notstrom-Umschaltung"]'::jsonb
             and w.angaben -> 'zahlung' ->> 'kondition' = '70_30' and not (w.angaben ? 'bemerkungen') and w.portal ->> 'bemerkung' = 'Bitte vor dem Sommer'
             and w.portal ->> 'unterzeichner_id' = '00000000-0000-0000-0000-0000000093b2'
             from public.werkvertraege w where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v1')),
  'Der Werkvertrag trägt die gewählten Zusätze mit ihrer Bezeichnung, noch ohne Projekt');
select is((select status from public.offerten where id = '00000000-0000-0000-0000-0000000093e1'), 'offeriert',
  'Die Offerte ist erst mit der Unterschrift angenommen');
select throws_ok($$ select public.portal_vertrag_freigeben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v1'), repeat('b', 64), 2000) $$,
  'P0001', 'portal.upload_fehlt', 'Ohne Datei im Speicher gibt es keine Fassung');

reset role;
select set_config('request.jwt.claims', '', true);
insert into storage.objects (bucket_id, name) select 'portal', wert ->> 'pfad' from t where name = 'v1';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('g1', public.portal_vertrag_freigeben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v1'), repeat('b', 64), 2000));
select ok((select f.art = 'werkvertrag' and f.fassung = 1 and f.sha256 = repeat('b', 64) and f.freigegeben_von = '00000000-0000-0000-0000-0000000093b1'
             and f.annahme_bis = (select annahme_bis from public.dokument_fassungen where id = (select (wert ->> 'id')::uuid from t where name = 'f1'))
             from public.dokument_fassungen f where f.id = (select (wert ->> 'fassung_id')::uuid from t where name = 'g1')),
  'Die Fassung ist fest: freigegeben von der Person, die die Auswahl freigeschaltet hat, Frist wie die Offerte');
select is((select count(*)::int from public.portal_unterschriften u
            where u.fassung_id = (select (wert ->> 'fassung_id')::uuid from t where name = 'g1') and u.status = 'offen' and u.name = 'Petra Probe'), 1,
  'Die Kundin steht als Unterzeichnerin bereit (das Gebäude kommt von der Offerte)');
select ok((select (r ->> 'doppelt')::boolean and r ->> 'fassung_id' = (select wert ->> 'fassung_id' from t where name = 'g1')
             from public.portal_vertrag_freigeben((select wert ->> 'token' from t where name = 'an'),
               (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v1'), repeat('b', 64), 2000) r),
  'Dasselbe nochmals gibt dieselbe Fassung');
select ok((select r @> '{"ok": true, "fertig": true}' and r ->> 'fassung_id' = (select wert ->> 'fassung_id' from t where name = 'g1')
             from public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
               '00000000-0000-0000-0000-000000009301', (select (wert ->> 'id')::uuid from t where name = 'f1'),
               array[(select wert #>> '{}' from t where name = 'k10'), (select wert #>> '{}' from t where name = 'kn')]) r),
  'Doppelklick: kein zweiter Vertrag, es geht direkt zur Unterschrift');

-- Doch anders gewählt, bevor unterschrieben ist: derselbe Vertrag, neue Fassung.
insert into t values ('v2', public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009302', (select (wert ->> 'id')::uuid from t where name = 'f1'),
  array[(select wert #>> '{}' from t where name = 'k7')]));
select ok((select a.wert ->> 'werkvertrag_id' = b.wert ->> 'werkvertrag_id' and (b.wert ->> 'summe_inkl_rappen')::bigint = intern.portal_inkl(3000000) + intern.portal_inkl(520000)
             and (select count(*) from public.werkvertraege where offerte_id = '00000000-0000-0000-0000-0000000093e1') = 1
             from t a, t b where a.name = 'v1' and b.name = 'v2'),
  'Andere Auswahl: derselbe Vertrag mit neuem Preis, kein zweiter');
select ok((select zurueckgezogen_am is not null and zurueckgezogen_grund = 'Auswahl im Kundenportal geändert'
             from public.dokument_fassungen where id = (select (wert ->> 'fassung_id')::uuid from t where name = 'g1')),
  'Die erste Fassung ist mit Grund zurückgezogen');
reset role;
select set_config('request.jwt.claims', '', true);
insert into storage.objects (bucket_id, name) select 'portal', wert ->> 'pfad' from t where name = 'v2';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('g2', public.portal_vertrag_freigeben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2'), repeat('c', 64), 2100));
select ok((select v -> 'wahl' -> 0 -> 'vertrag' @> '{"moeglich": true, "stand": "offen"}'
             and v -> 'wahl' -> 0 -> 'vertrag' ->> 'fassung_id' = (select wert ->> 'fassung_id' from t where name = 'g2')
             and v -> 'wahl' -> 0 -> 'vertrag' -> 'auswahl' = jsonb_build_array((select wert from t where name = 'k7'))
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Die Kundensicht kennt die bereitliegende Fassung und die Auswahl dazu');
select throws_ok($$ select public.portal_vertrag_unterschrieben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'fassung_id')::uuid from t where name = 'g2')) $$,
  'P0002', 'portal.beleg_fehlt', 'Vor der Unterschrift gibt es keinen unterschriebenen Vertrag');

-- ---------- Unterschrift: Offerte angenommen, Auftrag angelegt ----------
insert into t values ('c1', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'fassung_id')::uuid from t where name = 'g2'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
insert into t values ('u1', public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'fassung_id')::uuid from t where name = 'g2'), (select wert ->> 'code' from t where name = 'c1')));
select ok((select wert @> '{"ok": true, "stand": "unterzeichnet"}' from t where name = 'u1'), 'Mit dem Code ist der Werkvertrag unterschrieben');
select ok((select w.status = 'unterschrieben' and w.projekt_id is not null and w.unterschrift ->> 'weg' = 'portal'
             from public.werkvertraege w where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2')),
  'Der Vertrag ist abgeschlossen und hängt am neuen Auftrag');
select ok((select status = 'angenommen' and entscheid_von = 'Kundenportal' from public.offerten where id = '00000000-0000-0000-0000-0000000093e1'),
  'Die Offerte ist angenommen, entschieden im Kundenportal');
select ok((select p.status = 'auftrag' and p.vertragswert_rappen = w.betrag_rappen and p.zahlungskonditionen = '70_30' and p.mandant = 'halora'
             and (select count(*) = 2 and sum(z.betrag_rappen) = w.betrag_rappen from public.zahlungsplan z where z.projekt_id = p.id and z.geloescht_am is null)
             from public.werkvertraege w join public.projekte p on p.id = w.projekt_id
            where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2')),
  'Der Auftrag trägt Vertragswert und Zahlungsplan nach der gewählten Bedingung');

-- ---------- Anzahlung: Aufgabe mit Entwurf für die Buchhaltung (Chris, 1.1.2027) ----------
-- Das macht die Automation «Offerte angenommen: Auftrag vorbereiten» für jeden neuen Auftrag, auch für diesen.
reset role;
update public.automationen set aktiv = true, aktiv_seit = now() - interval '1 minute'
 where vorlage = 'auftrag' and geloescht_am is null;
select is((select count(*)::int from intern.automation_signale s join public.werkvertraege w on w.projekt_id = s.bezug_id
            where s.ereignis = 'auftrag.erstellt' and w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2')), 1,
  'Der Auftrag aus dem Portal meldet sich bei den Automationen wie jeder andere');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select public.automationen_abarbeiten(200);
-- SharePoint und AbaNinja sind im Test nicht eingerichtet: Der Server überspringt sie, der Lauf geht weiter.
select public.automation_server_ergebnis(l.id, l.schritt, 'uebersprungen', 'nicht_eingerichtet')
  from public.automation_laeufe l join public.werkvertraege w on w.projekt_id = l.bezug_id
 where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2') and l.stand = 'server';
select public.automationen_abarbeiten(200);
select public.automation_server_ergebnis(l.id, l.schritt, 'uebersprungen', 'nicht_eingerichtet')
  from public.automation_laeufe l join public.werkvertraege w on w.projekt_id = l.bezug_id
 where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2') and l.stand = 'server';
select public.automationen_abarbeiten(200);
reset role;
-- Der Motor arbeitet im Namen einer Person; im Test (eine einzige Transaktion) wieder zurückstellen.
select set_config('request.jwt.claim.sub', '', true);
select ok((select count(*) = 1 and bool_and(r.status = 'entwurf' and r.art = 'anzahlung' and r.mandant = 'halora' and r.nummer is null)
             from public.rechnungen r join public.zahlungsplan z on z.id = r.zahlungsplan_id
             join public.werkvertraege w on w.projekt_id = z.projekt_id
            where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2') and r.geloescht_am is null),
  'Der Entwurf der Anzahlungsrechnung liegt im Mandat Halora bereit; gestellt ist nichts');
select is((select count(*)::int from public.aufgaben a join public.werkvertraege w on w.projekt_id = a.bezug_id
            where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2') and a.bezug_tabelle = 'projekte'
              and a.person_id = '00000000-0000-0000-0000-0000000093b4' and a.erledigt_am is null and a.mandant = 'halora'
              and a.titel like 'Anzahlungsrechnung prüfen und stellen:%'), 1,
  'Die Buchhaltung mit dem Mandat Halora hat die Aufgabe «Anzahlungsrechnung prüfen und stellen»');
select is((select count(*)::int from public.aufgaben a join public.werkvertraege w on w.projekt_id = a.bezug_id
            where w.id = (select (wert ->> 'werkvertrag_id')::uuid from t where name = 'v2')
              and a.person_id = '00000000-0000-0000-0000-0000000093b5'), 0,
  'Wer Halora nicht sieht, bekommt keine unsichtbare Aufgabe');
select ok((select a.person_id = '00000000-0000-0000-0000-0000000093b3' and a.bezug_tabelle = 'projekte' and a.mandant = 'halora'
             and a.text like '%mit Batteriespeicher 7 kWh%' and a.text like '%Der Auftrag ist angelegt%'
             from public.aufgaben a where a.titel like 'Werkvertrag T93-O1 im Kundenportal unterschrieben:%'),
  'Die betreuende Person bekommt eine Aufgabe mit Auswahl und Preis');
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000093b2'
            and titel_de = 'Werkvertrag im Portal unterzeichnet'), 1, 'Wer für Halora unterschreibt, erfährt den Abschluss');
select throws_ok($$ select public.portal_vertrag_vorbereiten((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009303', (select (wert ->> 'id')::uuid from t where name = 'f1'), '{}') $$,
  'P0001', 'portal.vertrag_besteht', 'Nach der Unterschrift lässt sich nichts mehr neu wählen');
select ok((select v -> 'wahl' -> 0 -> 'vertrag' @> '{"moeglich": false, "stand": "unterzeichnet"}'
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Die Kundensicht zeigt den unterschriebenen Vertrag');

-- ---------- Der unterschriebene Werkvertrag als PDF ----------
insert into t values ('p1', public.portal_vertrag_unterschrieben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'fassung_id')::uuid from t where name = 'g2')));
select ok((select wert @> '{"ok": true, "vorhanden": false, "nummer": "T93-O1"}'
             and wert ->> 'pfad_fertig' = 'halora/unterschrieben/' || (select wert ->> 'fassung_id' from t where name = 'g2') || '.pdf'
             and wert ->> 'pfad_fassung' = (select wert ->> 'pfad' from t where name = 'v2')
             and wert -> 'unterschriften' -> 0 ->> 'name' = 'Petra Probe'
             and wert -> 'unterschriften' -> 0 -> 'zeichnung' = (select wert from t where name = 'zeichnung')
             from t where name = 'p1'),
  'Fürs PDF: die gelesene Fassung, die Unterschrift der Kundin mit ihren Strichen und wohin das fertige PDF kommt');
select ok((select wert -> 'halora' @> '{"name": "Zeno Zeichner", "pfad_bild": "00000000-0000-0000-0000-0000000093b2/unterschrift.png"}'
             from t where name = 'p1'), 'dazu die hinterlegte Unterschrift der Person, die für Halora zeichnet');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a2", "role": "authenticated"}', true);
select ok((select not (public.unterschrift_portal_setzen(false) ->> 'erlaubt')::boolean), 'Die Person kann ihr Einverständnis jederzeit zurückziehen');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select r -> 'halora' ->> 'name' = 'Zeno Zeichner' and r -> 'halora' -> 'pfad_bild' = 'null'::jsonb
             from public.portal_vertrag_unterschrieben((select wert ->> 'token' from t where name = 'an'),
               (select (wert ->> 'fassung_id')::uuid from t where name = 'g2')) r),
  'Danach kommt ihre Unterschrift in kein neues PDF mehr, nur noch der Name');

-- ---------- Neue Offerte mit anderem Preis: nichts gilt von selbst weiter ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a1", "role": "authenticated"}', true);
update public.offerten set betrag_rappen = 3100000 where id = '00000000-0000-0000-0000-0000000093e1';
select lives_ok($$ select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000093e1', 'halora/v2.pdf', repeat('d', 64), 1000) $$,
  'Eine neue Fassung der Offerte lässt sich freigeben');
select ok((select portal_wahl -> 'vertrag' @> '{"aktiv": false, "kondition": "70_30"}' and not portal_wahl ? 'fassung_id'
             from public.offerten where id = '00000000-0000-0000-0000-0000000093e1'),
  'Mit anderem Preis sind Auswahl und «Werkvertrag gleich unterschreiben» aus, die Angaben bleiben als Vorschlag');

select * from finish();
rollback;
