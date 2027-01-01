-- Werkverträge im Mandat Halora: freigeben und für die Firma unterschreiben nur die Zeichnenden (Chris, 1.1.2027:
-- «Immer mit Freigabe», «werkverträge unterschreiben nur andy und ich», «wir haben einzelunterschrift»).
-- Alle anderen fragen die Freigabe an. Ausführen: npm run db:test
begin;
select plan(33);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000091a1', 'wf-admin@test.local'),
  ('00000000-0000-0000-0000-0000000091a2', 'wf-zeichner@test.local'),
  ('00000000-0000-0000-0000-0000000091a3', 'wf-berater@test.local'),
  ('00000000-0000-0000-0000-0000000091a4', 'wf-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000091b1', 'wf_a', 'Anna Admin', '00000000-0000-0000-0000-0000000091a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000091b2', 'wf_z', 'Zeno Zeichner', '00000000-0000-0000-0000-0000000091a2', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000091b3', 'wf_b', 'Beat Berater', '00000000-0000-0000-0000-0000000091a3', 'verkauf', '{}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000091b4', 'wf_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000091a4', 'verkauf', '{}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, telefon, mandant) values
  ('00000000-0000-0000-0000-0000000091c1', 'Petra', 'Probe', 'petra@freigabe.test', '+41 79 555 01 91', 'halora'),
  ('00000000-0000-0000-0000-0000000091c2', 'Denis', 'Dimension', 'denis@freigabe.test', null, 'dimension');
insert into public.werkvertraege (id, nummer, kontakt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000091f1', 'T91-W1', '00000000-0000-0000-0000-0000000091c1', 'halora', 'erstellt'),
  ('00000000-0000-0000-0000-0000000091f2', 'T91-W2', '00000000-0000-0000-0000-0000000091c1', 'halora', 'erstellt'),
  ('00000000-0000-0000-0000-0000000091f3', 'T91-W3', '00000000-0000-0000-0000-0000000091c2', 'dimension', 'erstellt');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/wf1.pdf');
update public.einstellungen
   set wert = jsonb_set(wert || '{"aktiv": true, "mandate": ["halora"], "vertrag_freigabe": ["wf_b"]}', '{unterschrift,aktiv}', 'false')
 where schluessel = 'portal';
update public.einstellungen e
   set wert = e.wert || jsonb_build_object('mandate', coalesce(e.wert -> 'mandate', '{}'::jsonb) || jsonb_build_object(
         'halora', coalesce(e.wert -> 'mandate' -> 'halora', '{}'::jsonb) || '{"zeichner": ["wf_z"]}'::jsonb))
 where e.schluessel = 'werkvertrag';

-- ---------- Wer nicht zeichnet, kann nichts freigeben oder senden ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a3", "role": "authenticated"}', true);
select ok((select public.werkvertrag_freigabe('00000000-0000-0000-0000-0000000091f1')
             @> '{"regel": true, "darf": false, "freigeber": ["Zeno Zeichner"], "stand": null}'::jsonb),
  'Der Berater sieht: Es gilt die Regel, er darf nicht, freigeben kann Zeno');
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000091f1', 'versendet') $$,
  '42501', 'werkvertrag.nur_zeichner', '«Als versendet markieren» geht für den Berater nicht');
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000091f1', 'unterschrieben',
    jsonb_build_object('datum', current_date)) $$,
  '42501', 'werkvertrag.freigabe_fehlt', 'Ein nie freigegebener Vertrag lässt sich nicht als unterschrieben eintragen');
select throws_ok($$ select public.ausgang_anlegen('{"kanal": "mail", "art": "werkvertrag", "an": "petra@freigabe.test",
    "betreff": "Ihr Werkvertrag", "text": "Guten Tag", "bezug_tabelle": "werkvertraege",
    "bezug_id": "00000000-0000-0000-0000-0000000091f1", "freigeben": true}') $$,
  '42501', 'werkvertrag.nur_zeichner', 'Die Mail mit dem Werkvertrag kann der Berater nicht gleich senden');
insert into t select 'mail', to_jsonb(public.ausgang_anlegen('{"kanal": "mail", "art": "werkvertrag", "an": "petra@freigabe.test",
    "betreff": "Ihr Werkvertrag", "text": "Guten Tag", "bezug_tabelle": "werkvertraege",
    "bezug_id": "00000000-0000-0000-0000-0000000091f1"}'));
select throws_ok($$ select public.ausgang_freigeben(array[(select (wert #>> '{}')::uuid from t where name = 'mail')]) $$,
  '42501', 'werkvertrag.nur_zeichner', 'und eine vorbereitete auch nicht freigeben');
select is((select darf_freigeben from public.ausgang_ansicht where id = (select (wert #>> '{}')::uuid from t where name = 'mail')),
  false, 'Im Ausgangskorb steht sie für ihn ohne «Freigeben»');
-- Steht er in der alten Liste «vertrag_freigabe», hilft das in einem Mandat mit Regel nicht.
select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000091f1',
    'halora/wf1.pdf', repeat('a', 64), 1000) $$,
  '42501', 'fassung.nicht_berechtigt', 'Fürs Kundenportal freigeben kann der Berater auch nicht');

-- Auch die Administration nicht: Es zählt nur, wer zeichnet.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a1", "role": "authenticated"}', true);
select throws_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000091f1', 'versendet') $$,
  '42501', 'werkvertrag.nur_zeichner', 'Die Administration kann nicht «versendet» setzen');
select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000091f1',
    'halora/wf1.pdf', repeat('a', 64), 1000) $$,
  '42501', 'fassung.nicht_berechtigt', 'und nicht fürs Portal freigeben');
select throws_ok($$ select public.ausgang_freigeben(array[(select (wert #>> '{}')::uuid from t where name = 'mail')]) $$,
  '42501', 'werkvertrag.nur_zeichner', 'und die Mail nicht freigeben');

-- ---------- Freigabe anfragen ----------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a3", "role": "authenticated"}', true);
select is(public.werkvertrag_freigabe_anfragen('00000000-0000-0000-0000-0000000091f1', 'Kunde wartet, bitte heute'),
  '{"ok": true, "schon": false}'::jsonb, 'Der Berater fragt die Freigabe an');
select is(public.werkvertrag_freigabe_anfragen('00000000-0000-0000-0000-0000000091f1'),
  '{"ok": true, "schon": true}'::jsonb, 'Ein zweiter Klick fragt nicht nochmals');
select ok((select public.werkvertrag_freigabe('00000000-0000-0000-0000-0000000091f1')
             @> '{"stand": "angefragt", "von_mir": true, "angefragt_von": "Beat Berater", "notiz": "Kunde wartet, bitte heute"}'::jsonb),
  'Am Vertrag steht, wer gefragt hat und was er dazu schreibt');
reset role;
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000091b2'
            and ziel = '/workcontracts?vertrag=00000000-0000-0000-0000-0000000091f1'), 1,
  'Zeno bekommt genau eine Glocke mit dem Weg zum Vertrag');
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000091b1'
            and ziel = '/workcontracts?vertrag=00000000-0000-0000-0000-0000000091f1'), 0,
  'die Administration nicht: Sie zeichnet nicht');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a2", "role": "authenticated"}', true);
select throws_ok($$ select public.werkvertrag_freigabe_anfragen('00000000-0000-0000-0000-0000000091f1') $$,
  'P0001', 'werkvertrag.freigabe_unnoetig', 'Wer selbst zeichnet, fragt nicht an');

-- ---------- Zurückgeben mit Grund ----------
select throws_ok($$ select public.werkvertrag_freigabe_zurueck('00000000-0000-0000-0000-0000000091f1', '  ') $$,
  'P0001', 'stand.grund_fehlt', 'Zurückgeben geht nur mit Grund');
select is(public.werkvertrag_freigabe_zurueck('00000000-0000-0000-0000-0000000091f1', 'Zahlungsbedingung stimmt nicht'),
  '{"ok": true}'::jsonb, 'Zeno gibt den Vertrag mit Grund zurück');
select throws_ok($$ select public.werkvertrag_freigabe_zurueck('00000000-0000-0000-0000-0000000091f1', 'nochmals') $$,
  'P0001', 'werkvertrag.freigabe_keine', 'Ohne laufende Anfrage gibt es nichts zurückzugeben');
reset role;
select is((select text_de from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000091b3'
            and ziel = '/workcontracts?vertrag=00000000-0000-0000-0000-0000000091f1' and art = 'warnung'),
  'Zeno Zeichner: Zahlungsbedingung stimmt nicht', 'Der Berater erfährt den Grund über die Glocke');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a3", "role": "authenticated"}', true);
select ok((select public.werkvertrag_freigabe('00000000-0000-0000-0000-0000000091f1')
             @> '{"stand": "zurueck", "grund": "Zahlungsbedingung stimmt nicht", "von": "Zeno Zeichner"}'::jsonb),
  'Am Vertrag steht «zurück» mit Grund und Person');
select is(public.werkvertrag_freigabe_anfragen('00000000-0000-0000-0000-0000000091f1') ->> 'schon', 'false',
  'Nach der Korrektur fragt der Berater neu an');

-- ---------- Die zeichnende Person sendet: das ist die Freigabe ----------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a2", "role": "authenticated"}', true);
select is(public.ausgang_freigeben(array[(select (wert #>> '{}')::uuid from t where name = 'mail')]), 1,
  'Zeno gibt die Mail mit dem Werkvertrag frei');
select ok((select public.werkvertrag_freigabe('00000000-0000-0000-0000-0000000091f1')
             @> '{"stand": "freigegeben", "weg": "mail", "von": "Zeno Zeichner", "darf": true, "grund": null}'::jsonb),
  'Am Vertrag steht: freigegeben von Zeno, per E-Mail');
reset role;
select is((select count(*)::int from public.benachrichtigungen where person_id = '00000000-0000-0000-0000-0000000091b3'
            and ziel = '/workcontracts?vertrag=00000000-0000-0000-0000-0000000091f1' and art = 'ok'), 1,
  'Der Berater bekommt die Glocke «ist freigegeben»');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a3", "role": "authenticated"}', true);
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000091f1', 'unterschrieben',
    jsonb_build_object('datum', current_date)) $$,
  'Den freigegebenen Vertrag kann der Berater als unterschrieben eintragen');

-- ---------- Fürs Portal: freigeben nur die Zeichnenden, unterschreiben für uns nur sie ----------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a2", "role": "authenticated"}', true);
select public.portal_einladen('00000000-0000-0000-0000-0000000091c1');
select throws_ok($$ select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000091f2',
    'halora/wf1.pdf', repeat('a', 64), 1000, null, null, '00000000-0000-0000-0000-0000000091b1') $$,
  'P0001', 'wahl.unterzeichner_fehlt', 'Als Unterzeichnerin für Halora lässt sich die Administration nicht wählen');
select ok((select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000091f2',
    'halora/wf1.pdf', repeat('a', 64), 1000) ->> 'id' is not null),
  'Zeno gibt den zweiten Vertrag fürs Kundenportal frei');
select ok((select public.werkvertrag_freigabe('00000000-0000-0000-0000-0000000091f2')
             @> '{"stand": "freigegeben", "weg": "portal"}'::jsonb), 'Am Vertrag steht: freigegeben fürs Portal');
reset role;
-- Eine neue Fassung nach der Freigabe: Freigegeben war die alte, der Stand ist wieder leer.
update public.werkvertraege set version = version where id = '00000000-0000-0000-0000-0000000091f2';
select ok((select freigabe ->> 'stand' = 'freigegeben' from public.werkvertraege where id = '00000000-0000-0000-0000-0000000091f2'),
  'Ohne neue Fassung bleibt die Freigabe stehen');
update public.werkvertraege set version = version + 1 where id = '00000000-0000-0000-0000-0000000091f2';
select ok((select freigabe is null from public.werkvertraege where id = '00000000-0000-0000-0000-0000000091f2'),
  'Mit einer neuen Fassung gilt die Freigabe nicht mehr');
select throws_ok($$ insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256,
    mandant, unterzeichner_id) values ('werkvertrag', 'werkvertraege', '00000000-0000-0000-0000-0000000091f2', 9, 'Werkvertrag',
    'halora/wf9.pdf', repeat('b', 64), 'halora', '00000000-0000-0000-0000-0000000091b3') $$,
  '42501', 'werkvertrag.nur_zeichner', 'Die Datenbank nimmt niemand anderen als Unterzeichner an, auf keinem Weg');

-- ---------- Mandat ohne Regel (Dimension Solaire) arbeitet wie bisher ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000091a4", "role": "authenticated"}', true);
select lives_ok($$ select public.werkvertrag_status('00000000-0000-0000-0000-0000000091f3', 'versendet') $$,
  'Ohne Regel setzt der Verkauf wie bisher «versendet»');

select * from finish();
rollback;
