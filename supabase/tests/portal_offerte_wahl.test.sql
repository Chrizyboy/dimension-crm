-- Kundenportal: Offerte zum Zusammenstellen (Entscheid 0077).
-- Wählbar ist nur, was in der Eturnity-Offerte optional ist; was zusammengeht, prüft die Datenbank; die Auswahl ist
-- ein Wunsch mit genau einer Aufgabe. Ausführen: npm run db:test
begin;
select plan(41);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000098a1', 'wahl-admin@test.local'),
  ('00000000-0000-0000-0000-0000000098a2', 'wahl-berater@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000098b1', 'wahl_a', 'Anna Admin', '00000000-0000-0000-0000-0000000098a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000098b2', 'wahl_b', 'Beat Berater', '00000000-0000-0000-0000-0000000098a2', 'verkauf', '{}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000098c1', 'Petra', 'Probe', 'petra@portal-wahl.test', 'halora'),
  ('00000000-0000-0000-0000-0000000098c2', 'Simon', 'Probe', 'simon@portal-wahl.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098c1', 'Wahlweg 3', '5630', 'Muri', 'halora');
insert into public.offerten (id, nummer, kontakt_id, objekt_id, titel, status, betrag_rappen, verantwortlich_id, mandant, stueckliste) values
  ('00000000-0000-0000-0000-0000000098e1', 'T98-O1', '00000000-0000-0000-0000-0000000098c1',
   '00000000-0000-0000-0000-0000000098d1', 'Solaranlage Probe', 'offeriert', 3000000, '00000000-0000-0000-0000-0000000098b2', 'halora',
   '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Solarmodul 450 W", "menge": 24, "einheit": "St.", "preis_rappen": 3000000, "optional": false},
     {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 7 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 520000, "optional": true},
     {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 10 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 690000, "optional": true},
     {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Notstrom-Umschaltung", "menge": 1, "einheit": "St.", "preis_rappen": 135000, "optional": true},
     {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Ohne Preis", "menge": 1, "einheit": "St.", "preis_rappen": 0, "optional": true}]');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/w1.pdf'), ('portal', 'halora/w2.pdf'), ('portal', 'halora/w3.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"]}', '{anliegen,pro_tag}', '20')
 where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- ---------- Der Berater sieht die optionalen Komponenten der Eturnity-Offerte ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000098c1'));
insert into t values ('w0', public.offerte_portal_wahl('00000000-0000-0000-0000-0000000098e1'));
select is((select jsonb_array_length(wert -> 'optionen') from t where name = 'w0'), 3,
  'Wählbar sind die drei optionalen Komponenten mit Preis, nicht das Modul und nichts ohne Preis');
select is((select (wert -> 'optionen' -> 1 ->> 'preis_inkl_rappen')::bigint from t where name = 'w0'), 745890::bigint,
  'Der Preis kommt aus der Offerte, inkl. MWST gerechnet in der Datenbank');
insert into t values ('k7', (select wert -> 'optionen' -> 0 -> 'k' from t where name = 'w0')),
  ('k10', (select wert -> 'optionen' -> 1 -> 'k' from t where name = 'w0')),
  ('kn', (select wert -> 'optionen' -> 2 -> 'k' from t where name = 'w0'));
insert into t values ('regeln', (select jsonb_build_object(
  'braucht', jsonb_build_object((select wert #>> '{}' from t where name = 'kn'),
               jsonb_build_array((select wert from t where name = 'k7'), (select wert from t where name = 'k10'))),
  'nicht_mit', jsonb_build_array(jsonb_build_array((select wert from t where name = 'k10'), (select wert from t where name = 'k7'))),
  'empfohlen', jsonb_build_array((select wert from t where name = 'k10')))));

select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select wert from t where name = 'regeln')) $$,
  'P0001', 'wahl.keine_fassung', 'Ohne freigegebene Offerte im Portal gibt es nichts freizuschalten');
insert into t values ('f1', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000098e1', 'halora/w1.pdf', repeat('a', 64), 1000));
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', '{"braucht": {"gibtsnicht": []}}') $$,
  'P0001', 'wahl.regel_ungueltig', 'Eine Regel zu einer unbekannten Komponente wird abgelehnt');
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select jsonb_build_object('braucht',
    jsonb_build_object((select wert #>> '{}' from t where name = 'kn'), jsonb_build_array((select wert from t where name = 'k7')),
                       (select wert #>> '{}' from t where name = 'k7'), jsonb_build_array((select wert from t where name = 'kn')))))) $$,
  'P0001', 'wahl.nie_waehlbar', 'Ein Kreis («A nur mit B, B nur mit A») wird abgelehnt');
select throws_ok($$ select public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select jsonb_build_object(
    'braucht', jsonb_build_object((select wert #>> '{}' from t where name = 'kn'), jsonb_build_array((select wert from t where name = 'k7'))),
    'nicht_mit', jsonb_build_array(jsonb_build_array((select wert from t where name = 'kn'), (select wert from t where name = 'k7')))))) $$,
  'P0001', 'wahl.nie_waehlbar', 'Etwas zu brauchen, womit es nicht zusammengeht, wird abgelehnt');

-- Ohne Freischalten zeigt das Portal nur das Dokument.
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'petra@portal-wahl.test'));
insert into t values ('an', public.portal_anmelden('halora', 'petra@portal-wahl.test', (select wert ->> 'code' from t where name = 'code')));
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'wahl')), 0,
  'Solange der Berater nichts freigeschaltet hat, gibt es im Portal keine Auswahl');
select throws_ok($$ select public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k10')]) $$,
  'P0001', 'portal.wahl_aus', 'und auch kein Wunsch wird angenommen');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('w1', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select wert from t where name = 'regeln')));
select ok((select (wert ->> 'aktiv')::boolean from t where name = 'w1'), 'Freigeschaltet gilt die Auswahl für die freigegebene Fassung');

-- Zwei Speicher sind Varianten derselben Art: sie gehen nie zusammen, auch wenn der Berater nichts ankreuzt.
select is((select jsonb_array_length(wert -> 'gleiche_art') from t where name = 'w0'), 1, 'Das CRM erkennt die zwei Speicher als Varianten derselben Art');
select ok((select w -> 'nicht_mit' = jsonb_build_array(jsonb_build_array(least(a.wert #>> '{}', b.wert #>> '{}'), greatest(a.wert #>> '{}', b.wert #>> '{}')))
             from public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', '{}') w, t a, t b where a.name = 'k7' and b.name = 'k10'),
  'Freischalten ohne ein einziges Häkchen: die zwei Speicher schliessen sich trotzdem aus');
select ok((select jsonb_array_length(w -> 'nicht_mit') = 0 and jsonb_array_length(w -> 'zusammen') = 1
             from public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1',
               (select jsonb_build_object('zusammen', jsonb_build_array(jsonb_build_array(a.wert, b.wert))) from t a, t b where a.name = 'k10' and b.name = 'k7')) w),
  'Nur wenn der Berater das Paar ausdrücklich erlaubt, darf der Kunde beide wählen');
insert into t values ('w1b', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select wert from t where name = 'regeln')));

-- ---------- Im Portal ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('s1', public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'wahl' -> 0);
select is((select jsonb_array_length(wert -> 'optionen') from t where name = 's1'), 3, 'Das Portal bekommt die drei Komponenten');
select is((select (wert ->> 'grund_inkl_rappen')::bigint from t where name = 's1'), 3243000::bigint, 'und den Preis der Offerte inkl. MWST');
select is((select jsonb_array_length(wert -> 'optionen' -> 2 -> 'braucht') from t where name = 's1'), 2, 'Notstrom geht nur mit einem Speicher');
select is((select wert -> 'optionen' -> 0 -> 'nicht_mit' -> 0 from t where name = 's1'), (select wert from t where name = 'k10'),
  'Die zwei Speicher schliessen sich gegenseitig aus');
select ok((select (wert -> 'optionen' -> 1 ->> 'empfohlen')::boolean from t where name = 's1'), 'Die Empfehlung des Beraters ist markiert');
select ok((select not wert -> 'optionen' -> 0 ? 'preis_rappen' from t where name = 's1'), 'Das Portal bekommt nur Preise inkl. MWST');

select throws_ok($$ select public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'kn')]) $$,
  'P0001', 'portal.wahl_ungueltig', 'Notstrom ohne Speicher nimmt die Datenbank nicht an, auch wenn die Seite es schickte');
select throws_ok($$ select public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k7'), (select wert #>> '{}' from t where name = 'k10')]) $$,
  'P0001', 'portal.wahl_ungueltig', 'Zwei Speicher zusammen auch nicht');
select throws_ok($$ select public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'), array['erfunden']) $$,
  'P0001', 'portal.wahl_ungueltig', 'Eine erfundene Komponente auch nicht');
select throws_ok($$ select public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'), '{}') $$,
  'P0001', 'portal.wahl_leer', 'Ein Wunsch ohne Auswahl sagt nichts');

insert into t values ('u1', public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'),
  array[(select wert #>> '{}' from t where name = 'kn'), (select wert #>> '{}' from t where name = 'k10')], 'Bitte vor dem Sommer.'));
select ok((select wert @> '{"ok": true, "doppelt": false}' from t where name = 'u1'), 'Speicher 10 kWh mit Notstrom wird als Wunsch angenommen');
select is((select (wert ->> 'summe_inkl_rappen')::bigint from t where name = 'u1'), (3243000 + 745890 + 145935)::bigint,
  'Den neuen Preis rechnet die Datenbank aus den Preisen der Offerte');
reset role;
select is((select count(*)::int from public.aufgaben a
            where a.bezug_tabelle = 'offerten' and a.bezug_id = '00000000-0000-0000-0000-0000000098e1' and a.quelle = 'portal'
              and a.person_id = '00000000-0000-0000-0000-0000000098b2' and a.erledigt_am is null
              and a.titel like 'Wunsch zur Offerte T98-O1 (Kundenportal)%'), 1,
  'Daraus entsteht genau eine Aufgabe bei der Offerte, für die Person, die sie betreut');
select ok((select a.text like '%Batteriespeicher 10 kWh (+ CHF 7''458.90), Notstrom-Umschaltung (+ CHF 1''459.35)%Neuer Preis laut Portal: CHF 41''348.25, inkl. MWST. Bemerkung: Bitte vor dem Sommer.'
             from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-000000009801'),
  'Im Text stehen die gewählten Komponenten in der Reihenfolge der Offerte, die Preise und die Bemerkung');
-- Wer die Offerte betreut, ist für die Kundin zuständig und bekommt die Glocke schon mit der Nachricht: genau eine.
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000098b2'
            and b.text_de like '%Batteriespeicher 10 kWh%'
            and b.ziel = '/tasks?aufgabe=' || (select a.aufgabe_id from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-000000009801')),
  1, 'Die betreuende Person bekommt genau eine Glocke, die zur Aufgabe führt');

-- Dieselbe Sendung nochmals: nichts Neues.
set local role service_role;
select ok((select r @> '{"ok": true, "doppelt": true}' from public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009801', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k10')]) r), 'Dieselbe Sendung nochmals ändert nichts');

-- Anders überlegt, bevor Halora geantwortet hat: derselbe Wunsch wird geändert, keine zweite Aufgabe.
insert into t values ('u2', public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009802', (select (wert ->> 'id')::uuid from t where name = 'f1'),
  array[(select wert #>> '{}' from t where name = 'k7')]));
select ok((select wert @> '{"ok": true, "geaendert": true}' from t where name = 'u2'), 'Ein zweiter Wunsch ändert den offenen');
select ok((select r @> '{"ok": true, "doppelt": true}' from public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009802', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k7')]) r), 'Auch die Änderung zählt nur einmal');
reset role;
select is((select count(*)::int from public.portal_anliegen a where a.wunsch is not null and a.kontakt_id = '00000000-0000-0000-0000-0000000098c1'), 1,
  'Es bleibt bei einem Wunsch');
select is((select count(*)::int from public.aufgaben a where a.bezug_id = '00000000-0000-0000-0000-0000000098e1' and a.quelle = 'portal'
            and a.text like '%Batteriespeicher 7 kWh%' and a.text not like '%10 kWh%'), 1, 'und bei einer Aufgabe, mit dem neuen Text');

-- Wer am Haus keine Preise sieht, sieht auch die Auswahl nicht.
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009891', '00000000-0000-0000-0000-0000000098c2', 'simon@portal-wahl.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009891', '00000000-0000-0000-0000-0000000098d1', 'mitbewohner', 'halora');
select is(jsonb_array_length(intern.portal_wahl_fuer('00000000-0000-0000-0000-000000009891') -> 'wahl'), 0,
  'Ein Mitbewohner ohne Preise bekommt keine Auswahl');

-- ---------- Antwort von Halora ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a2", "role": "authenticated"}', true);
select lives_ok($$ select public.portal_anliegen_beantworten('00000000-0000-0000-0000-000000009801', 'Gerne, die neue Offerte folgt morgen.', false) $$,
  'Die betreuende Person antwortet wie auf jede Nachricht');
reset role;
select ok((select not (w -> 'wunsch' ->> 'offen')::boolean and w -> 'wunsch' ->> 'antwort' = 'Gerne, die neue Offerte folgt morgen.'
             from (select intern.portal_wahl_fuer((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) -> 'wahl' -> 0 as w) x),
  'Die Antwort steht im Portal beim Wunsch');
select is((select count(*)::int from public.aufgaben a where a.bezug_id = '00000000-0000-0000-0000-0000000098e1' and a.quelle = 'portal' and a.erledigt_am is null), 0,
  'Die Aufgabe ist damit erledigt');

-- ---------- Im Büro erstellter Werkvertrag ist unterschrieben ----------
insert into public.werkvertraege (id, nummer, kontakt_id, offerte_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000098f1', 'T98-W1', '00000000-0000-0000-0000-0000000098c1',
   '00000000-0000-0000-0000-0000000098e1', 'halora', 'erstellt');
select is(jsonb_array_length(intern.portal_wahl_fuer((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) -> 'wahl'), 1,
  'Solange der Werkvertrag aus dem Büro nicht unterschrieben ist, bleibt die Offerte zum Zusammenstellen');
update public.werkvertraege set status = 'unterschrieben' where id = '00000000-0000-0000-0000-0000000098f1';
select is(jsonb_array_length(intern.portal_wahl_fuer((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) -> 'wahl'), 0,
  'Ist er unterschrieben, gibt es nichts mehr zusammenzustellen (kein «nicht bestellt» neben dem Vertrag)');
update public.werkvertraege set geloescht_am = now() where id = '00000000-0000-0000-0000-0000000098f1';

-- ---------- Neue Fassung ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('f2', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000098e1', 'halora/w2.pdf', repeat('b', 64), 1000));
select ok((select (public.offerte_portal_wahl('00000000-0000-0000-0000-0000000098e1') ->> 'aktiv')::boolean),
  'Neue Fassung mit denselben Komponenten und Preisen: die Auswahl gilt weiter');
reset role;
update public.offerten set stueckliste = jsonb_set(stueckliste, '{2,preis_rappen}', '710000') where id = '00000000-0000-0000-0000-0000000098e1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into t values ('f3', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000098e1', 'halora/w3.pdf', repeat('c', 64), 1000));
insert into t values ('w3', public.offerte_portal_wahl('00000000-0000-0000-0000-0000000098e1'));
select ok((select not (wert ->> 'aktiv')::boolean and jsonb_array_length(wert -> 'nicht_mit') = 1 from t where name = 'w3'),
  'Neue Fassung mit anderem Preis: die Auswahl ist aus, die Regeln bleiben als Vorschlag');
insert into t values ('w4', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', (select wert from t where name = 'regeln')));
insert into t values ('w5', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000098e1', '{"aus": true}'));
select ok((select (a.wert ->> 'aktiv')::boolean and not (b.wert ->> 'aktiv')::boolean from t a, t b where a.name = 'w4' and b.name = 'w5'),
  'Der Berater schaltet die Auswahl wieder frei und auch wieder aus');

select * from finish();
rollback;
