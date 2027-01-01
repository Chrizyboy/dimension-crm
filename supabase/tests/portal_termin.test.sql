-- Kundenportal Stufe 1 Teil 10 (Entscheid 0074): der Termin bei der Kundin zu Hause.
-- Ausführen: npm run db:test
begin;
select plan(32);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000097a1', 'termin-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'ter_a', 'Tina Termin', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'ter_v', 'Viktor Vorort', null, 'verkauf', '{}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000097c1', 'Tom', 'Probe', 'tom@portal-termin.test', 'de', 'halora', '00000000-0000-0000-0000-0000000097b1'),
  ('00000000-0000-0000-0000-0000000097c2', 'Fremd', 'Probe', 'fremd@portal-termin.test', 'de', 'halora', null);
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Terminweg 3', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000097d2', '00000000-0000-0000-0000-0000000097c2', 'Fremdweg 4', '5630', 'Muri', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant, interesse, stufe, termin_am, termin_dauer_min, tour_person_id) values
  ('00000000-0000-0000-0000-0000000097f1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'halora', '{pv,batterie,waermepumpe}', 'termin_vereinbart', '2099-03-10 13:00+00', 90, '00000000-0000-0000-0000-0000000097b2');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000097c1'));
insert into t values ('zf', public.portal_einladen('00000000-0000-0000-0000-0000000097c2'));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c1', public.portal_code_anfordern('halora', 'tom@portal-termin.test'));
insert into t values ('a1', public.portal_anmelden('halora', 'tom@portal-termin.test', (select wert ->> 'code' from t where name = 'c1')));
insert into t values ('c2', public.portal_code_anfordern('halora', 'fremd@portal-termin.test'));
insert into t values ('a2', public.portal_anmelden('halora', 'fremd@portal-termin.test', (select wert ->> 'code' from t where name = 'c2')));

create function pg_temp.termin() returns jsonb language sql as $$
  select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'termine' -> 0
$$;
grant execute on function pg_temp.termin() to service_role, authenticated;

-- ---------- Sehen ----------
select ok((select x @> '{"id": "00000000-0000-0000-0000-0000000097f1", "art": "beratung", "dauer_min": 90, "mit": "Viktor Vorort",
                         "ort": "Terminweg 3, 5630 Muri", "bestaetigt": false, "verschieben": null}'
              and (x ->> 'am')::timestamptz = '2099-03-10 13:00+00' and x ->> 'ablauf' like 'Wir schauen uns Ihr Gebäude%'
             from pg_temp.termin() x), 'Das Portal zeigt wann, wie lange, wer kommt und wo');
select is((select jsonb_array_length(x -> 'vorbereitung') from pg_temp.termin() x), 5,
  'Vorbereitung für alle Bereiche der Anfrage, gleiche Zeilen nur einmal (Stromrechnung bei Solar und Batterie)');
select ok((select x -> 'vorbereitung' -> 0 @> '{"text": "Ihre letzte Stromrechnung (Jahresverbrauch)", "upload": "stromrechnung", "erledigt": false}'
             from pg_temp.termin() x), 'Die Stromrechnung steht zuoberst und ist noch offen');
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a2')) -> 'termine')), 0,
  'Eine andere Person sieht den Termin nicht');

-- Die Stromrechnung ist hochgeladen: die Zeile ist abgehakt.
reset role;
insert into public.portal_uploads (id, zugang_id, kontakt_id, objekt_id, art, name, typ, bytes, pfad, stand, mandant) values
  ('00000000-0000-0000-0000-0000000097e9', (select (wert ->> 'zugang_id')::uuid from t where name = 'zu'),
   '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1', 'stromrechnung', 's.pdf', 'application/pdf', 10,
   'portal/halora/test/97e9.pdf', 'da', 'halora');
set local role service_role;
select ok((select (x -> 'vorbereitung' -> 0 ->> 'erledigt')::boolean from pg_temp.termin() x),
  'Mit hochgeladener Stromrechnung ist die Zeile erledigt');

-- ---------- Bestätigen ----------
select throws_ok($$ select public.portal_termin_bestaetigen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097f1', '2099-03-09 13:00+00') $$,
  'P0001', 'portal.termin_geaendert', 'Ein Zeitpunkt, der nicht mehr gilt, lässt sich nicht bestätigen');
select throws_ok($$ select public.portal_termin_bestaetigen((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00') $$,
  'P0002', 'portal.termin_unbekannt', 'Eine fremde Person kann den Termin nicht bestätigen');
select throws_ok($$ select public.portal_termin_bestaetigen('kein-token',
  '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00') $$, '28000', 'portal.sitzung', 'Ohne Sitzung geht nichts');
select ok((select public.portal_termin_bestaetigen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00') @> '{"ok": true, "doppelt": false}'), 'Tom bestätigt den Termin');
select ok((select public.portal_termin_bestaetigen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00') @> '{"ok": true, "doppelt": true}'), 'Nochmals bestätigen ändert nichts');
select ok((select (x ->> 'bestaetigt')::boolean from pg_temp.termin() x), 'Im Portal steht der Termin als bestätigt');
reset role;
select is((select count(*)::int from public.aktivitaeten a
            where a.verkaufschance_id = '00000000-0000-0000-0000-0000000097f1'
              and a.text = 'Termin vom 10.03.2099, 14.00 Uhr im Kundenportal bestätigt'), 1,
  'Im Verlauf der Anfrage steht die Bestätigung genau einmal');
set local role service_role;

-- ---------- Passt nicht ----------
select throws_ok($$ select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097a8', '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00', ' ') $$,
  'P0001', 'portal.anliegen_text', 'Ohne Angabe, wann es besser passt, geht der Wunsch nicht hinaus');
select throws_ok($$ select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097a8', '00000000-0000-0000-0000-0000000097f1', '2099-03-11 13:00+00', 'lieber Freitag') $$,
  'P0001', 'portal.termin_geaendert', 'Auch der Wunsch gilt nur für den Termin, den die Kundin sieht');
select throws_ok($$ select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a2'),
  '00000000-0000-0000-0000-0000000097a8', '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00', 'lieber Freitag') $$,
  'P0002', 'portal.termin_unbekannt', 'Fremde können nichts verschieben');
insert into t values ('w1', public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097a8', '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00', ' lieber am Freitagnachmittag '));
select ok((select wert @> '{"ok": true, "doppelt": false}' and wert ->> 'rueckmeldung_bis' is not null from t where name = 'w1'),
  'Der Wunsch ist angenommen und nennt einen Rückmeldetag');
select ok((select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097a8', '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00', 'lieber am Freitagnachmittag')
  @> '{"ok": true, "doppelt": true}'), 'Dieselbe ID nochmals: kein zweiter Wunsch');
select ok((select public.portal_termin_verschieben((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097a9', '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00', 'oder Samstag')
  @> '{"ok": true, "doppelt": true}'), 'Auch von einem zweiten Gerät bleibt es bei einem Wunsch je Termin');
reset role;
select is((select count(*)::int from public.portal_anliegen a where a.kontakt_id = '00000000-0000-0000-0000-0000000097c1'), 1,
  'Es gibt genau eine Nachricht');
select is((select a.text from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-0000000097a8'),
  'Bitte verschieben Sie meinen Termin vom 10.03.2099, 14.00 Uhr. Mir passt besser: lieber am Freitagnachmittag',
  'Sie nennt den Termin und den Wunsch in einem Satz');
select ok((select g.person_id = '00000000-0000-0000-0000-0000000097b2' and g.bezug_tabelle = 'verkaufschancen'
              and g.bezug_id = '00000000-0000-0000-0000-0000000097f1' and g.titel = 'Termin verschieben (Kundenportal): Tom Probe'
              and g.wichtig and g.erledigt_am is null
             from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-0000000097a8'),
  'Die Aufgabe geht an die Person, die zum Termin kommt, und hängt an der Anfrage');
select is((select count(*)::int from public.benachrichtigungen b
            where b.person_id = '00000000-0000-0000-0000-0000000097b2' and b.titel_de = 'Termin passt nicht: Tom Probe'
              and b.popup and b.ziel = '/sales?lead=00000000-0000-0000-0000-0000000097f1'), 1,
  'Sie bekommt genau eine Glocke mit Link zur Anfrage');
select is((select v.termin_am from public.verkaufschancen v where v.id = '00000000-0000-0000-0000-0000000097f1'),
  '2099-03-10 13:00+00'::timestamptz, 'Der Termin im CRM bleibt, bis Halora ihn verschiebt');
set local role service_role;
select ok((select x -> 'verschieben' @> '{"ueberfaellig": false}' and x -> 'verschieben' ->> 'rueckmeldung_bis' is not null
              and (x ->> 'bestaetigt')::boolean
             from pg_temp.termin() x), 'Das Portal zeigt den offenen Wunsch mit Rückmeldetag');

-- ---------- Halora setzt den neuen Termin ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
select public.setze_stand('00000000-0000-0000-0000-0000000097f1', 'termin',
  '{"termin_am": "2099-03-13 14:00+00", "person_id": "00000000-0000-0000-0000-0000000097b2", "dauer_min": 90}');
reset role;
select ok((select a.antwort = 'Ihr neuer Termin: 13.03.2099, 15.00 Uhr.' and a.beantwortet_am is not null
              and a.beantwortet_von = '00000000-0000-0000-0000-0000000097b1'
             from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-0000000097a8'),
  'Mit dem neuen Termin ist der Wunsch beantwortet, ohne weiteren Klick');
select ok((select g.erledigt_am is not null and g.erledigt_notiz = 'Neuer Termin gesetzt'
             from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-0000000097a8'), 'und die Aufgabe ist erledigt');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select (x ->> 'am')::timestamptz = '2099-03-13 14:00+00' and x @> '{"bestaetigt": false, "verschieben": null}'
             from pg_temp.termin() x), 'Das Portal zeigt den neuen Termin, unbestätigt und ohne offenen Wunsch');
select throws_ok($$ select public.portal_termin_bestaetigen((select wert ->> 'token' from t where name = 'a1'),
  '00000000-0000-0000-0000-0000000097f1', '2099-03-10 13:00+00') $$,
  'P0001', 'portal.termin_geaendert', 'Der alte Zeitpunkt lässt sich nicht mehr bestätigen');
select ok((select public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'anliegen' -> 0
             @> '{"stand": "beantwortet", "antwort": "Ihr neuer Termin: 13.03.2099, 15.00 Uhr."}'),
  'Unter «Ihre Fragen und Meldungen» steht die Antwort');

-- ---------- Offerte schon in Arbeit, Termin steht noch bevor ----------
reset role;
update public.verkaufschancen set stufe = 'zur_offerte' where id = '00000000-0000-0000-0000-0000000097f1';
set local role service_role;
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'termine')), 1,
  'Ein Termin in der Zukunft steht auch im Portal, wenn die Anfrage schon bei der Offerte ist');

-- ---------- Kein Interesse ----------
reset role;
update public.verkaufschancen set stufe = 'kein_interesse' where id = '00000000-0000-0000-0000-0000000097f1';
set local role service_role;
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'termine')), 0,
  'Ohne Interesse zeigt das Portal den alten Zeitpunkt nicht als Termin');

-- ---------- Vorbei ----------
reset role;
update public.verkaufschancen set stufe = 'zur_offerte', termin_am = now() - interval '1 hour'
 where id = '00000000-0000-0000-0000-0000000097f1';
set local role service_role;
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'a1')) -> 'termine')), 0,
  'Nach dem Termin zeigt das Portal keinen Termin mehr');

select * from finish();
rollback;
