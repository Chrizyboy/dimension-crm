-- Grossprojekte: Anfrage der Website über «Kauf prüfen» / «Contracting prüfen» (Nachtrag zu Entscheid 0073).
-- Aus so einer Anfrage entsteht ein Grossprojekt «zu prüfen», der Lead hängt daran. Nur im Mandat der Einstellung.
-- Ausführen: npm run db:test
begin;
select plan(15);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000098a1', 'gp-web-halora@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000098b1', 'gp_web_h', 'Web Halora', '00000000-0000-0000-0000-0000000098a1', 'admin', '{admin}', '{dimension,halora}', 'halora');

-- Wer bewilligt, steht in den Einstellungen. Der Test setzt die eigene Person, damit er nicht von den Personen
-- abhängt, die in der Datenbank gerade vorhanden sind.
update public.einstellungen set wert = wert || '{"bewilligen": ["gp_web_h"], "bewilligen_vertretung": [], "verantwortlich": ["gp_web_h"]}'
 where schluessel = 'grossprojekte';

-- ---------- Halora: neue Firma fragt über «Contracting prüfen» an ----------
insert into t values ('neu', public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-GPWEB1", "quelle": "webseite",
    "quelle_text": "halora.ch", "sprache": "de",
    "kontakt": {"vorname": "Carla", "nachname": "Contracting", "firma": "Kühlhaus Beispiel AG", "email": "carla@kuehlhaus-beispiel.test", "telefon": "+41 56 000 98 01"},
    "objekt": {"strasse": "Kühlhausweg 4", "plz": "5630", "ort": "Muri", "gebaeudeart": "gewerbe"},
    "lead": {"interesse": ["pv"], "kommentar_kunde": "Dach ist neu", "notiz_intern": "Grossprojekt: Contracting prüfen"},
    "herkunft": {"grossprojekt": "ja", "anliegen": "contracting", "website": "halora.ch", "annahmen_version": "2026-12-29"},
    "dach": {"flaeche_m2": 1800, "ertrag_kwh": 240000, "egid": "98000001"}, "verbrauch_kwh": 310000}'::jsonb));
select is((select wert ->> 'ergebnis' from t where name = 'neu'), 'neu', 'Der Lead entsteht wie bisher');
select ok((select wert ->> 'grossprojekt_id' from t where name = 'neu') is not null, 'dazu ein Grossprojekt');
select ok((select g.stand = 'pruefen' and g.quelle = 'website' and g.quell_id = 'web:H-GPWEB1' and g.mandant = 'halora'
             and g.titel = 'Kühlhaus Beispiel AG, Muri' and g.bauherr = 'Kühlhaus Beispiel AG' and g.quell_url = 'Website halora.ch · Contracting prüfen'
             and g.strasse = 'Kühlhausweg 4' and g.plz = '5630' and g.dachflaeche_m2 = 1800 and g.egid = '98000001'
             and g.rechnung ->> 'verbrauch_kwh' = '310000'
             from public.grossprojekte g where g.id = (select (wert ->> 'grossprojekt_id')::uuid from t where name = 'neu')),
  'zu prüfen, mit Firmenname als Titel, Adresse, Dach und Verbrauch aus dem Rechner');
select is((select g.verkaufschance_id from public.grossprojekte g where g.id = (select (wert ->> 'grossprojekt_id')::uuid from t where name = 'neu')),
  (select (wert ->> 'verkaufschance_id')::uuid from t where name = 'neu'), 'der Lead hängt am Grossprojekt');
select is((select (v.tour_person_id is not null and v.tour_person_id = g.verantwortlich_id)::text from public.grossprojekte g
  join public.verkaufschancen v on v.id = g.verkaufschance_id
  where g.id = (select (wert ->> 'grossprojekt_id')::uuid from t where name = 'neu')), 'true',
  'Lead und Grossprojekt liegen bei derselben Person');
select ok((select g.kontakte @> '[{"email": "carla@kuehlhaus-beispiel.test", "rolle": "andere"}]'
             from public.grossprojekte g where g.id = (select (wert ->> 'grossprojekt_id')::uuid from t where name = 'neu')),
  'die anfragende Person steht bei den Kontakten');
select is((select count(*)::int from public.benachrichtigungen
            where person_id = '00000000-0000-0000-0000-0000000098b1'
              and titel_de = 'Neue Anfrage über die Website, bitte entscheiden: Kühlhaus Beispiel AG' and popup), 1,
  'Glocke an die Personen, die bewilligen');
select is((select herkunft ->> 'anliegen' from public.verkaufschancen where id = (select (wert ->> 'verkaufschance_id')::uuid from t where name = 'neu')),
  'contracting', 'Anliegen steht auch in der Herkunft des Leads');

-- Dieselbe Anfrage nochmals: nichts doppelt.
select is(public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-GPWEB1", "quelle": "webseite",
    "kontakt": {"email": "carla@kuehlhaus-beispiel.test"}, "herkunft": {"grossprojekt": "ja"}}'::jsonb) ->> 'ergebnis', 'schon',
  'dieselbe Anfrage nochmals');
select is((select count(*)::int from public.grossprojekte where quell_id = 'web:H-GPWEB1'), 1, 'bleibt ein Grossprojekt');

-- Zweite Anfrage derselben Firma: gehört zum bestehenden Grossprojekt (Schritt 1), kein zweites.
insert into t values ('zweite', public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-GPWEB2", "quelle": "webseite",
    "kontakt": {"vorname": "Kurt", "nachname": "Kauf", "firma": "Kühlhaus Beispiel AG", "email": "kurt@kuehlhaus-beispiel.test"},
    "objekt": {"strasse": "Kühlhausweg 4", "plz": "5630", "ort": "Muri"}, "lead": {"interesse": ["pv"]},
    "herkunft": {"grossprojekt": "ja", "anliegen": "kauf"}}'::jsonb));
select is((select count(*)::int from public.grossprojekte where bauherr = 'Kühlhaus Beispiel AG'), 1,
  'zweite Anfrage derselben Firma: kein zweites Grossprojekt');

-- Bewilligen übernimmt den Lead der Anfrage.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
select is(public.grossprojekt_entscheiden((select (wert ->> 'grossprojekt_id')::uuid from t where name = 'neu'), 'bewilligen'),
  (select (wert ->> 'verkaufschance_id')::uuid from t where name = 'neu'), 'Bewilligen übernimmt den Lead der Anfrage');
reset role;

-- ---------- Gewöhnliche Anfrage und anderes Mandat: wie bisher ----------
insert into t values ('privat', public.lead_aus_website('{"mandant": "halora", "kennung": "web:H-GPWEB3", "quelle": "webseite",
    "kontakt": {"vorname": "Petra", "nachname": "Privat", "email": "petra@privat-beispiel.test"},
    "objekt": {"strasse": "Gartenweg 9", "plz": "5630", "ort": "Muri"}, "lead": {"interesse": ["pv"]}, "herkunft": {"website": "halora.ch"}}'::jsonb));
select ok((select wert ->> 'ergebnis' = 'neu' and wert ->> 'grossprojekt_id' is null from t where name = 'privat'),
  'Anfrage ohne das Feld: nur ein Lead, kein Grossprojekt');
insert into t values ('dim', public.lead_aus_website('{"mandant": "dimension", "kennung": "web:D-GPWEB4", "quelle": "webseite",
    "kontakt": {"vorname": "Denis", "nachname": "Dimension", "email": "denis@dimension-beispiel.test"},
    "objekt": {"strasse": "Route 1", "plz": "1630", "ort": "Bulle"}, "lead": {"interesse": ["pv"]}, "herkunft": {"grossprojekt": "ja"}}'::jsonb));
select ok((select wert ->> 'ergebnis' = 'neu' and wert ->> 'grossprojekt_id' is null from t where name = 'dim'),
  'Dimension: bleibt ein gewöhnlicher Lead (wie bisher)');
select is((select count(*)::int from public.grossprojekte where quelle = 'website' and mandant = 'dimension'), 0,
  'Dimension: kein Grossprojekt aus der Website');

select * from finish();
rollback;
