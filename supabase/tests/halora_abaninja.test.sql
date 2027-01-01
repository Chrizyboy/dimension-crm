-- Prüft Halora und AbaNinja (Chris 1.1.2027): Lieferantenrechnungen geben Chris oder Andy frei (nie wer hochlädt),
-- danach Mail an die eigene Belegadresse von Halora (nie die von Dimension, nachgeholt wenn sie später kommt).
-- Kundenrechnungen stellt im Mandat Halora nur, wer freigibt; der Zeitplan findet sie für AbaNinja.
-- Ausführen: npm run db:test
begin;
select plan(15);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000ab7a1', 'ha-chris@test.local'),
  ('00000000-0000-0000-0000-0000000ab7a2', 'ha-andy@test.local'),
  ('00000000-0000-0000-0000-0000000ab7a3', 'ha-davis@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000ab7b1', 'ha_chris', 'Chris Halora', '00000000-0000-0000-0000-0000000ab7a1', 'admin',
   '{admin,finanzen}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ab7b2', 'ha_andy', 'Andy Halora', '00000000-0000-0000-0000-0000000ab7a2', 'verkauf',
   '{finanzen}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000ab7b3', 'ha_davis', 'Davis Halora', '00000000-0000-0000-0000-0000000ab7a3', 'innendienst',
   '{finanzen}', '{halora}', 'halora');
update public.einstellungen
   set wert = jsonb_set(jsonb_set(wert, '{eingang}', coalesce(wert -> 'eingang', '{}') || jsonb_build_object(
         'abaninja_mail', 'belege-dimension@abaninja.test',
         'mandate', jsonb_build_object('halora', jsonb_build_object(
           'pruefer_ids', '["00000000-0000-0000-0000-0000000ab7b1", "00000000-0000-0000-0000-0000000ab7b2"]'::jsonb)))),
       '{rechnung_freigabe}', '{"mandate": {"halora": {"person_ids": ["00000000-0000-0000-0000-0000000ab7b1", "00000000-0000-0000-0000-0000000ab7b2"]}}}')
 where schluessel = 'finanzen';

-- 1. Freigebende je Mandat
select is((select array_agg(x order by x) from unnest(intern.eingang_pruefer('halora')) x),
  array['00000000-0000-0000-0000-0000000ab7b1', '00000000-0000-0000-0000-0000000ab7b2']::uuid[],
  'Halora: Chris und Andy geben Lieferantenrechnungen frei');
select ok(not ('00000000-0000-0000-0000-0000000ab7b2'::uuid = any (intern.eingang_pruefer('dimension'))),
  'Dimension bleibt bei der eigenen Liste');
select is(intern.eingang_belegadresse('halora'), null, 'Halora nimmt nie die Belegadresse von Dimension');
select is(intern.eingang_belegadresse('dimension'), 'belege-dimension@abaninja.test', 'Dimension unverändert');

-- 2. Lieferantenrechnung im Mandat Halora: Davis lädt hoch, Andy gibt frei, ohne Belegadresse noch keine Mail
insert into public.dokumente (id, name, mime_typ, ordner, speicher, speicher_pfad, bezug_tabelle, mandant) values
  ('00000000-0000-0000-0000-0000000ab7d1', 'scan.pdf', 'application/pdf', 'eingang', 'intern', 'eingang/h/scan.pdf',
   'eingangsrechnungen', 'halora');
create temp table t_e (id uuid) on commit drop;
grant all on t_e to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab7a3", "role": "authenticated"}', true);
insert into t_e select public.eingang_hochladen(null, jsonb_build_object(
  'lieferant', 'Solar Grosshandel AG', 'nummer', 'SG-77', 'datum', '2026-12-20', 'faellig_am', '2027-01-19',
  'betrag_rappen', 1250000, 'grund', 'Module', 'dokument_id', '00000000-0000-0000-0000-0000000ab7d1'));
select is((select mandant from public.eingangsrechnungen where id = (select id from t_e)), 'halora', 'liegt im Mandat Halora');
select throws_ok(format('select public.eingang_visieren(%L, true, null)', (select id from t_e)),
  'P0001', 'finanzen.nicht_dein_visum', 'Davis (hat hochgeladen, nicht freigebend) gibt nicht frei');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab7a2", "role": "authenticated"}', true);
select is(public.eingang_visieren((select id from t_e), true, null), 'bereit', 'Andy gibt frei');
reset role;
select is((select count(*)::int from public.ausgangskorb where bezug_id = (select id from t_e)), 0,
  'ohne Belegadresse von Halora geht nichts an Dimension');

-- 3. Belegadresse von Halora eingetragen (Chris, Administration): der freigegebene Beleg geht nach, im Mandat Halora
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab7a1", "role": "authenticated"}', true);
update public.einstellungen set wert = jsonb_set(wert, '{eingang,mandate,halora,abaninja_mail}', '"belege-halora@abaninja.test"')
 where schluessel = 'finanzen';
select is((select an || '|' || status || '|' || mandant from public.ausgangskorb where bezug_id = (select id from t_e)),
  'belege-halora@abaninja.test|freigegeben|halora', 'Beleg geht an AbaNinja von Halora, freigegeben');

-- 4. Kundenrechnung Halora: Davis darf nicht stellen, Chris schon (Freigabe gemerkt)
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000ab7c1', 'Hanna', 'Kundin', 'hanna@beispiel.test', 'halora');
insert into public.rechnungen (id, art, status, kontakt_id, firma_id, titel, positionen, inkl_mwst, mandant) values
  ('00000000-0000-0000-0000-0000000ab7e1', 'teilzahlung', 'entwurf', '00000000-0000-0000-0000-0000000ab7c1',
   (select id from public.firmen where kuerzel = 'halora'), 'Anzahlung', '[{"text": "Anzahlung", "preis_rappen": 1000000}]',
   true, 'halora');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab7a3", "role": "authenticated"}', true);
select ok(not public.rechnung_darf_freigeben(), 'Davis darf Halora-Rechnungen nicht freigeben');
select throws_ok($$ select public.rechnung_stellen('00000000-0000-0000-0000-0000000ab7e1') $$,
  'P0001', 'finanzen.rechnung_freigabe', 'Davis stellt keine Halora-Rechnung');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ab7a1", "role": "authenticated"}', true);
select ok(public.rechnung_stellen('00000000-0000-0000-0000-0000000ab7e1') is not null, 'Chris gibt frei und stellt');
reset role;
select is((select freigegeben_von from public.rechnungen where id = '00000000-0000-0000-0000-0000000ab7e1'),
  '00000000-0000-0000-0000-0000000ab7b1'::uuid, 'Freigabe gemerkt');

-- 5. Zeitplan findet sie für AbaNinja, nach einem Fehler erst wieder nach 6 Stunden
select ok('00000000-0000-0000-0000-0000000ab7e1'::uuid = any (public.abaninja_zu_uebergeben('halora'))
  and not ('00000000-0000-0000-0000-0000000ab7e1'::uuid = any (public.abaninja_zu_uebergeben('dimension'))),
  'nur im Zeitplan von Halora');
select public.abaninja_uebergabe_fehler('00000000-0000-0000-0000-0000000ab7e1', 'nicht_verknuepft');
select ok(not ('00000000-0000-0000-0000-0000000ab7e1'::uuid = any (public.abaninja_zu_uebergeben('halora'))),
  'nach einem Fehler vorerst nicht mehr, Fehler in der Akte');

select * from finish();
rollback;
