-- Kundenportal «mit Leben» (Chris, 1.1.2027): Foto der Ansprechperson (nur die Person selbst hinterlegt es),
-- Live-Werte der Anlage (nur der Server schreibt, nur die eigenen Gebäude sehen sie, nie Veraltetes) und der Zugang
-- ohne Einladungs-Mail für die Offert-Mails.
-- Ausführen: npm run db:test
begin;
select plan(30);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'pl-berater@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'pl-admin@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'pl_b', 'Jonas Beispiel', 'pl-berater@test.local', '00000000-0000-0000-0000-0000000097a1', 'verkauf', '{}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'pl_a', 'Ada Admin', 'pl-admin@test.local', '00000000-0000-0000-0000-0000000097a2', 'admin', '{admin}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000097c1', 'Lea', 'Live', 'lea@portal-leben.test', '+41 79 555 01 97', 'halora', '00000000-0000-0000-0000-0000000097b1'),
  ('00000000-0000-0000-0000-0000000097c2', 'Nora', 'Nachbarin', 'nora@portal-leben.test', null, 'halora', null),
  ('00000000-0000-0000-0000-0000000097c3', 'Otto', 'Offerte', 'otto@portal-leben.test', null, 'halora', null),
  ('00000000-0000-0000-0000-0000000097c4', 'Olga', 'Ohnemail', null, null, 'halora', null);
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Liveweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d2', '00000000-0000-0000-0000-0000000097c2', 'Nebenweg 2', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d3', '00000000-0000-0000-0000-0000000097c3', 'Offertweg 3', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c1', 'lea@portal-leben.test', 'de', 'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097c2', 'nora@portal-leben.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'eigentuemer', 'halora'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097d2', 'eigentuemer', 'halora');
insert into public.anlagen (id, objekt_id, leistung_kwp, ibn_am, mandant) values
  ('00000000-0000-0000-0000-0000000097e1', '00000000-0000-0000-0000-0000000097d1', 12.4, current_date - 100, 'halora'),
  ('00000000-0000-0000-0000-0000000097e2', '00000000-0000-0000-0000-0000000097d2', 9.9, current_date - 100, 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

create function pg_temp.sicht(p uuid default '00000000-0000-0000-0000-000000009791') returns jsonb
  language sql as $$ select intern.portal_sicht_ganz(p) $$;
-- Kleinstes gültiges Bild als Daten-Adresse (Inhalt ist hier gleichgültig).
create function pg_temp.bild(p text default 'AAAA') returns text
  language sql as $$ select 'data:image/jpeg;base64,' || p $$;

-- ---------- Foto der Ansprechperson ----------
select is(pg_temp.sicht() -> 'portraits', '{}'::jsonb, 'Ohne hinterlegtes Foto gibt es keine Bilder in der Sicht');
select is(pg_temp.sicht() #>> '{ansprechperson,name}', 'Jonas Beispiel', 'Die Ansprechperson steht weiterhin mit Namen da');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select throws_ok(
  $$ update public.personen set portrait = 'data:image/jpeg;base64,AAAA' where id = '00000000-0000-0000-0000-0000000097b1' $$,
  '42501', 'portrait.nur_selbst', 'Auch die Administration hinterlegt kein Foto für jemand anderen');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select throws_ok($$ select public.portrait_setzen('https://fremd.example/bild.jpg') $$, 'P0001', 'portrait.form',
  'Eine Adresse im Netz wird abgelehnt: nur ein eingebettetes Bild');
select throws_ok($$ select public.portrait_setzen('data:image/svg+xml;base64,AAAA') $$, 'P0001', 'portrait.form',
  'Ein SVG wird abgelehnt');
select throws_ok($$ select public.portrait_setzen('data:image/webp;base64,AAAA') $$, 'P0001', 'portrait.form',
  'WebP wird abgelehnt: Outlook zeigt es in Mails oft nicht');
select throws_ok($$ select public.portrait_setzen('data:image/jpeg;base64,' || repeat('A', 130000)) $$, 'P0001', 'portrait.form',
  'Ein zu grosses Bild wird abgelehnt');
select ok(public.portrait_setzen(pg_temp.bild()), 'Die Person hinterlegt ihr eigenes Foto');
reset role;
select is(pg_temp.sicht() -> 'portraits', jsonb_build_object('Jonas Beispiel', pg_temp.bild()),
  'Das Foto der Ansprechperson steht in der Sicht, unter ihrem Namen');
select is(pg_temp.sicht('00000000-0000-0000-0000-000000009792') -> 'portraits' ->> 'Jonas Beispiel', null,
  'Wer eine andere Ansprechperson hat, bekommt dieses Foto nicht mit');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select lives_ok($$ update public.personen set portrait = null where id = '00000000-0000-0000-0000-0000000097b1' $$,
  'Entfernen darf ein Foto auch die Administration');
reset role;
select is(pg_temp.sicht() -> 'portraits', '{}'::jsonb, 'Danach zeigt das Portal wieder kein Foto');

-- ---------- Live-Werte der Anlage ----------
select is(pg_temp.sicht() -> 'live', '{}'::jsonb, 'Ohne Werte vom Hersteller steht nichts da');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1', '{"quelle": "Test", "pv_w": 1}') $$,
  '42501', null, 'Aus Halora Work schreibt niemand Live-Werte, auch die Administration nicht');
reset role;

select lives_ok($$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1', jsonb_build_object(
  'quelle', 'Huawei FusionSolar', 'stand_am', now() - interval '3 minutes', 'pv_w', 4200.4, 'haus_w', 1150,
  'speicher_w', 2000, 'netz_w', 1050, 'speicher_prozent', 68.04, 'heute_wh', 18400)) $$, 'Der Server legt den Stand ab');
select ok((select pg_temp.sicht() -> 'live' -> '00000000-0000-0000-0000-0000000097e1'
             @> '{"quelle": "Huawei FusionSolar", "pv_w": 4200, "haus_w": 1150, "speicher_w": 2000, "netz_w": 1050, "speicher_prozent": 68.0, "heute_wh": 18400}'),
  'Die Kundin sieht die Werte ihrer Anlage, gerundet');
select is(pg_temp.sicht('00000000-0000-0000-0000-000000009792') -> 'live', '{}'::jsonb,
  'Die Nachbarin sieht die Werte dieser Anlage nicht');

select lives_ok($$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1', jsonb_build_object(
  'quelle', 'Huawei FusionSolar', 'stand_am', now() - interval '20 minutes', 'pv_w', 1)) $$,
  'Ein älterer Stand wird angenommen, ohne Fehler');
select is((pg_temp.sicht() -> 'live' -> '00000000-0000-0000-0000-0000000097e1' ->> 'pv_w')::integer, 4200,
  'Er überschreibt den neueren aber nicht');
select lives_ok($$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1',
  '{"quelle": "Huawei FusionSolar", "pv_w": 0, "netz_w": -640}') $$, 'Fehlt ein Wert beim Hersteller, fehlt er auch bei uns');
select ok((select l ? 'pv_w' and not l ? 'speicher_w' and (l ->> 'netz_w')::integer = -640
             from (select pg_temp.sicht() -> 'live' -> '00000000-0000-0000-0000-0000000097e1' as l) x),
  'Null Watt bleibt stehen, Fehlendes wird nicht erfunden, Bezug ist negativ');
select throws_ok($$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1', '{"quelle": "Test", "pv_w": 90000000}') $$,
  'P0001', 'live.wert', 'Unmögliche Werte werden abgelehnt');
select throws_ok($$ select public.anlage_live_setzen('00000000-0000-0000-0000-0000000097e1', '{"pv_w": 100}') $$,
  'P0001', 'live.quelle_fehlt', 'Ohne Quelle wird nichts abgelegt');

update intern.anlagen_live set stand_am = now() - interval '25 hours' where anlage_id = '00000000-0000-0000-0000-0000000097e1';
select is(pg_temp.sicht() -> 'live', '{}'::jsonb, 'Was älter als ein Tag ist, zeigt das Portal nicht mehr');

-- ---------- Zugang ohne Einladungs-Mail ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
create temp table t (name text primary key, wert jsonb);
grant all on t to authenticated;
insert into t values ('neu', public.portal_zugang_anlegen('00000000-0000-0000-0000-0000000097c3'));
select ok((select (t.wert ->> 'neu')::boolean and z.status = 'eingeladen' and z.email = 'otto@portal-leben.test'
                  and z.eingeladen_am is null and z.einladung_ausgang_id is null
                  and exists (select 1 from public.portal_rollen r
                               where r.zugang_id = z.id and r.objekt_id = '00000000-0000-0000-0000-0000000097d3' and r.rolle = 'eigentuemer')
                  and not exists (select 1 from public.ausgangskorb a where a.bezug_id = z.id)
             from t join public.portal_zugaenge z on z.id = (t.wert ->> 'zugang_id')::uuid where t.name = 'neu'),
  'Der Zugang entsteht mit der Rolle am Gebäude, ohne Einladungs-Mail');
insert into t values ('nochmal', public.portal_zugang_anlegen('00000000-0000-0000-0000-0000000097c3'));
select ok((select not (b.wert ->> 'neu')::boolean and a.wert ->> 'zugang_id' = b.wert ->> 'zugang_id'
             from t a, t b where a.name = 'neu' and b.name = 'nochmal'), 'Ein zweiter Aufruf nimmt denselben Zugang');
select throws_ok($$ select public.portal_zugang_anlegen('00000000-0000-0000-0000-0000000097c4') $$, 'P0001', 'ausgang.empfaenger_fehlt',
  'Ohne Mail-Adresse gibt es keinen Zugang');
insert into t values ('ein', public.portal_einladen('00000000-0000-0000-0000-0000000097c3'));
select ok((select a.wert ->> 'zugang_id' = e.wert ->> 'zugang_id' and z.eingeladen_am is not null
                  and exists (select 1 from public.ausgangskorb k where k.id = (e.wert ->> 'ausgang_id')::uuid and k.art = 'portal_einladung')
             from t a, t e join public.portal_zugaenge z on z.id = (e.wert ->> 'zugang_id')::uuid
            where a.name = 'neu' and e.name = 'ein'),
  'Die Einladung nimmt danach denselben Zugang und legt ihre Mail in den Ausgangskorb');
insert into t values ('direkt', public.portal_einladen('00000000-0000-0000-0000-0000000097c2'));
select ok((select z.eingeladen_am is not null and z.id = '00000000-0000-0000-0000-000000009792'
             from t join public.portal_zugaenge z on z.id = (t.wert ->> 'zugang_id')::uuid where t.name = 'direkt'),
  'Die Einladung an eine Person mit Zugang nimmt deren Zugang');
reset role;

-- ---------- Netzbetreiber: neutrale Sätze, egal wer anmeldet ----------
select is(
  (select jsonb_build_array(wert #>> '{ereignisse,netz_angemeldet,de}', wert #>> '{ereignisse,nachgefragt,de}',
                            wert #>> '{ereignisse,netz_angemeldet,fr}', wert #>> '{ereignisse,nachgefragt,fr}')
     from public.einstellungen where schluessel = 'portal'),
  jsonb_build_array('Ihre Anlage ist beim Netzbetreiber angemeldet.', 'Beim Netzbetreiber ist nachgefragt.',
                    'Votre installation est annoncée auprès du gestionnaire de réseau.',
                    'Une relance a été faite auprès du gestionnaire de réseau.'),
  'Netzbetreiber: das Portal sagt nicht mehr «Wir haben angemeldet»');

select * from finish();
rollback;
