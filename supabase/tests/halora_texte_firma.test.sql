-- Halora-Texte mit der Firma (Aufräumen 01.01.2027): Vorlagen und Termin-Link im Mandat Halora.
-- Ausführen: npm run db:test
begin;
select plan(21);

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

reset all;

-- Übergabe eines Leads: Aufgaben wandern mit, Glocke an die neue Person, Verlauf mit Namen.
insert into public.personen (id, kuerzel, name, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-00000000a7e2', 'tltest2', 'Nina Neu', '{dimension,halora}', 'halora');
insert into public.aufgaben (id, titel, person_id, bezug_tabelle, bezug_id) values
  ('00000000-0000-0000-0000-00000000a7b1', 'Erstkontakt', '00000000-0000-0000-0000-00000000a7e1', 'verkaufschancen',
   '00000000-0000-0000-0000-00000000a7f2');
update public.verkaufschancen set tour_person_id = '00000000-0000-0000-0000-00000000a7e2'
 where id = '00000000-0000-0000-0000-00000000a7f2';
select is((select person_id from public.aufgaben where id = '00000000-0000-0000-0000-00000000a7b1'),
  '00000000-0000-0000-0000-00000000a7e2'::uuid, 'Übergabe: offene Aufgabe geht mit');
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-00000000a7e2'
                   and titel_de like 'Lead übergeben:%'), 0, 'Übergabe mit Aufgaben: keine zweite Glocke');
select ok(exists (select 1 from public.aktivitaeten where verkaufschance_id = '00000000-0000-0000-0000-00000000a7f2'
                   and text = 'Lead übergeben von Tina Termin an Nina Neu'), 'Übergabe: Verlauf nennt beide');

-- Erneute Anfrage: Aufgabe und Glocke an die Person des Leads.
insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung)
values ('aenderung', 'Erneute Anfrage über Website (01.01.2027)', '00000000-0000-0000-0000-00000000a7c2',
        '00000000-0000-0000-0000-00000000a7f2', 'test-erneut-1'),
       ('aenderung', 'Ergänzung über Website (01.01.2027)', '00000000-0000-0000-0000-00000000a7c2',
        '00000000-0000-0000-0000-00000000a7f2', 'test-ergaenzung-1');
insert into intern.mail_eingang (kennung, quelle, ergebnis, verkaufschance_id)
values ('test-ergaenzung-1', 'website', 'ergaenzt', '00000000-0000-0000-0000-00000000a7f2');
select is((select count(*)::int from public.aufgaben where bezug_id = '00000000-0000-0000-0000-00000000a7f2'
            and titel like 'Erneute Anfrage:%'), 0, 'Ergänzung ist keine erneute Anfrage');
insert into intern.mail_eingang (kennung, quelle, ergebnis, verkaufschance_id)
values ('test-erneut-1', 'website', 'ergaenzt', '00000000-0000-0000-0000-00000000a7f2');
select ok(exists (select 1 from public.aufgaben where bezug_id = '00000000-0000-0000-0000-00000000a7f2'
                   and person_id = '00000000-0000-0000-0000-00000000a7e2' and titel like 'Erneute Anfrage:%'),
  'Erneute Anfrage: Aufgabe an die Person des Leads');

-- «Kein Interesse» und wieder angefragt: der Lead ist wieder offen, mit Verlauf.
update public.aufgaben set erledigt_am = now()
 where bezug_id = '00000000-0000-0000-0000-00000000a7f2' and titel like 'Erneute Anfrage:%';
update public.verkaufschancen set stufe = 'kein_interesse', verlustgrund = 'Test', wiedervorlage_am = '2028-01-01'
 where id = '00000000-0000-0000-0000-00000000a7f2';
insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung)
values ('aenderung', 'Erneute Anfrage über Website (02.01.2027)', '00000000-0000-0000-0000-00000000a7c2',
        '00000000-0000-0000-0000-00000000a7f2', 'test-erneut-2');
insert into intern.mail_eingang (kennung, quelle, ergebnis, verkaufschance_id)
values ('test-erneut-2', 'website', 'ergaenzt', '00000000-0000-0000-0000-00000000a7f2');
select is((select stufe || '/' || coalesce(wiedervorlage_am::text, '-') from public.verkaufschancen
            where id = '00000000-0000-0000-0000-00000000a7f2'), 'neu/-', 'Kein Interesse: Lead wieder offen');
select ok(exists (select 1 from public.aktivitaeten where verkaufschance_id = '00000000-0000-0000-0000-00000000a7f2'
                   and text like 'Wieder offen:%'), 'Wieder offen steht im Verlauf');

-- Telefon der Firma in Kunden-Nachrichten je Mandat.
insert into public.ausgangskorb (id, kanal, an, text, mandant, kontakt_id) values
  ('00000000-0000-0000-0000-00000000a7d1', 'sms', '+41761234567',
   'Rufen Sie mich an: ' || (select wert ->> 'telefon_de' from public.einstellungen where schluessel = 'verkauf'),
   'halora', '00000000-0000-0000-0000-00000000a7c1'),
  ('00000000-0000-0000-0000-00000000a7d2', 'sms', '+41761234568',
   'Rufen Sie mich an: ' || (select wert ->> 'telefon_de' from public.einstellungen where schluessel = 'verkauf'),
   'dimension', '00000000-0000-0000-0000-00000000a7c2');
select is((select text from public.ausgangskorb where id = '00000000-0000-0000-0000-00000000a7d1'),
  'Rufen Sie mich an: ' || (select telefon from public.firmen where mandant = 'halora' order by name limit 1),
  'Halora: Nummer der Halora-Firma');
select is((select text from public.ausgangskorb where id = '00000000-0000-0000-0000-00000000a7d2'),
  'Rufen Sie mich an: ' || (select wert ->> 'telefon_de' from public.einstellungen where schluessel = 'verkauf'),
  'Dimension: Nummer bleibt');

-- Zuordnung von Anfragen (Runde 4): gleiche Nummer, anderer Name → eigener Kunde, fremder Lead unverändert.
select set_config('app.mandant', 'halora', true);
select is(public.anfrage_uebernehmen('{"kennung": "test-zuord-1", "quelle": "website",
  "kontakt": {"vorname": "Fremda", "nachname": "Neu", "email": "fremda@beispiel.test", "telefon": "+41 76 123 45 67"},
  "objekt": {"plz": "5630"}}'::jsonb) ->> 'ergebnis', 'neu', 'Nummer allein hängt nicht an fremde Person');
select is((select intern.kontaktname(k) from public.verkaufschancen v join public.kontakte k on k.id = v.kontakt_id
            where v.id = (select verkaufschance_id from intern.mail_eingang where kennung = 'test-zuord-1')),
  'Fremda Neu', 'Neue Anfrage behält ihren Namen');
-- Gewonnener Lead, gleiche Person fragt für Wärmepumpe: neuer Lead beim selben Kunden.
update public.verkaufschancen set stufe = 'abgeschlossen' where id = '00000000-0000-0000-0000-00000000a7f1';
select is(public.anfrage_uebernehmen('{"kennung": "test-zuord-2", "quelle": "website",
  "kontakt": {"vorname": "Hugo", "nachname": "Halora", "telefon": "+41761234567"},
  "lead": {"interesse": ["waermepumpe"]}}'::jsonb) ->> 'ergebnis', 'neu', 'Gewonnener Lead: neue Anfrage wird neuer Lead');
select is((select v.kontakt_id from public.verkaufschancen v
            where v.id = (select verkaufschance_id from intern.mail_eingang where kennung = 'test-zuord-2')),
  '00000000-0000-0000-0000-00000000a7c1'::uuid, 'Neuer Lead beim bestehenden Kunden');

-- Lager je Mandat: Halora sieht nur das Zwischenlager Sprinter, Dimension nur Lager Bulle.
select ok(intern.ist_mandatstabelle('lagerorte'), 'Lagerorte gehören einem Mandat');
select is((select string_agg(name, ',' order by name) from public.lagerorte where mandant = 'halora'),
  'Zwischenlager Sprinter Logistik', 'Halora: nur Zwischenlager Sprinter');
select * from finish();
rollback;
