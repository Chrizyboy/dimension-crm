-- Kundenportal: Befunde der unabhängigen Nachprüfung vom 2.1.2027 (Runde 6).
-- Ausführen: npm run db:test
begin;
select plan(17);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000a6a01', 'r6-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000a6b01', 'r6_a', 'Rita Runde', '00000000-0000-0000-0000-0000000a6a01', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000a6b02', 'r6_v', 'Viktor Vorort', null, 'verkauf', '{}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant) values
  ('00000000-0000-0000-0000-0000000a6c01', 'Berta', 'Probe', 'berta@portal-r6.test', 'de', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000a6d01', '00000000-0000-0000-0000-0000000a6c01', 'Rundenweg 6', '5630', 'Muri', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant, interesse, stufe, termin_am, termin_dauer_min, tour_person_id) values
  ('00000000-0000-0000-0000-0000000a6f01', '00000000-0000-0000-0000-0000000a6c01', '00000000-0000-0000-0000-0000000a6d01',
   'halora', '{pv}', 'termin_vereinbart', '2099-03-10 13:00+00', 60, '00000000-0000-0000-0000-0000000a6b02');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a6a01", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000a6c01'));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c1', public.portal_code_anfordern('halora', 'berta@portal-r6.test'));
insert into t values ('a1', public.portal_anmelden('halora', 'berta@portal-r6.test', (select wert ->> 'code' from t where name = 'c1')));

create function pg_temp.sicht() returns jsonb language sql as $$
  select public.portal_sicht((select wert ->> 'token' from t where name = 'a1'))
$$;
grant execute on function pg_temp.sicht() to service_role, authenticated;
/** Der Terminwunsch, wie ihn die Liste der Meldungen zeigt. */
create function pg_temp.wunsch() returns jsonb language sql as $$
  select a from jsonb_array_elements(pg_temp.sicht() -> 'anliegen') a where a ->> 'id' = '00000000-0000-0000-0000-0000000a6e01'
$$;
grant execute on function pg_temp.wunsch() to service_role, authenticated;

-- ---------- Terminwunsch ----------
select is((select jsonb_array_length(pg_temp.sicht() -> 'termine')), 1, 'Der Termin steht im Portal');
select lives_ok($$select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000a6e01', '00000000-0000-0000-0000-0000000a6f01', '2099-03-10 13:00+00', 'Lieber am Freitag')$$,
  'Die Kundin bittet um einen anderen Termin');
select ok((select (x ->> 'zum_termin')::timestamptz = '2099-03-10 13:00+00' and x ->> 'stand' = 'offen' from pg_temp.wunsch() x),
  'Die Meldung kennt ihren Termin und ist offen');
select ok((select not (s -> 'melden' -> 0 ->> 'stoerung')::boolean from pg_temp.sicht() s),
  'Ohne Auftrag und ohne Anlage gibt es «Störung melden» nicht');

-- ---------- Auftrag ohne Verknüpfung zur Anfrage ----------
reset role;
-- Ein älterer Auftrag am selben Gebäude: Die neue Anfrage ist davon nicht betroffen (Kunde mit Anlage fragt neu an).
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel, erstellt_am) values
  ('00000000-0000-0000-0000-0000000a6e11', 'TR6-P1', '00000000-0000-0000-0000-0000000a6c01', '00000000-0000-0000-0000-0000000a6d01',
   'halora', 'Solaranlage Rundenweg', now() - interval '2 years');
select ok(not intern.portal_lead_ueberholt('00000000-0000-0000-0000-0000000a6f01'),
  'Ein Auftrag von früher macht die neue Anfrage nicht überflüssig');
set local role service_role;
select is((select jsonb_array_length(pg_temp.sicht() -> 'termine')), 1, 'und ihr Termin bleibt stehen');
select ok((select not (s -> 'melden' -> 0 ->> 'stoerung')::boolean from pg_temp.sicht() s),
  'Ein Auftrag, an dem noch nicht gebaut wird, bringt «Störung melden» noch nicht');
reset role;
update public.projekte set status = 'im_bau' where id = '00000000-0000-0000-0000-0000000a6e11';
set local role service_role;
select ok((select (s -> 'melden' -> 0 ->> 'stoerung')::boolean from pg_temp.sicht() s),
  'Sobald gebaut wird, lässt sich eine Störung melden');

reset role;
-- Derselbe Auftrag, aber nach der Anfrage angelegt und nicht mit ihr verknüpft: Die Anfrage ist darin aufgegangen.
update public.projekte set erstellt_am = now() + interval '1 minute', status = 'auftrag' where id = '00000000-0000-0000-0000-0000000a6e11';
select ok(intern.portal_lead_ueberholt('00000000-0000-0000-0000-0000000a6f01'),
  'Ein Auftrag nach der Anfrage, ohne Verknüpfung: Die Anfrage gilt als aufgegangen');
set local role service_role;
select is((select jsonb_array_length(pg_temp.sicht() -> 'termine')), 0, 'Der alte Termin steht nicht mehr im Portal');
select is((select jsonb_agg(v ->> 'id') from jsonb_array_elements(pg_temp.sicht() -> 'vorgaenge') v),
  '["00000000-0000-0000-0000-0000000a6e11"]'::jsonb, 'und das Vorhaben steht nur einmal da, als Auftrag');
select ok((select x ->> 'stand' = 'erledigt' and not (x ->> 'ueberfaellig')::boolean from pg_temp.wunsch() x),
  'Der Terminwunsch gilt als erledigt und nie als überfällig');

-- Hat die Anfrage eine eigene Offerte, gehört sie zu keinem fremden Auftrag.
reset role;
insert into public.offerten (id, nummer, kontakt_id, objekt_id, verkaufschance_id, titel, status, betrag_rappen, mandant) values
  ('00000000-0000-0000-0000-0000000a6e21', 'TR6-O1', '00000000-0000-0000-0000-0000000a6c01', '00000000-0000-0000-0000-0000000a6d01',
   '00000000-0000-0000-0000-0000000a6f01', 'Offerte zur Anfrage', 'offeriert', 2000000, 'halora');
select ok(not intern.portal_lead_ueberholt('00000000-0000-0000-0000-0000000a6f01'),
  'Eine Anfrage mit eigener Offerte bleibt ein eigenes Vorhaben');

-- ---------- Raten vor der Unterschrift ----------
select is(intern.portal_vertrag_raten(3437580, '{"kondition": "normal"}', 'de'),
  '[{"text": "Anzahlung 50 % bei Vertragsunterzeichnung", "betrag_rappen": 1718800},
    {"text": "30 % vor Beginn der Arbeiten", "betrag_rappen": 1031300},
    {"text": "Schlusszahlung 20 % nach Inbetriebnahme", "betrag_rappen": 687480}]'::jsonb,
  'Die Raten des Werkvertrags: ganze Franken, die letzte ist der Rest');
select is((select jsonb_array_length(intern.portal_vertrag_raten(3437580, null, 'de'))), 3, 'Ohne Angabe gilt die übliche Bedingung');
select is(intern.portal_vertrag_raten(3437580, '{"kondition": "gibt_es_nicht"}', 'de'), null,
  'Eine unbekannte Bedingung stört die Seite nicht: keine Raten');
select is(intern.portal_vertrag_raten(0, '{"kondition": "normal"}', 'de'), null, 'Ohne Werklohn keine Raten');

select * from finish();
rollback;
