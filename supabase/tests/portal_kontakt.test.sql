-- Kundenportal: Telefon und E-Mail der Firma (Anmeldeseite und «Hilfe»). Die Angaben kommen aus den Einstellungen,
-- nie aus der Oberfläche, und jedes Mandat sieht nur die eigenen.
-- Ausführen: npm run db:test
begin;
select plan(11);

-- Die französische Fassung bleibt im Portal. Halora blendet sie nur aus (einstellungen.sprachen, Chris 01.01.2027):
-- Für diesen Test ist sie eingeschaltet, damit sie geprüft bleibt.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';

update public.einstellungen
   set wert = jsonb_set(wert, '{mandate,halora}',
         '{"firma": "Halora Energie AG", "telefon_de": "+41 56 555 01 23", "telefon_fr": null, "email": "Info@Halora.test"}')
 where schluessel = 'werkvertrag';
update public.einstellungen set wert = wert - 'kontakt' || '{"aktiv": true, "mandate": ["halora"]}'
 where schluessel = 'portal';

select is(public.portal_kontakt('halora', 'de'),
  '{"firma": "Halora Energie AG", "telefon": "+41 56 555 01 23", "email": "info@halora.test"}'::jsonb,
  'Ohne eigene Angaben fürs Portal gelten die der Vertragspartei, die Adresse klein geschrieben');
select is(public.portal_kontakt('halora', 'fr') ->> 'telefon', '+41 56 555 01 23',
  'Ohne französische Nummer gilt die deutsche');
select is(public.portal_kontakt('halora', 'xx'), public.portal_kontakt('halora', 'de'),
  'Eine unbekannte Sprache zählt als Deutsch');
select is(public.portal_kontakt('gibt-es-nicht', 'de'), '{}'::jsonb, 'Ein unbekanntes Mandat bekommt nichts');

update public.einstellungen
   set wert = wert || '{"kontakt": {"halora": {"telefon_de": "+41 56 555 09 99", "telefon_fr": "+41 26 555 09 99"}}}'
 where schluessel = 'portal';
select is(public.portal_kontakt('halora', 'de'),
  '{"firma": "Halora Energie AG", "telefon": "+41 56 555 09 99", "email": "info@halora.test"}'::jsonb,
  'Eine eigene Nummer fürs Portal geht vor, der Rest bleibt von der Vertragspartei');
select is(public.portal_kontakt('halora', 'fr') ->> 'telefon', '+41 26 555 09 99', 'Französisch mit eigener Nummer');

update public.einstellungen
   set wert = wert || '{"kontakt": {"halora": {"telefon_de": "javascript:alert(1)", "email": "kein mail <x>"}}}'
 where schluessel = 'portal';
select is(public.portal_kontakt('halora', 'de'), '{"firma": "Halora Energie AG"}'::jsonb,
  'Was keine Telefonnummer und keine Adresse ist, geht nicht ins Portal');
update public.einstellungen set wert = wert - 'kontakt' where schluessel = 'portal';

-- Fusszeile des Portals: Adresse der Vertragspartei, Impressum und Datenschutz nur als https-Links.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora,adresse}', '"Beispielweg 1, 5000 Probe"')
 where schluessel = 'werkvertrag';
update public.einstellungen
   set wert = wert || '{"kontakt": {"halora": {"impressum": "https://www.halora.test/impressum/", "datenschutz": "http://unsicher.test/ds"}}}'
 where schluessel = 'portal';
select is(public.portal_kontakt('halora', 'de') - 'telefon' - 'email',
  '{"firma": "Halora Energie AG", "adresse": "Beispielweg 1, 5000 Probe", "impressum": "https://www.halora.test/impressum/"}'::jsonb,
  'Adresse und Impressum kommen mit; ein Link ohne https geht nicht ins Portal');
update public.einstellungen
   set wert = wert || '{"kontakt": {"halora": {"impressum": "https://www.halora.test/impressum/", "impressum_fr": "https://www.halora.test/fr/mentions/"}}}'
 where schluessel = 'portal';
select is(public.portal_kontakt('halora', 'fr') ->> 'impressum', 'https://www.halora.test/fr/mentions/',
  'Gibt es den Link in der Sprache der Person, gilt der');
update public.einstellungen set wert = wert - 'kontakt' where schluessel = 'portal';
update public.einstellungen set wert = wert #- '{mandate,halora,adresse}' where schluessel = 'werkvertrag';

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000090c1', 'Karl', 'Kontakt', 'karl@portal-kontakt.test', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009091', '00000000-0000-0000-0000-0000000090c1', 'karl@portal-kontakt.test', 'fr',
   'halora', 'aktiv');
select is(intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009091') -> 'kontakt',
  public.portal_kontakt('halora', 'fr'), 'Die Kundensicht trägt dieselben Angaben in der Sprache der Person');

select ok(not has_function_privilege('anon', 'public.portal_kontakt(text, text)', 'execute')
      and not has_function_privilege('authenticated', 'public.portal_kontakt(text, text)', 'execute')
      and has_function_privilege('service_role', 'public.portal_kontakt(text, text)', 'execute'),
  'Aufrufen kann es nur der Server');

select * from finish();
rollback;
