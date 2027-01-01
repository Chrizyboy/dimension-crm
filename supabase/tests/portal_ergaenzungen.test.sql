-- Kundenportal, Ergänzungen 1, 4 und 5 (Chris, 1.1.2027): eigene Uploads ansehen und zurückziehen, Foto zur
-- Störungsmeldung, Rückfrage auf eine Antwort.
-- Ausführen: npm run db:test
begin;
select plan(40);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000096a1', 'ergaenzung-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000096b1', 'erg_a', 'Erna Ergänzung', '00000000-0000-0000-0000-0000000096a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000096c1', 'Paula', 'Probe', 'paula@portal-ergaenzung.test', 'de', 'halora', '00000000-0000-0000-0000-0000000096b1'),
  ('00000000-0000-0000-0000-0000000096c2', 'Fremd', 'Probe', 'fremd@portal-ergaenzung.test', 'de', 'halora', null);
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000096d1', '00000000-0000-0000-0000-0000000096c1', 'Probeweg 11', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000096d2', '00000000-0000-0000-0000-0000000096c2', 'Fremdweg 2', '5630', 'Muri', 'halora');
insert into public.anlagen (id, objekt_id, leistung_kwp, mandant) values
  ('00000000-0000-0000-0000-0000000096f1', '00000000-0000-0000-0000-0000000096d1', 9.9, 'halora');
update public.einstellungen
   set wert = jsonb_set(jsonb_set(jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"]}',
         '{upload,pro_tag}', '20'), '{upload,pro_anliegen}', '2'), '{anliegen,pro_tag}', '20')
 where schluessel = 'portal';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000096c1'));
insert into t values ('zf', public.portal_einladen('00000000-0000-0000-0000-0000000096c2'));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c1', public.portal_code_anfordern('halora', 'paula@portal-ergaenzung.test'));
insert into t values ('a1', public.portal_anmelden('halora', 'paula@portal-ergaenzung.test', (select wert ->> 'code' from t where name = 'c1')));
insert into t values ('c2', public.portal_code_anfordern('halora', 'fremd@portal-ergaenzung.test'));
insert into t values ('a2', public.portal_anmelden('halora', 'fremd@portal-ergaenzung.test', (select wert ->> 'code' from t where name = 'c2')));

-- Vier Dateien von Paula, alle angekommen: eine Stromrechnung und drei Fotos.
select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  ('00000000-0000-0000-0000-0000000096e' || n)::uuid, case n when 1 then 'stromrechnung' else 'foto' end,
  case n when 1 then 'Strom.pdf' else 'Foto' || n || '.jpg' end, case n when 1 then 'application/pdf' else 'image/jpeg' end, 1000)
  from generate_series(1, 4) n;
reset role;
insert into storage.objects (bucket_id, name, metadata)
select 'dokumente', u.pfad, '{"size": 1000}' from public.portal_uploads u where u.kontakt_id = '00000000-0000-0000-0000-0000000096c1';
set local role service_role;
select public.portal_upload_abschliessen((select wert ->> 'token' from t where name = 'a1'), ('00000000-0000-0000-0000-0000000096e' || n)::uuid)
  from generate_series(1, 4) n;

-- ---------- 1. Eigene Uploads ansehen und zurückziehen ----------
select is((select public.portal_upload_datei((select wert ->> 'token' from t where name = 'a1'), '00000000-0000-0000-0000-0000000096e1')),
  '{"pfad": "portal/halora/00000000-0000-0000-0000-0000000096c1/00000000-0000-0000-0000-0000000096e1.pdf", "titel": "Strom.pdf"}'::jsonb,
  'Paula kann ihre Datei wieder öffnen: Ablageort und Name');
select throws_ok($$ select public.portal_upload_datei((select wert ->> 'token' from t where name = 'a2'), '00000000-0000-0000-0000-0000000096e1') $$,
  'P0002', 'portal.upload_unbekannt', 'Eine fremde Person kommt nicht an die Datei');
select throws_ok($$ select public.portal_upload_zurueckziehen((select wert ->> 'token' from t where name = 'a2'), '00000000-0000-0000-0000-0000000096e1') $$,
  'P0002', 'portal.upload_unbekannt', 'und kann sie nicht zurückziehen');
select ok((select public.portal_upload_zurueckziehen((select wert ->> 'token' from t where name = 'a1'), '00000000-0000-0000-0000-0000000096e1')
             @> '{"ok": true, "doppelt": false}'), 'Paula zieht die Stromrechnung zurück');
select ok((select d.geloescht_am is not null from public.dokumente d join public.portal_uploads u on u.dokument_id = d.id
            where u.id = '00000000-0000-0000-0000-0000000096e1'),
  'Das Dokument liegt in Halora Work im Papierkorb (nicht gelöscht)');
select ok(exists (select 1 from storage.objects o join public.portal_uploads u on u.pfad = o.name
                   where u.id = '00000000-0000-0000-0000-0000000096e1'), 'Die Datei selbst bleibt im Speicher');
select is((select count(*)::int from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'uploads') x
            where x ->> 'id' = '00000000-0000-0000-0000-0000000096e1'), 0, 'Im Portal steht sie nicht mehr');
select throws_ok($$ select public.portal_upload_datei((select wert ->> 'token' from t where name = 'a1'), '00000000-0000-0000-0000-0000000096e1') $$,
  'P0002', 'portal.upload_unbekannt', 'und lässt sich nicht mehr öffnen');
select ok((select public.portal_upload_zurueckziehen((select wert ->> 'token' from t where name = 'a1'), '00000000-0000-0000-0000-0000000096e1')
             @> '{"ok": true, "doppelt": true}'), 'Nochmals zurückziehen ändert nichts');
reset role;
select is((select count(*)::int from public.aktivitaeten v where v.kontakt_id = '00000000-0000-0000-0000-0000000096c1'
            and v.text = 'Im Kundenportal zurückgezogen: Strom.pdf (liegt im Papierkorb)'), 1,
  'Im Verlauf der Kundin steht es genau einmal');
set local role service_role;

-- ---------- 4. Foto zur Störungsmeldung ----------
insert into t values ('s1', public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', 'stoerung', 'Der Wechselrichter blinkt rot.', null, null));
insert into t values ('n1', public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009602', 'nachricht', 'Wann kommt der Zähler?', null, null));
select ok((select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e2') @> '{"ok": true, "doppelt": false}'),
  'Das Foto hängt an der Störungsmeldung');
select ok((select d.bezug_tabelle = 'service_faelle' and d.bezug_id = a.service_fall_id and d.geloescht_am is null
             from public.portal_uploads u join public.dokumente d on d.id = u.dokument_id
             join public.portal_anliegen a on a.id = u.anliegen_id
            where u.id = '00000000-0000-0000-0000-0000000096e2'),
  'Das Dokument liegt jetzt beim Service-Fall, wo die Technik es sieht');
select ok((select f.verlauf @> '[{"text": "Foto aus dem Kundenportal: Foto2.jpg"}]'
             from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009601'), 'Im Verlauf des Falls steht das Foto');
select ok((select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e2') @> '{"ok": true, "doppelt": true}'),
  'Dasselbe Foto nochmals anhängen ändert nichts');
select is((select jsonb_array_length(f.verlauf) from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009601'), 2, 'und steht nicht zweimal im Verlauf');
select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e3');
select throws_ok($$ select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e4') $$,
  'P0001', 'portal.anhang_viele', 'Mehr Fotos als eingestellt (hier zwei) nimmt eine Meldung nicht');
select throws_ok($$ select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009602', '00000000-0000-0000-0000-0000000096e4') $$,
  'P0002', 'portal.anliegen_unbekannt', 'An eine gewöhnliche Nachricht lässt sich kein Foto hängen');
select throws_ok($$ select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e4') $$,
  'P0002', 'portal.anliegen_unbekannt', 'Eine fremde Person hängt nichts an Paulas Meldung');
select ok((select x -> 'anhaenge' @> '[{"name": "Foto2.jpg"}, {"name": "Foto3.jpg"}]' and jsonb_array_length(x -> 'anhaenge') = 2
             from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'anliegen') x
            where x ->> 'id' = '00000000-0000-0000-0000-000000009601'), 'Paula sieht bei der Meldung ihre zwei Fotos');
select ok((select (public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'upload' ->> 'pro_anliegen')::int = 2),
  'Das Portal kennt die Höchstzahl aus den Einstellungen');
select ok((select public.portal_upload_zurueckziehen((select wert ->> 'token' from t where name = 'a1'), '00000000-0000-0000-0000-0000000096e3')
             @> '{"ok": true}'), 'Ein Foto zur Meldung lässt sich zurückziehen');
select ok((select f.verlauf @> '[{"text": "Foto im Kundenportal zurückgezogen: Foto3.jpg"}]'
             from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009601'), 'Der Fall erfährt davon');
select ok((select public.portal_anliegen_anhang((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009601', '00000000-0000-0000-0000-0000000096e4') @> '{"ok": true, "doppelt": false}'),
  'Danach hat wieder eines Platz');

-- ---------- 5. Rückfrage auf eine Antwort ----------
select throws_ok($$ select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009611', '00000000-0000-0000-0000-000000009602', 'Und wann genau?') $$,
  'P0001', 'portal.rueckfrage_offen', 'Ohne Antwort gibt es keine Rückfrage');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009602', 'Der Zähler kommt in der Woche 3.', false);
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select throws_ok($$ select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-000000009611', '00000000-0000-0000-0000-000000009602', 'Und wann genau?') $$,
  'P0002', 'portal.anliegen_unbekannt', 'Eine fremde Person fragt nicht zu Paulas Thema zurück');
select throws_ok($$ select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009611', '00000000-0000-0000-0000-000000009602', ' ') $$,
  'P0001', 'portal.anliegen_text', 'Eine leere Rückfrage gibt es nicht');
insert into t values ('r1', public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009611', '00000000-0000-0000-0000-000000009602', 'Und an welchem Tag genau?'));
select ok((select wert @> '{"ok": true, "doppelt": false}' and wert ->> 'rueckmeldung_bis' is not null from t where name = 'r1'),
  'Die Rückfrage ist angekommen, mit derselben Zusage wie jede Frage');
select ok((select a.zu_id = '00000000-0000-0000-0000-000000009602' and a.art = 'frage' and a.aufgabe_id is not null
             from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-000000009611'),
  'Sie gehört zum Thema der ersten Nachricht');
select ok((select g.person_id = '00000000-0000-0000-0000-0000000096b1' and g.quelle = 'portal' and g.bezug_tabelle = 'kontakte'
              and g.titel = 'Rückfrage aus dem Kundenportal: Paula Probe'
              and g.text like 'Und an welchem Tag genau?%Bezieht sich auf die Antwort vom %: Der Zähler kommt in der Woche 3.'
             from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-000000009611'),
  'Genau eine Aufgabe bei der Person, die geantwortet hat, mit der Antwort, auf die sie sich bezieht');
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000096b1'
            and b.titel_de = 'Rückfrage aus dem Kundenportal: Paula Probe'), 1, 'und eine Glocke');
select ok((select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009611', '00000000-0000-0000-0000-000000009602', 'Und an welchem Tag genau?') @> '{"doppelt": true}'),
  'Dieselbe Rückfrage zweimal gesendet bleibt eine');
select is((select count(*)::int from public.aufgaben g where g.titel = 'Rückfrage aus dem Kundenportal: Paula Probe'), 1,
  'mit einer Aufgabe');
select throws_ok($$ select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009612', '00000000-0000-0000-0000-000000009602', 'Noch etwas') $$,
  'P0001', 'portal.rueckfrage_offen', 'Solange eine Rückfrage offen ist, gibt es keine zweite');
select ok((select x @> '{"zu_id": "00000000-0000-0000-0000-000000009602", "stand": "offen", "ich": true}'
             from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'anliegen') x
            where x ->> 'id' = '00000000-0000-0000-0000-000000009611'), 'Paula sieht ihre Rückfrage beim Thema, Stand offen');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select throws_ok($$ select public.aufgabe_erledigen((select aufgabe_id from public.portal_anliegen where id = '00000000-0000-0000-0000-000000009611'), null) $$,
  'P0001', 'portal.antwort_fehlt', 'Die Aufgabe lässt sich nicht abhaken, ohne der Kundin zu antworten');
select public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009611', 'Am Dienstag, 19. Januar.', false);
select ok((select g.erledigt_am is not null from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-000000009611'), 'Mit der Antwort ist die Aufgabe erledigt');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('r2', public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009612', '00000000-0000-0000-0000-000000009611', 'Danke, und um welche Zeit?'));
select ok((select a.zu_id = '00000000-0000-0000-0000-000000009602' from public.portal_anliegen a
            where a.id = '00000000-0000-0000-0000-000000009612'),
  'Eine Rückfrage auf die zweite Antwort bleibt beim selben Thema');

-- Rückfrage zu einer Störung: bleibt am Service-Fall.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009601', 'Bitte einmal aus- und einschalten.', false);
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select public.portal_anliegen_rueckfrage((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-000000009613', '00000000-0000-0000-0000-000000009601', 'Das hat nicht geholfen.');
select ok((select g.bezug_tabelle = 'service_faelle' and g.bezug_id = a.service_fall_id
             from public.portal_anliegen a join public.aufgaben g on g.id = a.aufgabe_id
            where a.id = '00000000-0000-0000-0000-000000009613'), 'Die Aufgabe zur Rückfrage hängt am Service-Fall');
select ok((select f.verlauf @> '[{"text": "Rückfrage im Kundenportal von Paula Probe: Das hat nicht geholfen."}]'
             from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009613'), 'und steht im Verlauf des Falls');
select ok((select x @> '{"stand": "offen"}' and x -> 'nummer' = 'null'::jsonb
             from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'anliegen') x
            where x ->> 'id' = '00000000-0000-0000-0000-000000009613'),
  'Die Rückfrage hat ihren eigenen Stand, nicht den des Falls');

select * from finish();
rollback;
