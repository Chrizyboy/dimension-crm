-- Kundenportal Stufe 1 Teil 9 (Entscheid 0074): Unterlagen vom Kunden (Stromrechnung, Fotos).
-- Ausführen: npm run db:test
begin;
select plan(27);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000099a1', 'upload-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000099b1', 'upl_a', 'Ursula Upload', '00000000-0000-0000-0000-0000000099a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000099c1', 'Paula', 'Probe', 'paula@portal-upload.test', 'de', 'halora', '00000000-0000-0000-0000-0000000099b1'),
  ('00000000-0000-0000-0000-0000000099c2', 'Fremd', 'Probe', 'fremd@portal-upload.test', 'de', 'halora', null);
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000099d1', '00000000-0000-0000-0000-0000000099c1', 'Probeweg 11', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000099d2', '00000000-0000-0000-0000-0000000099c2', 'Fremdweg 2', '5630', 'Muri', 'halora');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"]}', '{upload,pro_tag}', '3')
 where schluessel = 'portal';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000099a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000099c1'));
insert into t values ('zf', public.portal_einladen('00000000-0000-0000-0000-0000000099c2'));

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c1', public.portal_code_anfordern('halora', 'paula@portal-upload.test'));
insert into t values ('a1', public.portal_anmelden('halora', 'paula@portal-upload.test', (select wert ->> 'code' from t where name = 'c1')));
insert into t values ('c2', public.portal_code_anfordern('halora', 'fremd@portal-upload.test'));
insert into t values ('a2', public.portal_anmelden('halora', 'fremd@portal-upload.test', (select wert ->> 'code' from t where name = 'c2')));

select is((select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'upload'),
  '{"max_mb": 15, "typen": ["application/pdf", "image/jpeg", "image/png", "image/webp"], "pro_anliegen": 3}'::jsonb,
  'Die Sicht nennt Grösse, erlaubte Dateitypen und wie viele Fotos eine Meldung nimmt');

-- ---------- Schritt 1: beginnen ----------
insert into t values ('b1', public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1', 'stromrechnung', 'C:\Users\Paula\Strom<2026>.pdf', 'application/pdf', 240000));
select ok((select wert @> '{"ok": true, "fertig": false, "vorhanden": false}' from t where name = 'b1'),
  'Die Stromrechnung ist vorgemerkt');
select is((select wert ->> 'pfad' from t where name = 'b1'),
  'portal/halora/00000000-0000-0000-0000-0000000099c1/00000000-0000-0000-0000-0000000099e1.pdf',
  'Der Ablageort enthält nur IDs, keinen Namen');
select is((select name from public.portal_uploads where id = '00000000-0000-0000-0000-0000000099e1'), 'Strom2026.pdf',
  'Der Dateiname ist ohne Pfad und ohne Sonderzeichen gemerkt');
select is((select objekt_id from public.portal_uploads where id = '00000000-0000-0000-0000-0000000099e1'),
  '00000000-0000-0000-0000-0000000099d1'::uuid, 'Bei einem einzigen Gebäude gehört die Datei zu diesem');
select is((select count(*)::int from public.dokumente where bezug_id = '00000000-0000-0000-0000-0000000099c1'), 0,
  'In der Kundenakte steht noch nichts');
select ok((select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1', 'foto', 'anders.jpg', 'image/jpeg', 5) @> (select wert from t where name = 'b1')),
  'Dieselbe ID nochmals gibt denselben Ablageort, nichts wird überschrieben');
select is((select count(*)::int from public.portal_uploads where zugang_id = (select (wert ->> 'zugang_id')::uuid from t where name = 'zu')), 1,
  'und es bleibt eine Zeile');

select throws_ok($$ select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e2', 'foto', 'x.exe', 'application/x-msdownload', 100) $$,
  'P0001', 'portal.upload_typ', 'Programme und andere Dateitypen werden abgelehnt');
select throws_ok($$ select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e2', 'foto', 'gross.jpg', 'image/jpeg', 16 * 1048576) $$,
  'P0001', 'portal.upload_gross', 'Mehr als 15 MB geht nicht');
select throws_ok($$ select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e2', 'vertrag', 'x.pdf', 'application/pdf', 100) $$,
  'P0001', 'portal.upload_art', 'Nur die drei bekannten Arten');
select throws_ok($$ select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e2', 'foto', 'x.jpg', 'image/jpeg', 100, '00000000-0000-0000-0000-0000000099d2') $$,
  '42501', 'portal.nicht_berechtigt', 'Ein fremdes Gebäude lässt sich nicht wählen');
select throws_ok($$ select public.portal_upload_beginnen('kein-token',
  '00000000-0000-0000-0000-0000000099e2', 'foto', 'x.jpg', 'image/jpeg', 100) $$,
  '28000', 'portal.sitzung', 'Ohne Sitzung geht nichts');
select throws_ok($$ select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-0000000099e1', 'foto', 'x.jpg', 'image/jpeg', 100) $$,
  'P0002', 'portal.upload_unbekannt', 'Eine fremde Person kommt mit derselben ID nicht an die Datei');

-- ---------- Schritt 2: abschliessen ----------
select throws_ok($$ select public.portal_upload_abschliessen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1') $$,
  'P0002', 'portal.upload_fehlt', 'Ohne Datei im Speicher entsteht kein Dokument');
reset role;
insert into storage.objects (bucket_id, name, metadata) values
  ('dokumente', 'portal/halora/00000000-0000-0000-0000-0000000099c1/00000000-0000-0000-0000-0000000099e1.pdf',
   '{"size": 238112, "mimetype": "application/pdf"}');
set local role service_role;
select ok((select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1', 'stromrechnung', 'Strom.pdf', 'application/pdf', 240000) @> '{"vorhanden": true, "fertig": false}'),
  'Nach einem Abbruch weiss das Portal, dass die Datei schon da ist');
select throws_ok($$ select public.portal_upload_abschliessen((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-0000000099e1') $$,
  'P0002', 'portal.upload_unbekannt', 'Abschliessen kann nur, wer hochgeladen hat');
insert into t values ('f1', public.portal_upload_abschliessen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1'));
select ok((select wert @> '{"ok": true, "doppelt": false}' from t where name = 'f1'), 'Die Datei ist abgeschlossen');
select ok((select d.name = 'Stromrechnung: Strom2026.pdf' and d.ordner = 'kundenportal' and d.speicher = 'intern'
              and d.bytes = 238112 and d.mime_typ = 'application/pdf' and d.mandant = 'halora'
              and d.hochgeladen_von = 'Kundenportal: Paula Probe'
              and d.speicher_pfad = 'portal/halora/00000000-0000-0000-0000-0000000099c1/00000000-0000-0000-0000-0000000099e1.pdf'
             from public.dokumente d
            where d.bezug_tabelle = 'kontakte' and d.bezug_id = '00000000-0000-0000-0000-0000000099c1'),
  'In der Kundenakte liegt genau dieses Dokument, mit der wirklichen Grösse und im Mandat Halora');
select is((select count(*)::int from public.benachrichtigungen b
            where b.person_id = '00000000-0000-0000-0000-0000000099b1' and b.titel_de = 'Stromrechnung aus dem Kundenportal: Paula Probe'
              and b.ziel = '/customers?kunde=00000000-0000-0000-0000-0000000099c1'), 1,
  'Die betreuende Person bekommt eine Glocke mit Link zur Kundenakte');
select ok((select public.portal_upload_abschliessen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e1') @> '{"ok": true, "doppelt": true}'), 'Nochmals abschliessen ändert nichts');
select is((select count(*)::int from public.dokumente where bezug_id = '00000000-0000-0000-0000-0000000099c1'), 1,
  'Es bleibt ein Dokument');
select is((select count(*)::int from public.benachrichtigungen b
            where b.person_id = '00000000-0000-0000-0000-0000000099b1' and b.titel_de like '%aus dem Kundenportal: Paula Probe'), 1,
  'und eine Glocke');
select ok((select wert -> 'uploads' -> 0 @> '{"art": "stromrechnung", "name": "Strom2026.pdf", "bytes": 238112}'
              and jsonb_array_length(wert -> 'uploads') = 1
             from (select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) as wert) s),
  'Paula sieht im Portal, was sie hochgeladen hat');
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a2')) -> 'uploads')), 0,
  'Die andere Person sieht davon nichts');
reset role;
select is((select count(*)::int from intern.portal_protokoll p
            where p.zugang_id = (select (wert ->> 'zugang_id')::uuid from t where name = 'zu') and p.was = 'upload'), 1,
  'Im Protokoll des Zugangs steht der Upload genau einmal');
set local role service_role;

-- ---------- Tagesmenge ----------
select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e3', 'foto', 'a.jpg', 'image/jpeg', 100);
select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e4', 'foto', 'b.jpg', 'image/jpeg', 100);
select ok((select public.portal_upload_beginnen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000099e5', 'foto', 'c.jpg', 'image/jpeg', 100) @> '{"ok": false, "grund": "gebremst"}'),
  'Nach der Tagesmenge ist Schluss');

select * from finish();
rollback;
