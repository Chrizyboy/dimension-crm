-- Halora-Korrekturen (Probelauf 29.12.2026): Firmenname je Mandat in Automations-Texten, Empfehlungs-Gutschrift
-- auch wenn das Projekt gleich mit Unterschrift entsteht, Aufgabe «Erstkontakt» schliesst sich mit dem Kontakt,
-- keine SMS ans Festnetz, Firma je Mandat auf Werkvertrag und Rechnung.
-- Ausführen: npm run db:test
begin;
select plan(22);

-- 1. Firmenname je Mandat
select is(intern.marke_im_text(E'Freundliche Grüsse\n{Absender}\nDimension Solaire', 'halora'),
  E'Freundliche Grüsse\n{Absender}\nHalora Energie AG', 'Halora: Gruss mit der eigenen Firma');
select is(intern.marke_im_text('Fragen an info@dimension-solaire.ch, mehr auf www.dimension-solaire.ch.', 'halora'),
  'Fragen an info@halora.ch, mehr auf www.halora.ch.', 'Mail-Adresse und Website getauscht');
select is(intern.marke_im_text('https://www.dimension-solaire.ch/de/termin/', 'halora'),
  'https://www.dimension-solaire.ch/de/termin/', 'Unterseiten bleiben (die gibt es auf der anderen Website nicht)');
select is(intern.marke_im_text('Dimension Solaire', 'dimension'), 'Dimension Solaire', 'Dimension Solaire bleibt unverändert');
select is(intern.marke_im_text('Dimension Solaire', null), 'Dimension Solaire', 'ohne Mandat unverändert');

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000099c1', 'Hanna', 'Halorakundin', 'hanna@beispiel.test', 'halora'),
  ('00000000-0000-0000-0000-0000000099c2', 'Dario', 'Dimensionkunde', 'dario@beispiel.test', 'dimension'),
  ('00000000-0000-0000-0000-0000000099c3', 'Emil', 'Empfehler', 'emil@beispiel.test', 'halora');
insert into public.verkaufschancen (id, kontakt_id, mandant) values
  ('00000000-0000-0000-0000-0000000099f1', '00000000-0000-0000-0000-0000000099c1', 'halora'),
  ('00000000-0000-0000-0000-0000000099f2', '00000000-0000-0000-0000-0000000099c2', 'dimension');
select is(intern.automation_text('Guten Tag {Name}, Ihr Team von Dimension Solaire',
    jsonb_build_object('tabelle', 'verkaufschancen', 'id', '00000000-0000-0000-0000-0000000099f1',
                       'platzhalter', jsonb_build_object('Name', 'Hanna Halorakundin'))),
  'Guten Tag Hanna Halorakundin, Ihr Team von Halora Energie AG', 'Automation für einen Halora-Lead nennt Halora');
select is(intern.automation_text('Ihr Team von Dimension Solaire',
    jsonb_build_object('tabelle', 'verkaufschancen', 'id', '00000000-0000-0000-0000-0000000099f2', 'platzhalter', '{}'::jsonb)),
  'Ihr Team von Dimension Solaire', 'Automation für einen Dimension-Lead bleibt');
select is(intern.automation_text('{Name} schreibt über Dimension Solaire',
    jsonb_build_object('tabelle', 'verkaufschancen', 'id', '00000000-0000-0000-0000-0000000099f1',
                       'platzhalter', jsonb_build_object('Name', 'Dimension Solaire'))),
  'Dimension Solaire schreibt über Halora Energie AG', 'nur die Vorlage wird getauscht, nie der eingesetzte Wert');

-- 2. Empfehlung: Projekt entsteht gleich mit Unterschrift (wie «Auftrag erstellen»)
insert into public.verkaufschancen (id, kontakt_id, empfohlen_von, mandant) values
  ('00000000-0000-0000-0000-0000000099f3', '00000000-0000-0000-0000-0000000099c1', '00000000-0000-0000-0000-0000000099c3', 'halora'),
  ('00000000-0000-0000-0000-0000000099f4', '00000000-0000-0000-0000-0000000099c1', '00000000-0000-0000-0000-0000000099c3', 'halora');
select is((select status from public.empfehlungen where verkaufschance_id = '00000000-0000-0000-0000-0000000099f3'), 'lead',
  'Empfehlung erfasst');
insert into public.projekte (id, nummer, kontakt_id, verkaufschance_id, titel, unterzeichnet_am) values
  ('00000000-0000-0000-0000-0000000099e1', 'P9991', '00000000-0000-0000-0000-0000000099c1',
   '00000000-0000-0000-0000-0000000099f3', 'PV Hanna', current_date);
select is((select status || ':' || gutschrift_rappen from public.empfehlungen where verkaufschance_id = '00000000-0000-0000-0000-0000000099f3'),
  'auftrag:20000', 'Projekt mit Unterschrift angelegt: Gutschrift vorgemerkt');
insert into public.projekte (id, nummer, kontakt_id, verkaufschance_id, titel, unterzeichnet_am, alt_id) values
  ('00000000-0000-0000-0000-0000000099e2', 'P9992', '00000000-0000-0000-0000-0000000099c1',
   '00000000-0000-0000-0000-0000000099f4', 'PV Hanna alt', current_date - 400, 'test:alt');
select is((select status from public.empfehlungen where verkaufschance_id = '00000000-0000-0000-0000-0000000099f4'), 'lead',
  'Übernommenes Projekt löst nichts aus');

-- 3. Erstkontakt: Aufgabe aus «Neuer Lead» schliesst sich, andere Aufgaben bleiben
insert into public.automation_laeufe (id, automation_id, signal_id, ereignis, tabelle, bezug_id, titel)
select '00000000-0000-0000-0000-0000000099a1', a.id, -9901, 'lead_neu', 'verkaufschancen', '00000000-0000-0000-0000-0000000099f1', 'Test'
  from public.automationen a where a.vorlage = 'lead_neu';
insert into public.aufgaben (id, titel, bezug_tabelle, bezug_id, lauf_id) values
  ('00000000-0000-0000-0000-0000000099b1', 'Erstkontakt innert 24 h: Hanna Halorakundin', 'verkaufschancen',
   '00000000-0000-0000-0000-0000000099f1', '00000000-0000-0000-0000-0000000099a1'),
  ('00000000-0000-0000-0000-0000000099b2', 'Dachfotos anfordern', 'verkaufschancen',
   '00000000-0000-0000-0000-0000000099f1', null);
insert into public.aktivitaeten (art, richtung, zeitpunkt, text, kontakt_id, verkaufschance_id) values
  ('anruf', 'aus', now(), 'Erreicht, Termin folgt', '00000000-0000-0000-0000-0000000099c1', '00000000-0000-0000-0000-0000000099f1');
select ok((select erledigt_am is not null and erledigt_notiz = 'Erstkontakt erfasst' from public.aufgaben
            where id = '00000000-0000-0000-0000-0000000099b1'), 'Aufgabe «Erstkontakt» ist mit dem Anruf erledigt');
select ok((select erledigt_am is null from public.aufgaben where id = '00000000-0000-0000-0000-0000000099b2'),
  'andere Aufgaben zum Lead bleiben offen');

-- 4. Keine SMS ans Festnetz
select ok(intern.nur_festnetz('056 555 01 01') and intern.nur_festnetz('+41 44 555 01 01'), 'Schweizer Festnetz erkannt');
select ok(not intern.nur_festnetz('079 555 01 01') and not intern.nur_festnetz('+49 170 5550101') and not intern.nur_festnetz(''),
  'Handy, Ausland und leer bleiben wie bisher');

-- 5. Firma je Mandat
select is(intern.firma_im_mandat((select id from public.firmen where kuerzel = 'gmbh'), 'halora'),
  (select id from public.firmen where kuerzel = 'halora'), 'Halora: Firma des Mandats statt jener des Standorts');
select is(intern.firma_im_mandat((select id from public.firmen where kuerzel = 'sarl'), 'dimension'),
  (select id from public.firmen where kuerzel = 'sarl'), 'Dimension Solaire: Firma des Standorts bleibt');

-- Eine vor dem Umzug gestellte Rechnung (Firma GmbH) liegt im Mandat Halora.
insert into public.rechnungen (id, art, status, kontakt_id, firma_id, titel, positionen, inkl_mwst, mandant) values
  ('00000000-0000-0000-0000-0000000099d1', 'teilzahlung', 'gestellt', '00000000-0000-0000-0000-0000000099c1',
   (select id from public.firmen where kuerzel = 'gmbh'), 'Vor dem Umzug', '[]', true, 'halora');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000009901', 'hk-anna@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-000000009911', 'hk_anna', 'Anna Halora', '00000000-0000-0000-0000-000000009901', 'admin',
   '{admin,finanzen}', '{dimension,halora}', 'halora');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000009901", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009901', true);
select is((select string_agg(kuerzel, ',') from public.firmen), 'halora', 'Halora sieht weiterhin nur die eigene Firma');
select is((select firma from public.rechnungen_liste where id = '00000000-0000-0000-0000-0000000099d1'), 'gmbh',
  'alte Rechnung erscheint in der Liste, mit ihrer Firma');
select is(public.firma_fuer_beleg((select firma_id from public.rechnungen where id = '00000000-0000-0000-0000-0000000099d1')) ->> 'name',
  'Dimension Solaire GmbH', 'Firmenangaben für den Beleg lesbar');
select is(public.firma_fuer_beleg((select firma_id from public.standorte where kuerzel = 'bulle')), null,
  'Firma ohne Beleg im Mandat bleibt unsichtbar');
select is(intern.firma_fuer(null, 'de'), (select id from public.firmen where kuerzel = 'halora'),
  'neue Rechnung ohne Projekt: Firma des aktiven Mandats');
reset role;

select * from finish();
rollback;
