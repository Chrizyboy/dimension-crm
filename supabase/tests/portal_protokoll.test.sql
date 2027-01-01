-- Kundenportal: Inbetriebnahme-Protokoll unter «Unterlagen» (Chris, 1.1.2027). Der Kunde sieht es erst nach der
-- Freigabe, nur für seine Gebäude, und nicht mehr, sobald der Rapport wieder geöffnet wird.
-- Ausführen: npm run db:test
begin;
select plan(19);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'protokoll-leitung@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'protokoll-fremd@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'prot_a', 'Paul Projekt', '00000000-0000-0000-0000-0000000097a1', 'projektleitung', '{preise}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'prot_b', 'Dora Dimension', '00000000-0000-0000-0000-0000000097a2', 'projektleitung', '{preise}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Ida', 'Inbetrieb', 'ida@portal-protokoll.test', 'halora'),
  ('00000000-0000-0000-0000-0000000097c2', 'Nora', 'Nachbarin', 'nora@portal-protokoll.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Protokollweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d2', '00000000-0000-0000-0000-0000000097c2', 'Nebenweg 2', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c1', 'ida@portal-protokoll.test', 'de', 'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097c2', 'nora@portal-protokoll.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'eigentuemer', 'halora'),
  ('00000000-0000-0000-0000-000000009792', '00000000-0000-0000-0000-0000000097d2', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-P1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'halora', 'Solaranlage Protokollweg');
insert into public.rapporte (id, projekt_id, art, datum, nummer, abgeschlossen_am, notiz_intern, mandant) values
  ('00000000-0000-0000-0000-000000009711', '00000000-0000-0000-0000-0000000097e1', 'ibn', current_date - 2, 'T97-IBN', now() - interval '1 day',
   'Kunde zahlt meist spät', 'halora'),
  ('00000000-0000-0000-0000-000000009712', '00000000-0000-0000-0000-0000000097e1', 'montage', current_date - 5, 'T97-MON', now() - interval '4 days',
   null, 'halora'),
  ('00000000-0000-0000-0000-000000009713', '00000000-0000-0000-0000-0000000097e1', 'ibn', current_date, 'T97-OFFEN', null, null, 'halora');
insert into public.dokumente (id, name, mime_typ, ordner, speicher, speicher_pfad, bezug_tabelle, bezug_id, mandant) values
  ('00000000-0000-0000-0000-0000000097f1', 'Rapport-T97-IBN.pdf', 'application/pdf', 'rapport_pdf', 'intern', 'rapporte/x/ibn.pdf', 'rapporte',
   '00000000-0000-0000-0000-000000009711', 'halora'),
  ('00000000-0000-0000-0000-0000000097f2', 'Rapport-T97-MON.pdf', 'application/pdf', 'rapport_pdf', 'intern', 'rapporte/x/mon.pdf', 'rapporte',
   '00000000-0000-0000-0000-000000009712', 'halora'),
  ('00000000-0000-0000-0000-0000000097f3', 'Foto.jpg', 'image/jpeg', 'fotos', 'intern', 'rapporte/x/foto.jpg', 'rapporte',
   '00000000-0000-0000-0000-000000009711', 'halora');

create function pg_temp.z(p uuid default '00000000-0000-0000-0000-000000009791') returns jsonb
  language sql as $$ select intern.portal_sicht_ganz(p) $$;

select is(pg_temp.z() -> 'protokolle', '[]'::jsonb, 'Ohne Freigabe steht kein Protokoll im Portal');

-- ---------- Freigeben in Halora Work ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select ok(public.rapport_portal_stand('00000000-0000-0000-0000-000000009711') @> '{"moeglich": true}'
          and public.rapport_portal_stand('00000000-0000-0000-0000-000000009711') ->> 'freigegeben_am' is null,
  'Abgeschlossener IBN-Rapport: Freigabe ist möglich, noch nicht erfolgt');
select ok(public.rapport_portal_stand('00000000-0000-0000-0000-000000009712') = '{"moeglich": false}'::jsonb,
  'Montage-Rapport: keine Freigabe fürs Portal');
select ok(public.rapport_portal_stand('00000000-0000-0000-0000-000000009713') @> '{"moeglich": false}',
  'Offener IBN-Rapport: noch nicht möglich');
select throws_ok($$ select public.rapport_portal_freigeben('00000000-0000-0000-0000-000000009712', '00000000-0000-0000-0000-0000000097f2') $$,
  'P0001', 'protokoll.nicht_bereit', 'Ein Montage-Rapport lässt sich nicht freigeben');
select throws_ok($$ select public.rapport_portal_freigeben('00000000-0000-0000-0000-000000009711', '00000000-0000-0000-0000-0000000097f2') $$,
  'P0001', 'fassung.datei_fehlt', 'Das PDF eines anderen Rapports geht nicht');
select throws_ok($$ select public.rapport_portal_freigeben('00000000-0000-0000-0000-000000009711', '00000000-0000-0000-0000-0000000097f3') $$,
  'P0001', 'fassung.datei_fehlt', 'Ein Foto ist kein Protokoll');
select ok(public.rapport_portal_freigeben('00000000-0000-0000-0000-000000009711', '00000000-0000-0000-0000-0000000097f1') @> '{"ok": true}',
  'Das eigene PDF des IBN-Rapports lässt sich freigeben');
select ok(public.rapport_portal_stand('00000000-0000-0000-0000-000000009711') @> '{"freigegeben_von": "Paul Projekt"}',
  'Die Akte zeigt, wer freigegeben hat');
reset role;
select ok(exists (select 1 from public.aktivitaeten a where a.kontakt_id = '00000000-0000-0000-0000-0000000097c1'
                     and a.text = 'Inbetriebnahme-Protokoll T97-IBN fürs Kundenportal freigegeben'),
  'Die Freigabe steht im Verlauf des Kunden');

-- Eine Person ohne das Mandat Halora sieht den Rapport nicht und gibt nichts frei.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select throws_ok($$ select public.rapport_portal_zurueckziehen('00000000-0000-0000-0000-000000009711') $$,
  'P0002', 'baustelle.rapport_nicht_gefunden', 'Aus dem anderen Mandat gibt es diesen Rapport nicht');
reset role;
select set_config('request.jwt.claims', '', true);

-- ---------- Im Portal ----------
select ok((select jsonb_array_length(p) = 1 and p -> 0 @> '{"id": "00000000-0000-0000-0000-000000009711", "nummer": "T97-IBN", "projekt": "T97-P1"}'
             and (p -> 0 ->> 'datum')::date = current_date - 2 from (select pg_temp.z() -> 'protokolle' as p) x),
  'Die Kundin sieht genau ihr Protokoll mit Datum und Projekt');
select ok((select not z::text like '%zahlt meist%' and not z::text like '%rapporte/x%' from (select pg_temp.z() -> 'protokolle' as z) x),
  'Keine interne Notiz und kein Speicherpfad in der Sicht');
select is(pg_temp.z('00000000-0000-0000-0000-000000009792') -> 'protokolle', '[]'::jsonb, 'Die Nachbarin sieht es nicht');

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'ida@portal-protokoll.test'));
insert into t values ('an', public.portal_anmelden('halora', 'ida@portal-protokoll.test', (select wert ->> 'code' from t where name = 'code')));
insert into t values ('code2', public.portal_code_anfordern('halora', 'nora@portal-protokoll.test'));
insert into t values ('an2', public.portal_anmelden('halora', 'nora@portal-protokoll.test', (select wert ->> 'code' from t where name = 'code2')));
select ok((select d @> '{"pfad": "rapporte/x/ibn.pdf", "titel": "Inbetriebnahme-Protokoll T97-IBN"}' from public.portal_protokoll_datei(
             (select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009711') d),
  'Die Kundin bekommt den Pfad ihres Protokolls');
select throws_ok($$ select public.portal_protokoll_datei((select wert ->> 'token' from t where name = 'an2'), '00000000-0000-0000-0000-000000009711') $$,
  'P0002', 'portal.dokument_unbekannt', 'Die Nachbarin bekommt es auch mit der Kennung nicht');
select throws_ok($$ select public.portal_protokoll_datei((select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009712') $$,
  'P0002', 'portal.dokument_unbekannt', 'Ein Montage-Rapport ist nie zu haben');
reset role;

-- ---------- Rapport wieder geöffnet: das Protokoll verschwindet von selbst ----------
update public.rapporte set abgeschlossen_am = null where id = '00000000-0000-0000-0000-000000009711';
select ok(not exists (select 1 from intern.portal_protokolle where rapport_id = '00000000-0000-0000-0000-000000009711')
          and pg_temp.z() -> 'protokolle' = '[]'::jsonb,
  'Wieder geöffnet: nicht mehr im Portal, die Freigabe ist weg');
set local role service_role;
select throws_ok($$ select public.portal_protokoll_datei((select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009711') $$,
  'P0002', 'portal.dokument_unbekannt', 'Und die Datei gibt es danach nicht mehr');
reset role;

select * from finish();
rollback;
