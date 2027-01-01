-- Halora nur noch Deutsch (Chris 01.01.2027): Kundenmails, die die Datenbank schreibt, nehmen die Sprache des
-- Mandats, auch wenn am Kontakt Französisch steht. Dimension bleibt zweisprachig. Ausführen: npm run db:test
begin;
select plan(5);

insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email, mandant) values
  ('00000000-0000-0000-0000-0000000e6c01', 'person', 'privat', 'Fleur', 'Halora', 'fr', 'fleur@test.local', 'halora'),
  ('00000000-0000-0000-0000-0000000e6c02', 'person', 'privat', 'Fleur', 'Dimension', 'fr', 'fleur2@test.local',
   'dimension');
insert into public.ausgangskorb (id, kanal, an, betreff, text, art, sprache, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000e6a01', 'mail', 'fleur@test.local', 'Offre', 'Bonjour', 'offerte', 'fr',
   '00000000-0000-0000-0000-0000000e6c01', 'halora', 'wartet');

select is(intern.automation_kontakt('00000000-0000-0000-0000-0000000e6c01') ->> 'sprache', 'de',
  'Automation im Mandat Halora schreibt Deutsch, auch bei Französisch am Kontakt');
select is(intern.automation_kontakt('00000000-0000-0000-0000-0000000e6c02') ->> 'sprache', 'fr',
  'Dimension bleibt Französisch');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e6a01') ->> 'sprache', 'de',
  'Halora-Rahmen immer Deutsch');
select is((select sprache from public.kontakte where id = '00000000-0000-0000-0000-0000000e6c01'), 'fr',
  'Sprache am Kontakt bleibt stehen (nur ausgeblendet)');

-- Mit dem Eintrag ["de", "fr"] ist Französisch wieder da.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';
select is(intern.automation_kontakt('00000000-0000-0000-0000-0000000e6c01') ->> 'sprache', 'fr',
  'wieder eingeschaltet: Französisch');

select * from finish();
rollback;
