-- «Termin vereinbart» nach einer Terminanfrage aus dem Kundenportal (Prüfrunde 6, Kundin N2): der Termin wird
-- gespeichert, die Anfrage im Portal ist mit dem Datum beantwortet, die Aufgabe erledigt.
-- Ausführen: npm run db:test
begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000097a1', 'tp-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000097b1', 'tp_verkauf', 'Tara Portal', '00000000-0000-0000-0000-0000000097a1', 'verkauf', '{}');

create temporary table tp (name text, id uuid) on commit drop;
grant all on tp to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into tp select 'lead', public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Paula', 'nachname', 'Portaltermin'),
  'objekt', jsonb_build_object('strasse', 'Mattenweg 3', 'plz', '5630', 'ort', 'Muri AG')));
select public.setze_stand((select g.id from public.verkauf_geschaefte g where g.verkaufschance_id = (select id from tp where name = 'lead')),
  'offerte', '{"richtofferte": true, "notiz": "Will zuerst einen Preis"}');
insert into tp select 'of', public.offerte_anlegen(jsonb_build_object('verkaufschance_id', (select id from tp where name = 'lead')));
reset role;

update public.offerten set richtofferte = true where id = (select id from tp where name = 'of');
with x as (
  insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, bytes,
                                         freigegeben_am, freigegeben_von, mandant)
  select 'offerte', 'offerten', o.id, 1, 'Richtofferte', 'x/ro.pdf', repeat('b', 64), 100, now(),
         '00000000-0000-0000-0000-0000000097b1', o.mandant from public.offerten o where o.id = (select id from tp where name = 'of')
  returning id)
insert into tp select 'fa', id from x;
with x as (
  insert into public.portal_zugaenge (kontakt_id, email)
  select kontakt_id, 'paula@example.test' from public.verkaufschancen where id = (select id from tp where name = 'lead')
  returning id)
insert into tp select 'zu', id from x;
with x as (
  insert into public.aufgaben (titel, bezug_tabelle, bezug_id, person_id, quelle)
  values ('Terminanfrage zur Richtofferte (Kundenportal): Paula Portaltermin', 'verkaufschancen',
          (select id from tp where name = 'lead'), '00000000-0000-0000-0000-0000000097b1', 'portal')
  returning id)
insert into tp select 'au', id from x;
insert into public.portal_anliegen (id, zugang_id, kontakt_id, art, text, zweck, fassung_id, aufgabe_id)
select gen_random_uuid(), (select id from tp where name = 'zu'), kontakt_id, 'nachricht', 'Terminanfrage zur Richtofferte: Ich wünsche einen Termin.',
       'termin', (select id from tp where name = 'fa'), (select id from tp where name = 'au')
  from public.verkaufschancen where id = (select id from tp where name = 'lead');

set local role authenticated;
select lives_ok(format($$ select public.lead_kontakt_erfassen(%L, 'anruf', 'aus', 'termin', null,
  jsonb_build_object('termin_am', '2031-01-14 17:30+01', 'person_id', '00000000-0000-0000-0000-0000000097b1')) $$,
  (select id from tp where name = 'lead')), 'Termin vereinbart klappt trotz offener Terminanfrage aus dem Portal');
reset role;

select is((select termin_am from public.verkaufschancen where id = (select id from tp where name = 'lead')),
  '2031-01-14 17:30+01'::timestamptz, 'Termin steht am Lead');
select is((select antwort from public.portal_anliegen where aufgabe_id = (select id from tp where name = 'au')),
  'Gerne bestätigen wir Ihnen den Termin bei Ihnen vor Ort: Dienstag, 14.01.2031, 17.30 Uhr.',
  'die Kundin hat den Termin als Antwort im Portal');
select ok((select erledigt_am is not null from public.aufgaben where id = (select id from tp where name = 'au')),
  'Aufgabe «Terminanfrage» ist erledigt');
select ok((select beantwortet_von = '00000000-0000-0000-0000-0000000097b1' from public.portal_anliegen
            where aufgabe_id = (select id from tp where name = 'au')), 'beantwortet von der Person, die den Termin erfasst');

select * from finish();
rollback;
