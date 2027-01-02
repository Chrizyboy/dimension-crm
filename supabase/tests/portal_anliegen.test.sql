-- Kundenportal Stufe 1 Teil 7 (Entscheid 0074): Fragen und Meldungen aus dem Portal.
-- Jede Meldung ist genau ein Vorgang mit genau einer Folge im CRM, auch bei Doppelklick oder zweitem Gerät.
-- Ausführen: npm run db:test
begin;
select plan(42);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'anliegen-admin@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'anliegen-projekt@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'anl_a', 'Anton Anliegen', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'anl_p', 'Paula Projekt', '00000000-0000-0000-0000-0000000097a2', 'projektleitung', '{}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Peter', 'Probe', 'peter@portal-anliegen.test', '+41 79 555 01 23', 'halora'),
  ('00000000-0000-0000-0000-0000000097c2', 'Sandra', 'Probe', 'sandra@portal-anliegen.test', null, 'halora'),
  ('00000000-0000-0000-0000-0000000097c3', 'Fremd', 'Nachbar', 'fremd@portal-anliegen.test', null, 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Probeweg 7', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d2', '00000000-0000-0000-0000-0000000097c3', 'Fremdweg 1', '5630', 'Muri', 'halora');
insert into public.anlagen (id, objekt_id, leistung_kwp, mandant) values
  ('00000000-0000-0000-0000-0000000097f1', '00000000-0000-0000-0000-0000000097d1', 9.9, 'halora');
insert into public.projekte (id, nummer, kontakt_id, objekt_id, titel, status, verantwortlich_id, mandant) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-P1', '00000000-0000-0000-0000-0000000097c1',
   '00000000-0000-0000-0000-0000000097d1', 'Solaranlage Probe', 'im_bau', '00000000-0000-0000-0000-0000000097b2', 'halora');
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000097f1', 'T97-W1', '00000000-0000-0000-0000-0000000097c1', 'halora', 'versendet');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/a1.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": []}', '{anliegen,pro_tag}', '20')
 where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- Halora lädt Peter ein und gibt einen Werkvertrag frei. Sandra wohnt mit und liest mit.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000097c1'));
insert into t values ('w1', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000097f1', 'halora/a1.pdf', repeat('a', 64), 1000));
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097c2', 'sandra@portal-anliegen.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009791', '00000000-0000-0000-0000-0000000097d1', 'mitbewohner', 'halora');

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'peter@portal-anliegen.test'));
insert into t values ('an', public.portal_anmelden('halora', 'peter@portal-anliegen.test', (select wert ->> 'code' from t where name = 'code')));
insert into t values ('code_s', public.portal_code_anfordern('halora', 'sandra@portal-anliegen.test'));
insert into t values ('an_s', public.portal_anmelden('halora', 'sandra@portal-anliegen.test', (select wert ->> 'code' from t where name = 'code_s')));

-- ---------- Frage zum Werkvertrag: eine Aufgabe für die zuständige Person ----------
insert into t values ('f1', public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009701', 'frage', 'Ist der Speicher im Preis inbegriffen?', null,
  (select (wert ->> 'id')::uuid from t where name = 'w1')));
select ok((select wert @> '{"ok": true, "doppelt": false}' from t where name = 'f1'), 'Die Frage ist erfasst');
reset role;
select is((select count(*)::int from public.aufgaben a
            where a.bezug_tabelle = 'kontakte' and a.bezug_id = '00000000-0000-0000-0000-0000000097c1' and a.quelle = 'portal'
              and a.person_id = '00000000-0000-0000-0000-0000000097b2' and a.erledigt_am is null
              and a.faellig_am = intern.arbeitstage_plus(intern.heute_zuerich(), 2)), 1,
  'Daraus entsteht genau eine Aufgabe für die Projektleitung, fällig in zwei Arbeitstagen');
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000097b2'
            and b.titel_de like 'Frage aus dem Kundenportal%'), 1, 'Die zuständige Person bekommt eine Glocke');
select is((select objekt_id from public.portal_anliegen where id = '00000000-0000-0000-0000-000000009701'),
  '00000000-0000-0000-0000-0000000097d1'::uuid, 'Das Gebäude kommt aus dem Dokument');

-- Dieselbe Meldung nochmals (Doppelklick, zweites Gerät, Funkloch): nichts Neues.
set local role service_role;
select ok((select r @> '{"ok": true, "doppelt": true}' from public.portal_anliegen_erfassen(
    (select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009701', 'frage',
    'Ist der Speicher im Preis inbegriffen?', null, (select (wert ->> 'id')::uuid from t where name = 'w1')) r),
  'Dieselbe Meldung nochmals gesendet wird als Wiederholung erkannt');
reset role;
select is((select count(*)::int from public.aufgaben a where a.quelle = 'portal'
            and a.bezug_id = '00000000-0000-0000-0000-0000000097c1'), 1, 'Es bleibt bei einer Aufgabe');
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000097b2'
            and b.titel_de like 'Frage aus dem Kundenportal%'), 1, 'und bei einer Glocke');
set local role service_role;
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an_s'),
    '00000000-0000-0000-0000-000000009701', 'frage', 'Fremde Meldung übernehmen', null, null) $$,
  'P0002', 'portal.anliegen_unbekannt', 'Die ID einer fremden Meldung gibt nichts preis und ändert nichts');

-- ---------- Störung von der Mitbewohnerin: ein Service-Fall ----------
insert into t values ('s1', public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an_s'),
  '00000000-0000-0000-0000-000000009702', 'stoerung', 'Der Wechselrichter blinkt rot.', null, null));
select ok((select wert @> '{"ok": true, "doppelt": false}' and wert ->> 'nummer' <> '' from t where name = 's1'),
  'Die Störung ist erfasst und hat eine Fallnummer');
select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an_s'),
  '00000000-0000-0000-0000-000000009702', 'stoerung', 'Der Wechselrichter blinkt rot.', null, null);
reset role;
select is((select count(*)::int from public.service_faelle f
            where f.quelle = 'portal' and f.kategorie = 'stoerung' and f.objekt_id = '00000000-0000-0000-0000-0000000097d1'
              and f.kontakt_id = '00000000-0000-0000-0000-0000000097c1' and f.vor_ort_name = 'Sandra Probe'
              and f.mandant = 'halora' and f.nummer <> ''), 1,
  'Genau ein Service-Fall: Kunde ist der Eigentümer, gemeldet hat die Mitbewohnerin');
select is((select count(*)::int from public.aufgaben a where a.quelle = 'portal'), 1,
  'Eine Störung macht keine zusätzliche Aufgabe: der Service-Fall ist der Vorgang');
select ok((select f.titel like 'Störung · Sandra Probe: Der Wechselrichter blinkt rot.%' from public.service_faelle f
            where f.quelle = 'portal' and f.kategorie = 'stoerung'), 'Der Titel des Falls sagt, worum es geht');
select ok((select f.reaktion_bis is null
                  or f.reaktion_bis <= ((a.rueckmeldung_bis::timestamp + time '17:00') at time zone 'Europe/Zurich')
             from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009702'),
  'Die Frist im Haus endet nie später als die Zusage an die Kundin');
select is((select f.anlage_id from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009702'), '00000000-0000-0000-0000-0000000097f1'::uuid,
  'Steht auf dem Gebäude genau eine Anlage, hängt der Fall an ihr');

-- ---------- Wer was darf ----------
set local role service_role;
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an_s'),
    '00000000-0000-0000-0000-000000009703', 'mangel', 'Ein Ziegel ist gebrochen.', null, null) $$,
  '42501', 'portal.nicht_berechtigt', 'Einen Mangel meldet nur, wer auch Verträge bestätigen darf');
select ok((select r @> '{"ok": true}' from public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009704', 'mangel', 'Ein Ziegel ist gebrochen.', null, null) r),
  'Der Eigentümer kann den Mangel melden');
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009705', 'stoerung', 'Störung beim Nachbarn', '00000000-0000-0000-0000-0000000097d2', null) $$,
  '42501', 'portal.nicht_berechtigt', 'Zu einem fremden Gebäude lässt sich nichts melden');
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009706', 'frage', ' x ', null, null) $$,
  'P0001', 'portal.anliegen_text', 'Ein leerer Text wird abgewiesen');
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009707', 'bestellung', 'Etwas ganz anderes', null, null) $$,
  'P0001', 'portal.anliegen_art', 'Unbekannte Arten gibt es nicht');
select throws_ok($$ select public.portal_anliegen_erfassen('kein-token', '00000000-0000-0000-0000-000000009708',
    'frage', 'Ohne Anmeldung', null, null) $$, '28000', 'portal.sitzung', 'Ohne Sitzung geht nichts');
reset role;
select is((select kategorie from public.service_faelle f join public.portal_anliegen a on a.service_fall_id = f.id
            where a.id = '00000000-0000-0000-0000-000000009704'), 'reklamation', 'Der Mangel ist ein Service-Fall «Reklamation»');
select is((select count(*)::int from public.portal_anliegen where id in ('00000000-0000-0000-0000-000000009703',
  '00000000-0000-0000-0000-000000009705', '00000000-0000-0000-0000-000000009706', '00000000-0000-0000-0000-000000009707')), 0,
  'Abgewiesene Meldungen hinterlassen nichts');

-- ---------- Was die Personen im Portal sehen ----------
set local role service_role;
insert into t values ('sicht_p', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
insert into t values ('sicht_s', public.portal_sicht((select wert ->> 'token' from t where name = 'an_s')));
select is((select jsonb_array_length(wert -> 'anliegen') from t where name = 'sicht_p'), 3,
  'Der Eigentümer sieht seine Frage, seinen Mangel und die Störung der Mitbewohnerin');
select ok((select exists (select 1 from jsonb_array_elements(wert -> 'anliegen') x
                           where x ->> 'art' = 'stoerung' and x @> '{"ich": false, "von": "Sandra Probe", "stand": "offen"}')
             from t where name = 'sicht_p'), 'Die fremde Störung zeigt, wer sie gemeldet hat');
select ok((select not exists (select 1 from jsonb_array_elements(wert -> 'anliegen') x where x ->> 'art' = 'frage')
              and jsonb_array_length(wert -> 'anliegen') = 2
             from t where name = 'sicht_s'), 'Die Mitbewohnerin sieht Störung und Mangel, aber nicht die Frage des Eigentümers');
select ok((select wert -> 'melden' -> 0 @> '{"stoerung": true, "mangel": true}' from t where name = 'sicht_p')
          and (select wert -> 'melden' -> 0 @> '{"stoerung": true, "mangel": false}' from t where name = 'sicht_s'),
  'Die Sicht sagt je Person, was sie melden darf');

-- ---------- Halora antwortet ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
-- «Erledigt» allein sagt der Kundin nichts: Die Aufgabe zu einer Frage schliesst erst die Antwort.
select throws_ok($$ select public.aufgabe_erledigen((select a.aufgabe_id from public.portal_anliegen a
                      where a.id = '00000000-0000-0000-0000-000000009701'), 'erledigt') $$,
  'P0001', 'portal.antwort_fehlt', 'Die Aufgabe zu einer Frage aus dem Portal lässt sich nicht ohne Antwort erledigen');
insert into t values ('antwort', public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009701',
  'Ja, der Speicher mit 10 kWh ist im Preis enthalten.'));
select ok((select t2.erledigt_am is not null from public.aufgaben t2
             join public.portal_anliegen a on a.aufgabe_id = t2.id where a.id = '00000000-0000-0000-0000-000000009701'),
  'Mit der Antwort ist die Aufgabe erledigt');
select throws_ok($$ select public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009701', 'Noch eine Antwort') $$,
  'P0001', 'portal.anliegen_beantwortet', 'Eine Meldung hat genau eine Antwort, sie wird nie überschrieben');
reset role;
select set_config('request.jwt.claims', '', true);
select ok((select a.erledigt_am is not null and a.erledigt_von = '00000000-0000-0000-0000-0000000097b2'
             from public.aufgaben a join public.portal_anliegen x on x.aufgabe_id = a.id
            where x.id = '00000000-0000-0000-0000-000000009701'), 'Mit der Antwort ist die Aufgabe erledigt');
select ok((select k.status = 'freigegeben' and k.an = 'peter@portal-anliegen.test' and k.text not like '%10 kWh%'
             from public.ausgangskorb k where k.art = 'portal_antwort' and k.bezug_id = '00000000-0000-0000-0000-000000009701'),
  'Die Kundin bekommt eine Mail ohne den Inhalt der Antwort, freigegeben durch den Klick');
select is((select count(*)::int from intern.portal_protokoll p where p.was in ('anliegen', 'anliegen_beantwortet')), 4,
  'Jede Meldung und jede Antwort steht im Protokoll (wer, wann, was)');
update public.service_faelle set status = 'termin', termin_am = now() + interval '3 days'
 where id = (select service_fall_id from public.portal_anliegen where id = '00000000-0000-0000-0000-000000009702');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('sicht_p2', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
select ok((select exists (select 1 from jsonb_array_elements(wert -> 'anliegen') x
                           where x ->> 'art' = 'frage'
                             and x @> '{"stand": "beantwortet", "beantwortet_von": "Paula Projekt", "ueberfaellig": false}'
                             and x ->> 'antwort' like 'Ja, der Speicher%')
             from t where name = 'sicht_p2'), 'Im Portal steht die Antwort mit Namen');
select ok((select exists (select 1 from jsonb_array_elements(wert -> 'anliegen') x
                           where x ->> 'art' = 'stoerung' and x ->> 'stand' = 'in_arbeit' and x ->> 'termin_am' is not null)
             from t where name = 'sicht_p2'), 'Der Stand der Störung kommt aus dem Service-Fall, mit Termin');

-- ---------- In der Kundenakte ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select is((select jsonb_array_length(public.portal_anliegen_liste('00000000-0000-0000-0000-0000000097c1'))), 3,
  'Die Kundenakte zeigt alle Meldungen zur Person und zu ihren Gebäuden');
select ok((select exists (select 1 from jsonb_array_elements(public.portal_anliegen_liste('00000000-0000-0000-0000-0000000097c1')) x
                           where x ->> 'art' = 'stoerung' and x ->> 'service_fall_id' is not null and x ->> 'von' = 'Sandra Probe')),
  'mit dem Service-Fall dazu und wer gemeldet hat');

-- ---------- Empfangsbeleg per E-Mail ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select r @> '{"senden": true, "an": "peter@portal-anliegen.test", "art": "frage", "absender": "Halora Energie AG"}'
             and r ->> 'bis' is not null
           from public.portal_anliegen_empfang((select wert ->> 'token' from t where name = 'an'),
                                               '00000000-0000-0000-0000-000000009701') r),
  'Empfangsbeleg: die Datenbank gibt den Auftrag mit Art, Frist und Absender');
select ok((select r = '{"senden": false}' from public.portal_anliegen_empfang(
    (select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009701') r),
  'Empfangsbeleg: je Meldung nur einmal');
select ok((select r = '{"senden": false}' from public.portal_anliegen_empfang(
    (select wert ->> 'token' from t where name = 'an_s'), '00000000-0000-0000-0000-000000009701') r),
  'Empfangsbeleg: nicht für die Meldung einer anderen Person');
reset role;

-- ---------- Bremse und entzogener Zugang ----------
reset role;
select set_config('request.jwt.claims', '', true);
update public.einstellungen set wert = jsonb_set(wert, '{anliegen,pro_tag}', '2') where schluessel = 'portal';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select r @> '{"ok": false, "grund": "gebremst"}' from public.portal_anliegen_erfassen(
    (select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009709', 'nachricht',
    'Noch eine Nachricht', null, null) r), 'Zu viele Meldungen an einem Tag werden gebremst');
reset role;
select is((select count(*)::int from public.portal_anliegen where id = '00000000-0000-0000-0000-000000009709'), 0,
  'Gebremst entsteht kein Vorgang');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select public.portal_sperren('00000000-0000-0000-0000-000000009791', 'Auszug');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select throws_ok($$ select public.portal_anliegen_erfassen((select wert ->> 'token' from t where name = 'an_s'),
    '00000000-0000-0000-0000-000000009710', 'nachricht', 'Nach dem Auszug', null, null) $$,
  '28000', 'portal.sitzung', 'Mit entzogenem Zugang nimmt das Portal sofort nichts mehr an, auch mit offener Sitzung');

select * from finish();
rollback;
