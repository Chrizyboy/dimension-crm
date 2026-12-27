-- Social Media über Metricool (Chris 27.12.2026): Einspielen aus Datei (gleiche ID = aktualisieren), Freigabe im
-- Mandat Halora nur Administration oder Freigebende der Marke, Platzhalter in [Klammern] sperren, Ablehnen nur mit
-- Grund, Übergabe an Metricool nur durch den Server, Einstellungen nur Administration, Herkunft «social-…».
-- Ausführen: npm run db:test
begin;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000ed001', 'mc-loris@test.local'),
  ('00000000-0000-0000-0000-0000000ed002', 'mc-andreas@test.local'),
  ('00000000-0000-0000-0000-0000000ed003', 'mc-davis@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ed011', 'mc_loris', 'Loris Social', '00000000-0000-0000-0000-0000000ed001', 'verkauf',
   '{admin}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ed012', 'mc_andreas', 'Andreas Social', '00000000-0000-0000-0000-0000000ed002',
   'verkauf', '{}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ed013', 'mc_davis', 'Davis Social', '00000000-0000-0000-0000-0000000ed003',
   'verkauf', '{}', '{halora}', 'halora');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ed001", "role": "authenticated"}', true);

select is((select count(*)::int from public.social_einspielen(jsonb_build_array(
  jsonb_build_object('id', 'tp01', 'datum', '2027-01-05T18:00:00+01:00', 'marke', 'halora',
                     'kanaele', jsonb_build_array('facebook'), 'thema', 'Wir sind Halora',
                     'texte', jsonb_build_object('facebook', 'Hallo Freiamt.')),
  jsonb_build_object('id', 'tp02', 'datum', '2027-01-07T12:00:00+01:00', 'marke', 'andreas',
                     'kanaele', jsonb_build_array('linkedin'), 'thema', 'Warum Halora', 'bild', 'bilder/02.jpg',
                     'hinweis', 'Andreas ergänzt den Satz',
                     'texte', jsonb_build_object('linkedin', 'Ich habe Halora gegründet, weil [ein Satz von Andreas].')),
  jsonb_build_object('id', 'ti01', 'thema', 'Projekt in 5 Schritten')))), 3, 'drei Einträge eingespielt');
select is((select format('%s %s %s', status, datum, zeit) from public.social_posts where alt_id = 'json:tp01'),
  'entwurf 2027-01-05 18:00:00', 'Entwurf mit vorgesehenem Tag in Zürich');
select is((select status from public.social_posts where alt_id = 'json:ti01'), 'idee', 'ohne Text = Idee');
select is((select ohne_bild from public.social_einspielen(jsonb_build_array(
  jsonb_build_object('id', 'tp02', 'datum', '2027-01-07T12:00:00+01:00', 'marke', 'andreas', 'bild', 'bilder/02.jpg',
                     'kanaele', jsonb_build_array('linkedin'), 'thema', 'Warum Halora (neu)',
                     'texte', jsonb_build_object('linkedin', 'Ich habe Halora gegründet, weil [ein Satz von Andreas].'))))),
  true, 'nochmals: meldet fehlendes Bild');
select is((select count(*)::int from public.social_posts where alt_id = 'json:tp02'), 1, 'gleiche ID = kein Doppel');
select is((select thema from public.social_posts where alt_id = 'json:tp02'), 'Warum Halora (neu)', 'aktualisiert');

select throws_ok($$ select public.social_freigeben((select id from public.social_posts where alt_id = 'json:tp02')) $$,
  'social.platzhalter', 'Platzhalter in Klammern sperrt das Freigeben');
select throws_ok($$ select public.social_ablehnen((select id from public.social_posts where alt_id = 'json:tp01'), ' ') $$,
  'social.grund_fehlt', 'Ablehnen nur mit Grund');
select public.social_ablehnen((select id from public.social_posts where alt_id = 'json:tp01'), 'Bild fehlt noch');
select is((select details -> 'abgelehnt' ->> 'grund' from public.social_posts where alt_id = 'json:tp01'),
  'Bild fehlt noch', 'Grund bleibt sichtbar');

-- Andreas: darf erst freigeben, wenn er für die Marke «andreas» eingetragen ist, und nie Halora-Beiträge
select public.metricool_einstellen('halora', jsonb_build_object('aktiv', false, 'user_id', '123',
  'marken', jsonb_build_object('halora', '7452416', 'andreas', ''),
  'freigeber', jsonb_build_object('andreas', '00000000-0000-0000-0000-0000000ed012')));
update public.social_posts set texte = '{"linkedin": {"de": "Ich habe Halora gegründet, weil es hier fehlte."}}'
 where alt_id = 'json:tp02';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ed002", "role": "authenticated"}', true);
select throws_ok($$ select public.social_freigeben((select id from public.social_posts where alt_id = 'json:tp01')) $$,
  'social.freigabe_admin', 'Andreas gibt keine Halora-Beiträge frei');
select lives_ok($$ select public.social_freigeben((select id from public.social_posts where alt_id = 'json:tp02'),
  now() + interval '1 day') $$, 'Andreas gibt seinen eigenen Beitrag frei');
select throws_ok($$ select public.metricool_einstellen('halora', '{"aktiv": true}') $$, 'social.freigabe_admin',
  'Metricool einstellen nur Administration');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ed003", "role": "authenticated"}', true);
select throws_ok($$ select public.social_metricool_ergebnis((select id from public.social_posts where alt_id = 'json:tp02'),
  '{}') $$, '42501', null, 'Übergabe an Metricool nur durch den Server');
reset role;

select is(intern.herkunft_code('{"utm_source": "linkedin", "utm_medium": "social"}', 'webseite'), 'social-linkedin',
  'Links aus eigenen Beiträgen zählen als social-linkedin');

select * from finish();
rollback;
