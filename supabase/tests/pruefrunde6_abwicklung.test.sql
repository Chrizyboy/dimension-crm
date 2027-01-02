-- Prüfrunde 6, Abwicklung (2.1.2027): Projektleitung nur mit Visum-Recht (Halora), Aufgabe «… stellen» erledigt
-- sich beim Stellen, Übergabe nicht mit offenem Mangel auf «Nicht nötig».
-- Ausführen: npm run db:test
begin;
select plan(6);

insert into public.personen (id, kuerzel, name, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000c6ab1', 'p6_gl', 'Gina Leitung', 'admin', '{gl}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000c6ab2', 'p6_vk', 'Vreni Verkauf', 'verkauf', '{}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000c6ab3', 'p6_pl', 'Paul Projekt', 'projektleitung', '{}', '{halora}', 'halora');
update public.personen set aktiv = false where rolle = 'projektleitung' and kuerzel <> 'p6_pl';
insert into public.kontakte (id, vorname, nachname, mandant) values
  ('00000000-0000-0000-0000-0000000c6ac1', 'Berta', 'Sechs', 'halora');

-- 1. N2: Verkäuferin aus der Offerte wird nicht still Projektleitung
insert into public.projekte (id, nummer, titel, kontakt_id, mandant, verantwortlich_id) values
  ('00000000-0000-0000-0000-0000000c6ae1', '296001', 'P6 eins', '00000000-0000-0000-0000-0000000c6ac1', 'halora',
   '00000000-0000-0000-0000-0000000c6ab2');
select is((select verantwortlich_id from public.projekte where id = '00000000-0000-0000-0000-0000000c6ae1'),
  '00000000-0000-0000-0000-0000000c6ab3'::uuid, 'Verkauf ohne Visum-Recht: Rolle Projektleitung übernimmt');
update public.personen set aktiv = false where id = '00000000-0000-0000-0000-0000000c6ab3';
insert into public.projekte (id, nummer, titel, kontakt_id, mandant, verantwortlich_id) values
  ('00000000-0000-0000-0000-0000000c6ae2', '296002', 'P6 zwei', '00000000-0000-0000-0000-0000000c6ac1', 'halora',
   '00000000-0000-0000-0000-0000000c6ab2');
select ok((select verantwortlich_id from public.projekte where id = '00000000-0000-0000-0000-0000000c6ae2')
          = any (intern.gl_personen()), 'ohne Projektleitung: Geschäftsleitung');
update public.personen set rechte = '{visum}' where id = '00000000-0000-0000-0000-0000000c6ab2';
insert into public.projekte (id, nummer, titel, kontakt_id, mandant, verantwortlich_id) values
  ('00000000-0000-0000-0000-0000000c6ae3', '296003', 'P6 drei', '00000000-0000-0000-0000-0000000c6ac1', 'halora',
   '00000000-0000-0000-0000-0000000c6ab2');
select is((select verantwortlich_id from public.projekte where id = '00000000-0000-0000-0000-0000000c6ae3'),
  '00000000-0000-0000-0000-0000000c6ab2'::uuid, 'mit Recht «visum» bleibt die Person aus der Offerte');

-- 2. N7: Aufgabe «… prüfen und stellen» erledigt sich beim Stellen
insert into public.rechnungen (id, art, status, firma_id, kontakt_id, projekt_id, titel, positionen, inkl_mwst, mandant, sprache) values
  ('00000000-0000-0000-0000-0000000c6ad1', 'anzahlung', 'entwurf', (select id from public.firmen where kuerzel = 'halora'),
   '00000000-0000-0000-0000-0000000c6ac1',
   '00000000-0000-0000-0000-0000000c6ae1', 'Anzahlung', '[{"text": "A", "menge": 1, "preis_rappen": 100000}]', true,
   'halora', 'de');
with sig as (insert into intern.automation_signale (ereignis, schluessel) values ('test.p6', 'p6') returning id)
insert into public.automation_laeufe (id, automation_id, signal_id, ereignis)
select '00000000-0000-0000-0000-0000000c6a11', (select id from public.automationen limit 1), sig.id, 'test.p6' from sig;
insert into public.aufgaben (id, titel, person_id, bezug_tabelle, bezug_id, lauf_id, mandant) values
  ('00000000-0000-0000-0000-0000000c6af1', 'Rate prüfen und stellen: 296001', '00000000-0000-0000-0000-0000000c6ab1',
   'projekte', '00000000-0000-0000-0000-0000000c6ae1', '00000000-0000-0000-0000-0000000c6a11', 'halora');
update public.rechnungen set status = 'gestellt', nummer = 'P6-1', datum = current_date
 where id = '00000000-0000-0000-0000-0000000c6ad1';
select isnt((select erledigt_am from public.aufgaben where id = '00000000-0000-0000-0000-0000000c6af1'), null,
  'Aufgabe zum Stellen ist nach dem Stellen erledigt');

-- 3. S6: Übergabe nicht mit offenem Mangel auf «Nicht nötig»
insert into public.projekt_maengel (projekt_id, art, text, quelle) values
  ('00000000-0000-0000-0000-0000000c6ae1', 'restarbeit', 'Abdeckung fehlt', 'hand');
select throws_ok($$ insert into public.projekt_schritte (projekt_id, schluessel, stand) values
  ('00000000-0000-0000-0000-0000000c6ae1', 'uebergabe', 'nicht_noetig') $$,
  'P0001', 'projekte.maengel_offen', '«Nicht nötig» bei offenem Mangel abgelehnt');
update public.projekt_maengel set status = 'erledigt' where projekt_id = '00000000-0000-0000-0000-0000000c6ae1';
select lives_ok($$ insert into public.projekt_schritte (projekt_id, schluessel, stand) values
  ('00000000-0000-0000-0000-0000000c6ae1', 'uebergabe', 'nicht_noetig') $$, 'ohne offenen Mangel geht es');

select * from finish();
rollback;
