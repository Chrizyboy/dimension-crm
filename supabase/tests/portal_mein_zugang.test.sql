-- Kundenportal Stufe 1 Teil 8 (Entscheid 0074): «Mein Zugang» und weitere Personen am Gebäude.
-- Ausführen: npm run db:test
begin;
select plan(24);

-- Die französische Fassung bleibt im Portal. Halora blendet sie nur aus (einstellungen.sprachen, Chris 01.01.2027):
-- Für diesen Test ist sie eingeschaltet, damit sie geprüft bleibt.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000098a1', 'zugang-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000098b1', 'zug_a', 'Zora Zugang', '00000000-0000-0000-0000-0000000098a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant) values
  ('00000000-0000-0000-0000-0000000098c1', 'Peter', 'Probe', 'peter@portal-zugang.test', 'de', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098c1', 'Probeweg 9', '5630', 'Muri', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000098c1'));

-- Peter meldet sich auf zwei Geräten an.
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c1', public.portal_code_anfordern('halora', 'peter@portal-zugang.test'));
insert into t values ('a1', public.portal_anmelden('halora', 'peter@portal-zugang.test', (select wert ->> 'code' from t where name = 'c1')));
insert into t values ('c2', public.portal_code_anfordern('halora', 'peter@portal-zugang.test'));
insert into t values ('a2', public.portal_anmelden('halora', 'peter@portal-zugang.test', (select wert ->> 'code' from t where name = 'c2')));
select ok((select wert ->> 'token' is not null from t where name = 'a2'), 'Zweites Gerät ist angemeldet');
insert into t values ('s1', public.portal_sicht((select wert ->> 'token' from t where name = 'a1')));
select is((select wert -> 'zugang' from t where name = 's1'),
  '{"email": "peter@portal-zugang.test", "sprache": "de", "geraete": 2}'::jsonb,
  'Die Sicht zeigt die eigene Adresse, die Sprache und zwei angemeldete Geräte');
select ok((select jsonb_array_length(wert -> 'personen') = 1
              and wert -> 'personen' -> 0 @> '{"name": "Peter Probe", "ich": true, "unterschreiben": true, "angemeldet": true}'
             from t where name = 's1'), 'Am Gebäude steht vorerst nur Peter selbst');

-- ---------- Sprache ----------
select ok((select r @> '{"ok": true, "sprache": "fr"}' from public.portal_sprache_setzen(
  (select wert ->> 'token' from t where name = 'a1'), 'fr') r), 'Peter stellt auf Französisch um');
select is((select sprache from public.portal_zugaenge where kontakt_id = '00000000-0000-0000-0000-0000000098c1'), 'fr',
  'Die Sprache steht am Zugang');
select is((select public.portal_sicht((select wert ->> 'token' from t where name = 'a2')) -> 'person' ->> 'sprache'), 'fr',
  'und gilt auch auf dem zweiten Gerät');
select throws_ok($$ select public.portal_sprache_setzen((select wert ->> 'token' from t where name = 'a1'), 'en') $$,
  'P0001', 'portal.sprache', 'Andere Sprachen gibt es nicht');
select throws_ok($$ select public.portal_sprache_setzen('kein-token', 'de') $$, '28000', 'portal.sitzung',
  'Ohne Sitzung lässt sich nichts umstellen');

-- ---------- Halora lädt eine weitere Person zum Gebäude ein ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('p1', public.portal_person_einladen('00000000-0000-0000-0000-0000000098d1',
  'Sandra', 'Probe', ' Sandra@Portal-Zugang.test ', 'mitbewohner'));
select ok((select wert @> '{"neu": true}' and wert ->> 'ausgang_id' is not null from t where name = 'p1'),
  'Für die neue Person entsteht ein Kontakt und eine Einladung');
select is((select count(*)::int from public.kontakt_zugehoerigkeiten z
            where z.person_id = (select (wert ->> 'kontakt_id')::uuid from t where name = 'p1')
              and z.firma_id = '00000000-0000-0000-0000-0000000098c1' and z.geloescht_am is null), 1,
  'Sie hängt als zweite Person am Haushalt des Eigentümers');
select is((select k.status from public.ausgangskorb k where k.id = (select (wert ->> 'ausgang_id')::uuid from t where name = 'p1')),
  'wartet', 'Die Einladung wartet im Ausgangskorb auf die Freigabe');
select is((select r.rolle from public.portal_rollen r
            where r.zugang_id = (select (wert ->> 'zugang_id')::uuid from t where name = 'p1')
              and r.objekt_id = '00000000-0000-0000-0000-0000000098d1' and r.geloescht_am is null), 'mitbewohner',
  'Ihre Rolle gilt für genau dieses Gebäude');
insert into t values ('p2', public.portal_person_einladen('00000000-0000-0000-0000-0000000098d1',
  'Sandra', 'Probe', 'sandra@portal-zugang.test', 'bevollmaechtigt'));
select ok((select wert @> '{"neu": false}' from t where name = 'p2')
          and (select count(*) = 1 from public.kontakte where lower(email) = 'sandra@portal-zugang.test' and geloescht_am is null)
          and (select count(*) = 1 from public.portal_zugaenge where email = 'sandra@portal-zugang.test' and geloescht_am is null),
  'Dieselbe Adresse nochmals: kein zweiter Kontakt und kein zweiter Zugang');
select is((select r.rolle from public.portal_rollen r
            where r.zugang_id = (select (wert ->> 'zugang_id')::uuid from t where name = 'p1') and r.geloescht_am is null),
  'bevollmaechtigt', 'Die Rolle wird ersetzt, nicht verdoppelt');
select throws_ok($$ select public.portal_person_einladen('00000000-0000-0000-0000-0000000098d1', 'Max', 'Muster', 'max@portal-zugang.test', 'chef') $$,
  'P0001', 'portal.rolle_unbekannt', 'Unbekannte Rollen gibt es nicht');
select throws_ok($$ select public.portal_person_einladen('00000000-0000-0000-0000-0000000098d1', 'Max', ' ', 'max@portal-zugang.test', 'mitbewohner') $$,
  'P0001', 'portal.name_fehlt', 'Ohne Namen keine Einladung');
select throws_ok($$ select public.portal_person_einladen('00000000-0000-0000-0000-0000000098d1', 'Max', 'Muster', 'keine-adresse', 'mitbewohner') $$,
  'P0001', 'ausgang.empfaenger_fehlt', 'Ohne gültige Mail-Adresse keine Einladung');
select is((select count(*)::int from public.kontakte where lower(email) = 'max@portal-zugang.test'), 0,
  'Abgewiesene Einladungen legen keinen Kontakt an');
select ok((select jsonb_array_length(l) = 2 and l -> 0 @> '{"eigen": true, "name": "Peter Probe", "sms_fehlt": true}'
              and l -> 1 @> '{"eigen": false, "name": "Sandra Probe", "status": "eingeladen", "rolle": "bevollmaechtigt"}'
             from public.portal_personen('00000000-0000-0000-0000-0000000098c1') l),
  'Die Kundenakte zeigt beide Personen am Gebäude, den Kunden zuerst, und dass die Handynummer für den Code fehlt');

-- ---------- Peter sieht, wer Zugang hat ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select jsonb_array_length(p) = 2
              and p -> 1 @> '{"name": "Sandra Probe", "ich": false, "angemeldet": false, "unterschreiben": true, "rolle_text": "Personne mandatée"}'
              and not (p -> 1 ? 'email')
             from (select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'personen' as p) x),
  'Peter sieht Sandra mit Rolle in seiner Sprache, aber ohne Adresse');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
select public.portal_sperren((select (wert ->> 'zugang_id')::uuid from t where name = 'p1'), 'Auszug');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'personen')), 1,
  'Ein gesperrter Zugang steht nicht mehr in der Liste');

-- ---------- Überall abmelden ----------
select ok((select r @> '{"ok": true, "sitzungen": 2}' from public.portal_abmelden_alle(
  (select wert ->> 'token' from t where name = 'a2')) r), 'Überall abmelden beendet beide Sitzungen');
select throws_ok($$ select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) $$,
  '28000', 'portal.sitzung', 'Das andere Gerät ist sofort draussen');
select throws_ok($$ select public.portal_sicht((select wert ->> 'token' from t where name = 'a2')) $$,
  '28000', 'portal.sitzung', 'und das eigene auch');

select * from finish();
rollback;
