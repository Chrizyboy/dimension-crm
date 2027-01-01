-- Kundenportal Stufe 1 Teil 11 (Entscheid 0074): Beleg nach der Bestätigung des Werkvertrags.
-- Ausführen: npm run db:test
begin;
select plan(19);

-- Die französische Fassung bleibt im Portal. Halora blendet sie nur aus (einstellungen.sprachen, Chris 01.01.2027):
-- Für diesen Test ist sie eingeschaltet, damit sie geprüft bleibt.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;
insert into t values ('zeichnung', '{"striche": [[40, 200, 120, 80, 200, 220, 300, 60, 380, 210, 470, 120], [500, 150, 620, 150, 700, 90, 760, 200]]}');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000097a1', 'beleg-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'bel_a', 'Berta Beleg', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Peter', 'Probe', 'peter@portal-beleg.test', '+41 79 555 01 23', 'halora'),
  ('00000000-0000-0000-0000-0000000097c2', 'Anna', 'Probe', 'anna@portal-beleg.test', '056 555 01 20', 'halora'),
  ('00000000-0000-0000-0000-0000000097c3', 'Frieda', 'Fremd', 'frieda@portal-beleg.test', '+41 79 555 01 99', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Probeweg 5', '5630', 'Muri', 'halora');
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000097f1', 'T97-W1', '00000000-0000-0000-0000-0000000097c1', 'halora', 'versendet'),
  ('00000000-0000-0000-0000-0000000097f2', 'T97-W2', '00000000-0000-0000-0000-0000000097c1', 'halora', 'versendet');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/b1.pdf'), ('portal', 'halora/b2.pdf'),
  ('unterschriften', '00000000-0000-0000-0000-0000000097b1/unterschrift.png');
-- Berta Beleg unterschreibt für uns: eingetragen, Unterschrift hinterlegt und fürs Portal erlaubt.
insert into intern.portal_unterschrift_erlaubt (person_id) values ('00000000-0000-0000-0000-0000000097b1');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": [], "codes_pro_stunde": 20, "vertrag": {"unterzeichner": ["bel_a"]}}',
                        '{unterschrift,aktiv}', 'true')
 where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c2', 'anna@portal-beleg.test', 'fr', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'eigentuemer', 'halora');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select public.portal_einladen('00000000-0000-0000-0000-0000000097c1');
select public.portal_einladen('00000000-0000-0000-0000-0000000097c3');
insert into t values ('w1', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f1', 'halora/b1.pdf', repeat('a', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000097b1'));
select public.portal_unterzeichner_setzen((select (wert ->> 'id')::uuid from t where name = 'w1'), '00000000-0000-0000-0000-000000009791', 'miteigentuemer');
select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f2', 'halora/b2.pdf', repeat('b', 64), 1000) $$,
  'P0001', 'wahl.unterzeichner_fehlt', 'Kann der Kunde im Portal unterschreiben, geht die Freigabe nur mit der Person, die für uns unterschreibt');
insert into t values ('w2', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f2', 'halora/b2.pdf', repeat('b', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000097b1'));
select is((select f.unterzeichner_id from public.dokument_fassungen f where f.id = (select (wert ->> 'id')::uuid from t where name = 'w2')),
  '00000000-0000-0000-0000-0000000097b1'::uuid, 'Wer für uns unterschreibt, steht an der Fassung');

select ok(not has_function_privilege('authenticated', 'public.portal_beleg(text, uuid)', 'execute')
      and not has_function_privilege('anon', 'public.portal_beleg(text, uuid)', 'execute'),
  'Den Beleg holt nur der Portal-Server, nie der Browser oder die App');

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'peter@portal-beleg.test'));
insert into t values ('an', public.portal_anmelden('halora', 'peter@portal-beleg.test', (select wert ->> 'code' from t where name = 'code')));
insert into t values ('code_f', public.portal_code_anfordern('halora', 'frieda@portal-beleg.test'));
insert into t values ('an_f', public.portal_anmelden('halora', 'frieda@portal-beleg.test', (select wert ->> 'code' from t where name = 'code_f')));

select throws_ok($$ select public.portal_beleg('kein-token', (select (wert ->> 'id')::uuid from t where name = 'w1')) $$,
  '28000', 'portal.sitzung', 'Ohne gültige Sitzung gibt es keinen Beleg');
select throws_ok($$ select public.portal_beleg((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1')) $$,
  'P0002', 'portal.beleg_fehlt', 'Solange niemand bestätigt hat, gibt es keinen Beleg');
select throws_ok($$ select public.portal_beleg((select wert ->> 'token' from t where name = 'an'), gen_random_uuid()) $$,
  'P0002', 'portal.dokument_unbekannt', 'Für ein unbekanntes Dokument gibt es keinen Beleg');

-- Peter bestätigt im Portal, Anna noch nicht.
insert into t values ('c1', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), (select wert ->> 'code' from t where name = 'c1'));
insert into t values ('b1', public.portal_beleg((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1')));

select ok((select wert -> 'beleg' @> '{"stand": "teil", "art": "werkvertrag", "nummer": "T97-W1", "fassung": 1, "absender": "Halora Energie AG", "halora": "Berta Beleg", "sprache": "de"}'
             and wert -> 'beleg' ->> 'sha256' = repeat('a', 64) and wert -> 'beleg' -> 'abgeschlossen_am' = 'null'::jsonb
             from t where name = 'b1'),
  'Der Beleg nennt Vertrag, Fassung und Prüfsumme; teilbestätigt hat er kein Abschlussdatum');
select ok((select jsonb_array_length(wert -> 'beleg' -> 'unterzeichner') = 2
             and exists (select 1 from jsonb_array_elements(wert -> 'beleg' -> 'unterzeichner') u
                          where u @> '{"name": "Peter Probe", "weg": "portal", "kanal": "sms", "ich": true}' and u ->> 'am' is not null)
             and exists (select 1 from jsonb_array_elements(wert -> 'beleg' -> 'unterzeichner') u
                          where u @> '{"name": "Anna Probe", "funktion": "miteigentuemer", "ich": false}' and u -> 'am' = 'null'::jsonb)
             from t where name = 'b1'),
  'Er zeigt, wer bestätigt hat (Zeit, Weg, Kanal) und wer noch fehlt');
select ok((select exists (select 1 from jsonb_array_elements(wert -> 'beleg' -> 'unterzeichner') u
                          where u ->> 'name' = 'Peter Probe' and u -> 'zeichnung' = (select wert from t where name = 'zeichnung'))
             and exists (select 1 from jsonb_array_elements(wert -> 'beleg' -> 'unterzeichner') u
                          where u ->> 'name' = 'Anna Probe' and u -> 'zeichnung' = 'null'::jsonb)
             from t where name = 'b1'),
  'Die Unterschrift von Hand steht auf dem Beleg, bei wem sie schon gilt');
select ok((select wert -> 'beleg' -> 'erklaerungen' ? 'zustimmung' and wert -> 'beleg' -> 'erklaerungen' ? 'berechtigung'
             and not wert::text like '%' || (select wert ->> 'code' from t where name = 'c1') || '%'
             and not wert::text like '%halora/b1.pdf%' from t where name = 'b1'),
  'Er trägt den Wortlaut der Erklärungen, nie den Code und nie den Ablageort');
select throws_ok($$ select public.portal_beleg((select wert ->> 'token' from t where name = 'an_f'),
    (select (wert ->> 'id')::uuid from t where name = 'w1')) $$,
  'P0002', 'portal.dokument_unbekannt', 'Eine fremde Kundin bekommt den Beleg nicht');

-- Anna (französisch, Code per Mail) schliesst ab.
reset role;
select set_config('request.jwt.claims', '', true);
select is((select count(*)::int from intern.portal_protokoll p where p.was = 'beleg_geoeffnet'), 1,
  'Jedes Öffnen des Belegs steht im Protokoll, abgelehnte Versuche nicht');
update public.einstellungen set wert = jsonb_set(wert, '{unterschrift,kanal}', '"mail"') where schluessel = 'portal';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code_a', public.portal_code_anfordern('halora', 'anna@portal-beleg.test'));
insert into t values ('an_a', public.portal_anmelden('halora', 'anna@portal-beleg.test', (select wert ->> 'code' from t where name = 'code_a')));
insert into t values ('c1a', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an_a'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an_a'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), (select wert ->> 'code' from t where name = 'c1a'));
insert into t values ('b1a', public.portal_beleg((select wert ->> 'token' from t where name = 'an_a'),
  (select (wert ->> 'id')::uuid from t where name = 'w1')));
select ok((select wert -> 'beleg' @> '{"stand": "unterzeichnet", "sprache": "fr"}' and wert -> 'beleg' ->> 'abgeschlossen_am' is not null
             and exists (select 1 from jsonb_array_elements(wert -> 'beleg' -> 'unterzeichner') u
                          where u @> '{"name": "Anna Probe", "kanal": "mail", "ich": true}')
             from t where name = 'b1a'),
  'Haben alle bestätigt, trägt der Beleg das Abschlussdatum; die zweite Person bekommt ihn in ihrer Sprache');
select is((select wert -> 'beleg' ->> 'abgeschlossen_am' from t where name = 'b1a'),
  (select public.portal_beleg((select wert ->> 'token' from t where name = 'an'),
     (select (wert ->> 'id')::uuid from t where name = 'w1')) -> 'beleg' ->> 'abgeschlossen_am'),
  'Beide Personen sehen denselben Abschluss');

-- Papierweg: Halora setzt den zweiten Werkvertrag von Hand auf «unterschrieben».
select throws_ok($$ select public.portal_beleg((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w2')) $$,
  'P0002', 'portal.beleg_fehlt', 'Der zweite Vertrag hat noch keinen Beleg');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
update public.werkvertraege set status = 'unterschrieben', unterschrieben_am = current_date where id = '00000000-0000-0000-0000-0000000097f2';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('b2', public.portal_beleg((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w2')));
select ok((select wert -> 'beleg' @> '{"stand": "unterzeichnet", "nummer": "T97-W2"}'
             and wert -> 'beleg' -> 'unterzeichner' -> 0 @> '{"weg": "papier"}'
             and wert -> 'beleg' -> 'erklaerungen' = 'null'::jsonb from t where name = 'b2'),
  'Auf Papier unterschrieben: Der Beleg nennt den Papierweg und keinen Wortlaut aus dem Portal');
select ok((select wert -> 'beleg' ->> 'sha256' = repeat('b', 64) from t where name = 'b2'),
  'Auch auf dem Papierweg gehört der Beleg zu genau einer Fassung');

-- ---------- Eine weitere Person fällt weg: der Vertrag schliesst ab ----------
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000097f3', 'T97-W3', '00000000-0000-0000-0000-0000000097c1', 'halora', 'versendet');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/b3.pdf');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('w3', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f3', 'halora/b3.pdf', repeat('c', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000097b1'));
insert into t values ('mit', to_jsonb(public.portal_unterzeichner_setzen((select (wert ->> 'id')::uuid from t where name = 'w3'),
  '00000000-0000-0000-0000-000000009791', 'miteigentuemer')));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c9', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w3'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w3'), (select wert ->> 'code' from t where name = 'c9'));
reset role;
select isnt((select status from public.werkvertraege where id = '00000000-0000-0000-0000-0000000097f3'), 'unterschrieben',
  'Solange die zweite Person offen ist, ist der Vertrag nicht abgeschlossen');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select public.portal_unterzeichner_entfernen((select (wert #>> '{}')::uuid from t where name = 'mit'));
reset role;
select is((select status from public.werkvertraege where id = '00000000-0000-0000-0000-0000000097f3'), 'unterschrieben',
  'Fällt die zweite Person weg und alle anderen haben unterschrieben, ist der Vertrag abgeschlossen');

select * from finish();
rollback;
