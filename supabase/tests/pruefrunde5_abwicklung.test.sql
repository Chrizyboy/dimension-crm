-- Prüfrunde 5, Abwicklung (1.1.2027): keine Kundenmail mit «{{…}}», Freigebende mit Rückfall auf die
-- Geschäftsleitung und mit Namen, «Zur Freigabe geben», Storno nur durch Freigebende (Halora), Projekt erst
-- abgeschlossen ohne offene Mängel und Raten, Fahrplan in Klartext.
-- Ausführen: npm run db:test
begin;
select plan(13);

-- 1. Platzhalter im Ausgangskorb
select throws_ok($$ insert into public.ausgangskorb (kanal, an, betreff, text, status, art, sprache)
                    values ('mail', 'kunde@beispiel.test', 'Zahlungserinnerung', 'Freundliche Grüsse {{absender}} {{firma}}',
                            'freigegeben', 'mail', 'de') $$,
  'P0001', 'ausgang.platzhalter', 'freigegeben mit Platzhalter wird abgelehnt');
insert into public.ausgangskorb (id, kanal, an, betreff, text, status, art, sprache) values
  ('00000000-0000-0000-0000-0000000c5a01', 'mail', 'kunde@beispiel.test', 'Ihr Projekt 1: {{meilenstein}}', 'Text', 'wartet',
   'mail', 'de');
select throws_ok($$ update public.ausgangskorb set status = 'freigegeben' where id = '00000000-0000-0000-0000-0000000c5a01' $$,
  'P0001', 'ausgang.platzhalter', 'auch beim Freigeben eines wartenden Eintrags');
select lives_ok($$ insert into public.ausgangskorb (kanal, an, betreff, text, status, art, sprache)
                   values ('mail', 'kunde@beispiel.test', 'Rechnung', 'Freundliche Grüsse' || chr(10) || 'Anna Admin',
                           'freigegeben', 'rechnung', 'de') $$, 'ohne Platzhalter geht es');

-- 2. Freigebende ohne Einstellung und ohne Chris/Andy: Geschäftsleitung (Umgebung der Prüfung)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000c5aa1', 'p5-gl@test.local'),
  ('00000000-0000-0000-0000-0000000c5aa2', 'p5-buha@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000c5ab1', 'p5_gl', 'Gina Leitung', '00000000-0000-0000-0000-0000000c5aa1', 'admin',
   '{gl}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000c5ab2', 'p5_buha', 'Bruno Buchhaltung', '00000000-0000-0000-0000-0000000c5aa2',
   'buchhaltung', '{finanzen}', '{halora}', 'halora');
update public.personen set aktiv = false where kuerzel in ('chris', 'andreas', 'erich');
update public.einstellungen set wert = wert - 'rechnung_freigabe' where schluessel = 'finanzen';
select ok('00000000-0000-0000-0000-0000000c5ab1'::uuid = any (intern.rechnung_freigeber('halora'))
          and not ('00000000-0000-0000-0000-0000000c5ab2'::uuid = any (intern.rechnung_freigeber('halora'))),
  'ohne Einstellung geben Personen der Geschäftsleitung frei, nicht die Buchhaltung');
select ok('00000000-0000-0000-0000-0000000c5ab1'::uuid = any (intern.visum_gl_personen()), 'auch beim Zweitvisum');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000c5aa2", "role": "authenticated"}', true);
select ok((public.freigabe_namen() -> 'rechnung') ? 'Gina Leitung', 'Namen der Freigebenden für die App');
reset role;

-- 3. Bruno gibt zur Freigabe (Glocke an Gina), storniert aber keine gestellte Rechnung
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000c5ac1', 'Petra', 'Prüf', 'petra@beispiel.test', 'halora');
insert into public.rechnungen (id, art, status, kontakt_id, firma_id, titel, positionen, inkl_mwst, mandant) values
  ('00000000-0000-0000-0000-0000000c5ae1', 'anzahlung', 'entwurf', '00000000-0000-0000-0000-0000000c5ac1',
   (select id from public.firmen where kuerzel = 'halora'), 'Anzahlungsrechnung', '[{"text": "Anzahlung", "menge": 1, "preis_rappen": 500000}]',
   true, 'halora');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000c5aa2", "role": "authenticated"}', true);
select is(public.rechnung_freigabe_anfragen('00000000-0000-0000-0000-0000000c5ae1') >= 1, true, 'Bruno gibt zur Freigabe');
reset role;
select ok(exists (select 1 from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000c5ab1'
                   and titel_de = 'Rechnung zur Freigabe'), 'Gina bekommt die Glocke');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000c5aa1", "role": "authenticated"}', true);
select ok(public.rechnung_stellen('00000000-0000-0000-0000-0000000c5ae1') is not null, 'Gina stellt');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000c5aa2", "role": "authenticated"}', true);
select throws_ok($$ select public.rechnung_stornieren('00000000-0000-0000-0000-0000000c5ae1', 'falsch') $$,
  'P0001', 'finanzen.storno_freigabe', 'Bruno storniert keine gestellte Halora-Rechnung');
reset role;

-- 4. Projekt nach der IBN: abgeschlossen erst, wenn Mängel und Raten erledigt sind
insert into public.projekte (id, nummer, kontakt_id, status, bau_status, vertragswert_rappen, mandant) values
  ('00000000-0000-0000-0000-0000000c5af1', 'P5-1', '00000000-0000-0000-0000-0000000c5ac1', 'im_bau', 'ibn', 1000000, 'halora');
insert into public.projekt_maengel (id, projekt_id, text) values
  ('00000000-0000-0000-0000-0000000c5a11', '00000000-0000-0000-0000-0000000c5af1', 'Kabelkanal fehlt');
insert into public.zahlungsplan (id, projekt_id, bezeichnung, betrag_rappen, reihenfolge, bezahlt_am, mandant) values
  ('00000000-0000-0000-0000-0000000c5a21', '00000000-0000-0000-0000-0000000c5af1', 'Anzahlung', 1000000, 1, null, 'halora');
update public.projekte set bau_status = 'fertig' where id = '00000000-0000-0000-0000-0000000c5af1';
select is((select status from public.projekte where id = '00000000-0000-0000-0000-0000000c5af1'), 'im_bau',
  'Bau fertig, aber Mangel und Rate offen: noch nicht abgeschlossen');
update public.projekt_maengel set status = 'erledigt' where id = '00000000-0000-0000-0000-0000000c5a11';
update public.zahlungsplan set bezahlt_am = current_date where id = '00000000-0000-0000-0000-0000000c5a21';
select is((select status from public.projekte where id = '00000000-0000-0000-0000-0000000c5af1'), 'abgeschlossen',
  'alles erledigt: abgeschlossen');

-- 5. Fahrplan ohne französische Kürzel im deutschen Namen
select is((select count(*)::int from public.ablauf_schritte where name_de ~ 'RS/PM|TAG / DRT|IA / AI|an Lager'), 0,
  'Fahrplan in Klartext');

select * from finish();
rollback;
