-- LinkedIn bei Halora von Hand (Chris 28.12.2026): mit Metricool geht Facebook dorthin, LinkedIn bleibt von Hand.
-- Freigabe merkt die Netzwerke von Hand, Metricool-Ergebnis zählt sie nicht, «Gepostet» je Netzwerk, Glocke.
-- Ausführen: npm run db:test
begin;
select plan(9);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ee001', 'li-loris@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ee011', 'li_loris', 'Loris LinkedIn', '00000000-0000-0000-0000-0000000ee001',
   'verkauf', '{admin}', '{halora}', 'halora');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ee001", "role": "authenticated"}', true);
select public.metricool_einstellen('halora', jsonb_build_object('aktiv', true, 'user_id', '1',
  'marken', jsonb_build_object('halora', '9358732', 'andreas', ''), 'freigeber', '{}'::jsonb));
select is((select wert -> 'mandate' -> 'halora' -> 'von_hand' from public.einstellungen where schluessel = 'metricool'),
  '["linkedin"]'::jsonb, 'Einstellen lässt «von Hand» stehen');
select public.social_einspielen(jsonb_build_array(
  jsonb_build_object('id', 'li01', 'datum', '2027-01-06T08:00:00+01:00', 'marke', 'halora',
                     'kanaele', jsonb_build_array('linkedin'), 'thema', 'Nur LinkedIn',
                     'texte', jsonb_build_object('linkedin', 'Halora startet.')),
  jsonb_build_object('id', 'li02', 'datum', '2027-01-07T18:00:00+01:00', 'marke', 'halora',
                     'kanaele', jsonb_build_array('facebook', 'linkedin'), 'thema', 'Beide',
                     'texte', jsonb_build_object('facebook', 'Hallo Freiamt.', 'linkedin', 'Hallo Freiamt.'))));
select public.social_freigeben((select id from public.social_posts where alt_id = 'json:li01'), now() - interval '1 minute');
select public.social_freigeben((select id from public.social_posts where alt_id = 'json:li02'), now() - interval '1 minute');
select is((select format('%s %s', details ->> 'von_hand', details -> 'hand') from public.social_posts
            where alt_id = 'json:li01'), 'true ["linkedin"]', 'nur LinkedIn: ganz von Hand');
select is((select format('%s %s', details ->> 'von_hand', details -> 'hand') from public.social_posts
            where alt_id = 'json:li02'), 'false ["linkedin"]', 'Facebook und LinkedIn: nur LinkedIn von Hand');
reset role;

select is((select count(*)::int from public.social_beanspruchen() where alt_id like 'json:li%'), 1,
  'Server holt nur den Post mit Facebook');
select public.social_metricool_ergebnis((select id from public.social_posts where alt_id = 'json:li02'),
  '{"facebook": {"ok": true, "id": "77"}}');
select is((select status from public.social_posts where alt_id = 'json:li02'), 'bei_metricool',
  'Facebook bei Metricool, LinkedIn zählt nicht');
select ok(public.social_von_hand_melden() >= 2, 'Glocke «Jetzt posten» für beide');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ee001", "role": "authenticated"}', true);
select public.social_gepostet((select id from public.social_posts where alt_id = 'json:li02'),
  '{"linkedin": "https://www.linkedin.com/feed/update/1"}', 'linkedin');
select is((select format('%s %s', status, ergebnis -> 'linkedin' ->> 'url') from public.social_posts
            where alt_id = 'json:li02'), 'bei_metricool https://www.linkedin.com/feed/update/1',
  'LinkedIn gepostet, Facebook bleibt bei Metricool');
select throws_ok($$ select public.social_gepostet((select id from public.social_posts where alt_id = 'json:li02'),
  '{}', 'linkedin') $$, 'social.nicht_geplant', 'zweimal geht nicht');
select public.social_gepostet((select id from public.social_posts where alt_id = 'json:li01'), '{}', 'linkedin');
select is((select status from public.social_posts where alt_id = 'json:li01'), 'veroeffentlicht',
  'nur LinkedIn: veröffentlicht');
reset role;

select * from finish();
rollback;
