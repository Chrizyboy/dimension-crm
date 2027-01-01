-- Kundenportal: offene Punkte im Bereich «Projekt» (Chris, 1.1.2027). Der Kunde sieht Vorbehalte aus der Abnahme
-- und eigene Meldungen, keine internen Punkte, keinen Wortlaut von uns, und jeden Punkt nur einmal.
-- Ausführen: npm run db:test
begin;
select plan(16);

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000098c1', 'Mara', 'Mangel', 'mara@portal-maengel.test', 'halora'),
  ('00000000-0000-0000-0000-0000000098c2', 'Nico', 'Nachbar', 'nico@portal-maengel.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098c1', 'Mangelweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000098d2', '00000000-0000-0000-0000-0000000098c2', 'Nebenweg 2', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009891', '00000000-0000-0000-0000-0000000098c1', 'mara@portal-maengel.test', 'de', 'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009892', '00000000-0000-0000-0000-0000000098c2', 'nico@portal-maengel.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009891', '00000000-0000-0000-0000-0000000098d1', 'eigentuemer', 'halora'),
  ('00000000-0000-0000-0000-000000009892', '00000000-0000-0000-0000-0000000098d2', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel) values
  ('00000000-0000-0000-0000-0000000098e1', 'T98-P1', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1',
   'halora', 'Solaranlage Mangelweg'),
  ('00000000-0000-0000-0000-0000000098e2', 'T98-P2', '00000000-0000-0000-0000-0000000098c2', '00000000-0000-0000-0000-0000000098d2',
   'halora', 'Solaranlage Nebenweg');

create function pg_temp.m(p uuid default '00000000-0000-0000-0000-000000009891') returns jsonb
  language sql as $$ select intern.portal_sicht_ganz(p) -> 'maengel' $$;
create function pg_temp.hat(p_text text, p uuid default '00000000-0000-0000-0000-000000009891') returns boolean
  language sql as $$ select exists (select 1 from jsonb_array_elements(pg_temp.m(p)) e where e ->> 'text' = p_text) $$;

select is(pg_temp.m(), '[]'::jsonb, 'Ohne Mängel ist die Liste leer');

insert into public.projekt_maengel (id, projekt_id, art, text, quelle, status, erledigt_am, erledigt_notiz, geloescht_am, erstellt_am) values
  ('00000000-0000-0000-0000-000000009801', '00000000-0000-0000-0000-0000000098e1', 'mangel', 'Intern: Sub hat gepfuscht', 'hand', 'offen', null, null, null, now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000009802', '00000000-0000-0000-0000-0000000098e1', 'mangel', 'Abdeckung am Kabelkanal fehlt', 'abnahme', 'offen', null, null, null, now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000009803', '00000000-0000-0000-0000-0000000098e1', 'restarbeit', 'Beschriftung im Tableau', 'abnahme', 'erledigt', now() - interval '5 days', 'Notiz nur intern', null, now() - interval '9 days'),
  ('00000000-0000-0000-0000-000000009804', '00000000-0000-0000-0000-0000000098e1', 'mangel', 'Längst erledigt', 'abnahme', 'erledigt', now() - interval '40 days', null, null, now() - interval '60 days'),
  ('00000000-0000-0000-0000-000000009805', '00000000-0000-0000-0000-0000000098e1', 'mangel', 'Gelöschter Punkt', 'abnahme', 'offen', null, null, now(), now()),
  ('00000000-0000-0000-0000-000000009806', '00000000-0000-0000-0000-0000000098e2', 'mangel', 'Ziegel beim Nachbarn', 'abnahme', 'offen', null, null, null, now());

select ok(pg_temp.hat('Abdeckung am Kabelkanal fehlt'), 'Ein Vorbehalt aus der Abnahme steht mit seinem Wortlaut da');
select ok(not pg_temp.hat('Intern: Sub hat gepfuscht') and pg_temp.m()::text not like '%gepfuscht%',
  'Ein von Hand im Projekt erfasster Punkt bleibt intern');
select ok((select e @> '{"stand": "erledigt", "art": "restarbeit"}' and (e ->> 'erledigt_am')::date = ((now() - interval '5 days') at time zone 'Europe/Zurich')::date
             from jsonb_array_elements(pg_temp.m()) e where e ->> 'text' = 'Beschriftung im Tableau'),
  'Kürzlich Erledigtes steht als erledigt mit Datum da');
select ok(pg_temp.m()::text not like '%Notiz nur intern%', 'Unsere Notiz zum Erledigen geht nicht ins Portal');
select ok(not pg_temp.hat('Längst erledigt'), 'Was seit über 30 Tagen erledigt ist, steht nicht mehr da');
select ok(not pg_temp.hat('Gelöschter Punkt'), 'Ein gelöschter Punkt steht nicht da');
select ok(not pg_temp.hat('Ziegel beim Nachbarn') and pg_temp.hat('Ziegel beim Nachbarn', '00000000-0000-0000-0000-000000009892'),
  'Den Punkt des Nachbarn sieht nur der Nachbar');
select is(pg_temp.m() -> 0 ->> 'stand', 'offen', 'Offenes steht zuoberst');

-- ---------- Reklamationen: aus dem Portal mit Wortlaut der Kundin, vom Telefon ohne unseren Wortlaut ----------
insert into public.service_faelle (id, titel, beschreibung, kategorie, prioritaet, status, quelle, kontakt_id, objekt_id, projekt_id, mandant) values
  ('00000000-0000-0000-0000-0000000098f1', 'Kratzer am Wechselrichter', 'Der Wechselrichter hat vorne einen Kratzer.', 'reklamation', 'normal', 'neu',
   'portal', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098e1', 'halora'),
  ('00000000-0000-0000-0000-0000000098f2', 'Intern: Kundin am Telefon laut', 'Beschreibung nur für uns', 'reklamation', 'normal', 'neu',
   'telefon', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098e1', 'halora');

select ok((select e @> '{"quelle": "portal", "stand": "offen"}' and e ->> 'fall' is not null
             from jsonb_array_elements(pg_temp.m()) e where e ->> 'text' = 'Der Wechselrichter hat vorne einen Kratzer.'),
  'Die eigene Meldung aus dem Portal steht mit eigenem Wortlaut und der Nummer des Service-Falls da');
select ok((select count(*) = 1 and bool_and(e ->> 'text' is null and e ->> 'fall' is not null)
             from jsonb_array_elements(pg_temp.m()) e where e ->> 'quelle' = 'service')
          and pg_temp.m()::text not like '%nur für uns%' and pg_temp.m()::text not like '%laut%',
  'Eine am Telefon aufgenommene Reklamation steht ohne unseren Wortlaut da');
select is(jsonb_array_length(pg_temp.m()), 4, 'Zusammen vier Punkte: zwei aus der Abnahme, zwei Reklamationen');

-- Service-Fall erledigt: der verbundene Punkt ist es auch (Trigger von main), das Portal zeigt es.
update public.service_faelle set status = 'erledigt', erledigt_am = now() where id = '00000000-0000-0000-0000-0000000098f1';
select ok((select e @> '{"stand": "erledigt"}' from jsonb_array_elements(pg_temp.m()) e where e ->> 'quelle' = 'portal'),
  'Ist der Service-Fall erledigt, steht auch der Punkt als erledigt da');

-- ---------- Jeder Punkt nur einmal: mit Anlage stehen Service-Fälle unter «Anlage» ----------
insert into public.anlagen (id, objekt_id, leistung_kwp, ibn_am, mandant) values
  ('00000000-0000-0000-0000-0000000098a1', '00000000-0000-0000-0000-0000000098d1', 9.9, current_date - 1, 'halora');
select ok((select count(*) = 0 from jsonb_array_elements(pg_temp.m()) e where e ->> 'quelle' in ('portal', 'service'))
          and jsonb_array_length(intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009891') -> 'service') = 2,
  'Sobald die Anlage in Betrieb ist, stehen die Reklamationen unter «Anlage» und hier nicht nochmals');
select ok(pg_temp.hat('Abdeckung am Kabelkanal fehlt') and jsonb_array_length(pg_temp.m()) = 2,
  'Die Punkte aus der Abnahme bleiben im Bereich «Projekt»');

-- ---------- Anderes Mandat ----------
update public.portal_zugaenge set mandant = 'dimension' where id = '00000000-0000-0000-0000-000000009892';
select is(pg_temp.m('00000000-0000-0000-0000-000000009892'), '[]'::jsonb, 'Ein Zugang des anderen Mandats sieht nichts');

select * from finish();
rollback;
