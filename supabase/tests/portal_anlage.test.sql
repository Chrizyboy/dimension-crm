-- Kundenportal: Anlage, Garantie und Service (Pakete 27, 30, 31, 32). Der Kunde sieht, was in der Anlagenakte steht,
-- aber nie Notizen, Verlauf, Zuständige oder Anlagen an fremden Gebäuden.
-- Ausführen: npm run db:test
begin;
select plan(13);

-- Die französische Fassung bleibt im Portal. Halora blendet sie nur aus (einstellungen.sprachen, Chris 01.01.2027):
-- Für diesen Test ist sie eingeschaltet, damit sie geprüft bleibt.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000091c1', 'Anna', 'Anlage', 'anna@portal-anlage.test', 'halora'),
  ('00000000-0000-0000-0000-0000000091c2', 'Nico', 'Nachbar', 'nico@portal-anlage.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000091d1', '00000000-0000-0000-0000-0000000091c1', 'Anlagenweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000091d2', '00000000-0000-0000-0000-0000000091c2', 'Anlagenweg 2', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009191', '00000000-0000-0000-0000-0000000091c1', 'anna@portal-anlage.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (id, zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009181', '00000000-0000-0000-0000-000000009191', '00000000-0000-0000-0000-0000000091d1', 'technik', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

/** Die Sicht, wie sie Anna sieht. */
create function pg_temp.s() returns jsonb language sql as $$
  select intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009191')
$$;

select ok((select s -> 'anlagen' = '[]'::jsonb and s -> 'service' = '[]'::jsonb from pg_temp.s() s),
  'Ohne Anlage: leere Listen');

insert into public.anlagen (id, objekt_id, leistung_kwp, ibn_am, garantie_bis, naechste_kontrolle, komponenten, monitoring, notiz, mandant) values
  ('00000000-0000-0000-0000-0000000091a1', '00000000-0000-0000-0000-0000000091d1', 13.2, current_date - 400, current_date + 1400,
   current_date + 30,
   jsonb_build_array(
     jsonb_build_object('art', 'pv', 'hersteller', 'Muster', 'modell', 'M 440', 'anzahl', 30,
                        'garantie_bis', (current_date + 9000)::text),
     jsonb_build_object('art', 'wechselrichter', 'hersteller', 'Muster', 'modell', 'WR 10', 'seriennummer', 'SN-91-1',
                        'garantie_bis', (current_date - 10)::text),
     jsonb_build_object('art', 'wallbox', 'modell', 'Lader 11', 'garantie_bis', 'bald'),
     jsonb_build_object('hersteller', 'ohne Art')),
   '{"hersteller": "huawei", "link": "https://monitoring.example/anlage", "kennung": "NE=91-geheim"}',
   'Nur intern: Dach war heikel', 'halora'),
  -- Anlage der Nachbarn: Anna hat dort keine Rolle.
  ('00000000-0000-0000-0000-0000000091a2', '00000000-0000-0000-0000-0000000091d2', 8, current_date - 100, null, null, '[]', null, null, 'halora');

select ok((select jsonb_array_length(s -> 'anlagen') = 1
             and s -> 'anlagen' -> 0 @> '{"leistung_kwp": 13.2, "garantie_laeuft": true}'
             and (s -> 'anlagen' -> 0 ->> 'garantie_bis')::date = current_date + 1400
             and (s -> 'anlagen' -> 0 ->> 'naechste_kontrolle')::date = current_date + 30 from pg_temp.s() s),
  'Nur die Anlage am eigenen Gebäude, mit Leistung, Garantie und nächster Kontrolle');
select ok((select jsonb_array_length(k) = 3
             and k -> 0 @> '{"art": "pv", "art_text": "PV-Anlage", "hersteller": "Muster", "modell": "M 440", "anzahl": 30, "garantie_laeuft": true}'
             from (select pg_temp.s() -> 'anlagen' -> 0 -> 'komponenten' as k) x),
  'Komponenten mit Bezeichnung aus der Auswahlliste; ein Eintrag ohne Art fällt weg');
select ok((select k -> 1 @> '{"seriennummer": "SN-91-1", "garantie_laeuft": false}' and not k -> 1 ? 'anzahl'
             from (select pg_temp.s() -> 'anlagen' -> 0 -> 'komponenten' as k) x),
  'Abgelaufene Garantie einer Komponente ist als abgelaufen gekennzeichnet');
select ok((select not k -> 2 ? 'garantie_bis' and not k -> 2 ? 'garantie_laeuft'
             from (select pg_temp.s() -> 'anlagen' -> 0 -> 'komponenten' as k) x),
  'Ohne gültiges Datum steht keine Frist da');
select ok((select s -> 'anlagen' -> 0 -> 'monitoring' = '{"name": "Huawei FusionSolar", "link": "https://monitoring.example/anlage"}'::jsonb
             and not s::text like '%geheim%' and not s::text like '%heikel%' from pg_temp.s() s),
  'Monitoring: Name und Link, nie die Kennung beim Hersteller, nie die Notiz');

update public.anlagen set monitoring = '{"hersteller": "huawei", "link": "javascript:alert(1)"}' where id = '00000000-0000-0000-0000-0000000091a1';
select ok(not pg_temp.s() -> 'anlagen' -> 0 ? 'monitoring', 'Ein Link, der nicht mit https beginnt, geht nicht hinaus');

-- Wartungsvertrag und Service-Fälle.
insert into public.wartungsvertraege (id, kontakt_id, anlage_id, paket, status, start_am, naechste_wartung, preis_rappen, notiz, mandant) values
  ('00000000-0000-0000-0000-0000000091b1', '00000000-0000-0000-0000-0000000091c1', '00000000-0000-0000-0000-0000000091a1', 'comfort', 'aktiv',
   current_date - 300, current_date + 65, 32000, 'Nur intern: Rabatt gewährt', 'halora');
-- Die nächste Wartung rechnet das CRM selbst aus Beginn und Rhythmus; das Portal zeigt genau diesen Tag.
select ok((select w @> '{"paket": "Comfort"}' and not w ? 'preis_rappen'
             and (w ->> 'naechste')::date = (select v.naechste_wartung from public.wartungsvertraege v
                                              where v.id = '00000000-0000-0000-0000-0000000091b1')
             from (select pg_temp.s() -> 'anlagen' -> 0 -> 'wartung' as w) x),
  'Wartungsvertrag: Name des Pakets und nächste Wartung, kein Preis');

insert into public.service_faelle (id, nummer, titel, beschreibung, kategorie, prioritaet, status, quelle, kontakt_id, objekt_id, anlage_id,
                                   garantie, termin_am, fehlercode, mandant) values
  ('00000000-0000-0000-0000-0000000091f1', '', 'Intern: WR Fehler 2032, Kunde schwierig', 'Beschreibung nur intern', 'stoerung', 'hoch', 'termin',
   'telefon', '00000000-0000-0000-0000-0000000091c1', '00000000-0000-0000-0000-0000000091d1', '00000000-0000-0000-0000-0000000091a1',
   true, now() + interval '3 days', 'E-2032', 'halora'),
  ('00000000-0000-0000-0000-0000000091f2', '', 'Fall der Nachbarn', 'x', 'stoerung', 'normal', 'neu',
   'telefon', '00000000-0000-0000-0000-0000000091c2', '00000000-0000-0000-0000-0000000091d2', null, false, null, null, 'halora');

select ok((select jsonb_array_length(f) = 1
             and f -> 0 @> '{"art": "stoerung", "art_text": "Störung", "stand": "termin", "garantie": true}'
             and f -> 0 ->> 'nummer' <> '' and f -> 0 ? 'termin_am'
             and (f -> 0 ->> 'gemeldet_am')::date = intern.heute_zuerich()
             from (select pg_temp.s() -> 'service' as f) x),
  'Service-Fall am eigenen Gebäude: Nummer, Art, Stand, Termin, Garantiefall');
select ok((select not s::text like '%schwierig%' and not s::text like '%E-2032%' and not s::text like '%nur intern%'
             and not s::text like '%Rabatt%' and not s::text like '%Nachbarn%' and not s::text like '%prioritaet%' from pg_temp.s() s),
  'Nie zum Kunden: interner Titel, Beschreibung, Fehlercode, Priorität, Notizen, fremde Fälle');

update public.service_faelle set status = 'erledigt', erledigt_am = intern.heute_zuerich() where id = '00000000-0000-0000-0000-0000000091f1';
select ok((select f -> 0 @> '{"stand": "erledigt"}' and (f -> 0 ->> 'erledigt_am')::date = intern.heute_zuerich() and not f -> 0 ? 'termin_am'
             from (select pg_temp.s() -> 'service' as f) x),
  'Erledigt: mit Datum, ohne Termin');

-- Französisch.
update public.portal_zugaenge set sprache = 'fr' where id = '00000000-0000-0000-0000-000000009191';
select ok((select s -> 'anlagen' -> 0 -> 'komponenten' -> 1 ->> 'art_text' = 'Onduleur' and s -> 'service' -> 0 ->> 'art_text' = 'Panne'
             from pg_temp.s() s),
  'Bezeichnungen in der Sprache des Zugangs');

-- Die Rolle läuft ab: nichts mehr.
update public.portal_rollen set gueltig_bis = intern.heute_zuerich() - 1 where id = '00000000-0000-0000-0000-000000009181';
select ok((select s -> 'anlagen' = '[]'::jsonb and s -> 'service' = '[]'::jsonb from pg_temp.s() s),
  'Ohne gültige Rolle am Gebäude: keine Anlage, kein Service');

select * from finish();
rollback;
