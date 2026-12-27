-- Marketingplan Halora (Chris 27.12.2026): Plan einspielen (Stand der Kanäle bleibt), Plan-Aufgaben für Chris und
-- Loris als echte Aufgaben (erledigen in beide Richtungen), Herkunft je Lead von Hand, Zahlen je Monat und Herkunft.
-- Ausführen: npm run db:test
begin;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000ee001', 'mp-chris@test.local'),
  ('00000000-0000-0000-0000-0000000ee002', 'mp-davis@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ee011', 'mp_chris', 'Chris Plan', '00000000-0000-0000-0000-0000000ee001', 'verkauf',
   '{admin}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ee012', 'mp_davis', 'Davis Plan', '00000000-0000-0000-0000-0000000ee002', 'verkauf',
   '{}', '{halora}', 'halora');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ee001", "role": "authenticated"}', true);

select is(public.marketingplan_einspielen(jsonb_build_object('jahr', 2027,
  'kanaele', jsonb_build_array(jsonb_build_object('id', 'gads', 'name', 'Google Ads', 'stand', 'geplant')),
  'aufgaben', jsonb_build_array(
    jsonb_build_object('id', 'p01', 'monat', 1, 'wer', 'Chris', 'text', 'Google Ads freigeben', 'erledigt', false),
    jsonb_build_object('id', 'p02', 'monat', 2, 'wer', 'Davis', 'text', 'Fahrzeug fotografieren', 'erledigt', false)))),
  2, 'zwei Aufgaben eingespielt');
select is((select a.person_id from public.marketing_plan_aufgaben m join public.aufgaben a on a.id = m.aufgabe_id
            where m.alt_id = 'json:p01'), '00000000-0000-0000-0000-0000000ee011'::uuid, 'Chris bekommt eine echte Aufgabe');
select is((select a.faellig_am from public.marketing_plan_aufgaben m join public.aufgaben a on a.id = m.aufgabe_id
            where m.alt_id = 'json:p01'), '2027-01-31'::date, 'fällig Ende Monat');
select is((select aufgabe_id from public.marketing_plan_aufgaben where alt_id = 'json:p02'), null,
  'Davis nur in der Plan-Liste');

update public.aufgaben set erledigt_am = now()
 where id = (select aufgabe_id from public.marketing_plan_aufgaben where alt_id = 'json:p01');
select isnt((select erledigt_am from public.marketing_plan_aufgaben where alt_id = 'json:p01'), null,
  'echte Aufgabe erledigt = Plan-Aufgabe erledigt');

select public.marketing_kanal_stand(2027, 'gads', 'läuft');
select public.marketingplan_einspielen(jsonb_build_object('jahr', 2027,
  'kanaele', jsonb_build_array(jsonb_build_object('id', 'gads', 'name', 'Google Ads neu', 'stand', 'geplant')),
  'aufgaben', jsonb_build_array(
    jsonb_build_object('id', 'p02', 'monat', 3, 'wer', 'Davis', 'text', 'Fahrzeug fotografieren (neu)'))));
select is((select daten -> 'kanaele' -> 0 ->> 'stand' from public.marketing_plaene where jahr = 2027), 'läuft',
  'Stand des Kanals bleibt beim erneuten Einspielen');
select is((select count(*)::int from public.marketing_plan_aufgaben where alt_id = 'json:p02'), 1, 'keine Doppelten');
select is((select monat from public.marketing_plan_aufgaben where alt_id = 'json:p02'), 3, 'aktualisiert');

select lives_ok($$ select public.marketing_aufgabe_speichern(null, 2027, 4, 'Infoabend planen',
  '00000000-0000-0000-0000-0000000ee011', null, false) $$, 'eigene Aufgabe für Chris');
select is((select count(*)::int from public.aufgaben where bezug_tabelle = 'marketing_plan_aufgaben'
            and titel = 'Infoabend planen'), 1, 'auch als echte Aufgabe');

-- Lead im Mandat Halora, Herkunft von Hand
select set_config('app.mandant', 'halora', true);
insert into public.kontakte (id, vorname, nachname, mandant) values
  ('00000000-0000-0000-0000-0000000ee021', 'Tom', 'Telefon', 'halora');
insert into public.verkaufschancen (id, nummer, kontakt_id, interesse, eingang_am, mandant) values
  ('00000000-0000-0000-0000-0000000ee022', 'MP-1', '00000000-0000-0000-0000-0000000ee021', '{pv}', '2027-03-04', 'halora');
select public.lead_herkunft_setzen('00000000-0000-0000-0000-0000000ee022', 'telefon');
select is((select herkunft_code from public.verkaufschancen where id = '00000000-0000-0000-0000-0000000ee022'), 'telefon',
  'Herkunft von Hand gewählt');
select throws_ok($$ select public.lead_herkunft_setzen('00000000-0000-0000-0000-0000000ee022', 'erfunden') $$,
  'marketingplan.herkunft', 'nur Codes aus der Liste');
select is((select anfragen from public.marketingplan_zahlen(2027) where monat = 3 and code = 'telefon'), 1,
  'Zahlen je Monat und Herkunft');

select * from finish();
rollback;
