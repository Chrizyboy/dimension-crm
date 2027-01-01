-- Halora postet Facebook/Instagram direkt über Meta (Chris 28.12.2026): nur an die Seite von Halora, LinkedIn von
-- Hand, ohne zugeordnete Seite ganz von Hand; nach dem direkten Posten bleibt nur LinkedIn offen.
-- Ausführen: npm run db:test
begin;
select plan(8);

delete from intern.social_konten;
insert into intern.social_konten (dienst, name, token, konto) values ('meta', 'Dimension, Halora', 'x',
  '{"seiten": [{"id": "ds", "name": "Dimension Solaire GmbH", "instagram_id": "ig-ds"},
               {"id": "hal", "name": "Halora Energie", "instagram_id": null}],
    "zuordnung": {"facebook": {"de": "ds", "fr": "ds", "halora": "hal"}, "instagram": {"de": "ds", "fr": "ds"}}}');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ef001', 'meta-loris@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ef011', 'meta_loris', 'Loris Meta', '00000000-0000-0000-0000-0000000ef001',
   'verkauf', '{admin}', '{halora}', 'halora');

select ok(intern.social_verbunden('facebook', 'halora'), 'Facebook für Halora verbunden (Seite zugeordnet)');
select ok(not intern.social_verbunden('instagram', 'halora'), 'Instagram ohne Halora-Seite: nicht verbunden');
select ok(intern.social_verbunden('instagram', 'dimension'), 'Dimension wie bisher');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ef001", "role": "authenticated"}', true);
select public.social_einspielen(jsonb_build_array(
  jsonb_build_object('id', 'mm01', 'datum', '2027-01-07T18:00:00+01:00', 'marke', 'halora',
                     'kanaele', jsonb_build_array('facebook', 'linkedin'), 'thema', 'Beide',
                     'texte', jsonb_build_object('facebook', 'Hallo Freiamt.', 'linkedin', 'Hallo Freiamt.'))));
select public.social_freigeben((select id from public.social_posts where alt_id = 'json:mm01'), now() - interval '1 minute');
select is((select format('%s %s', details ->> 'von_hand', details -> 'hand') from public.social_posts
            where alt_id = 'json:mm01'), 'false ["linkedin"]', 'ohne Metricool: Facebook direkt, LinkedIn von Hand');
select throws_ok($$ select public.social_zuordnung_setzen('facebook', 'halora', 'gibtsnicht') $$,
  'social.konto_unbekannt', 'nur verbundene Seiten');
reset role;

select is((select count(*)::int from public.social_beanspruchen() where alt_id = 'json:mm01'), 1,
  'Server holt den Post für Facebook');
select public.social_ergebnis((select id from public.social_posts where alt_id = 'json:mm01'),
  '{"facebook": {"ok": true, "id": "1"}}');
select is((select format('%s %s', status, details ->> 'von_hand') from public.social_posts
            where alt_id = 'json:mm01'), 'geplant true', 'Facebook gepostet, LinkedIn bleibt von Hand offen');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ef001", "role": "authenticated"}', true);
select public.social_gepostet((select id from public.social_posts where alt_id = 'json:mm01'), '{}', 'linkedin');
select is((select status from public.social_posts where alt_id = 'json:mm01'), 'veroeffentlicht',
  'nach LinkedIn von Hand: veröffentlicht');
reset role;

select * from finish();
rollback;
