-- Kundenportal Stufe 1 Teil 3 (Entscheid 0074): Werkvertrag im Portal verbindlich bestätigen.
-- Ausführen: npm run db:test
begin;
select plan(48);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;
insert into t values ('zeichnung', '{"striche": [[40, 200, 120, 80, 200, 220, 300, 60, 380, 210, 470, 120], [500, 150, 620, 150, 700, 90, 760, 200]]}');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000096a1', 'unterschrift-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000096b1', 'unt_a', 'Ursula Unterschrift', '00000000-0000-0000-0000-0000000096a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant) values
  ('00000000-0000-0000-0000-0000000096c1', 'Peter', 'Probe', 'peter@portal-unterschrift.test', '+41 79 555 01 23', 'halora'),
  ('00000000-0000-0000-0000-0000000096c2', 'Anna', 'Probe', 'anna@portal-unterschrift.test', '056 555 01 20', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000096d1', '00000000-0000-0000-0000-0000000096c1', 'Probeweg 5', '5630', 'Muri', 'halora');
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000096f1', 'T96-W1', '00000000-0000-0000-0000-0000000096c1', 'halora', 'versendet'),
  ('00000000-0000-0000-0000-0000000096f2', 'T96-W2', '00000000-0000-0000-0000-0000000096c1', 'halora', 'versendet'),
  ('00000000-0000-0000-0000-0000000096f3', 'T96-W3', '00000000-0000-0000-0000-0000000096c1', 'halora', 'versendet'),
  ('00000000-0000-0000-0000-0000000096f4', 'T96-W4', '00000000-0000-0000-0000-0000000096c1', 'halora', 'versendet');
update public.werkvertraege set betrag_rappen = 3845000 where id = '00000000-0000-0000-0000-0000000096f1';
insert into storage.objects (bucket_id, name) values
  ('portal', 'halora/u1.pdf'), ('portal', 'halora/u2.pdf'), ('portal', 'halora/u3a.pdf'), ('portal', 'halora/u3b.pdf'),
  ('portal', 'halora/u4.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": [], "codes_pro_stunde": 20}',
                        '{unterschrift,aktiv}', 'false')
 where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- ---------- Halora gibt frei ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000096c1'));
insert into t values ('w1', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f1', 'halora/u1.pdf', repeat('a', 64), 1000));
select is((select count(*)::int from public.portal_unterschriften u
            where u.fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w1') and u.status = 'offen' and u.name = 'Peter Probe'), 1,
  'Beim Freigeben entsteht eine offene Zeile für den Kunden, der unterschreiben darf');

-- ---------- Der Kunde im Portal ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'peter@portal-unterschrift.test'));
insert into t values ('an', public.portal_anmelden('halora', 'peter@portal-unterschrift.test', (select wert ->> 'code' from t where name = 'code')));
select throws_ok($$ select public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')) $$,
  'P0001', 'portal.unterschrift_aus', 'Solange die Unterschrift ausgeschaltet ist, gibt es keinen Code');
select ok((select v -> 'dokumente' -> 0 -> 'unterschrift' = 'null'::jsonb
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Ausgeschaltet zeigt die Kundensicht nichts von einer Unterschrift');
select ok((select jsonb_path_exists(v -> 'dokumente', '$[*] ? (@.art == "werkvertrag" && @.werklohn_rappen == 3845000)')
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Der Werkvertrag nennt seinen Werklohn, auch ohne Projekt mit Zahlungsplan');

reset role;
select set_config('request.jwt.claims', '', true);

-- Ansprechperson: ohne Projekt, Betreuer und Offerte die Person, der die laufende Anfrage zugeteilt ist.
select is((select v -> 'ansprechperson' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'null'::jsonb, 'Ohne Betreuer und ohne Anfrage steht keine Ansprechperson da');
insert into public.verkaufschancen (id, nummer, kontakt_id, mandant) values
  ('00000000-0000-0000-0000-0000000096e1', 'T96-L1', '00000000-0000-0000-0000-0000000096c1', 'halora');
update public.verkaufschancen set tour_person_id = '00000000-0000-0000-0000-0000000096b1'
 where id = '00000000-0000-0000-0000-0000000096e1';
select is((select v #>> '{ansprechperson,name}' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Ursula Unterschrift', 'Mit zugeteilter Anfrage steht deren Person als Ansprechperson da');
update public.verkaufschancen set stufe = 'kein_interesse' where id = '00000000-0000-0000-0000-0000000096e1';
select is((select v -> 'ansprechperson' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'null'::jsonb, 'Eine abgeschlossene Anfrage ohne Interesse stellt keine Ansprechperson');
update public.einstellungen set wert = jsonb_set(wert, '{unterschrift,aktiv}', 'true') where schluessel = 'portal';
-- Ab jetzt braucht jede Freigabe eines Werkvertrags die Person, die für uns unterschreibt: Ursula, mit Unterschrift.
update public.einstellungen set wert = jsonb_set(wert, '{vertrag}', coalesce(wert -> 'vertrag', '{}'::jsonb) || '{"unterzeichner": ["unt_a"]}')
 where schluessel = 'portal';
insert into storage.objects (bucket_id, name) values ('unterschriften', '00000000-0000-0000-0000-0000000096b1/unterschrift.png');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);

select ok((select v -> 'dokumente' -> 0 -> 'unterschrift' @> '{"stand": "offen", "ich": "offen", "kann": true}'
             and v -> 'dokumente' -> 0 -> 'unterschrift' -> 'erklaerungen' ? 'zustimmung'
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v),
  'Eingeschaltet: der Kunde sieht, dass er unterschreiben kann, mit dem Wortlaut der Erklärungen');
select throws_ok($$ select public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true}') $$,
  'P0001', 'portal.erklaerung_fehlt', 'Ohne beide Häkchen kein Code');
select throws_ok($$ select public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}') $$,
  'P0001', 'portal.zeichnung_fehlt', 'Ohne Unterschrift von Hand kein Code');
select throws_ok($$ select public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}',
    '{"striche": [[0, 0, 10, 10]], "bild": "data:image/png;base64,AAAA"}') $$,
  'P0001', 'portal.zeichnung_fehlt', 'Ein Punkt ist keine Unterschrift, und etwas anderes als Striche kommt nicht hinein');
select ok((select u -> 'code' @> '{"kanal": "sms", "an": "… 23"}' and not (u -> 'code') ? 'offen_bis' and not (u -> 'code') ? 'zeichnung'
             from (select d -> 'unterschrift' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v,
               jsonb_array_elements(v -> 'dokumente') d where d ->> 'id' = (select wert ->> 'id' from t where name = 'w1')) x(u)),
  'Vor dem Anfordern steht da, wohin der Code geht; unterwegs ist noch keiner');
insert into t values ('c1', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select ok((select wert @> '{"senden": true, "kanal": "sms", "an": "+41795550123", "nummer": "T96-W1"}'
             and wert ->> 'text' like '%' || (wert ->> 'code') || '%' and wert ->> 'text' like 'Halora Energie AG:%T96-W1%'
             and wert ->> 'an_kurz' = '… 23' from t where name = 'c1'),
  'Der Code geht als SMS an die Handynummer, mit Vertragsnummer im Text');
select ok((select (u -> 'code' ->> 'offen_bis')::timestamptz > now() and u -> 'code' -> 'zeichnung' ? 'striche'
             from (select d -> 'unterschrift' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v,
               jsonb_array_elements(v -> 'dokumente') d where d ->> 'id' = (select wert ->> 'id' from t where name = 'w1')) x(u)),
  'Ist ein Code unterwegs, sagt es die Sicht, mit der Unterschrift dazu: Neuladen verliert den Schritt nicht');
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), '000000') ->> 'grund', 'code',
  'Falscher Code schliesst nichts ab und heisst «stimmt nicht», solange der Code noch gilt');
select is((select status from public.werkvertraege where id = '00000000-0000-0000-0000-0000000096f1'), 'versendet',
  'Nach einem falschen Code bleibt der Vertrag, wie er war');
insert into t values ('u1', public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1'), (select wert ->> 'code' from t where name = 'c1')));
select ok((select wert @> '{"ok": true, "stand": "unterzeichnet"}' and wert -> 'unterzeichner' -> 0 ->> 'name' = 'Peter Probe'
             and (wert -> 'unterzeichner' -> 0 ->> 'ich')::boolean from t where name = 'u1'),
  'Mit dem richtigen Code ist die Fassung unterzeichnet');
select ok((select not u ? 'code' from (select d -> 'unterschrift' from public.portal_sicht((select wert ->> 'token' from t where name = 'an')) v,
               jsonb_array_elements(v -> 'dokumente') d where d ->> 'id' = (select wert ->> 'id' from t where name = 'w1')) x(u)),
  'Nach der Unterschrift gibt es zum Code nichts mehr zu sagen');
-- Empfangsbeleg per E-Mail: genau einmal, ohne Preis, und ohne einen Abschluss zu behaupten, den es nicht gibt.
insert into t values ('e1', public.portal_unterschrift_empfang((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1')));
select ok((select wert @> '{"senden": true, "nummer": "T96-W1", "stand": "unterzeichnet", "absender": "Halora Energie AG"}'
             and wert ->> 'an' = 'peter@portal-unterschrift.test' and wert ->> 'am' is not null and wert ->> 'fuer_halora' is null
             from t where name = 'e1'),
  'Nach der Unterschrift bekommt der Portal-Server den Auftrag für den Empfangsbeleg');
select is(public.portal_unterschrift_empfang((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w1')), '{"senden": false}'::jsonb,
  'Der Empfangsbeleg geht nur einmal hinaus');
select ok(not has_function_privilege('authenticated', 'public.portal_unterschrift_empfang(text, uuid)', 'execute')
      and has_function_privilege('service_role', 'public.portal_unterschrift_empfang(text, uuid)', 'execute'),
  'Den Auftrag holt nur der Server');
select ok((select t.wert -> 'unterzeichner' -> 0 -> 'zeichnung' = z.wert from t, t z where t.name = 'u1' and z.name = 'zeichnung'),
  'Die eigene Unterschrift kommt mit der Bestätigung zurück');
select ok((select u.zeichnung = z.wert and not u.zeichnung ? 'bild' from public.portal_unterschriften u, t z
            where z.name = 'zeichnung' and u.fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w1') and u.status = 'unterzeichnet'),
  'Gespeichert sind genau die Striche');
-- Doppelklick oder Verbindungsabbruch: dieselbe Anfrage nochmals.
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w1'), (select wert ->> 'code' from t where name = 'c1')) ->> 'stand',
  'unterzeichnet', 'Die zweite gleiche Anfrage bekommt dieselbe Antwort');

reset role;
select set_config('request.jwt.claims', '', true);
select ok((select w.status = 'unterschrieben' and w.unterschrieben_am = (now() at time zone 'Europe/Zurich')::date
             and w.unterschrift ->> 'weg' = 'portal' from public.werkvertraege w where w.id = '00000000-0000-0000-0000-0000000096f1'),
  'Der Werkvertrag steht auf «unterschrieben», Weg Portal');
select is((select count(*)::int from public.aktivitaeten a where a.kontakt_id = '00000000-0000-0000-0000-0000000096c1'
            and a.geloescht_am is null and a.details ->> 'werkvertrag_id' = '00000000-0000-0000-0000-0000000096f1'
            and a.details ->> 'status' = 'unterschrieben'), 1, 'Der Abschluss steht genau einmal im Verlauf des Kunden');
select is((select count(*)::int from intern.portal_protokoll p where p.was = 'unterzeichnet'), 1,
  'Im Protokoll steht eine Unterschrift, nicht zwei');
select ok((select u.weg = 'portal' and u.kanal = 'sms' and u.sha256 = repeat('a', 64) and u.erklaerungen -> 'texte' ? 'berechtigung'
             and not u.erklaerungen::text like '%' || (select wert ->> 'code' from t where name = 'c1') || '%'
             from public.portal_unterschriften u where u.fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w1')),
  'Nachweis: Weg, Kanal, Prüfsumme der Fassung und Wortlaut der Erklärungen, nie der Code');
select is((select count(*)::int from public.portal_ereignisse e where e.kontakt_id = '00000000-0000-0000-0000-0000000096c1'
            and e.art = 'vertrag_unterzeichnet' and e.geloescht_am is null), 1, 'Im Portal erscheint «Vertrag unterzeichnet» von selbst');
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000096b1'
            and b.ziel = '/workcontracts?vertrag=00000000-0000-0000-0000-0000000096f1'), 1, 'Wer freigegeben hat, bekommt die Glocke');
select throws_ok($$ update public.portal_unterschriften set name = 'Jemand anders'
    where fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w1') $$, 'P0001', 'unterschrift.fest',
  'Eine geleistete Unterschrift lässt sich nicht mehr ändern');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select throws_ok($$ select public.portal_fassung_zurueckziehen((select (wert ->> 'id')::uuid from t where name = 'w1'), 'Versuch') $$,
  'P0001', 'fassung.unterzeichnet', 'Eine abgeschlossene Fassung lässt sich nicht zurückziehen');

-- ---------- Zwei Personen müssen unterschreiben ----------
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009691', '00000000-0000-0000-0000-0000000096c2', 'anna@portal-unterschrift.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009691', '00000000-0000-0000-0000-0000000096d1', 'eigentuemer', 'halora');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f2', 'halora/u2.pdf', repeat('b', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000096b1') $$,
  'P0001', 'wahl.unterschrift_fehlt', 'Hinterlegt reicht nicht: Die Person muss ihre Unterschrift fürs Portal selbst erlaubt haben');
reset role;
insert into intern.portal_unterschrift_erlaubt (person_id) values ('00000000-0000-0000-0000-0000000096b1');
set local role authenticated;
select is((public.portal_fassung_zeichner('werkvertrag', '00000000-0000-0000-0000-0000000096f2')) @>
  '{"noetig": true, "personen": [{"name": "Ursula Unterschrift", "ich": true, "hinterlegt": true, "bereit": true}]}'::jsonb, true,
  'Der Dialog «Fürs Portal freigeben» erfährt, wer für uns unterschreiben kann');
insert into t values ('w2', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f2', 'halora/u2.pdf', repeat('b', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000096b1'));
select public.portal_unterzeichner_setzen((select (wert ->> 'id')::uuid from t where name = 'w2'), '00000000-0000-0000-0000-000000009691', 'miteigentuemer');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c2', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w2'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w2'), (select wert ->> 'code' from t where name = 'c2')) ->> 'stand',
  'teil', 'Hat erst eine von zwei Personen unterschrieben, ist der Vertrag teilunterzeichnet');
select is((select status from public.werkvertraege where id = '00000000-0000-0000-0000-0000000096f2'), 'versendet',
  'Teilunterzeichnet ist noch kein Abschluss');
insert into t values ('code_a', public.portal_code_anfordern('halora', 'anna@portal-unterschrift.test'));
insert into t values ('an_a', public.portal_anmelden('halora', 'anna@portal-unterschrift.test', (select wert ->> 'code' from t where name = 'code_a')));
select ok((select exists (select 1 from jsonb_array_elements(v -> 'dokumente') d
                           where d ->> 'id' = (select wert ->> 'id' from t where name = 'w2')
                             and d -> 'unterschrift' @> '{"stand": "teil", "ich": "offen", "kann": true}')
             and jsonb_array_length(v -> 'dokumente') = 1
             from public.portal_sicht((select wert ->> 'token' from t where name = 'an_a')) v),
  'Die zweite Person sieht genau den Vertrag, den sie mitunterzeichnen muss');
select is(public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an_a'),
    (select (wert ->> 'id')::uuid from t where name = 'w2'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')) ->> 'grund',
  'keine_nummer', 'Ohne Handynummer gibt es keinen Code per SMS (Papierweg)');
reset role;
update public.einstellungen set wert = jsonb_set(wert, '{unterschrift,kanal}', '"mail"') where schluessel = 'portal';
set local role service_role;
insert into t values ('c2a', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an_a'),
  (select (wert ->> 'id')::uuid from t where name = 'w2'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
-- Abgelaufen (oder nach zu vielen falschen Eingaben gesperrt): Die Antwort sagt «gilt nicht mehr», nicht «stimmt nicht».
reset role;
update intern.portal_codes set gueltig_bis = now() - interval '1 minute' where zweck = 'unterschrift' and verbraucht_am is null;
set local role service_role;
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an_a'),
    (select (wert ->> 'id')::uuid from t where name = 'w2'), (select wert ->> 'code' from t where name = 'c2a')) ->> 'grund',
  'code_weg', 'Gilt der Code nicht mehr, sagt es die Antwort: die Seite bietet einen neuen an');
reset role;
update intern.portal_codes set gueltig_bis = now() + interval '10 minutes' where zweck = 'unterschrift' and verbraucht_am is null;
set local role service_role;
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an_a'),
    (select (wert ->> 'id')::uuid from t where name = 'w2'), (select wert ->> 'code' from t where name = 'c2a')) ->> 'stand',
  'unterzeichnet', 'Mit der zweiten Unterschrift (Code per Mail) ist der Vertrag geschlossen');
reset role;
select is((select status from public.werkvertraege where id = '00000000-0000-0000-0000-0000000096f2'), 'unterschrieben',
  'Erst jetzt steht der Werkvertrag auf «unterschrieben»');

-- ---------- Neue Fassung, abgelaufene Frist ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into t values ('w3a', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f3', 'halora/u3a.pdf', repeat('c', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000096b1'));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('c3a', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w3a'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into t values ('w3b', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f3', 'halora/u3b.pdf', repeat('d', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000096b1'));
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select throws_ok($$ select public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w3a'), (select wert ->> 'code' from t where name = 'c3a')) $$,
  'P0002', 'portal.dokument_unbekannt', 'Die ersetzte Fassung lässt sich nicht mehr unterschreiben');
insert into t values ('c3b', public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an'),
  (select (wert ->> 'id')::uuid from t where name = 'w3b'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung')));
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w3b'), (select wert ->> 'code' from t where name = 'c3a')) ->> 'ok',
  'false', 'Der Code der alten Fassung gilt für die neue nicht');
-- Der Code gehört zur Person: Eine zweite Unterzeichnerin kann den Code der ersten nicht verwenden.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
select public.portal_unterzeichner_setzen((select (wert ->> 'id')::uuid from t where name = 'w3b'), '00000000-0000-0000-0000-000000009691', 'miteigentuemer');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select public.portal_unterschrift_code((select wert ->> 'token' from t where name = 'an_a'),
  (select (wert ->> 'id')::uuid from t where name = 'w3b'), '{"zustimmung": true, "berechtigung": true}',
  (select wert from t where name = 'zeichnung'));
select is(public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an_a'),
    (select (wert ->> 'id')::uuid from t where name = 'w3b'), (select wert ->> 'code' from t where name = 'c3b')) ->> 'ok',
  'false', 'Den Code einer anderen Person nimmt das Portal nicht an');
reset role;
select is((select count(*)::int from public.portal_unterschriften u
            where u.fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w3b') and u.status = 'unterzeichnet'),
  0, 'Dabei entsteht keine Unterschrift');
reset role;
select set_config('request.jwt.claims', '', true);
-- Die Frist läuft ab, während der Kunde den Code eintippt.
set local session_replication_role = replica;
update public.dokument_fassungen set annahme_bis = now() - interval '1 minute' where id = (select (wert ->> 'id')::uuid from t where name = 'w3b');
set local session_replication_role = origin;
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select throws_ok($$ select public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'w3b'), (select wert ->> 'code' from t where name = 'c3b')) $$,
  'P0001', 'portal.frist_vorbei', 'Nach Ablauf der Annahmefrist gibt es keinen Abschluss');

-- ---------- Papier und Portal ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into t values ('w4', public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000096f4', 'halora/u4.pdf', repeat('e', 64), 1000,
  null, null, '00000000-0000-0000-0000-0000000096b1'));
select public.werkvertrag_status('00000000-0000-0000-0000-0000000096f4', 'unterschrieben', jsonb_build_object('datum', current_date));
select ok((select u.status = 'unterzeichnet' and u.weg = 'papier' and u.erfasst_von = '00000000-0000-0000-0000-0000000096b1'
             from public.portal_unterschriften u where u.fassung_id = (select (wert ->> 'id')::uuid from t where name = 'w4')),
  'Von Hand als unterschrieben erfasst: die offene Zeile gilt als auf Papier unterzeichnet');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select r @> '{"ok": true, "stand": "unterzeichnet"}' and r -> 'unterzeichner' -> 0 ->> 'weg' = 'papier'
             from public.portal_unterschreiben((select wert ->> 'token' from t where name = 'an'),
                    (select (wert ->> 'id')::uuid from t where name = 'w4'), '123456') r),
  'Kommt danach noch eine Bestätigung aus dem Portal, ändert sie nichts');

select * from finish();
rollback;
