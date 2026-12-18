-- Zwei Mandate in einer Datenbank (Entscheid 0068): jede Person sieht nur das aktive Mandat, auch in
-- Server-Funktionen; Neues erbt das Mandat; Kunden lassen sich mit allem verschieben.
-- Ausführen: npm run db:test
begin;
select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000ab01', 'md-chris@test.local'),
  ('00000000-0000-0000-0000-00000000ab02', 'md-filipe@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-00000000ab11', 'md_chris', 'Chris Beide', '00000000-0000-0000-0000-00000000ab01', 'admin',
   '{admin}', '{dimension,halora}', 'dimension'),
  ('00000000-0000-0000-0000-00000000ab12', 'md_filipe', 'Filipe Dimension', '00000000-0000-0000-0000-00000000ab02',
   'verkauf', '{}', '{dimension}', 'dimension');

-- Ein Dimension-Kunde mit Lead, als Zeitplan angelegt (ohne Person: Dimension Solaire).
insert into public.kontakte (id, vorname, nachname, email) values
  ('00000000-0000-0000-0000-00000000ac01', 'Besa', 'Mandattest', 'besa@test.local');
insert into public.verkaufschancen (id, kontakt_id) values
  ('00000000-0000-0000-0000-00000000ac02', '00000000-0000-0000-0000-00000000ac01');
select is((select mandant from public.kontakte where id = '00000000-0000-0000-0000-00000000ac01'), 'dimension',
  'ohne Person: Dimension Solaire');
select is((select mandant from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000ac02'), 'dimension',
  'Lead erbt das Mandat des Kunden');

-- Hilfsfunktion wie jede Liste auf dem Server: SECURITY DEFINER, Eigentümer mandatslogik.
create function public.kontakte_suche_test_hilfe() returns setof uuid language sql stable security definer
  set search_path = '' as $$ select k.id from public.kontakte k where k.geloescht_am is null $$;
alter function public.kontakte_suche_test_hilfe() owner to mandatslogik;
grant execute on function public.kontakte_suche_test_hilfe() to authenticated;

-- Wechseln
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000ab02", "role": "authenticated"}', true);
select throws_ok($$ select public.mandant_wechseln('halora') $$, 'mandant_nicht_erlaubt', 'nur in erlaubte Mandate wechseln');
select is(public.meine_mandate() ->> 'aktiv', 'dimension', 'Filipe arbeitet in Dimension Solaire');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000ab01", "role": "authenticated"}', true);
select is(public.mandant_wechseln('halora'), 'halora', 'Chris wechselt zu Halora');
select is((select count(*)::int from public.kontakte), 0, 'Halora ist leer: keine Dimension-Kunden');
select is((select count(*)::int from public.firmen), 1, 'Halora hat nur die eigene Firma');
select is((select count(*)::int from public.personen where id = '00000000-0000-0000-0000-00000000ab12'), 0,
  'Dimension-Personen erscheinen nicht im Team von Halora');

-- Neuer Kunde in Halora
insert into public.kontakte (id, vorname, nachname) values ('00000000-0000-0000-0000-00000000ac11', 'Hanna', 'Halora');
select is((select mandant from public.kontakte where id = '00000000-0000-0000-0000-00000000ac11'), 'halora',
  'Neues bekommt das aktive Mandat');
select throws_ok($$ insert into public.kontakte (vorname, mandant) values ('Falsch', 'dimension') $$, '42501', null,
  'ins andere Mandat schreiben ist gesperrt');

-- Server-Funktion (SECURITY DEFINER) filtert ebenfalls
select is((select count(*)::int from public.kontakte_suche_test_hilfe()), 1, 'Definer-Funktion sieht nur Halora');

-- Zurück zu Dimension: Halora-Kunde unsichtbar
select public.mandant_wechseln('dimension');
select is((select count(*)::int from public.kontakte where id = '00000000-0000-0000-0000-00000000ac11'), 0,
  'Dimension sieht keine Halora-Kunden');

-- Verschieben mit allem
select ok((public.kunde_mandant_setzen('00000000-0000-0000-0000-00000000ac01', 'halora') ->> 'verkaufschancen')::int = 1,
  'Kunde samt Lead verschoben');
select is((select count(*)::int from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000ac02'), 0,
  'Lead ist nicht mehr bei Dimension');
reset role;
select is((select mandant from public.verkaufschancen where id = '00000000-0000-0000-0000-00000000ac02'), 'halora',
  'Lead ist jetzt bei Halora');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000ab02", "role": "authenticated"}', true);
select throws_ok($$ select public.kunde_mandant_setzen('00000000-0000-0000-0000-00000000ac11', 'dimension') $$,
  'mandat.kein_recht', 'verschieben nur Administration');
reset role;

-- Halora-Website (ohne Person, Mandat aus dem Schlüssel der Website).
create temp table t_lead on commit drop as
  select (public.lead_aus_website($j${"kennung": "web:HALORA-PGTAP-1", "quelle": "webseite", "art": "neu",
    "eingang_am": "2026-12-15", "sprache": "de", "mandant": "halora",
    "kontakt": {"vorname": "Lena", "nachname": "Haloratest", "email": "besa@test.local"},
    "objekt": {"strasse": "Aarauerstrasse 9", "plz": "5630", "ort": "Muri AG"}, "lead": {"interesse": ["pv"]}}$j$::jsonb)
    ->> 'verkaufschance_id')::uuid as id;
select is((select v.mandant || '/' || k.mandant from public.verkaufschancen v join public.kontakte k on k.id = v.kontakt_id
            where v.id = (select id from t_lead)), 'halora/halora', 'Anfrage der Halora-Website landet bei Halora');
select is((select count(*)::int from public.kontakte where email = 'besa@test.local' and mandant = 'dimension'), 0,
  'Besa (zu Halora verschoben) bekommt keinen neuen Dimension-Kunden');

-- Jede neue Server-Funktion muss der Rolle mandatslogik gehören, sonst umgeht sie das Mandat.
select is((select string_agg(p.oid::regprocedure::text, ', ')
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where p.prosecdef and n.nspname in ('public', 'intern') and p.prokind = 'f'
              and pg_get_userbyid(p.proowner) <> 'mandatslogik' and not intern.mandatslogik_ausnahme(p.oid)
              and p.proname <> 'kontakte_suche_test_hilfe'), null,
  'alle Definer-Funktionen gehören mandatslogik (sonst: select intern.mandatslogik_einrichten();)');
select ok((select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname = any (intern.mandatstabellen())
              and not exists (select 1 from pg_policies p where p.tablename = c.relname and p.policyname = 'mandat')) = 0,
  'jede Mandatstabelle hat die Mandats-Regel');

-- Fahrzeuge je Mandat (Chris 18.12.2026: Halora behält nur EV9 und Cupra).
select ok(intern.ist_mandatstabelle('fahrzeuge'), 'Fahrzeuge gehören einem Mandat');

select * from finish();
rollback;
