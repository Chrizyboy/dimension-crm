-- Vom Kunden unterschriebener Werkvertrag: im Mandat Halora ändern ihn nur die Zeichnenden (Chris, 2.1.2027, Karte
-- «Wähle, wer einen vom Kunden unterschriebenen Werkvertrag noch ändern darf.»: «Nur du und Andreas»).
-- Ohne Regel (Dimension) bleibt es wie bisher. Ausführen: npm run db:test
begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000a7a01', 'wf-admin@test.local'),
  ('00000000-0000-0000-0000-0000000a7a02', 'wf-zeichner@test.local'),
  ('00000000-0000-0000-0000-0000000a7a03', 'wf-berater@test.local'),
  ('00000000-0000-0000-0000-0000000a7a04', 'wf-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000a7b01', 'wf_a', 'Anna Admin', '00000000-0000-0000-0000-0000000a7a01', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000a7b02', 'wf_z', 'Zeno Zeichner', '00000000-0000-0000-0000-0000000a7a02', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000a7b03', 'wf_b', 'Beat Berater', '00000000-0000-0000-0000-0000000a7a03', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000a7b04', 'wf_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000a7a04', 'verkauf', '{}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000a7c01', 'Paula', 'Probe', 'paula@fest.test', 'halora'),
  ('00000000-0000-0000-0000-0000000a7c02', 'Denis', 'Dimension', 'denis@fest.test', 'dimension');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000a7d01', '00000000-0000-0000-0000-0000000a7c01', 'Festweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000a7d02', '00000000-0000-0000-0000-0000000a7c02', 'Festweg 2', '1630', 'Bulle', 'dimension');
insert into public.offerten (id, nummer, kontakt_id, objekt_id, titel, status, betrag_rappen, mandant) values
  ('00000000-0000-0000-0000-0000000a7e01', 'TA7-O1', '00000000-0000-0000-0000-0000000a7c01', '00000000-0000-0000-0000-0000000a7d01',
   'Solaranlage Festweg', 'offeriert', 2775000, 'halora'),
  ('00000000-0000-0000-0000-0000000a7e02', 'TA7-O2', '00000000-0000-0000-0000-0000000a7c02', '00000000-0000-0000-0000-0000000a7d02',
   'Solaranlage Bulle', 'offeriert', 2775000, 'dimension');
-- Beide Verträge hat der Kunde unterschrieben: CHF 30'000 inkl. MWST, 50/30/20.
insert into public.werkvertraege (id, nummer, offerte_id, kontakt_id, mandant, status, unterschrieben_am, betrag_rappen, angaben) values
  ('00000000-0000-0000-0000-0000000a7f01', 'TA7-W1', '00000000-0000-0000-0000-0000000a7e01', '00000000-0000-0000-0000-0000000a7c01',
   'halora', 'unterschrieben', (now() at time zone 'Europe/Zurich')::date, 3000000, '{"zahlung": {"kondition": "normal"}}'),
  ('00000000-0000-0000-0000-0000000a7f02', 'TA7-W2', '00000000-0000-0000-0000-0000000a7e02', '00000000-0000-0000-0000-0000000a7c02',
   'dimension', 'unterschrieben', (now() at time zone 'Europe/Zurich')::date, 3000000, '{"zahlung": {"kondition": "normal"}}');
update public.einstellungen e
   set wert = e.wert || jsonb_build_object('mandate', coalesce(e.wert -> 'mandate', '{}'::jsonb) || jsonb_build_object(
         'halora', coalesce(e.wert -> 'mandate' -> 'halora', '{}'::jsonb) || '{"zeichner": ["wf_z"]}'::jsonb,
         'dimension', coalesce(e.wert -> 'mandate' -> 'dimension', '{}'::jsonb) - 'zeichner'))
 where e.schluessel = 'werkvertrag';

-- ---------- Wer nicht zeichnet ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a7a03", "role": "authenticated"}', true);
select throws_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e01',
    '{"vertragswert_rappen": 3000000, "kondition": "70_30"}') $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', '«Auftrag ändern»: Der Berater stellt die Zahlungsbedingung nicht um');
select throws_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e01',
    '{"vertragswert_rappen": 2900000, "kondition": "normal"}') $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'und ändert den Preis nicht');
select lives_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e01',
    '{"vertragswert_rappen": 3000000, "kondition": "normal"}') $$,
  'Mit den Werten des Vertrags speichert er wie bisher (der Auftrag entsteht)');
select is((select count(*)::int from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-0000000a7e01' and z.geloescht_am is null), 3,
  'Der Zahlungsplan hat die drei Raten des Vertrags');
select throws_ok($$ update public.werkvertraege set betrag_rappen = 2500000 where id = '00000000-0000-0000-0000-0000000a7f01' $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'Auch direkt am Vertrag ändert er den Preis nicht');
select throws_ok($$ update public.werkvertraege set angaben = '{"zahlung": {"kondition": "70_30"}}'
                     where id = '00000000-0000-0000-0000-0000000a7f01' $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'und nicht, was darin steht');
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000a7f01', 'erstellt') $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'Er nimmt die Unterschrift nicht zurück');
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000a7f01', 'unterschrieben', '{"datum": "2026-12-01"}') $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'und setzt kein anderes Datum der Unterschrift');
select lives_ok($$ update public.werkvertraege set notiz = 'Kunde ruft wegen des Termins an' where id = '00000000-0000-0000-0000-0000000a7f01' $$,
  'Eine Notiz am Vertrag schreibt er weiterhin');

-- Auch die Administration nicht: Es zählt nur, wer zeichnet.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a7a01", "role": "authenticated"}', true);
select throws_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e01',
    '{"vertragswert_rappen": 3000000, "kondition": "70_30"}') $$,
  '42501', 'werkvertrag.aendern_nur_zeichner', 'Die Administration ändert den unterschriebenen Auftrag nicht');
reset role;
select ok((select betrag_rappen = 3000000 and angaben -> 'zahlung' ->> 'kondition' = 'normal' and status = 'unterschrieben'
             from public.werkvertraege where id = '00000000-0000-0000-0000-0000000a7f01'),
  'Der Vertrag steht da wie unterschrieben');
select is((select count(*)::int from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-0000000a7e01' and z.geloescht_am is null), 3,
  'und der Zahlungsplan ist unverändert');

-- ---------- Die Zeichnenden ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a7a02", "role": "authenticated"}', true);
select lives_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e01',
    '{"vertragswert_rappen": 3000000, "kondition": "70_30"}') $$,
  'Zeno stellt die Zahlungsbedingung um');
reset role;
select is((select count(*)::int from public.zahlungsplan z join public.projekte p on p.id = z.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-0000000a7e01' and z.geloescht_am is null), 2,
  'Der Zahlungsplan hat jetzt zwei Raten');
select ok(exists (select 1 from public.aktivitaeten a join public.projekte p on p.id = a.projekt_id
                   where p.offerte_id = '00000000-0000-0000-0000-0000000a7e01'
                     and a.text like 'Auftrag nach der Unterschrift des Kunden geändert:%'
                     and a.person_id = '00000000-0000-0000-0000-0000000a7b02'),
  'Im Verlauf steht, dass nach der Unterschrift geändert wurde und von wem');
select ok((select betrag_rappen = 3000000 and angaben -> 'zahlung' ->> 'kondition' = 'normal'
             from public.werkvertraege where id = '00000000-0000-0000-0000-0000000a7f01'),
  'Das unterschriebene Dokument bleibt, wie es ist');
set local role authenticated;
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000a7f01', 'erstellt') $$,
  'Zeno kann den Vertrag auch zurücknehmen');

-- ---------- Ohne Regel (Dimension) und ohne angemeldete Person ----------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000a7a04", "role": "authenticated"}', true);
select lives_ok($$ select public.auftrag_erstellen('00000000-0000-0000-0000-0000000a7e02',
    '{"vertragswert_rappen": 3000000, "kondition": "70_30"}') $$,
  'Dimension hat keine Zeichnenden: dort bleibt es wie bisher');
select lives_ok($$ update public.werkvertraege set betrag_rappen = 2900000 where id = '00000000-0000-0000-0000-0000000a7f02' $$,
  'auch direkt am Vertrag');
reset role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
update public.werkvertraege set status = 'unterschrieben' where id = '00000000-0000-0000-0000-0000000a7f01';
set local role service_role;
select lives_ok($$ update public.werkvertraege set unterschrift = '{"weg": "portal"}' where id = '00000000-0000-0000-0000-0000000a7f01' $$,
  'Abläufe ohne angemeldete Person (Kundenportal) sind nicht betroffen');

select * from finish();
rollback;
