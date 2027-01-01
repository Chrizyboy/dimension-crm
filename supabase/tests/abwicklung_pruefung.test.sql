-- Prüft die Korrekturen nach der unabhängigen Prüfung der Abwicklung (1.1.2027): Bautermin in der Vergangenheit nur
-- mit Bestätigung, IBN nicht ohne Prüfpunkte, Zahlungen von Hand nur positiv und nicht in der Zukunft, Entfernen
-- und Storno im Verlauf, keine negative Rechnung, nichts aus einem stornierten Vertrag, Art des Entwurfs nach der
-- Reihenfolge im Zahlungsplan, Aufgabe «Anzahlungsrechnung prüfen» erledigt sich, «versendet» auch als Anhang,
-- Service-Einsatz nicht vor dem Eingang, Anzahlungsrechnung zum Werkvertrag nur mit IBAN,
-- Beträge mit Apostroph im Verlauf.
-- Ausführen: npm run db:test
begin;
select plan(40);
set local timezone = 'Europe/Zurich';

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ab0a1', 'ab-gl@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000ab0b1', 'ab_gl', 'Gabi Prüfung', '00000000-0000-0000-0000-0000000ab0a1', 'admin',
   '{finanzen,preise}');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab0a1", "role": "authenticated"}', true);

insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email) values
  ('00000000-0000-0000-0000-0000000ab0c1', 'person', 'privat', 'Vera', 'Vorsicht', 'de', 'vera@beispiel.test');
insert into public.objekte (id, kontakt_id, strasse, plz, ort) values
  ('00000000-0000-0000-0000-0000000ab0d1', '00000000-0000-0000-0000-0000000ab0c1', 'Prüfweg 1', '5630', 'Muri AG');
insert into public.projekte (id, nummer, kontakt_id, objekt_id, status, bau_status, standort_id, vertragswert_rappen) values
  ('00000000-0000-0000-0000-0000000ab0e1', 'AB-1', '00000000-0000-0000-0000-0000000ab0c1', '00000000-0000-0000-0000-0000000ab0d1',
   'auftrag', null, (select id from public.standorte where kuerzel = 'muri'), 3000000),
  ('00000000-0000-0000-0000-0000000ab0e2', 'AB-2', '00000000-0000-0000-0000-0000000ab0c1', '00000000-0000-0000-0000-0000000ab0d1',
   'im_bau', 'ibn', (select id from public.standorte where kuerzel = 'muri'), 3000000),
  ('00000000-0000-0000-0000-0000000ab0e3', 'AB-3', '00000000-0000-0000-0000-0000000ab0c1', '00000000-0000-0000-0000-0000000ab0d1',
   'auftrag', null, (select id from public.standorte where kuerzel = 'muri'), 3000000);
insert into public.zahlungsplan (id, projekt_id, bezeichnung, betrag_rappen, faellig_am, reihenfolge) values
  ('00000000-0000-0000-0000-0000000ab0f1', '00000000-0000-0000-0000-0000000ab0e1', '40 % bei Unterzeichnung', 1200000, current_date, 1),
  ('00000000-0000-0000-0000-0000000ab0f2', '00000000-0000-0000-0000-0000000ab0e1', '30 % Material', 900000, null, 2),
  ('00000000-0000-0000-0000-0000000ab0f3', '00000000-0000-0000-0000-0000000ab0e1', '30 % nach Inbetriebnahme', 900000, null, 3),
  ('00000000-0000-0000-0000-0000000ab0f4', '00000000-0000-0000-0000-0000000ab0e3', '100 %', 3000000, current_date, 1);
create temp table t_r (name text primary key, id uuid) on commit drop;

-- 1. Bautermin in der Vergangenheit ---------------------------------------------------------------------------
select throws_ok($$ select public.projekt_bau_planen('00000000-0000-0000-0000-0000000ab0e3',
  jsonb_build_object('von', current_date - 20, 'bis', current_date - 18)) $$,
  'P0001', 'projekt.termin_vergangen', 'Termin in der Vergangenheit ohne Bestätigung wird abgewiesen');
select is((select status from public.projekte where id = '00000000-0000-0000-0000-0000000ab0e3'), 'auftrag',
  'Projekt bleibt Auftrag, nichts abgeschlossen');
select is(public.projekt_bau_planen('00000000-0000-0000-0000-0000000ab0e3',
  jsonb_build_object('von', current_date - 20, 'bis', current_date - 18, 'gebaut', true)), 'gebaut',
  'mit ausdrücklicher Bestätigung: Altprojekt als gebaut');
select lives_ok($$ select public.projekt_bau_rueckgaengig('00000000-0000-0000-0000-0000000ab0e3') $$, 'Rückgängig geht weiter');
-- Rückgängig nur, solange seither nichts weiterging (hier: Einsatz «nach» dem Einplanen geändert).
select public.projekt_bau_planen('00000000-0000-0000-0000-0000000ab0e3',
  jsonb_build_object('von', current_date + 30, 'bis', current_date + 32));
update public.projekte set bau_vorher = jsonb_set(bau_vorher, '{am}', to_jsonb(now() - interval '1 hour'))
 where id = '00000000-0000-0000-0000-0000000ab0e3';
select throws_ok($$ select public.projekt_bau_rueckgaengig('00000000-0000-0000-0000-0000000ab0e3') $$,
  'P0001', 'projekt.rueckgaengig_spaeter', 'nach späteren Änderungen kein stilles Zurücksetzen');
select ok(exists (select 1 from public.aktivitaeten where projekt_id = '00000000-0000-0000-0000-0000000ab0e3'
                   and text like 'Bau-Schritt vom % rückgängig gemacht'), 'Rückgängig steht im Verlauf');

-- 2. IBN-Protokoll ------------------------------------------------------------------------------------------
insert into public.rapporte (id, art, projekt_id, datum, arbeiten) values
  ('00000000-0000-0000-0000-0000000ab011', 'ibn', '00000000-0000-0000-0000-0000000ab0e2', current_date, 'Anlage in Betrieb genommen');
select throws_ok($$ select public.rapport_abschliessen('00000000-0000-0000-0000-0000000ab011', '{"ohne_unterschrift": "Kunde nicht da"}') $$,
  'P0001', 'baustelle.pruefpunkte_fehlen', 'IBN ohne Prüfpunkte lässt sich nicht abschliessen');
select is((select status || '/' || bau_status from public.projekte where id = '00000000-0000-0000-0000-0000000ab0e2'), 'im_bau/ibn',
  'Projekt bleibt offen');
-- Ein Häkchen darf Sicherheit und Messungen nicht ersetzen (Prüfung 1.1.2027, Runde 3), «−5» ist kein Messwert.
update public.rapporte set pruefpunkte = '{"sichtpruefung": true, "batterie": false}' where id = '00000000-0000-0000-0000-0000000ab011';
select throws_ok($$ select public.rapport_abschliessen('00000000-0000-0000-0000-0000000ab011', '{"ohne_unterschrift": "Kunde nicht da"}') $$,
  'P0001', 'baustelle.pruefpunkte_fehlen', 'bei PV fehlen Erdung, Isolation, Messungen: kein Abschluss');
update public.rapporte set pruefpunkte = '{"sichtpruefung": true, "leerlaufspannung": "420 / 418", "kurzschlussstrom": "11.2", "isolation": "200", "erdung": true, "wechselrichter": true, "instruktion": true}'::jsonb || '{"leerlaufspannung": "-5"}' where id = '00000000-0000-0000-0000-0000000ab011';
select throws_ok($$ select public.rapport_abschliessen('00000000-0000-0000-0000-0000000ab011', '{"ohne_unterschrift": "Kunde nicht da"}') $$,
  'P0001', 'baustelle.messwert_ungueltig', '«−5» als Leerlaufspannung wird abgewiesen');
-- Wärmepumpe: nur die Instruktion ist Pflicht, PV-Messungen passen nicht.
update public.projekte set ablauf_vorlage_id = (select id from public.ablauf_vorlagen where schluessel = 'waermepumpe')
 where id = '00000000-0000-0000-0000-0000000ab0e2';
update public.rapporte set pruefpunkte = '{"instruktion": true, "batterie": false}' where id = '00000000-0000-0000-0000-0000000ab011';
-- Vor «Montage fertig» keine Inbetriebnahme.
update public.projekte set bau_status = 'terminiert' where id = '00000000-0000-0000-0000-0000000ab0e2';
select throws_ok($$ select public.rapport_abschliessen('00000000-0000-0000-0000-0000000ab011', '{"ohne_unterschrift": "Kunde nicht da"}') $$,
  'P0001', 'baustelle.montage_offen', 'IBN vor dem Ende der Montage wird abgewiesen');
update public.projekte set bau_status = 'ibn' where id = '00000000-0000-0000-0000-0000000ab0e2';
select lives_ok($$ select public.rapport_abschliessen('00000000-0000-0000-0000-0000000ab011', '{"ohne_unterschrift": "Kunde nicht da"}') $$,
  'Wärmepumpe mit Instruktion: Abschluss geht, offene PV-Punkte passen nicht');
select is((select bau_status from public.projekte where id = '00000000-0000-0000-0000-0000000ab0e2'), 'fertig', 'IBN setzt das Projekt fertig');

-- 3. Rechnungsentwürfe: Art nach Reihenfolge, nicht nach Erstellung ---------------------------------------------
insert into t_r select 'schluss', public.rechnung_entwurf('{"zahlungsplan_id": "00000000-0000-0000-0000-0000000ab0f3"}');
insert into t_r select 'teil', public.rechnung_entwurf('{"zahlungsplan_id": "00000000-0000-0000-0000-0000000ab0f2"}');
insert into t_r select 'anz', public.rechnung_entwurf('{"zahlungsplan_id": "00000000-0000-0000-0000-0000000ab0f1"}');
select is((select string_agg(r.art, ',' order by t.name) from t_r t join public.rechnungen r on r.id = t.id),
  'anzahlung,schluss,teilzahlung', 'letzte Tranche = Schluss, mittlere = Teil, erste = Anzahlung, auch in anderer Reihenfolge erstellt');

-- 4. Stellen ----------------------------------------------------------------------------------------------------
insert into public.aufgaben (titel, faellig_am, bezug_tabelle, bezug_id)
  values ('Anzahlungsrechnung prüfen und stellen: AB-1', current_date, 'projekte', '00000000-0000-0000-0000-0000000ab0e1');
select public.rechnung_stellen((select id from t_r where name = 'anz'));
select ok((select erledigt_am is not null from public.aufgaben where bezug_id = '00000000-0000-0000-0000-0000000ab0e1'
            and titel like 'Anzahlungsrechnung prüfen%'), 'Aufgabe «Anzahlungsrechnung prüfen und stellen» erledigt sich beim Stellen');
select is((select faellig_am from public.zahlungsplan where id = '00000000-0000-0000-0000-0000000ab0f1'),
  (select faellig_am from public.rechnungen where id = (select id from t_r where name = 'anz')),
  'Rate übernimmt die Zahlungsfrist der gestellten Rechnung');
select is(public.tranche_meilenstein('00000000-0000-0000-0000-0000000ab0f3') ->> 'erreicht', 'false',
  'Meilenstein «nach Inbetriebnahme» ist für die App lesbar und noch offen');
select ok('2027-01-01'::date in (select public.projekt_feiertage('00000000-0000-0000-0000-0000000ab0e1', '2027-01-01', '2027-01-31')),
  'Neujahr ist am Standort Muri kein Werktag');
-- Als Anhang einer gesendeten Mail (z. B. mit dem Werkvertrag) gilt die Rechnung als versendet, auch wenn danach
-- eine neuere Fassung des PDFs abgelegt wurde.
insert into public.dokumente (id, name, speicher, bezug_tabelle, bezug_id) values
  ('00000000-0000-0000-0000-0000000ab051', 'R-alt.pdf', 'intern', 'rechnungen', (select id from t_r where name = 'anz')),
  ('00000000-0000-0000-0000-0000000ab052', 'R-neu.pdf', 'intern', 'rechnungen', (select id from t_r where name = 'anz'));
insert into public.ausgangskorb (art, an, status, anhaenge) values
  ('mail', 'kunde@example.test', 'gesendet', '[{"dokument_id": "00000000-0000-0000-0000-0000000ab051", "name": "R-alt.pdf"}]');
update public.rechnungen set dokument_id = '00000000-0000-0000-0000-0000000ab052' where id = (select id from t_r where name = 'anz');
select ok(intern.rechnung_versendet((select id from t_r where name = 'anz')), 'als Anhang einer gesendeten Mail versendet');
insert into t_r select 'neg', public.rechnung_entwurf(jsonb_build_object('kontakt_id', '00000000-0000-0000-0000-0000000ab0c1'));
update public.rechnungen set positionen = '[{"text": "Gutschrift", "menge": -3, "einheit": "Stk", "preis_rappen": 10000}]'
 where id = (select id from t_r where name = 'neg');
select throws_ok(format('select public.rechnung_stellen(%L)', (select id from t_r where name = 'neg')),
  'P0001', 'finanzen.rechnung_negativ', 'negative Rechnung lässt sich nicht stellen');

-- 5. Zahlungen von Hand -----------------------------------------------------------------------------------------
select throws_ok(format('insert into public.rechnung_zahlungen (rechnung_id, betrag_rappen) values (%L, -10000)', (select id from t_r where name = 'anz')),
  'P0001', 'finanzen.zahlung_negativ', 'negative Zahlung wird abgewiesen');
select throws_ok(format('insert into public.rechnung_zahlungen (rechnung_id, betrag_rappen, datum) values (%L, 10000, current_date + 30)', (select id from t_r where name = 'anz')),
  'P0001', 'finanzen.zahlung_zukunft', 'Zahlung in der Zukunft wird abgewiesen');
select throws_ok(format('insert into public.rechnung_zahlungen (rechnung_id, betrag_rappen, datum) values (%L, 10000, date ''2020-01-01'')', (select id from t_r where name = 'anz')),
  'P0001', 'finanzen.zahlung_zu_alt', 'Zahlung Jahre vor der Rechnung wird abgewiesen');
insert into public.rechnung_zahlungen (id, rechnung_id, betrag_rappen, datum)
  values ('00000000-0000-0000-0000-0000000ab021', (select id from t_r where name = 'anz'), 100000, current_date);
select is((select status from public.rechnungen where id = (select id from t_r where name = 'anz')), 'teilbezahlt', 'gültige Zahlung verbucht');
select lives_ok($$ select public.papierkorb_legen('rechnung_zahlungen', '00000000-0000-0000-0000-0000000ab021') $$,
  'Zahlung von Hand lässt sich über den Papierkorb entfernen');
select is((select text from public.rechnung_ereignisse where rechnung_id = (select id from t_r where name = 'anz') order by erstellt_am desc limit 1),
  'Zahlung CHF 1''000.00 vom ' || to_char(current_date, 'DD.MM.YYYY') || ' entfernt', 'Entfernen steht im Verlauf (mit Betrag und Datum)');
select is((select person_id from public.rechnung_ereignisse where rechnung_id = (select id from t_r where name = 'anz') order by erstellt_am desc limit 1),
  '00000000-0000-0000-0000-0000000ab0b1'::uuid, 'und wer entfernt hat');
select is((select status from public.rechnungen where id = (select id from t_r where name = 'anz')), 'gestellt', 'Stand wieder gestellt');
insert into public.rechnung_zahlungen (id, rechnung_id, betrag_rappen, datum, quelle)
  values ('00000000-0000-0000-0000-0000000ab022', (select id from t_r where name = 'anz'), 5000, current_date, 'abaninja');
select throws_ok($$ select public.papierkorb_legen('rechnung_zahlungen', '00000000-0000-0000-0000-0000000ab022') $$,
  'P0001', 'papierkorb.gebucht', 'Zahlung aus AbaNinja bleibt gebucht');
update public.rechnung_zahlungen set geloescht_am = now() where id = '00000000-0000-0000-0000-0000000ab022'; -- nur für den Storno-Test

-- 6. Storno im Verlauf, nichts aus einem stornierten Vertrag ---------------------------------------------------
select public.rechnung_stornieren((select id from t_r where name = 'anz'), 'Falscher Betrag');
select ok(exists (select 1 from public.rechnung_ereignisse where rechnung_id = (select id from t_r where name = 'anz')
                   and text = 'Storniert: Falscher Betrag' and person_id = '00000000-0000-0000-0000-0000000ab0b1'),
  'Storno steht mit Grund und Person im Verlauf');
insert into public.werkvertraege (id, nummer, kontakt_id, projekt_id, status) values
  ('00000000-0000-0000-0000-0000000ab031', 'AB-1', '00000000-0000-0000-0000-0000000ab0c1', '00000000-0000-0000-0000-0000000ab0e1', 'storniert');
select throws_ok(format('select public.rechnung_stellen(%L)', (select id from t_r where name = 'teil')),
  'P0001', 'finanzen.vertrag_storniert', 'aus einem stornierten Werkvertrag wird nichts gestellt');

-- 7. Anzahlungsrechnung zum Werkvertrag nur mit IBAN -----------------------------------------------------------
insert into public.werkvertraege (id, nummer, kontakt_id, projekt_id, status, sprache) values
  ('00000000-0000-0000-0000-0000000ab032', 'AB-3', '00000000-0000-0000-0000-0000000ab0c1', '00000000-0000-0000-0000-0000000ab0e3', 'erstellt', 'de');
update public.firmen set iban = null;
select throws_ok($$ select public.werkvertrag_anzahlungsrechnung('00000000-0000-0000-0000-0000000ab032') $$,
  'P0001', 'werkvertrag.zahlangaben_fehlen', 'ohne IBAN wird keine Anzahlungsrechnung gestellt');
select is((select count(*)::int from public.rechnungen where zahlungsplan_id = '00000000-0000-0000-0000-0000000ab0f4' and geloescht_am is null), 0,
  'und es bleibt kein Entwurf zurück');

-- 8. Service-Einsatz und Beträge als Text ----------------------------------------------------------------------
insert into public.service_faelle (id, kontakt_id, titel, status) values
  ('00000000-0000-0000-0000-0000000ab041', '00000000-0000-0000-0000-0000000ab0c1', 'Wechselrichter meldet Fehler', 'neu');
select throws_ok($$ select public.service_einsatz('00000000-0000-0000-0000-0000000ab041', '2020-01-01 08:00+01', 120,
  '00000000-0000-0000-0000-0000000ab0b1', '{}') $$, 'P0001', 'service.termin_vor_eingang', 'Einsatz vor dem Eingang wird abgewiesen');
insert into public.service_faelle (id, kontakt_id, titel, status, alt_id) values
  ('00000000-0000-0000-0000-0000000ab042', '00000000-0000-0000-0000-0000000ab0c1', 'Altfall aus V233', 'neu', 'v233-test');
select lives_ok($$ select public.service_einsatz('00000000-0000-0000-0000-0000000ab042', '2020-01-01 08:00+01', 120,
  '00000000-0000-0000-0000-0000000ab0b1', '{}') $$, 'übernommener Fall: früherer Einsatz bleibt möglich');

-- Keine Funktion formatiert Beträge mehr mit «G»/«D» (gab «CHF 33,824.00» je nach Spracheinstellung).
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public', 'intern') and p.prosrc ~ '9G9|G99|99G|9D0|0D0'), 0,
  'keine Zahlenformate mit G/D in Funktionen');
select is(intern.spesen_chf(3382400), 'CHF 33''824.00', 'Spesen-Beträge mit Apostroph');

-- Fahrplan-Schritt mit Datum 1900 oder in der Zukunft, Wartungsvertrag ab 1990 (Prüfung 1.1.2027, Runde 4).
select throws_ok(format('select public.projekt_schritt_setzen(%L, %L, %L)', '00000000-0000-0000-0000-0000000ab0e2',
  (select schluessel from public.projekt_fahrplan where projekt_id = '00000000-0000-0000-0000-0000000ab0e2' and not automatisch
    order by schluessel limit 1), '{"stand": "erledigt", "datum": "1900-01-01"}'),
  'P0001', 'projekt.datum_ungueltig', 'Fahrplan nimmt «erledigt am 01.01.1900» nicht an');
select throws_ok(format('select public.projekt_schritt_setzen(%L, %L, %L)', '00000000-0000-0000-0000-0000000ab0e2',
  (select schluessel from public.projekt_fahrplan where projekt_id = '00000000-0000-0000-0000-0000000ab0e2' and not automatisch
    order by schluessel limit 1), jsonb_build_object('stand', 'erledigt', 'datum', current_date + 5)),
  'P0001', 'projekt.datum_ungueltig', 'Fahrplan nimmt kein Datum in der Zukunft an');
select throws_ok($$ insert into public.wartungsvertraege (kontakt_id, start_am, status)
  values ('00000000-0000-0000-0000-0000000ab0c1', date '1990-01-01', 'aktiv') $$,
  'P0001', 'wartung.beginn_ungueltig', 'Wartungsvertrag ab 1990 wird abgewiesen');

select * from finish();
rollback;
