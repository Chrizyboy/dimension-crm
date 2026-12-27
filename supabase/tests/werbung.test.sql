-- Werbe-Kontrolle (Entscheid 0069): Stufen mit Datum, Kosten einlesen (Neusenden überschreibt), Zuordnung zu
-- Kampagne und Bereich, Monatsprüfung mit Protokoll (nie verdoppeln), Rückmeldung an Google nur mit gclid und DB.
-- Ausführen: npm run db:test
begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000eb001', 'wb-chris@test.local'),
  ('00000000-0000-0000-0000-0000000eb002', 'wb-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000eb011', 'wb_chris', 'Chris Werbung', '00000000-0000-0000-0000-0000000eb001', 'admin',
   '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000eb012', 'wb_verkauf', 'Vera Verkauf', '00000000-0000-0000-0000-0000000eb002',
   'verkauf', '{}', '{halora}', 'halora');

-- Halora-Kampagne Solar mit Google-ID (wie im Anzeigen-Suffix utm_campaign={campaignid})
update public.werbe_kampagnen set extern_id = '111' where mandant = 'halora' and name = 'Solar';

-- Kosten wie vom Google-Ads-Skript
select is(((public.werbe_kosten_einlesen('halora', jsonb_build_array(
  jsonb_build_object('tag', current_date - 3, 'ebene', 'kampagne', 'kampagne_id', '111', 'kampagne', 'Solar',
                     'impressionen', 500, 'klicks', 40, 'kosten_micros', 60000000, 'conversions', 1),
  jsonb_build_object('tag', current_date - 3, 'ebene', 'keyword', 'kampagne_id', '111', 'kampagne', 'Solar',
                     'anzeigengruppe_id', '9', 'schluessel', '77', 'keyword', 'solaranlage kosten', 'klicks', 20,
                     'kosten_micros', 30000000),
  jsonb_build_object('tag', current_date - 3, 'ebene', 'falsch', 'kampagne_id', '111')))) ->> 'geschrieben')::int, 2,
  'gültige Zeilen geschrieben, ungültige übergangen');
select is(((public.werbe_kosten_einlesen('halora', jsonb_build_array(
  jsonb_build_object('tag', current_date - 3, 'ebene', 'kampagne', 'kampagne_id', '111', 'kampagne', 'Solar',
                     'impressionen', 500, 'klicks', 40, 'kosten_micros', 60000000, 'conversions', 1)))) ->> 'geschrieben')::int,
  0, 'gleiche Zeile nochmals: nichts geändert');
select public.werbe_kosten_einlesen('halora', jsonb_build_array(
  jsonb_build_object('tag', current_date - 3, 'ebene', 'kampagne', 'kampagne_id', '111', 'kampagne', 'Solar',
                     'impressionen', 520, 'klicks', 42, 'kosten_micros', 63000000)));
select is((select kosten_rappen from public.werbe_kosten where mandant = 'halora' and ebene = 'kampagne'
            and kampagne_ref = '111'), 6300::bigint, 'Neusenden überschreibt (eine Zeile, neuer Betrag)');
select throws_ok($$ select public.werbe_kosten_einlesen('nirgends', '[]') $$, 'werbung.mandant', 'unbekanntes Mandat');

-- Anfrage von Google im Mandat Halora
select set_config('app.mandant', 'halora', true);
insert into public.kontakte (id, vorname, nachname, mandant) values
  ('00000000-0000-0000-0000-0000000ec001', 'Gina', 'Google', 'halora');
insert into public.verkaufschancen (id, nummer, kontakt_id, interesse, herkunft, eingang_am, mandant) values
  ('00000000-0000-0000-0000-0000000ec002', 'WB-1', '00000000-0000-0000-0000-0000000ec001', '{waermepumpe}',
   jsonb_build_object('gclid', 'Cj0-test', 'utm_source', 'google', 'utm_medium', 'cpc', 'utm_campaign', '111',
                      'utm_term', 'solaranlage kosten', 'einstieg', '/solarrechner/'), current_date - 3, 'halora');
select is((select count(*)::int from public.anfrage_stufen where verkaufschance_id = '00000000-0000-0000-0000-0000000ec002'
            and stufe = 'anfrage'), 1, 'Stufe Anfrage beim Anlegen');
update public.verkaufschancen set termin_am = now() - interval '2 days' where id = '00000000-0000-0000-0000-0000000ec002';
insert into public.offerten (id, nummer, kontakt_id, verkaufschance_id, angebot_am, mandant) values
  ('00000000-0000-0000-0000-0000000ec003', 'WB-O1', '00000000-0000-0000-0000-0000000ec001',
   '00000000-0000-0000-0000-0000000ec002', current_date - 1, 'halora');
insert into public.projekte (id, nummer, kontakt_id, offerte_id, unterzeichnet_am, vertragswert_rappen, mandant) values
  ('00000000-0000-0000-0000-0000000ec004', 'WB-P1', '00000000-0000-0000-0000-0000000ec001',
   '00000000-0000-0000-0000-0000000ec003', current_date, 3000000, 'halora');
select is((select string_agg(stufe, ',' order by am) from public.anfrage_stufen
            where verkaufschance_id = '00000000-0000-0000-0000-0000000ec002'), 'anfrage,besichtigung,offerte,auftrag',
  'jede Stufe einmal mit Datum');
select is((select betrag_rappen from public.anfrage_stufen where verkaufschance_id = '00000000-0000-0000-0000-0000000ec002'
            and stufe = 'auftrag'), 3000000::bigint, 'Auftragssumme aus dem Vertragswert');
update public.offerten set angebot_am = current_date where id = '00000000-0000-0000-0000-0000000ec003';
select is((select (am at time zone 'Europe/Zurich')::date from public.anfrage_stufen
            where verkaufschance_id = '00000000-0000-0000-0000-0000000ec002' and stufe = 'offerte'), current_date - 1,
  'erstes Datum einer Stufe bleibt');
select is((select count(*)::int from public.werbung_rueckmeldung('halora')), 0, 'ohne Deckungsbeitrag keine Rückmeldung');
insert into public.verkaufschancen (nummer, kontakt_id, quelle, eingang_am, mandant) values
  ('WB-2', '00000000-0000-0000-0000-0000000ec001', 'solar_guide', current_date, 'halora'),
  ('WB-3', '00000000-0000-0000-0000-0000000ec001', 'solar_guide', current_date, 'halora');
select set_config('app.mandant', '', true);

-- Als Person ohne Werbekosten-Recht
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000eb002", "role": "authenticated"}', true);
select throws_ok($$ select * from public.werbung_kosten(current_date - 30, current_date) $$, 'werbung.kein_recht',
  'Kosten nur mit Recht preise oder finanzen');

-- Als Chris (Halora aktiv)
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000eb001", "role": "authenticated"}', true);
select is((select k.name || '/' || a.bereich || '/' || a.kanal from public.werbung_anfragen(current_date - 30, current_date) a
             join public.werbe_kampagnen k on k.id = a.werbe_kampagne_id where a.nummer = 'WB-1'), 'Solar/solar/google-ads',
  'Anfrage über utm_campaign der Kampagne zugeordnet, Bereich aus der Kampagne');
select is((select sum(kosten_rappen)::bigint from public.werbung_kosten(current_date - 30, current_date) where ebene = 'kampagne' and kanal = 'google-ads'),
  6300::bigint, 'Kosten je Monat');
select is((select kosten_rappen || ' ' || k.name from public.werbung_kosten(current_date - 30, current_date) c
             join public.werbe_kampagnen k on k.id = c.werbe_kampagne_id where c.kanal = 'solarguide'), '17000 Solarguide',
  'Solarguide: Leads × CHF 85, der Kampagne zugeordnet');
select lives_ok($$ select public.werbung_auftrag_setzen('00000000-0000-0000-0000-0000000ec002', null, 800000) $$,
  'Deckungsbeitrag erfassen');
select is((select count(*)::int from public.werbung_auftraege() where deckungsbeitrag_rappen = 800000), 1,
  'Auftrag mit Deckungsbeitrag in der Liste');

select throws_ok($$ select public.werbung_entscheiden((select id from public.werbe_kampagnen where name = 'Solar'),
  date_trunc('month', current_date)::date, 2400, 'erhoehen', 'Budget +20 bis 30 %', 'gut') $$, 'werbung.verdoppeln',
  'nie in einem Schritt verdoppeln');
select throws_ok($$ select public.werbung_entscheiden((select id from public.werbe_kampagnen where name = 'Solar'),
  date_trunc('month', current_date)::date, 1500, 'erhoehen', null, '  ') $$, 'werbung.grund_fehlt', 'Grund ist Pflicht');
select public.werbung_entscheiden((select id from public.werbe_kampagnen where name = 'Solar'),
  date_trunc('month', current_date)::date, 1500, 'erhoehen', 'Budget +20 bis 30 %', 'Kosten je Anfrage unter Ziel');
select is((select budget_alt_rappen || '>' || budget_neu_rappen || ' ' || von_name from public.werbung_entscheide()),
  '1200>1500 ' || coalesce((select kurzzeichen from public.personen where kuerzel = 'wb_chris'), 'Chris'),
  'Protokoll: altes und neues Budget, wer');
select is((select tagesbudget_rappen from public.werbe_kampagnen where name = 'Solar'), 1500::bigint,
  'Tagesbudget der Kampagne nachgeführt');
reset role;

select is((select gclid || ' ' || wert || ' ' || waehrung from public.werbung_rueckmeldung('halora')), 'Cj0-test 8000.00 CHF',
  'Rückmeldung: gclid, Deckungsbeitrag in CHF');

select * from finish();
rollback;
