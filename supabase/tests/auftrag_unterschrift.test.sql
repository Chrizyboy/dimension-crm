-- Chris 1.1.2027: Projekt, Datum «Unterschrieben» und Raten erst mit der Unterschrift; eine Richtofferte ist nie
-- annehmbar und gibt keinen Werkvertrag. Ausführen: npm run db:test
begin;
select plan(16);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000096a1', 'au-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000096b1', 'au_admin', 'Alma Auftrag', '00000000-0000-0000-0000-0000000096a1', 'admin', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
create temporary table t96 (o uuid, r uuid, w uuid) on commit drop;
grant all on t96 to authenticated;
insert into t96 (o, r) values (gen_random_uuid(), gen_random_uuid());
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email) values
  ('00000000-0000-0000-0000-0000000096c1', 'person', 'privat', 'Uma', 'Unterschrift', 'de', 'uma@test.local');
insert into public.offerten (id, nummer, kontakt_id, standort_id, sprache, status, titel, betrag_rappen) values
  ((select o from t96), '196001', '00000000-0000-0000-0000-0000000096c1',
   (select id from public.standorte where kuerzel = 'muri'), 'de', 'offeriert', 'PV 10 kWp', 2000000),
  ((select r from t96), '196002', '00000000-0000-0000-0000-0000000096c1',
   (select id from public.standorte where kuerzel = 'muri'), 'de', 'in_arbeit', 'Richtofferte', 1800000);

-- Vorbereiten: Vertrag ja, Projekt und Raten nein, Offerte bleibt offeriert
update t96 set w = public.auftrag_vorbereiten((select o from t96),
  '{"vertragswert_rappen": 2162000, "kondition": "40_30_30", "angaben": {"gegenstand": "PV-Anlage"}}');
select is((select status from public.werkvertraege where id = (select w from t96)), 'erstellt', 'Vertrag vorbereitet');
select is((select count(*) from public.projekte where offerte_id = (select o from t96)), 0::bigint, 'noch kein Projekt');
select is((select status from public.offerten where id = (select o from t96)), 'offeriert', 'Offerte noch nicht angenommen');
select is((select jsonb_array_length(zahlungsplan) from public.werkvertraege_liste where id = (select w from t96)), 3,
  'Vertrag zeigt die drei Raten als Vorschau');
select ok((select bool_and(z ->> 'faellig_am' is null) from public.werkvertraege_liste l, jsonb_array_elements(l.zahlungsplan) z
            where l.id = (select w from t96)), 'Vorschau ohne Fälligkeit');

-- Unterschrift von Hand eingetragen: jetzt entstehen Projekt, Datum und Raten
select public.werkvertrag_status((select w from t96), 'unterschrieben', jsonb_build_object('datum', current_date - 2));
select is((select unterzeichnet_am from public.projekte where offerte_id = (select o from t96)), current_date - 2,
  'Projekt mit dem Datum der Unterschrift');
select is((select projekt_id from public.werkvertraege where id = (select w from t96)),
  (select id from public.projekte where offerte_id = (select o from t96)), 'Vertrag hängt am Projekt');
select is((select count(*) from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = (select o from t96) and z.geloescht_am is null), 3::bigint, 'Raten angelegt');
select is((select min(z.faellig_am) from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = (select o from t96) and z.geloescht_am is null), current_date + 8,
  'erste Rate 10 Tage nach der Unterschrift');
select is((select status || '/' || entscheid from public.offerten where id = (select o from t96)), 'angenommen/angenommen',
  'Offerte jetzt angenommen');
select is((select status from public.werkvertraege where id = (select w from t96)), 'unterschrieben', 'Vertrag unterschrieben');

-- Richtofferte
update public.offerten set richtofferte = true where id = (select r from t96);
select throws_ok(format($$ update public.offerten set status = 'angenommen', entscheid = 'angenommen' where id = %L $$,
  (select r from t96)), 'offerte.richtofferte', 'Richtofferte nicht annehmbar');
select throws_ok(format($$ select public.auftrag_vorbereiten(%L, '{"vertragswert_rappen": 1945800}') $$, (select r from t96)),
  'offerte.richtofferte', 'kein Werkvertrag aus einer Richtofferte');
update public.offerten set status = 'offeriert', angebot_am = current_date where id = (select r from t96);
select ok((select gueltig_bis is null from public.offerten where id = (select r from t96)), 'kein «annehmbar bis»');
-- Kommt die definitive Offerte aus Eturnity in denselben Datensatz, ist sie verbindlich
update public.offerten set eturnity_id = 'ET-96-1' where id = (select r from t96);
select ok((select not richtofferte and gueltig_bis is not null from public.offerten where id = (select r from t96)),
  'Eturnity-Offerte ist verbindlich und hat ein «annehmbar bis»');
select lives_ok(format($$ select public.auftrag_vorbereiten(%L, '{"vertragswert_rappen": 1945800}') $$, (select r from t96)),
  'jetzt geht der Werkvertrag');

select * from finish();
rollback;
