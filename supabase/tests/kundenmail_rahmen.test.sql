-- Chris 1.1.2027 «in allen mails die wir an die kunden schicken»: ausgang_rahmen() sagt dem Versand, ob eine Mail
-- den Halora-Rahmen bekommt, mit zuständiger Person und, nur mit Zugang, dem Kundenportal. Ausführen: npm run db:test
begin;
select plan(10);

insert into public.personen (id, kuerzel, name, email, rolle, rechte, mandate, mandant_aktiv, profil) values
  ('00000000-0000-0000-0000-0000000e5b01', 'km_berater', 'Karla Mail', 'karla@test.local', 'verkauf', '{}',
   '{halora}', 'halora', '{"position": "Energieberaterin", "mobil": "+41 79 000 00 01"}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000e5c01', 'person', 'privat', 'Kurt', 'Kunde', 'de', 'kurt@test.local', 'halora',
   '00000000-0000-0000-0000-0000000e5b01'),
  ('00000000-0000-0000-0000-0000000e5c02', 'firma', 'firma', null, null, 'de', 'lieferant@test.local', 'halora', null);
update public.kontakte set firma = 'Lieferant AG' where id = '00000000-0000-0000-0000-0000000e5c02';
insert into public.kontakt_rollen (kontakt_id, rolle) values ('00000000-0000-0000-0000-0000000e5c02', 'lieferant');

insert into public.ausgangskorb (id, kanal, an, betreff, text, art, sprache, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000e5a01', 'mail', 'kurt@test.local', 'Offerte', 'Guten Tag', 'offerte', 'de',
   '00000000-0000-0000-0000-0000000e5c01', 'halora', 'wartet'),
  ('00000000-0000-0000-0000-0000000e5a02', 'mail', 'kurt@test.local', 'Offerte', 'Guten Tag', 'offerte', 'de',
   '00000000-0000-0000-0000-0000000e5c01', 'dimension', 'wartet'),
  ('00000000-0000-0000-0000-0000000e5a03', 'mail', 'lieferant@test.local', 'Bestellung', 'Guten Tag', 'frei', 'de',
   '00000000-0000-0000-0000-0000000e5c02', 'halora', 'wartet'),
  ('00000000-0000-0000-0000-0000000e5a04', 'mail', 'kurt@test.local', 'News', 'Hallo', 'newsletter', 'de',
   '00000000-0000-0000-0000-0000000e5c01', 'halora', 'wartet'),
  ('00000000-0000-0000-0000-0000000e5a05', 'sms', '+41790000000', null, 'Hallo', 'offerte', 'de',
   '00000000-0000-0000-0000-0000000e5c01', 'halora', 'wartet');

select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'person' ->> 'name', 'Karla Mail',
  'Kundenmail im Mandat Halora: zuständige Person wie im Portal (Betreuerin)');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'person' ->> 'telefon', '+41 79 000 00 01',
  'direkte Nummer aus dem Profil');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'person' ->> 'position', 'Energieberaterin',
  'Funktion aus dem Profil');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'portal', null,
  'Portal aus: kein Verweis, damit kein Link ins Leere führt');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a02'), null, 'anderes Mandat: kein Rahmen');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a03'), null, 'Geschäftspartner: kein Rahmen');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a04'), null, 'Newsletter behält sein Layout');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a05'), null, 'SMS: kein Rahmen');

-- Portal an und Zugang mit genau dieser Adresse: Verweis aufs Kundenportal
update public.einstellungen
   set wert = wert || jsonb_build_object('aktiv', true, 'mandate', jsonb_build_array('halora'),
                                         'url', jsonb_build_object('halora', 'https://portal.test.local'))
 where schluessel = 'portal';
insert into public.portal_zugaenge (kontakt_id, email, sprache, status, mandant) values
  ('00000000-0000-0000-0000-0000000e5c01', 'kurt@test.local', 'de', 'eingeladen', 'halora');
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'portal' ->> 'url',
  'https://portal.test.local/#unterlagen', 'mit Zugang: Link auf die Unterlagen im Portal');

update public.ausgangskorb set an = 'andere@test.local' where id = '00000000-0000-0000-0000-0000000e5a01';
select is(public.ausgang_rahmen('00000000-0000-0000-0000-0000000e5a01') -> 'portal', null,
  'andere Adresse als der Zugang: kein Verweis (Anmeldung ginge nicht)');

select * from finish();
rollback;
