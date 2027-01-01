-- Kundenportal: Richtofferte als Richtpreis (nicht bestellbar), Terminanfrage, «Weitere Leistungen» und die
-- Hinweis-Mail beim Freigeben (Entscheid 0086). Ausführen: npm run db:test
begin;
select plan(27);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000097a1', 'richt-admin@test.local'),
  ('00000000-0000-0000-0000-0000000097a2', 'richt-verkauf@test.local'),
  ('00000000-0000-0000-0000-0000000097a3', 'richt-andy@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000097b1', 'richt_a', 'Anna Admin', '00000000-0000-0000-0000-0000000097a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b2', 'richt_v', 'Vera Verkauf', '00000000-0000-0000-0000-0000000097a2', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000097b3', 'richt_o', 'Otto Offerten', '00000000-0000-0000-0000-0000000097a3', 'verkauf', '{}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000097c1', 'Rita', 'Richt', 'rita@portal-richt.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000097d1', '00000000-0000-0000-0000-0000000097c1', 'Richtweg 1', '5630', 'Muri', 'halora');
insert into public.verkaufschancen (id, kontakt_id, objekt_id, stufe, mandant) values
  ('00000000-0000-0000-0000-000000009771', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1', 'zur_offerte', 'halora');
update public.verkaufschancen set zustaendig = 'richt_v' where id = '00000000-0000-0000-0000-000000009771';
insert into public.offerten (id, nummer, kontakt_id, objekt_id, verkaufschance_id, titel, status, betrag_rappen, verantwortlich_id, mandant, richtofferte, gueltig_bis) values
  ('00000000-0000-0000-0000-0000000097e1', 'T97-R1', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   '00000000-0000-0000-0000-000000009771', 'Richtofferte', 'offeriert', 2500000, '00000000-0000-0000-0000-0000000097b3', 'halora', true, current_date + 20),
  ('00000000-0000-0000-0000-0000000097e2', 'T97-O2', '00000000-0000-0000-0000-0000000097c1', '00000000-0000-0000-0000-0000000097d1',
   null, 'Solaranlage', 'offeriert', 2600000, '00000000-0000-0000-0000-0000000097b3', 'halora', false, current_date + 20);
insert into storage.objects (bucket_id, name) values ('portal', 'halora/r1.pdf'), ('portal', 'halora/r2.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"]}', '{anliegen,pro_tag}', '20')
 where schluessel = 'portal';

-- ---------- Freigeben: Richtofferte ohne Annahmefrist ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('zu', public.portal_einladen('00000000-0000-0000-0000-0000000097c1'));
insert into t values ('f1', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e1', 'halora/r1.pdf', repeat('a', 64), 1000));
insert into t values ('f2', public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000097e2', 'halora/r2.pdf', repeat('b', 64), 1000));
select ok((select wert -> 'annahme_bis' = 'null'::jsonb from t where name = 'f1'), 'Eine Richtofferte bekommt keine Annahmefrist');
select ok((select wert ->> 'annahme_bis' is not null from t where name = 'f2'), 'Eine feste Offerte behält ihre Annahmefrist');
select is((select titel from public.dokument_fassungen where id = (select (wert ->> 'id')::uuid from t where name = 'f1')),
  'Richtofferte T97-R1', 'Im Portal heisst sie «Richtofferte» mit Nummer');
reset role;
select throws_ok($$ update public.offerten set portal_wahl = '{"fassung_id": "00000000-0000-0000-0000-000000000001"}' where id = '00000000-0000-0000-0000-0000000097e1' $$,
  'P0001', 'wahl.richtofferte', 'Zu einer Richtofferte lässt sich keine Auswahl im Portal freischalten');

-- ---------- Hinweis-Mail: der Klick ist die Freigabe ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a1", "role": "authenticated"}', true);
insert into t values ('h1', public.portal_fassung_hinweis((select (wert ->> 'id')::uuid from t where name = 'f1')));
select is((select (wert ->> 'gesendet')::int from t where name = 'h1'), 1, 'Die Hinweis-Mail geht an die Kundin');
insert into t values ('h2', public.portal_fassung_hinweis((select (wert ->> 'id')::uuid from t where name = 'f1')));
select ok((select (wert ->> 'gesendet')::int = 0 and (wert ->> 'schon')::int = 1 from t where name = 'h2'),
  'Ein zweiter Klick schickt dieselbe Mail nicht nochmals');
reset role;
select ok((select a.an = 'rita@portal-richt.test' and a.art = 'portal_hinweis' and a.betreff = 'Ihr Richtpreis liegt in Mein Halora bereit'
                  and a.text like '%https://mein.halora.ch%' and a.text not like '%CHF%' and a.text like '%Anna Admin%'
                  and a.status in ('freigegeben', 'gesendet')
             from public.ausgangskorb a where a.schluessel like 'portal_hinweis:%' and a.kontakt_id = '00000000-0000-0000-0000-0000000097c1'),
  'Sie ist freigegeben, nennt den Richtpreis und den Link, aber keinen Betrag');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000097a2", "role": "authenticated"}', true);
select lives_ok($$ select public.portal_fassung_hinweis((select (wert ->> 'id')::uuid from t where name = 'f2')) $$,
  'Auch der Verkauf darf den Hinweis zu einer Offerte senden');
select throws_ok($$ select public.portal_fassung_hinweis('00000000-0000-0000-0000-000000000009') $$,
  'P0002', 'fassung.unbekannt', 'Ohne freigegebene Fassung gibt es keinen Hinweis');

-- ---------- Im Portal: Richtpreis, nicht bestellbar ----------
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
insert into t values ('code', public.portal_code_anfordern('halora', 'rita@portal-richt.test'));
insert into t values ('an', public.portal_anmelden('halora', 'rita@portal-richt.test', (select wert ->> 'code' from t where name = 'code')));
insert into t values ('s1', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
select ok((select d @> '{"richtpreis": true, "titel": "Richtofferte T97-R1"}' and d -> 'annahme_bis' = 'null'::jsonb
                  and d -> 'termin_anfrage' = 'null'::jsonb
             from t, jsonb_array_elements(wert -> 'dokumente') d
            where name = 's1' and d ->> 'id' = (select wert ->> 'id' from t where name = 'f1')),
  'Das Portal bekommt die Richtofferte als Richtpreis ohne Frist');
select ok((select not d ? 'richtpreis' or d -> 'richtpreis' = 'null'::jsonb
             from t, jsonb_array_elements(wert -> 'dokumente') d
            where name = 's1' and d ->> 'id' = (select wert ->> 'id' from t where name = 'f2')),
  'Die feste Offerte ist kein Richtpreis');
select is((select jsonb_array_length(wert -> 'wahl') from t where name = 's1'), 0, 'Zu bestellen gibt es bei der Richtofferte nichts');
select ok((select jsonb_array_length(wert -> 'leistungen') >= 3 and wert -> 'leistungen' -> 0 ? 'name' from t where name = 's1'),
  'Das Portal bekommt die Liste «Weitere Leistungen» in der Sprache der Person');

-- ---------- Termin anfragen ----------
select throws_ok($$ select public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009701', 'termin', null, (select (wert ->> 'id')::uuid from t where name = 'f2')) $$,
  'P0002', 'portal.dokument_unbekannt', 'Ein Termin lässt sich nur zu einer Richtofferte anfragen');
insert into t values ('t1', public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009701', 'termin', 'Dienstag oder Donnerstag ab 17 Uhr', (select (wert ->> 'id')::uuid from t where name = 'f1')));
select ok((select (wert ->> 'ok')::boolean and wert ->> 'rueckmeldung_bis' is not null from t where name = 't1'),
  'Die Terminanfrage ist angenommen, mit dem Tag, bis wann wir uns melden');
reset role;
select ok((select a.zweck = 'termin' and a.text like 'Terminanfrage zur Richtofferte T97-R1: Ich wünsche einen Termin bei mir vor Ort. Mir passt: Dienstag oder Donnerstag ab 17 Uhr'
             from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-000000009701'),
  'Sie steht als Nachricht mit Zweck «termin» da, mit dem Wunsch der Kundin');
select ok((select g.person_id = '00000000-0000-0000-0000-0000000097b2' and g.bezug_tabelle = 'verkaufschancen'
                  and g.bezug_id = '00000000-0000-0000-0000-000000009771' and g.wichtig
                  and g.titel = 'Terminanfrage zur Richtofferte T97-R1 (Kundenportal): Rita Richt'
             from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-000000009701'),
  'Genau eine Aufgabe bei der Person, die die Anfrage führt, an der Anfrage selbst');
select is((select count(*)::int from public.benachrichtigungen b where b.person_id = '00000000-0000-0000-0000-0000000097b2'
            and b.titel_de like 'Terminanfrage zur Richtofferte T97-R1%'), 1, 'Diese Person bekommt die Glocke');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select (r ->> 'doppelt')::boolean from public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009702', 'termin', null, (select (wert ->> 'id')::uuid from t where name = 'f1')) r),
  'Eine zweite Terminanfrage zur selben Richtofferte legt nichts Neues an');
reset role;
select is((select count(*)::int from public.portal_anliegen a where a.kontakt_id = '00000000-0000-0000-0000-0000000097c1' and a.zweck = 'termin'), 1,
  'Es bleibt bei einer Anfrage');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select d -> 'termin_anfrage' @> '{"offen": true}'
             from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'dokumente') d
            where d ->> 'id' = (select wert ->> 'id' from t where name = 'f1')),
  'Das Portal zeigt bei der Richtofferte, dass der Termin angefragt ist');

-- ---------- Weitere Leistungen ----------
select throws_ok($$ select public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009703', 'leistung', null, null, null, array['gibtsnicht']) $$,
  'P0001', 'portal.anfrage_leistung', 'Eine unbekannte Leistung wird abgelehnt');
select throws_ok($$ select public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009703', 'leistung', null, null, null, array[]::text[]) $$,
  'P0001', 'portal.anfrage_leistung', 'Ohne Leistung gibt es keine Anfrage');
insert into t values ('l1', public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
  '00000000-0000-0000-0000-000000009703', 'leistung', 'Gern im Frühling', null, null, array['wartung', 'batterie']));
reset role;
select ok((select a.zweck = 'leistung' and a.angaben -> 'leistungen' = '["wartung", "batterie"]'::jsonb
                  and a.text = 'Anfrage für eine weitere Leistung: Batteriespeicher, Wartungsvertrag. Bemerkung: Gern im Frühling'
             from public.portal_anliegen a where a.id = '00000000-0000-0000-0000-000000009703'),
  'Die Anfrage nennt die Leistungen in der Reihenfolge der Liste und die Bemerkung');
select ok((select g.titel = 'Anfrage weitere Leistung (Kundenportal): Batteriespeicher, Wartungsvertrag · Rita Richt'
                  and g.person_id = '00000000-0000-0000-0000-0000000097b3' and g.wichtig
             from public.aufgaben g join public.portal_anliegen a on a.aufgabe_id = g.id
            where a.id = '00000000-0000-0000-0000-000000009703'),
  'Eine Aufgabe bei der zuständigen Person (hier: wer die Offerte betreut)');
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select ok((select a @> '{"zweck": "leistung", "stand": "offen"}'
             from jsonb_array_elements(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'anliegen') a
            where a ->> 'id' = '00000000-0000-0000-0000-000000009703'),
  'Die Kundin sieht ihre Anfrage unter ihren Meldungen');
select ok((select (r ->> 'doppelt')::boolean from public.portal_anfrage_erfassen((select wert ->> 'token' from t where name = 'an'),
    '00000000-0000-0000-0000-000000009703', 'leistung', null, null, null, array['wartung']) r),
  'Dieselbe Kennung nochmals legt nichts doppelt an');

select * from finish();
rollback;
