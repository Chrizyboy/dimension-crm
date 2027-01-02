-- Kundenportal: von Hand erfasste Mängel nur mit Häkchen «für Kunde» (Chris, 2.1.2027). Ohne Häkchen bleibt ein
-- Punkt intern wie bisher; mit Häkchen steht er mit seinem Wortlaut im Portal, ohne Ort, Frist und interne Notiz.
-- Ausführen: npm run db:test
begin;
select plan(19);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000097a1', 'pl-haken@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'pl_haken', 'Hanna Haken', '00000000-0000-0000-0000-0000000097a1',
   'projektleitung', '{}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Karl', 'Kunde', 'karl@mangel-haken.test', 'halora'),
  ('00000000-0000-0000-0000-0000000097c2', 'Nora', 'Nachbarin', 'nora@mangel-haken.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Hakenweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d2', '00000000-0000-0000-0000-0000000097c2', 'Hakenweg 2', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c1', 'karl@mangel-haken.test', 'de', 'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097c2', 'nora@mangel-haken.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'eigentuemer', 'halora'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097d2', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-P1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'halora', 'Solaranlage Hakenweg');
insert into public.projekt_maengel (id, projekt_id, art, text, quelle) values
  ('00000000-0000-0000-0000-000000009709', '00000000-0000-0000-0000-0000000097e1', 'mangel', 'Ziegel gesprungen', 'abnahme');

create function pg_temp.m(p uuid default '00000000-0000-0000-0000-000000009791') returns jsonb
  language sql security definer as $$ select intern.portal_sicht_ganz(p) -> 'maengel' $$;
create function pg_temp.punkt(p_text text, p uuid default '00000000-0000-0000-0000-000000009791') returns jsonb
  language sql security definer as $$ select e from jsonb_array_elements(pg_temp.m(p)) e where e ->> 'text' = p_text $$;
create function pg_temp.zeile(p_id uuid) returns public.projekt_maengel
  language sql security definer as $$ select m from public.projekt_maengel m where m.id = p_id $$;

select is((select column_default from information_schema.columns
            where table_schema = 'public' and table_name = 'projekt_maengel' and column_name = 'fuer_kunde'), 'false',
  'Das Häkchen ist von sich aus nicht gesetzt');
select ok(not has_function_privilege('anon', 'public.projekt_mangel_fuer_kunde(uuid, boolean)', 'execute'),
  'Ohne Anmeldung lässt sich das Häkchen nicht setzen');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);

-- ---------- Ohne Häkchen: intern wie bisher ----------
select lives_ok($$ select public.projekt_mangel_speichern('00000000-0000-0000-0000-000000009701', '00000000-0000-0000-0000-0000000097e1',
  '{"text": "Sub hat Kabel zu kurz abgelängt", "art": "mangel"}') $$, 'Punkt ohne Häkchen erfasst');
select ok(not (pg_temp.zeile('00000000-0000-0000-0000-000000009701')).fuer_kunde and pg_temp.punkt('Sub hat Kabel zu kurz abgelängt') is null
          and pg_temp.m()::text not like '%abgelängt%',
  'Ohne Häkchen bleibt der von Hand erfasste Punkt intern');

-- ---------- Mit Häkchen: der Kunde sieht den Wortlaut, sonst nichts Internes ----------
select lives_ok($$ select public.projekt_mangel_speichern('00000000-0000-0000-0000-000000009702', '00000000-0000-0000-0000-0000000097e1',
  '{"text": "Blende am Wechselrichter liefern wir nach", "art": "restarbeit", "ort": "Keller, hinter Öltank", "frist": "2027-03-31", "fuer_kunde": true}') $$,
  'Punkt mit Häkchen erfasst');
select ok(pg_temp.punkt('Blende am Wechselrichter liefern wir nach') @> '{"quelle": "hand", "stand": "offen", "art": "restarbeit"}',
  'Mit Häkchen steht der Punkt mit seinem Wortlaut im Portal');
select ok(pg_temp.m()::text not like '%Öltank%' and pg_temp.m()::text not like '%2027-03-31%',
  'Ort und Frist des Punkts gehen nicht ins Portal');
select is(jsonb_array_length(pg_temp.m()), 2, 'Im Portal stehen der Vorbehalt der Abnahme und der freigegebene Punkt');
select is(jsonb_array_length(pg_temp.m('00000000-0000-0000-0000-000000009792')), 0, 'Die Nachbarin sieht den Punkt nicht');

-- ---------- Ändern ohne das Feld lässt das Häkchen stehen, mit dem Feld gilt es ----------
select lives_ok($$ select public.projekt_mangel_speichern('00000000-0000-0000-0000-000000009702', '00000000-0000-0000-0000-0000000097e1',
  '{"text": "Blende am Wechselrichter liefern wir nach", "art": "restarbeit"}') $$, 'Nochmals speichern ohne das Feld');
select ok((pg_temp.zeile('00000000-0000-0000-0000-000000009702')).fuer_kunde, 'Das Häkchen bleibt dabei stehen');
select lives_ok($$ select public.projekt_mangel_speichern('00000000-0000-0000-0000-000000009702', '00000000-0000-0000-0000-0000000097e1',
  '{"text": "Blende am Wechselrichter liefern wir nach", "art": "restarbeit", "fuer_kunde": false}') $$, 'Speichern mit Häkchen aus');
select ok(pg_temp.punkt('Blende am Wechselrichter liefern wir nach') is null, 'Ohne Häkchen verschwindet der Punkt aus dem Portal');

-- ---------- Häkchen an der Liste schalten ----------
select lives_ok($$ select public.projekt_mangel_fuer_kunde('00000000-0000-0000-0000-000000009702', true) $$, 'Häkchen an der Liste gesetzt');
select ok((public.projekt_akte('00000000-0000-0000-0000-0000000097e1') -> 'maengel') @> '[{"id": "00000000-0000-0000-0000-000000009702", "fuer_kunde": true}, {"id": "00000000-0000-0000-0000-000000009701", "fuer_kunde": false}]',
  'Die Projekt-Akte liefert das Häkchen mit');
select throws_ok($$ select public.projekt_mangel_fuer_kunde('00000000-0000-0000-0000-000000009709', true) $$, 'stand.unbekannt',
  'An einem Vorbehalt der Abnahme gibt es nichts zu schalten');

-- ---------- Erledigt: mit Datum, ohne unsere Notiz ----------
select lives_ok($$ select public.projekt_mangel_erledigen('00000000-0000-0000-0000-000000009702', true, 'Notiz nur für uns') $$, 'Punkt erledigt');
select ok(pg_temp.punkt('Blende am Wechselrichter liefern wir nach') @> '{"stand": "erledigt"}'
          and (pg_temp.punkt('Blende am Wechselrichter liefern wir nach') ->> 'erledigt_am')::date = (now() at time zone 'Europe/Zurich')::date
          and pg_temp.m()::text not like '%nur für uns%',
  'Erledigtes steht als erledigt mit Datum da, ohne unsere Notiz');
select lives_ok($$ select public.projekt_mangel_fuer_kunde('00000000-0000-0000-0000-000000009702', false) $$,
  'Das Häkchen lässt sich wieder wegnehmen');

select * from finish();
rollback;
