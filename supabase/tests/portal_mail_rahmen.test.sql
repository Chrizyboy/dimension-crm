-- Kundenportal: Anmeldecode, Bestätigungscode und Empfangsbelege gehen im Kundenmail-Rahmen hinaus. Die Angaben
-- dafür (zuständige Person, Firma, Sprache) kommen aus der Datenbank, dieselben wie im Ausgangskorb.
-- Ausführen: npm run db:test
begin;
select plan(13);

update public.einstellungen set wert = wert - 'kontakt' || '{"aktiv": true, "mandate": ["halora"]}'
 where schluessel = 'portal';
update public.einstellungen
   set wert = jsonb_set(wert, '{mandate,halora}',
         '{"firma": "Halora Energie AG", "adresse": "Beispielweg 1, 5000 Probe", "telefon_de": "+41 56 555 01 23", "email": "info@halora.test"}')
 where schluessel = 'werkvertrag';
-- Die Person arbeitet (auch) für Halora: nur dann zeigt eine Halora-Mail ihre Karte.
update public.personen
   set profil = profil || '{"position": "Beratung", "mobil": "+41 79 555 01 01"}', mandate = array['dimension', 'halora']
 where email = 'verkauf@test.local';

insert into public.kontakte (id, vorname, nachname, email, mandant, sprache, betreuer_id) values
  ('00000000-0000-0000-0000-0000000091c1', 'Rita', 'Rahmen', 'rita@portal-rahmen.test', 'halora', 'fr',
   (select id from public.personen where email = 'verkauf@test.local')),
  ('00000000-0000-0000-0000-0000000091c2', 'Otto', 'Ohne', 'otto@portal-rahmen.test', 'halora', 'de', null);
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009191', '00000000-0000-0000-0000-0000000091c1', 'rita@portal-rahmen.test', 'fr',
   'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009192', '00000000-0000-0000-0000-0000000091c2', 'otto@portal-rahmen.test', 'de',
   'halora', 'aktiv');

-- 1 bis 5: Anmeldecode (noch ohne Sitzung)
select is(public.portal_code_rahmen('halora', ' Rita@Portal-Rahmen.test ') -> 'person',
  '{"name": "Vera Verkauf", "position": "Beratung", "email": "verkauf@test.local", "telefon": "+41 79 555 01 01"}'::jsonb,
  'Der Anmeldecode zeigt die zuständige Person wie im Portal, mit Handynummer');
select is(public.portal_code_rahmen('halora', 'rita@portal-rahmen.test') -> 'firma',
  public.portal_kontakt('halora', 'de'), 'Die Firmenangaben sind die des Portals');
select is(public.portal_code_rahmen('halora', 'rita@portal-rahmen.test') - 'person' - 'firma',
  '{"mandant": "halora", "sprache": "de"}'::jsonb,
  'Halora schreibt deutsch, auch wenn am Zugang Französisch stand; eine Adresse des Portals gibt es nicht');
select ok(not public.portal_code_rahmen('halora', 'otto@portal-rahmen.test') ? 'person',
  'Ohne zuständige Person kommt der Rahmen ohne Karte');
select is(public.portal_code_rahmen('halora', 'niemand@portal-rahmen.test'), null,
  'Eine unbekannte Adresse bekommt nichts');

-- 6 und 7: gesperrt oder Portal aus
update public.portal_zugaenge set status = 'gesperrt' where id = '00000000-0000-0000-0000-000000009192';
select is(public.portal_code_rahmen('halora', 'otto@portal-rahmen.test'), null, 'Ein gesperrter Zugang bekommt nichts');
select is(public.portal_code_rahmen('dimension', 'rita@portal-rahmen.test'), null,
  'Ein Mandat ohne Portal bekommt nichts');

-- 8 bis 10: mit Sitzung (Bestätigungscode, Empfangsbelege)
create temporary table sitzung on commit drop as
  select (public.portal_anmelden('halora', 'rita@portal-rahmen.test',
            public.portal_code_anfordern('halora', 'rita@portal-rahmen.test') ->> 'code') ->> 'token') as token;
select is((select public.portal_mail_rahmen(token) from sitzung),
  public.portal_code_rahmen('halora', 'rita@portal-rahmen.test'),
  'Mit Sitzung kommen dieselben Angaben wie beim Anmeldecode');
select throws_ok($$ select public.portal_mail_rahmen('kein-gueltiger-wert') $$, '28000', 'portal.sitzung',
  'Ohne gültige Sitzung gibt es nichts');

-- Französisch wieder eingeschaltet: die Mail folgt der Sprache des Zugangs.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';
update public.portal_zugaenge set sprache = 'fr' where id = '00000000-0000-0000-0000-000000009191';
select is((select public.portal_mail_rahmen(token) ->> 'sprache' from sitzung), 'fr',
  'Bietet das Mandat Französisch an, bleibt die Sprache der Person');

-- 11: Mandat ohne Kundenmail-Rahmen (einstellungen.kundenmail.mandate)
update public.einstellungen set wert = jsonb_set(wert, '{mandate}', '[]') where schluessel = 'kundenmail';
select is((select public.portal_mail_rahmen(token) from sitzung), null,
  'Hat das Mandat keinen Kundenmail-Rahmen, geht die schlichte Mail');

-- 12 und 13: nur der Server
select ok(not has_function_privilege('anon', 'public.portal_mail_rahmen(text)', 'execute')
      and not has_function_privilege('authenticated', 'public.portal_mail_rahmen(text)', 'execute')
      and has_function_privilege('service_role', 'public.portal_mail_rahmen(text)', 'execute'),
  'Den Rahmen mit Sitzung holt nur der Server');
select ok(not has_function_privilege('anon', 'public.portal_code_rahmen(text, text)', 'execute')
      and not has_function_privilege('authenticated', 'public.portal_code_rahmen(text, text)', 'execute')
      and has_function_privilege('service_role', 'public.portal_code_rahmen(text, text)', 'execute'),
  'Den Rahmen zum Anmeldecode holt nur der Server');

select * from finish();
rollback;
