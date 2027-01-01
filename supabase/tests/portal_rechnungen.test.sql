-- Kundenportal: Zahlungen und Rechnungen (Paket 26). Der Kunde sieht seinen Zahlungsplan und seine Rechnungen mit
-- denselben Zahlen wie die Buchhaltung, aber nie Entwürfe, Stornos, Mahnstufen oder fremde Rechnungen.
-- Ausführen: npm run db:test
begin;
select plan(17);

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000094c1', 'Rita', 'Rate', 'rita@portal-rechnung.test', 'halora'),
  ('00000000-0000-0000-0000-0000000094c2', 'Nora', 'Nachbarin', 'nora@portal-rechnung.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000094d1', '00000000-0000-0000-0000-0000000094c1', 'Ratenweg 3', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009491', '00000000-0000-0000-0000-0000000094c1', 'rita@portal-rechnung.test', 'de', 'halora', 'aktiv'),
  ('00000000-0000-0000-0000-000000009492', '00000000-0000-0000-0000-0000000094c2', 'nora@portal-rechnung.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009491', '00000000-0000-0000-0000-0000000094d1', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel) values
  ('00000000-0000-0000-0000-0000000094e1', 'T94-P1', '00000000-0000-0000-0000-0000000094c1', '00000000-0000-0000-0000-0000000094d1',
   'halora', 'Solaranlage Ratenweg');
insert into public.zahlungsplan (id, projekt_id, bezeichnung, betrag_rappen, reihenfolge, mandant) values
  ('00000000-0000-0000-0000-0000000094f1', '00000000-0000-0000-0000-0000000094e1', '40 % bei Vertragsunterzeichnung', 1200000, 1, 'halora'),
  ('00000000-0000-0000-0000-0000000094f2', '00000000-0000-0000-0000-0000000094e1', '30 % bei Montagebeginn', 900000, 2, 'halora'),
  ('00000000-0000-0000-0000-0000000094f3', '00000000-0000-0000-0000-0000000094e1', '30 % nach Inbetriebnahme', 900000, 3, 'halora');

/** Die Zahlungen, wie sie Rita sieht. */
create function pg_temp.z() returns jsonb language sql as $$
  select intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009491')
$$;
create function pg_temp.rate(p_nr integer) returns jsonb language sql as $$
  select pg_temp.z() -> 'zahlungen' -> 0 -> 'raten' -> p_nr
$$;

select ok((select z -> 'zahlungen' -> 0 @> '{"titel": "Solaranlage Ratenweg", "summe_rappen": 3000000, "bezahlt_rappen": 0}'
             and jsonb_array_length(z -> 'zahlungen' -> 0 -> 'raten') = 3 and z -> 'rechnungen' = '[]'::jsonb from pg_temp.z() z),
  'Der Zahlungsplan steht mit drei Raten und der Summe da, noch ohne Rechnung');
select ok(pg_temp.rate(0) @> '{"text": "40 % bei Vertragsunterzeichnung", "betrag_rappen": 1200000, "stand": "folgt"}'
          and not pg_temp.rate(0) ? 'rechnung', 'Eine Rate ohne Rechnung «folgt»');

-- Die Buchhaltung stellt die erste Rate (mit abgelegtem PDF), die zweite ist erst ein Entwurf.
insert into public.dokumente (id, name, mime_typ, ordner, speicher, speicher_pfad, bezug_tabelle, mandant) values
  ('00000000-0000-0000-0000-0000000094a1', 'R-1.pdf', 'application/pdf', 'rechnung', 'intern', 'rechnungen/x/R-1.pdf', 'rechnungen', 'halora');
insert into public.rechnungen (id, nummer, art, status, kontakt_id, firma_id, projekt_id, zahlungsplan_id, titel, positionen, inkl_mwst,
                               datum, faellig_am, dokument_id, notiz, mandant) values
  ('00000000-0000-0000-0000-000000009411', 'T94-R1', 'anzahlung', 'gestellt', '00000000-0000-0000-0000-0000000094c1',
   (select id from public.firmen where mandant = 'halora' limit 1), '00000000-0000-0000-0000-0000000094e1',
   '00000000-0000-0000-0000-0000000094f1', 'Anzahlung', '[{"text": "Anzahlung", "preis_rappen": 1200000}]', true,
   current_date - 5, current_date + 25, '00000000-0000-0000-0000-0000000094a1', 'Nur intern: zahlt meist spät', 'halora'),
  ('00000000-0000-0000-0000-000000009412', null, 'teilzahlung', 'entwurf', '00000000-0000-0000-0000-0000000094c1',
   (select id from public.firmen where mandant = 'halora' limit 1), '00000000-0000-0000-0000-0000000094e1',
   '00000000-0000-0000-0000-0000000094f2', 'Teilzahlung', '[{"text": "Montagebeginn", "preis_rappen": 900000}]', true,
   null, null, null, null, 'halora');
-- Im Portal steht eine Rechnung erst, wenn sie versendet ist: hier an die Buchhaltung übergeben (von dort geht sie hinaus).
update public.rechnungen set abaninja_uuid = 'T94-9411' where id = '00000000-0000-0000-0000-000000009411';

select ok((select r @> '{"stand": "offen"}' and r -> 'rechnung' @> '{"art": "anzahlung", "stand": "offen", "betrag_rappen": 1200000, "offen_rappen": 1200000, "pdf": true}'
             and (r -> 'rechnung' ->> 'faellig_am')::date = current_date + 25 and r -> 'rechnung' ->> 'nummer' = 'T94-R1'
             from pg_temp.rate(0) r),
  'Gestellt: die Rate ist offen, mit Nummer, Zahlbar-bis und PDF');
select ok(pg_temp.rate(1) @> '{"stand": "folgt"}' and not pg_temp.rate(1) ? 'rechnung', 'Ein Entwurf zählt nicht: die Rate «folgt» weiter');
select ok((select not z::text like '%zahlt meist%' and not z::text like '%mahn%' and not z::text like '%notiz%' from pg_temp.z() z),
  'Keine Notizen und keine Mahnstufen');

-- Teilzahlung, dann der Rest.
insert into public.rechnung_zahlungen (rechnung_id, betrag_rappen) values ('00000000-0000-0000-0000-000000009411', 500000);
select ok((select r @> '{"stand": "teilbezahlt"}' and r -> 'rechnung' @> '{"bezahlt_rappen": 500000, "offen_rappen": 700000}'
             and pg_temp.z() -> 'zahlungen' -> 0 @> '{"bezahlt_rappen": 500000}' from pg_temp.rate(0) r),
  'Teilzahlung: bezahlt und offen stimmen, auch in der Summe des Projekts');
insert into public.rechnung_zahlungen (rechnung_id, betrag_rappen) values ('00000000-0000-0000-0000-000000009411', 700000);
select ok((select r @> '{"stand": "bezahlt"}' and (r ->> 'bezahlt_am') is not null and r -> 'rechnung' @> '{"offen_rappen": 0}'
             and pg_temp.z() -> 'zahlungen' -> 0 @> '{"bezahlt_rappen": 1200000}' from pg_temp.rate(0) r),
  'Ganz bezahlt: die Rate ist bezahlt, mit Datum');

-- Übrige Rechnungen: Service gestellt, eine stornierte, eine an die Nachbarin.
insert into public.rechnungen (id, art, status, kontakt_id, firma_id, titel, positionen, inkl_mwst, datum, faellig_am, mandant) values
  ('00000000-0000-0000-0000-000000009413', 'service', 'gestellt', '00000000-0000-0000-0000-0000000094c1',
   (select id from public.firmen where mandant = 'halora' limit 1), 'Service Wechselrichter', '[{"text": "Einsatz", "preis_rappen": 28000}]', true,
   current_date - 1, current_date + 29, 'halora'),
  ('00000000-0000-0000-0000-000000009414', 'frei', 'storniert', '00000000-0000-0000-0000-0000000094c1',
   (select id from public.firmen where mandant = 'halora' limit 1), 'Storniert', '[{"text": "Falsch", "preis_rappen": 5000}]', true,
   current_date - 1, current_date + 29, 'halora'),
  ('00000000-0000-0000-0000-000000009415', 'frei', 'gestellt', '00000000-0000-0000-0000-0000000094c2',
   (select id from public.firmen where mandant = 'halora' limit 1), 'Fremde Rechnung', '[{"text": "Fremd", "preis_rappen": 7700}]', true,
   current_date - 1, current_date + 29, 'halora');
update public.rechnungen set abaninja_uuid = 'T94-' || right(id::text, 4)
 where id in ('00000000-0000-0000-0000-000000009413', '00000000-0000-0000-0000-000000009415');
select ok((select jsonb_array_length(z -> 'rechnungen') = 1 and z -> 'rechnungen' -> 0 @> '{"art": "service", "titel": "Service Wechselrichter", "betrag_rappen": 28000, "pdf": false}'
             from pg_temp.z() z),
  'Übrige Rechnungen: nur die gestellte Service-Rechnung, ohne PDF, wenn keines abgelegt ist');
select ok((select not z::text like '%Storniert%' and not z::text like '%Fremde Rechnung%' from pg_temp.z() z),
  'Stornierte und fremde Rechnungen erscheinen nie');
select ok((select z -> 'zahlungen' = '[]'::jsonb and jsonb_array_length(z -> 'rechnungen') = 1
             and z -> 'rechnungen' -> 0 ->> 'titel' = 'Fremde Rechnung'
             from (select intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009492') as z) x),
  'Die Nachbarin sieht nur ihre eigene Rechnung und keinen fremden Zahlungsplan');

-- ---------- PDF öffnen (Edge Function, service_role) ----------
create temp table t (name text, wert jsonb) on commit drop;
grant all on t to service_role;
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'rita@portal-rechnung.test'));
insert into t values ('an', public.portal_anmelden('halora', 'rita@portal-rechnung.test', (select wert ->> 'code' from t where name = 'code')));
select ok((select d @> '{"pfad": "rechnungen/x/R-1.pdf", "titel": "T94-R1"}' from public.portal_rechnung_datei(
             (select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009411') d),
  'Das Öffnen gibt dem Server den Pfad für einen kurzlebigen Link');
select throws_ok($$ select public.portal_rechnung_datei((select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009413') $$,
  'P0002', 'portal.dokument_unbekannt', 'Ohne abgelegtes PDF gibt es nichts zu öffnen');
select throws_ok($$ select public.portal_rechnung_datei((select wert ->> 'token' from t where name = 'an'), '00000000-0000-0000-0000-000000009415') $$,
  'P0002', 'portal.dokument_unbekannt', 'Eine fremde Rechnung lässt sich nicht öffnen');
reset role;
select set_config('request.jwt.claims', '', true);
select is((select count(*)::int from intern.portal_protokoll
            where zugang_id = '00000000-0000-0000-0000-000000009491' and was = 'rechnung_geoeffnet'), 1,
  'Das Öffnen steht im Verlauf des Zugangs');

-- ---------- Rolle ohne Preise ----------
update public.portal_rollen set rolle = 'technik' where zugang_id = '00000000-0000-0000-0000-000000009491';
select ok((select z -> 'zahlungen' = '[]'::jsonb and jsonb_array_length(z -> 'rechnungen') = 1 from pg_temp.z() z),
  'Ohne Rolle mit Preisen am Gebäude: kein Zahlungsplan und keine Projekt-Rechnung, nur die eigene Service-Rechnung');

-- ---------- Gestellt, aber noch nicht versendet ----------
update public.portal_rollen set rolle = 'eigentuemer' where zugang_id = '00000000-0000-0000-0000-000000009491';
update public.rechnungen set abaninja_uuid = null where id = '00000000-0000-0000-0000-000000009413';
update public.rechnungen set status = 'gestellt', nummer = 'T94-R2', datum = current_date, faellig_am = current_date + 30
 where id = '00000000-0000-0000-0000-000000009412';
select ok((select z -> 'rechnungen' = '[]'::jsonb from pg_temp.z() z),
  'Eine gestellte, aber nicht versendete Rechnung steht nicht im Portal');
select ok(pg_temp.rate(1) @> '{"stand": "folgt"}' and not pg_temp.rate(1) ? 'rechnung',
  'Ihre Rate heisst bis zum Versand «folgt», ohne Rechnung und ohne Zahlbar-bis');

select * from finish();
rollback;
