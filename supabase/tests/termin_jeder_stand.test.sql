-- «Kontakt erfassen» mit Termin bei einem Lead, der schon bei der Offerte ist (Prüfrunde 5, K5-01): der Termin wird
-- gespeichert, der Stand bleibt, die Aufgabe «Terminanfrage» ist erledigt.
-- Ausführen: npm run db:test
begin;
select plan(9);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000095a1', 'tj-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000095b1', 'tj_verkauf', 'Toni Termin', '00000000-0000-0000-0000-0000000095a1', 'verkauf', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000095a1", "role": "authenticated"}', true);

create temporary table tj (vc uuid) on commit drop;
grant all on tj to authenticated;
insert into tj (vc) select public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Tina', 'nachname', 'Testtermin'),
  'objekt', jsonb_build_object('strasse', 'Terminweg 1', 'plz', '5630', 'ort', 'Muri AG')));
select public.setze_stand((select g.id from public.verkauf_geschaefte g where g.verkaufschance_id = (select vc from tj)),
  'offerte', '{"richtofferte": true, "notiz": "Will zuerst einen Preis"}');
insert into public.aufgaben (titel, bezug_tabelle, bezug_id, person_id)
  values ('Terminanfrage aus dem Kundenportal', 'verkaufschancen', (select vc from tj), '00000000-0000-0000-0000-0000000095b1');

select public.lead_kontakt_erfassen((select vc from tj), 'anruf', 'aus', 'termin', null,
  jsonb_build_object('termin_am', (current_date + 5 + time '09:00')::timestamptz, 'person_id', '00000000-0000-0000-0000-0000000095b1'));
select is((select termin_am from public.verkaufschancen where id = (select vc from tj)),
  (current_date + 5 + time '09:00')::timestamptz, 'Termin steht am Lead');
select is((select stufe from public.verkaufschancen where id = (select vc from tj)), 'zur_offerte', 'Stand bleibt bei der Offerte');
select ok((select erledigt_am is not null from public.aufgaben where bezug_id = (select vc from tj) and titel like 'Terminanfrage%'),
  'Aufgabe «Terminanfrage» ist erledigt');
select throws_ok(format($$ select public.lead_kontakt_erfassen(%L, 'anruf', 'aus', 'termin', null, '{}') $$, (select vc from tj)),
  'stand.termin_fehlt', 'ohne Datum kein Termin');

-- Richtpreis-Anfrage: «Bearbeiten» legt keine gewöhnliche Offerte an (Prüfrunde 5, K5-03).
select public.offerte_status_setzen((select vc from tj), 'bearbeitung');
select is((select offerte_status from public.verkaufschancen where id = (select vc from tj)), 'bearbeitung', 'in Bearbeitung');
select is((select count(*)::int from public.offerten where verkaufschance_id = (select vc from tj)), 0,
  'aber noch keine Offerte: «Richtofferte erstellen» bleibt');

-- Richtofferte → verbindliche Offerte mit dem Eturnity-PDF (Prüfrunde 5, S4/K5-02): dieselbe Offerte, nicht eine zweite.
insert into tj (vc) select public.offerte_anlegen(jsonb_build_object('verkaufschance_id', (select vc from tj limit 1)));
update public.offerten set richtofferte = true, betrag_rappen = 3000000 where id = (select vc from tj offset 1 limit 1);
select throws_ok(format($$ select public.offerte_version_erfassen(%L, '{"text": "Planung", "betrag_rappen": 3450000,
    "uebernehmen": true, "verbindlich": true}') $$, (select vc from tj offset 1 limit 1)),
  'offerte.verbindlich_pdf', 'ohne Eturnity-PDF wird sie nicht verbindlich');
select public.offerte_version_erfassen((select vc from tj offset 1 limit 1), '{"text": "Planung aus Eturnity",
  "betrag_rappen": 3450000, "uebernehmen": true, "verbindlich": true, "dokument": {"pfad": "x/planung.pdf", "name": "planung.pdf"}}');
select is((select richtofferte from public.offerten where id = (select vc from tj offset 1 limit 1)), false,
  'mit PDF und Betrag ist dieselbe Offerte verbindlich');
select is((select betrag_rappen from public.offerten where id = (select vc from tj offset 1 limit 1)), 3450000::bigint,
  'und trägt den Betrag der Planung');

select * from finish();
rollback;
