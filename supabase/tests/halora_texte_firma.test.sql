-- Halora-Texte mit der Firma (Aufräumen 01.01.2027): Vorlagen und Termin-Link im Mandat Halora.
-- Ausführen: npm run db:test
begin;
select plan(6);

select is(intern.marke_im_text('Ihr Team von Dimension Solaire', 'halora'), 'Ihr Team von Halora Energie AG',
  'Halora: voller Firmenname aus firmen');
select is(intern.marke_im_text('Ihr Team von Dimension Solaire', 'dimension'), 'Ihr Team von Dimension Solaire',
  'Dimension bleibt wörtlich');

insert into public.personen (id, kuerzel, name, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-00000000a7e1', 'tltest', 'Tina Termin', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, telefon, mandant) values
  ('00000000-0000-0000-0000-00000000a7c1', 'Hugo', 'Halora', '+41761234567', 'halora'),
  ('00000000-0000-0000-0000-00000000a7c2', 'Doris', 'Dimension', '+41761234568', 'dimension');
insert into public.verkaufschancen (id, kontakt_id, mandant, stufe, tour_person_id) values
  ('00000000-0000-0000-0000-00000000a7f1', '00000000-0000-0000-0000-00000000a7c1', 'halora', 'neu', '00000000-0000-0000-0000-00000000a7e1'),
  ('00000000-0000-0000-0000-00000000a7f2', '00000000-0000-0000-0000-00000000a7c2', 'dimension', 'neu', '00000000-0000-0000-0000-00000000a7e1');

select throws_ok($$select public.termin_link_senden('00000000-0000-0000-0000-00000000a7f1', 'sms')$$,
  'P0001', 'termin_link.keine_seite', 'Halora ohne eigene Termin-Seite: kein Link auf die Website von Dimension');

update public.einstellungen
   set wert = jsonb_set(wert, '{termin_link,url_mandate}', '{"halora": {"de": "https://www.halora.ch/termin/"}}')
 where schluessel = 'verkauf';
select ok((select (public.termin_link_senden('00000000-0000-0000-0000-00000000a7f1', 'sms') ->> 'link')
               like 'https://www.halora.ch/termin/?t=%'), 'Halora mit eigener Seite: Link auf halora.ch');
select ok((select a.text not like '%Dimension Solaire%' and a.text like '%Halora Energie AG%'
             from public.ausgangskorb a where a.verkaufschance_id = '00000000-0000-0000-0000-00000000a7f1'
            order by a.erstellt_am desc limit 1), 'Halora: SMS nennt Halora Energie AG');

-- Person arbeitet gerade im Mandat Dimension: Halora-Text nennt trotzdem die volle Firma.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000a7a1', 'tina@beispiel.test');
update public.personen set auth_user_id = '00000000-0000-0000-0000-00000000a7a1', mandant_aktiv = 'dimension'
 where id = '00000000-0000-0000-0000-00000000a7e1';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000a7a1", "role": "authenticated"}', true);
select is(intern.marke_im_text('Ihr Team von Dimension Solaire', 'halora'), 'Ihr Team von Halora Energie AG',
  'auch im Mandat Dimension: Halora-Text mit voller Firma');

select * from finish();
rollback;
