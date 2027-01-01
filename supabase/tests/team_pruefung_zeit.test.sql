-- Prüft die Korrekturen nach der unabhängigen Prüfung vom 1.1.2027 (Bericht TEAM): Wochenkachel über Neujahr,
-- Nachtragen mit Grenzen, Stempeln ohne Überschneidung, Wochenblatt mit Soll der Zeiterfassung, Ausgangskorb.
-- Ausführen: npm run db:test
begin;
select plan(19);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000fe1a1', 'tp-ich@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, standort_id) values
  ('00000000-0000-0000-0000-0000000fe1b1', 'tp_ich', 'Tina Prüfung', 'tp-ich@test.local',
   '00000000-0000-0000-0000-0000000fe1a1', 'verkauf', '{}', 'de', (select id from public.standorte where kuerzel = 'muri'));

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000fe1a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fe1a1', true);

-- ---------- Woche über Neujahr: die ganze Woche zählt (28.12.–1.1. = 4 Werktage, Neujahr frei) ----------
select ok((intern.zeit_konto('00000000-0000-0000-0000-0000000fe1b1', 2027, '2026-12-28') -> 'woche' ->> 'soll_h')::numeric > 0,
          'Wochenkachel rechnet die Tage vor Neujahr mit');
select is((intern.zeit_konto('00000000-0000-0000-0000-0000000fe1b1', 2027, '2026-12-28') -> 'woche' ->> 'soll_h')::numeric,
          (select sum(soll_h) from intern.zeit_tage('00000000-0000-0000-0000-0000000fe1b1', '2026-12-28', '2027-01-03'))::numeric(10, 2),
          'Wochenkachel = Summe der Tage der Woche');

-- ---------- Nachtragen: unmögliche Zeiten abgelehnt ----------
select throws_ok($$ select public.zeit_speichern('{"start": "2026-12-21T08:00:00+01", "stopp": "2026-12-21T08:20:00+01", "pause_min": 30, "intern": "buero"}') $$,
                 'P0001', 'baustelle.zeit_pause_zu_lang', 'Pause länger als die Zeit');
select throws_ok($$ select public.zeit_speichern('{"start": "2026-12-21T00:00:00+01", "stopp": "2026-12-21T23:59:00+01", "pause_min": 0, "intern": "buero"}') $$,
                 'P0001', 'baustelle.zeit_zu_lang', 'Mehr als 14 Stunden am Stück');
select throws_ok($$ select public.zeit_speichern(jsonb_build_object('start', now() + interval '2 days', 'stopp', now() + interval '2 days 4 hours', 'intern', 'buero')) $$,
                 'P0001', 'baustelle.zeit_zukunft', 'Nicht in der Zukunft');
select throws_ok($$ select public.zeit_speichern(jsonb_build_object('start', now() - interval '2 hours', 'stopp', now() + interval '7 hours', 'intern', 'buero')) $$,
                 'P0001', 'baustelle.zeit_zukunft', 'Auch das Ende nicht in der Zukunft');
select throws_ok($$ select public.zeit_speichern('{"start": "2019-01-07T08:00:00+01", "stopp": "2019-01-07T12:00:00+01", "intern": "buero"}') $$,
                 'P0001', 'baustelle.zeit_vor_start', 'Nicht vor dem Start der Zeiterfassung');
select lives_ok($$ select public.zeit_speichern('{"start": "2026-12-21T08:00:00+01", "stopp": "2026-12-21T12:00:00+01", "intern": "buero"}') $$,
                'Normale Zeit geht');
select throws_ok($$ select public.zeit_speichern('{"start": "2026-12-21T11:00:00+01", "stopp": "2026-12-21T13:00:00+01", "intern": "buero"}') $$,
                 'P0001', 'baustelle.zeit_ueberschneidung', 'Überschneidung abgelehnt');
select lives_ok($$ select public.zeit_speichern('{"start": "2026-12-21T12:00:00+01", "stopp": "2026-12-21T17:00:00+01", "pause_min": 30, "intern": "buero"}') $$,
                'Direkt anschliessend geht');

-- Kurzer Rest (1 Min.) aus einem verspäteten Handy-Auftrag sperrt das Korrigieren der Zeit darum herum nicht.
select public.zeit_speichern('{"start": "2026-12-22T10:00:00+01", "stopp": "2026-12-22T10:01:00+01", "intern": "buero"}');
select lives_ok($$ select public.zeit_speichern('{"start": "2026-12-22T09:00:00+01", "stopp": "2026-12-22T16:00:00+01", "pause_min": 30, "intern": "buero"}') $$,
                'Kurzer Rest sperrt nicht');

-- ---------- Stempeln: neue Zeit beendet die laufende genau beim Start ----------
select public.zeit_starten(jsonb_build_object('intern', 'lager', 'start', now() - interval '3 minutes'));
select public.zeit_starten(jsonb_build_object('intern', 'buero', 'start', now() - interval '1 minute'));
select is((select count(*)::int from public.zeiten where person_id = '00000000-0000-0000-0000-0000000fe1b1'
            and stopp is null and geloescht_am is null), 1, 'Nur eine Zeit läuft');
select is((select max(stopp) from public.zeiten where person_id = '00000000-0000-0000-0000-0000000fe1b1' and intern = 'lager'),
          (select start from public.zeiten where person_id = '00000000-0000-0000-0000-0000000fe1b1' and stopp is null),
          'Die erste endet genau beim Start der zweiten');

-- ---------- Wochenblatt: Soll aus der Zeiterfassung ----------
select is((jsonb_path_query_first(public.zeiten_wochenblatt('2026-12-28'),
             '$.personen[*] ? (@.person_id == "00000000-0000-0000-0000-0000000fe1b1")') ->> 'soll_h')::numeric,
          (select sum(soll_h - gutschrift_h) from intern.zeit_tage('00000000-0000-0000-0000-0000000fe1b1', '2026-12-28', '2027-01-03'))::numeric(10, 2),
          'Wochenblatt zeigt dasselbe Soll wie die Zeiterfassung');

-- ---------- Ausgangskorb ----------
select throws_ok($$ select public.ausgang_anlegen('{"kanal": "mail", "art": "tagesuebersicht", "an": "fremd@example.ch", "betreff": "Mein Tag", "text": "x"}') $$,
                 'P0001', 'ausgang.nur_an_mich', 'Mein Tag nur an die eigene Adresse');
select throws_ok($$ select public.ausgang_anlegen('{"kanal": "mail", "art": "frei", "an": "kunde@example.ch", "cc": "x", "betreff": "B", "text": "x"}') $$,
                 'P0001', 'ausgang.adresse_ungueltig', 'Kopie an wird geprüft');
select throws_ok($$ select public.ausgang_planen(array[gen_random_uuid()], now() - interval '1 day') $$,
                 'P0001', 'ausgang.zeit_vorbei', 'Später senden nicht in der Vergangenheit');

-- ---------- Spesen: Datum und Betrag mit Grenzen ----------
select throws_ok($$ insert into public.spesen (person_id, datum, betrag_rappen, kategorie, zweck)
                    values ('00000000-0000-0000-0000-0000000fe1b1', current_date + 5, 1000, 'verpflegung', 'Test') $$,
                 'P0001', 'spesen.datum_zukunft', 'Spese nicht in der Zukunft');
select throws_ok($$ insert into public.spesen (person_id, datum, betrag_rappen, kategorie, zweck)
                    values ('00000000-0000-0000-0000-0000000fe1b1', current_date, 20000000, 'verpflegung', 'Test') $$,
                 'P0001', 'spesen.zu_hoch', 'Spese über CHF 100 000 abgelehnt');

select * from finish();
rollback;
