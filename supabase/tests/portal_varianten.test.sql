-- Kundenportal: Varianten A/B/C einer Offerte (Chris, 1.1.2027). Der Kunde sieht sie mit Preis und PDF, wählt eine,
-- und «Zusammenstellen» gilt immer für die Komponenten der gewählten Variante. Ausführen: npm run db:test
begin;
select plan(42);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'var-admin@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'var-berater@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'var_a', 'Anna Admin', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'var_b', 'Beat Berater', '00000000-0000-0000-0000-0000000097a2', 'verkauf', '{}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Vera', 'Probe', 'vera@portal-varianten.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Variantenweg 5', '5630', 'Muri', 'halora');

insert into t values
  ('sa', '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Solarmodul 450 W", "menge": 24, "einheit": "St.", "preis_rappen": 3000000, "optional": false},
           {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 7 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 520000, "optional": true},
           {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Notstrom-Umschaltung", "menge": 1, "einheit": "St.", "preis_rappen": 135000, "optional": true}]'),
  ('sb', '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Solarmodul 450 W", "menge": 24, "einheit": "St.", "preis_rappen": 3600000, "optional": false},
           {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 7 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 520000, "optional": true},
           {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 10 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 690000, "optional": true},
           {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Notstrom-Umschaltung", "menge": 1, "einheit": "St.", "preis_rappen": 135000, "optional": true}]'),
  ('sc', '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Solarmodul 450 W", "menge": 32, "einheit": "St.", "preis_rappen": 4200000, "optional": false},
           {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 7 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 520000, "optional": false},
           {"gruppe": "Speicher", "typ": "batterie", "bezeichnung": "Batteriespeicher 10 kWh", "menge": 1, "einheit": "St.", "preis_rappen": 690000, "optional": true},
           {"gruppe": "Speicher", "typ": "sonst", "bezeichnung": "Notstrom-Umschaltung", "menge": 1, "einheit": "St.", "preis_rappen": 135000, "optional": true},
           {"gruppe": "Laden", "typ": "sonst", "bezeichnung": "Ladestation 11 kW", "menge": 1, "einheit": "St.", "preis_rappen": 180000, "optional": true}]');

-- O1: Offerte mit drei Varianten, noch keine gewählt (die Werte der Offerte sind die von A). O2: ohne Varianten.
-- O3: Richtofferte mit zwei Varianten. O4: fremde Offerte, deren PDF nie zu O1 gehören darf.
insert into public.offerten (id, nummer, kontakt_id, objekt_id, titel, status, betrag_rappen, leistung_kwp, verantwortlich_id, mandant, stueckliste) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-O1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'Solaranlage Probe', 'offeriert', 3000000, 10.8, '00000000-0000-0000-0000-0000000097b2', 'halora', (select wert from t where name = 'sa')),
  ('00000000-0000-0000-0000-0000000097e2', 'T97-O2', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'Solaranlage einfach', 'offeriert', 3000000, 10.8, '00000000-0000-0000-0000-0000000097b2', 'halora', (select wert from t where name = 'sa')),
  ('00000000-0000-0000-0000-0000000097e3', 'T97-O3', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'Richtofferte Probe', 'offeriert', 2800000, 9.0, '00000000-0000-0000-0000-0000000097b2', 'halora', null),
  ('00000000-0000-0000-0000-0000000097e4', 'T97-O4', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   'Andere Offerte', 'entwurf', 100000, null, '00000000-0000-0000-0000-0000000097b2', 'halora', null);
insert into public.dokumente (id, name, mime_typ, speicher, speicher_pfad, bezug_tabelle, bezug_id, ordner, mandant) values
  ('00000000-0000-0000-0000-0000000097f1', 'Variante B.pdf', 'application/pdf', 'intern', 'offerten/97e1/variante-b.pdf', 'offerten', '00000000-0000-0000-0000-0000000097e1', 'offerte', 'halora'),
  ('00000000-0000-0000-0000-0000000097f2', 'Fremd.pdf', 'application/pdf', 'intern', 'offerten/97e4/fremd.pdf', 'offerten', '00000000-0000-0000-0000-0000000097e4', 'offerte', 'halora');
update public.offerten set varianten = jsonb_build_array(
    '{"k": "A", "titel": "Basis", "betrag_rappen": 3000000, "kwp": 10.8, "text": "Solaranlage ohne Speicher", "quelle": "eturnity"}'::jsonb,
    jsonb_build_object('k', 'B', 'titel', 'Mit Speicher', 'betrag_rappen', 3600000, 'kwp', 10.8, 'batterie', '10 kWh', 'quelle', 'eturnity',
      'dokument_id', '00000000-0000-0000-0000-0000000097f1', 'stueckliste', (select wert from t where name = 'sb')),
    jsonb_build_object('k', 'C', 'titel', 'Grosses Dach', 'betrag_rappen', 4200000, 'kwp', 14.4, 'quelle', 'eturnity',
      'dokument_id', '00000000-0000-0000-0000-0000000097f2', 'stueckliste', (select wert from t where name = 'sc')))
 where id = '00000000-0000-0000-0000-0000000097e1';
update public.offerten set richtofferte = true, variante = 'B', varianten =
    '[{"k": "A", "titel": "Klein", "betrag_rappen": 2200000, "kwp": 7.2, "quelle": "richtofferte"},
      {"k": "B", "titel": "Empfohlen", "betrag_rappen": 2800000, "kwp": 9.0, "quelle": "richtofferte"}]'
 where id = '00000000-0000-0000-0000-0000000097e3';
insert into storage.objects (bucket_id, name) values ('portal', 'halora/v1.pdf'), ('portal', 'halora/v2.pdf'), ('portal', 'halora/v3.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"]}', '{anliegen,pro_tag}', '20')
 where schluessel = 'portal';
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- ---------- Der Berater prüft die Regeln einmal für die Komponenten aller Varianten ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000097c1'));
insert into t values ('w0', public.offerte_portal_wahl('00000000-0000-0000-0000-0000000097e1'));
select is((select jsonb_array_length(wert -> 'optionen') from t where name = 'w0'), 4,
  'Der Berater sieht jede optionale Komponente aller Varianten genau einmal');
select is((select string_agg((x ->> 'name') || '=' || (select string_agg(v, '' order by v) from jsonb_array_elements_text(x -> 'varianten') v), ', ' order by x ->> 'name')
             from t, jsonb_array_elements(wert -> 'optionen') x where name = 'w0'),
  'Batteriespeicher 10 kWh=BC, Batteriespeicher 7 kWh=AB, Ladestation 11 kW=C, Notstrom-Umschaltung=ABC',
  'und bei jeder steht, in welchen Varianten sie vorkommt (A nutzt die Stückliste der Offerte)');
select is((select wert -> 'varianten' from t where name = 'w0'),
  '[{"k": "A", "titel": "Basis"}, {"k": "B", "titel": "Mit Speicher"}, {"k": "C", "titel": "Grosses Dach"}]'::jsonb,
  'Die Varianten stehen dabei');
insert into t values ('w2', public.offerte_portal_wahl('00000000-0000-0000-0000-0000000097e2'));
select ok((select jsonb_array_length(wert -> 'optionen') = 2 and not (wert -> 'optionen' -> 0) ? 'varianten'
                  and wert -> 'varianten' = '[]'::jsonb from t where name = 'w2'),
  'Eine Offerte ohne Varianten bleibt, wie sie war');
insert into t
  select 'k_' || case x ->> 'name' when 'Batteriespeicher 7 kWh' then '7' when 'Batteriespeicher 10 kWh' then '10'
                                    when 'Notstrom-Umschaltung' then 'n' else 'l' end, x -> 'k'
    from t w, jsonb_array_elements(w.wert -> 'optionen') x where w.name = 'w0';

insert into t values ('f1', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/v1.pdf', repeat('a', 64), 1000));
insert into t values ('f2', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e2', 'halora/v2.pdf', repeat('b', 64), 1000));
insert into t values ('f3', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e3', 'halora/v3.pdf', repeat('c', 64), 1000));
insert into t values ('ws', public.offerte_portal_wahl_setzen('00000000-0000-0000-0000-0000000097e1', (select jsonb_build_object(
  'braucht', jsonb_build_object((select wert #>> '{}' from t where name = 'k_n'),
               jsonb_build_array((select wert from t where name = 'k_7'), (select wert from t where name = 'k_10'))),
  'empfohlen', jsonb_build_array((select wert from t where name = 'k_10'))))));
select ok((select (wert ->> 'aktiv')::boolean and jsonb_array_length(wert -> 'optionen') = 4 from t where name = 'ws'),
  'Freischalten gilt für alle vier Komponenten');
select ok((select jsonb_array_length(wert -> 'je_variante' -> 'A') = 2 and jsonb_array_length(wert -> 'je_variante' -> 'B') = 3
                  and jsonb_array_length(wert -> 'je_variante' -> 'C') = 2
                  and not wert -> 'je_variante' -> 'C' ? (select wert #>> '{}' from t where name = 'k_10')
             from t where name = 'ws'),
  'Der Berater sieht je Variante, was die Kundin dort wählen kann');
reset role;
select is((select jsonb_array_length(portal_wahl -> 'optionen') from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'), 2,
  'Für die Variante, die heute in der Offerte steht, gelten deren zwei Komponenten');
select ok((select portal_wahl -> 'regeln' -> 'braucht' ? (select wert #>> '{}' from t where name = 'k_n')
             from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Die geprüften Regeln für alle Varianten bleiben gespeichert');

-- ---------- Die Kundin sieht die Varianten ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'vera@portal-varianten.test'));
insert into t values ('an', public.portal_anmelden('halora', 'vera@portal-varianten.test', (select wert ->> 'code' from t where name = 'code')));
insert into t values ('s1', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
select is((select jsonb_array_length(wert -> 'varianten') from t where name = 's1'), 2,
  'Im Portal stehen die Varianten der beiden Offerten mit Varianten, nicht die Offerte ohne');
insert into t select 'v1', v from t, jsonb_array_elements(wert -> 'varianten') v
  where name = 's1' and v ->> 'fassung_id' = (select wert ->> 'id' from t where name = 'f1');
insert into t select 'v3', v from t, jsonb_array_elements(wert -> 'varianten') v
  where name = 's1' and v ->> 'fassung_id' = (select wert ->> 'id' from t where name = 'f3');
select is((select jsonb_array_length(wert -> 'liste') from t where name = 'v1'), 3, 'Alle drei Varianten der Offerte');
select is((select (wert -> 'liste' -> 1 ->> 'preis_inkl_rappen')::bigint from t where name = 'v1'), 3891600::bigint,
  'Der Preis der Variante ist inkl. MWST, gerechnet in der Datenbank');
select ok((select (wert -> 'liste' -> 1 ->> 'pdf')::boolean and not (wert -> 'liste' -> 0) ? 'pdf' and not (wert -> 'liste' -> 2) ? 'pdf'
             from t where name = 'v1'),
  'Ein PDF gibt es nur, wo eines zu dieser Offerte hinterlegt ist (nie das einer anderen Offerte)');
select ok((select not wert ? 'gewaehlt' and not wert ? 'fest' and not wert ? 'richtpreis' from t where name = 'v1'),
  'Noch ist nichts gewählt, und die Kundin darf wählen');
select ok((select (wert ->> 'richtpreis')::boolean and wert ->> 'fest' = 'richtpreis' and not wert ? 'gewaehlt' from t where name = 'v3'),
  'Die Varianten einer Richtofferte sind Richtpreise zum Vergleichen, ohne Wahl');
select is((select jsonb_array_length(wert -> 'wahl') from t where name = 's1'), 0,
  'Zusammenstellen gibt es erst, wenn eine Variante gewählt ist');
select ok((select not wert::text like '%stueckliste%' and not wert::text like '%dokument_id%' and not wert::text like '%speicher_pfad%'
             from t where name = 's1'),
  'Stückliste und Ablage-Angaben der Varianten gehen nie ins Portal');

-- PDF einer Variante
select is((select public.portal_variante_datei((select wert ->> 'token' from t where name = 'an'),
            (select (wert ->> 'id')::uuid from t where name = 'f1'), 'B') ->> 'pfad'), 'offerten/97e1/variante-b.pdf',
  'Das PDF der Variante B lässt sich öffnen');
select throws_ok($$ select public.portal_variante_datei((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'C') $$,
  'P0002', 'portal.dokument_unbekannt', 'Ein PDF, das zu einer anderen Offerte gehört, gibt das Portal nicht heraus');
select throws_ok($$ select public.portal_variante_datei('falsch', (select (wert ->> 'id')::uuid from t where name = 'f1'), 'B') $$,
  '28000', 'portal.sitzung', 'Ohne Anmeldung gibt es kein PDF');

-- ---------- Wählen ----------
select throws_ok($$ select public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'Z') $$,
  'P0001', 'portal.variante_unbekannt', 'Eine Variante, die es nicht gibt, lässt sich nicht wählen');
select throws_ok($$ select public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f3'), 'A') $$,
  'P0001', 'portal.variante_fest', 'Bei der Richtofferte lässt sich nichts wählen');
select throws_ok($$ select public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f2'), 'A') $$,
  'P0001', 'portal.variante_unbekannt', 'und bei einer Offerte ohne Varianten auch nicht');

select is(public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'B'), '{"ok": true}'::jsonb, 'Die Kundin wählt Variante B');
reset role;
select ok((select variante = 'B' and betrag_rappen = 3600000 and batterie = '10 kWh' and jsonb_array_length(stueckliste) = 4
             from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Betrag, Batterie und Stückliste der Offerte sind jetzt die der Variante B, wie beim Wählen im CRM');
select is((select jsonb_array_length(varianten -> 0 -> 'stueckliste') from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'), 3,
  'Die Stückliste der bisherigen Variante A geht nicht verloren');
select ok((select jsonb_array_length(portal_wahl -> 'optionen') = 3 and (portal_wahl ->> 'grund_rappen')::bigint = 3600000
                  and portal_wahl ? 'fassung_id'
                  and portal_wahl -> 'braucht' -> (select wert #>> '{}' from t where name = 'k_n') =
                      (select jsonb_agg(k order by k) from (select wert #>> '{}' as k from t where name in ('k_7', 'k_10')) z)
             from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Die Auswahl gilt sofort für die drei Komponenten der Variante B, mit denselben Regeln');
select is((select count(*)::int from public.benachrichtigungen b
            where b.person_id = '00000000-0000-0000-0000-0000000097b2' and b.titel_de = 'Variante im Kundenportal gewählt'), 1,
  'Die verantwortliche Person erfährt es über die Glocke');
select is((select count(*)::int from public.aktivitaeten a
            where a.kontakt_id = '00000000-0000-0000-0000-0000000097c1' and a.text = 'Offerte T97-O1: Variante B im Kundenportal gewählt'), 1,
  'und es steht im Verlauf des Kunden');

set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select is(public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'B'), '{"ok": true, "doppelt": true}'::jsonb,
  'Dieselbe Variante nochmals wählen ändert nichts');
insert into t values ('s2', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
select ok((select (select v ->> 'gewaehlt' from jsonb_array_elements(wert -> 'varianten') v
                    where v ->> 'fassung_id' = (select wert ->> 'id' from t where name = 'f1')) = 'B'
                  and jsonb_array_length(wert -> 'wahl') = 1 and jsonb_array_length(wert -> 'wahl' -> 0 -> 'optionen') = 3
                  and (wert -> 'wahl' -> 0 ->> 'grund_inkl_rappen')::bigint = 3891600
             from t where name = 's2'),
  'Im Portal steht B als gewählt, und Zusammenstellen zeigt die Komponenten und den Preis von B');

select is(public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'C'), '{"ok": true}'::jsonb, 'Die Kundin wechselt auf C');
reset role;
select ok((select leistung_kwp = 14.4 and batterie is null
                  and (select string_agg(x ->> 'name', ', ' order by x ->> 'name') from jsonb_array_elements(portal_wahl -> 'optionen') x)
                      = 'Ladestation 11 kW, Notstrom-Umschaltung'
                  and portal_wahl -> 'braucht' = '{}'::jsonb and portal_wahl -> 'empfohlen' = '[]'::jsonb
             from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Mit C ist der kleine Speicher fest dabei: der Notstrom ist frei wählbar, ein zweiter Speicher fällt weg');

-- Wechsel im CRM (gleiche Spalten): derselbe Trigger leitet ab.
update public.offerten set variante = 'A', betrag_rappen = 3000000, stueckliste = varianten -> 0 -> 'stueckliste'
 where id = '00000000-0000-0000-0000-0000000097e1';
select ok((select jsonb_array_length(portal_wahl -> 'optionen') = 2 and (portal_wahl ->> 'grund_rappen')::bigint = 3000000
                  and portal_wahl -> 'braucht' -> (select wert #>> '{}' from t where name = 'k_n') = jsonb_build_array((select wert from t where name = 'k_7'))
             from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Wechselt das Büro die Variante, gilt dasselbe: bei A braucht der Notstrom nur noch den Speicher, den es dort gibt');
update public.offerten set variante = null where id = '00000000-0000-0000-0000-0000000097e1';
select ok((select portal_wahl ? 'fassung_id' from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Nimmt das Büro die Wahl zurück, bleibt die Prüfung bestehen');
set local role service_role;
select is((select jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'wahl')), 0,
  'aber Zusammenstellen ist im Portal weg, bis wieder eine Variante gewählt ist');
reset role;
-- Eine Auswahl, die noch ohne Regeln für alle Varianten geprüft wurde, gilt nach dem Wechsel nicht weiter.
update public.offerten set variante = 'A', portal_wahl = portal_wahl - 'regeln' where id = '00000000-0000-0000-0000-0000000097e1';
update public.offerten set variante = 'B', betrag_rappen = 3600000, stueckliste = varianten -> 1 -> 'stueckliste'
 where id = '00000000-0000-0000-0000-0000000097e1';
select ok((select not portal_wahl ? 'fassung_id' and portal_wahl ? 'optionen' from public.offerten where id = '00000000-0000-0000-0000-0000000097e1'),
  'Ohne Regeln für alle Varianten schaltet ein Wechsel die Auswahl aus, bis jemand sie neu prüft');

-- ---------- Wann die Variante fest ist ----------
update public.offerten set portal_wahl = portal_wahl || jsonb_build_object('fassung_id', (select wert ->> 'id' from t where name = 'f1'))
 where id = '00000000-0000-0000-0000-0000000097e1';
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('u1', public.portal_offerte_wunsch((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009701', (select (wert ->> 'id')::uuid from t where name = 'f1'),
    array[(select wert #>> '{}' from t where name = 'k_7')], null));
select throws_ok($$ select public.portal_variante_waehlen((select wert ->> 'token' from t where name = 'an'),
    (select (wert ->> 'id')::uuid from t where name = 'f1'), 'C') $$,
  'P0001', 'portal.variante_fest', 'Solange ein Wunsch offen ist, bleibt die Variante fest');
select is((select v ->> 'fest' from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'varianten') v
            where v ->> 'fassung_id' = (select wert ->> 'id' from t where name = 'f1')), 'wunsch',
  'und das Portal sagt, warum');
reset role;
update public.portal_anliegen set geloescht_am = now() where wunsch ->> 'offerte_id' = '00000000-0000-0000-0000-0000000097e1';
select is((select intern.portal_variante_fest(o, now() - interval '1 day') from public.offerten o where o.id = '00000000-0000-0000-0000-0000000097e1'),
  'abgelaufen', 'Nach Ablauf der Frist lässt sich nichts mehr wählen');

-- Nachprüfung 2.1.2027: Trägt eine Richtpreis-Variante die Zahlen des PDF, zeigt das Portal genau diese.
update public.offerten set varianten =
    '[{"k": "A", "titel": "Klein", "betrag_rappen": 2200000, "kwp": 7.2, "quelle": "richtofferte"},
      {"k": "B", "titel": "Empfohlen", "betrag_rappen": 2800000, "kwp": 9.0, "quelle": "richtofferte",
       "investitionRappen": 3284412, "vonRappen": 3000000, "bisRappen": 3600000}]'
 where id = '00000000-0000-0000-0000-0000000097e3';
create temporary table r6 on commit drop as
  select x from jsonb_array_elements(
           intern.portal_varianten_fuer((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) -> 'varianten') v,
         jsonb_array_elements(v -> 'liste') x
   where (v ->> 'richtpreis')::boolean;
select ok((select x @> '{"preis_inkl_rappen": 3284400, "wie_pdf": true, "von_rappen": 3000000, "bis_rappen": 3600000}'
             from r6 where x ->> 'k' = 'B'),
  '«Ihre Investition» auf ganze Franken und die Bandbreite wie im PDF');
select ok((select (x ->> 'preis_inkl_rappen')::bigint = intern.portal_inkl(2200000) and not x ? 'wie_pdf' and not x ? 'von_rappen'
             from r6 where x ->> 'k' = 'A'),
  'Ohne diese Zahlen (ältere Richtofferte) rechnet das Portal wie bisher');
update public.offerten set varianten = jsonb_set(varianten, '{1,quelle}', '"eturnity"') where id = '00000000-0000-0000-0000-0000000097e3';
select ok((select not x ? 'wie_pdf' and (x ->> 'preis_inkl_rappen')::bigint = intern.portal_inkl(2800000)
             from jsonb_array_elements(
                    intern.portal_varianten_fuer((select (wert ->> 'zugang_id')::uuid from t where name = 'zu')) -> 'varianten') v,
                  jsonb_array_elements(v -> 'liste') x
            where (v ->> 'richtpreis')::boolean and x ->> 'k' = 'B'),
  'Die Zahlen gelten nur für Varianten aus der Richtofferte');

select * from finish();
rollback;
