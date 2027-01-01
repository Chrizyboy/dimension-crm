-- Kundenportal Stufe 0 (Entscheid 0074): Einladung über den Ausgangskorb, Anmeldung mit Code, Sitzung, Sperre,
-- Rollen je Gebäude, feste Ereignisse, unveränderliche Fassungen, Mandate.
-- Ausführen: npm run db:test
begin;
select plan(40);

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000099a1', 'portal-halora@test.local'),
  ('00000000-0000-0000-0000-0000000099a2', 'portal-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000099b1', 'portal_h', 'Petra Portal', '00000000-0000-0000-0000-0000000099a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000099b2', 'portal_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000099a2', 'admin', '{admin}', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, anrede, email, telefon, mandant, betreuer_id) values
  ('00000000-0000-0000-0000-0000000099c1', 'Peter', 'Meier', 'Herr', 'Peter.Meier@portal-beispiel.test', '+41 79 000 99 01', 'halora', '00000000-0000-0000-0000-0000000099b1'),
  ('00000000-0000-0000-0000-0000000099c2', 'Anna', 'Meier', 'Frau', 'peter.meier@portal-beispiel.test', null, 'halora', null),
  ('00000000-0000-0000-0000-0000000099c3', 'Denis', 'Dimension', 'Herr', 'denis@portal-beispiel.test', null, 'dimension', null),
  ('00000000-0000-0000-0000-0000000099c4', 'Otto', 'Ohnemail', 'Herr', null, null, 'halora', null);
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000099d1', '00000000-0000-0000-0000-0000000099c1', 'Sonnenweg 8', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000099d2', '00000000-0000-0000-0000-0000000099c1', 'Ferienweg 2', '6390', 'Engelberg', 'halora');

-- Der Test beginnt immer mit ausgeschaltetem Portal, auch wenn es in der Datenbank schon an ist.
update public.einstellungen set wert = wert || '{"aktiv": false}' where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';

-- ---------- Aus Halora Work ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000099a1", "role": "authenticated"}', true);

select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c1') $$, 'P0001', 'portal.aus',
  'Solange das Portal ausgeschaltet ist, geht keine Einladung');

reset role;
update public.einstellungen set wert = wert || '{"aktiv": true, "codes_pro_stunde": 4}' where schluessel = 'portal';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000099a1", "role": "authenticated"}', true);

insert into t values ('ein', public.portal_einladen('00000000-0000-0000-0000-0000000099c1'));
select ok((select z.status = 'eingeladen' and z.email = 'peter.meier@portal-beispiel.test' and z.mandant = 'halora'
             and z.eingeladen_von = '00000000-0000-0000-0000-0000000099b1'
             from public.portal_zugaenge z where z.id = (select (wert ->> 'zugang_id')::uuid from t where name = 'ein')),
  'Einladung legt den Zugang im Mandat Halora an, Adresse klein geschrieben');
select is((select count(*)::int from public.portal_rollen r
            where r.zugang_id = (select (wert ->> 'zugang_id')::uuid from t where name = 'ein') and r.rolle = 'eigentuemer'), 2,
  'ohne Gebäude gilt die Rolle für beide Gebäude der Person');
select ok((select a.status = 'wartet' and a.art = 'portal_einladung' and a.kanal = 'mail' and a.an = 'peter.meier@portal-beispiel.test'
             and a.text like '%https://mein.halora.ch%' and a.text like '%Halora Energie%' and a.text like '%Petra Portal%'
             and a.text like '%Guten Tag Peter Meier%' and a.text not like '%Dimension%' and a.text not like '%{%'
             from public.ausgangskorb a where a.id = (select (wert ->> 'ausgang_id')::uuid from t where name = 'ein')),
  'die Einladung wartet im Ausgangskorb auf die Freigabe, Absender Halora, ohne offene Platzhalter');
select ok((select s -> 'an' = 'true'::jsonb and s -> 'zugang' ->> 'status' = 'eingeladen' and s -> 'zugang' ->> 'einladung' = 'wartet'
             from public.portal_stand('00000000-0000-0000-0000-0000000099c1') s),
  'die Kundenakte sieht: Portal an, Zugang eingeladen, Einladung wartet auf Freigabe');
select ok((select s -> 'zugang' = 'null'::jsonb from public.portal_stand('00000000-0000-0000-0000-0000000099c4') s),
  'ohne Zugang meldet der Stand keinen');
select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c2') $$, 'P0001', 'portal.mail_vergeben',
  'eine zweite Person mit derselben Mail-Adresse bekommt keinen eigenen Zugang');
select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c4') $$, 'P0001', 'ausgang.empfaenger_fehlt',
  'ohne Mail-Adresse keine Einladung');
select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c1', null, 'chef') $$, 'P0001', 'portal.rolle_unbekannt',
  'nur Rollen aus der Auswahlliste');
select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c3') $$, 'P0002', 'portal.kontakt_unbekannt',
  'ein Kontakt des anderen Mandats ist von Halora aus nicht einladbar');
select is((select count(*)::int from public.portal_protokoll((select (wert ->> 'zugang_id')::uuid from t where name = 'ein')) where was = 'eingeladen'), 1,
  'die Einladung steht im Protokoll');

-- Dimension: Portal ist dort nicht eingeschaltet, und der Halora-Zugang ist nicht sichtbar.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000099a2", "role": "authenticated"}', true);
select is((select count(*)::int from public.portal_zugaenge), 0, 'im Mandat Dimension ist der Halora-Zugang nicht zu sehen');
select throws_ok($$ select public.portal_einladen('00000000-0000-0000-0000-0000000099c3') $$, 'P0001', 'portal.aus',
  'im Mandat Dimension bleibt das Portal aus');
select throws_ok($$ select public.portal_code_anfordern('halora', 'peter.meier@portal-beispiel.test') $$, '42501', null,
  'angemeldete Personen dürfen die Server-Funktionen nicht rufen');

-- ---------- Anmeldung (Edge Function, service_role) ----------
reset role;
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);

select is(public.portal_code_anfordern('halora', 'niemand@portal-beispiel.test'), '{"senden": false}'::jsonb,
  'unbekannte Adresse: kein Code, gleiche Antwort wie bei einer Sperre');
select is(public.portal_code_anfordern('dimension', 'peter.meier@portal-beispiel.test'), '{"senden": false}'::jsonb,
  'im falschen Mandat gibt es den Zugang nicht');
insert into t values ('code1', public.portal_code_anfordern('halora', ' Peter.Meier@Portal-Beispiel.test '));
select ok((select wert ->> 'senden' = 'true' and wert ->> 'code' ~ '^\d{6}$' and wert ->> 'an' = 'peter.meier@portal-beispiel.test'
             and wert ->> 'name' = 'Peter Meier' and wert ->> 'absender' = 'Halora Energie AG' from t where name = 'code1'),
  'bekannte Adresse (Gross- und Kleinschreibung egal): sechsstelliger Code für den Versand');
reset role;
select ok((select octet_length(c.code_hash) = 32 and encode(c.code_hash, 'hex') not like '%' || (select wert ->> 'code' from t where name = 'code1') || '%'
             and c.gueltig_bis between now() + interval '9 minutes' and now() + interval '11 minutes'
             from intern.portal_codes c order by c.erstellt_am desc, c.id limit 1),
  'gespeichert ist nur die Prüfsumme, gültig zehn Minuten');
set local role service_role;

select is(public.portal_anmelden('halora', 'peter.meier@portal-beispiel.test', '000000') -> 'ok', 'false'::jsonb,
  'falscher Code meldet nicht an');
reset role;
select is((select versuche from intern.portal_codes where verbraucht_am is null), 1, 'und zählt als Versuch');
set local role service_role;
insert into t values ('an', public.portal_anmelden('halora', 'PETER.MEIER@portal-beispiel.test',
  (select substr(wert ->> 'code', 1, 3) || ' ' || substr(wert ->> 'code', 4) from t where name = 'code1')));
select ok((select wert ->> 'ok' = 'true' and length(wert ->> 'token') >= 40 from t where name = 'an'),
  'richtiger Code (auch mit Leerschlag getippt) eröffnet die Sitzung');
select is(public.portal_anmelden('halora', 'peter.meier@portal-beispiel.test', (select wert ->> 'code' from t where name = 'code1')) -> 'ok',
  'false'::jsonb, 'derselbe Code gilt kein zweites Mal');
reset role;
select ok((select z.status = 'aktiv' and z.erste_anmeldung_am is not null from public.portal_zugaenge z
            where z.kontakt_id = '00000000-0000-0000-0000-0000000099c1'), 'der Zugang ist nach der ersten Anmeldung aktiv');
select ok((select not exists (select 1 from intern.portal_sitzungen s where encode(s.token_hash, 'escape') like '%' || (select wert ->> 'token' from t where name = 'an') || '%')),
  'auch der Sitzungswert steht nicht im Klartext in der Datenbank');

-- Ereignisse: nur feste Arten, jede Folge einmal.
select lives_ok($$ select intern.portal_ereignis('offerte_bereit', '00000000-0000-0000-0000-0000000099c1', 'test:offerte:1', '00000000-0000-0000-0000-0000000099d1') $$,
  'bekanntes Ereignis wird vermerkt');
select lives_ok($$ select intern.portal_ereignis('offerte_bereit', '00000000-0000-0000-0000-0000000099c1', 'test:offerte:1', '00000000-0000-0000-0000-0000000099d1') $$,
  'derselbe Schlüssel ein zweites Mal ist kein Fehler');
select throws_ok($$ select intern.portal_ereignis('freier_text', '00000000-0000-0000-0000-0000000099c1', 'test:frei:1') $$, 'P0001', 'portal.ereignis_unbekannt',
  'unbekannte Arten gibt es nicht');

set local role service_role;
insert into t values ('sicht', public.portal_sicht((select wert ->> 'token' from t where name = 'an')));
select ok((select wert -> 'person' ->> 'nachname' = 'Meier' and wert ->> 'absender' = 'Halora Energie AG'
             and wert -> 'ansprechperson' ->> 'name' = 'Petra Portal'
             and jsonb_array_length(wert -> 'gebaeude') = 2 and wert -> 'gebaeude' -> 0 ->> 'strasse' = 'Sonnenweg 8'
             and (wert -> 'gebaeude' -> 0 ->> 'unterschreiben')::boolean from t where name = 'sicht'),
  'die Sicht nennt Person, Ansprechperson und beide Gebäude mit dem Recht zu unterschreiben');
select ok((select jsonb_array_length(wert -> 'erledigt') = 1 and wert -> 'erledigt' -> 0 ->> 'text' = 'Wir haben Ihre Offerte erstellt.'
             from t where name = 'sicht'), 'und genau ein Ereignis mit dem freigegebenen Satz');
select ok((select wert::text !~* '(marge|einkauf|notiz|betreuer_id|abmelde)' from t where name = 'sicht'),
  'nichts Internes in der Sicht');
select throws_ok($$ select public.portal_sicht('falsch') $$, '28000', 'portal.sitzung', 'ohne gültige Sitzung keine Sicht');

-- Eigentümerwechsel: die Rolle am zweiten Gebäude endet.
reset role;
update public.portal_rollen set gueltig_bis = current_date - 1 where objekt_id = '00000000-0000-0000-0000-0000000099d2';
set local role service_role;
select is(jsonb_array_length(public.portal_sicht((select wert ->> 'token' from t where name = 'an')) -> 'gebaeude'), 1,
  'eine abgelaufene Rolle zeigt das Gebäude nicht mehr');

-- Bremse: höchstens vier Codes pro Stunde (im Test so eingestellt), der fünfte geht nicht mehr hinaus.
select is((select count(*)::int from generate_series(1, 3) g where public.portal_code_anfordern('halora', 'peter.meier@portal-beispiel.test') ->> 'senden' = 'true'), 3,
  'drei weitere Codes gehen hinaus');
select is(public.portal_code_anfordern('halora', 'peter.meier@portal-beispiel.test'), '{"senden": false}'::jsonb,
  'danach bremst das Portal');

-- ---------- Vorschau und Sperre aus Halora Work ----------
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000099a1", "role": "authenticated"}', true);
select is(public.portal_vorschau((select (wert ->> 'zugang_id')::uuid from t where name = 'ein')) -> 'person' ->> 'vorname', 'Peter',
  'die Vorschau in Halora Work zeigt dieselbe Sicht');
select throws_ok($$ select public.portal_sperren((select (wert ->> 'zugang_id')::uuid from t where name = 'ein'), ' ') $$, 'P0001', 'portal.grund_fehlt',
  'Sperren braucht einen Grund');
select lives_ok($$ select public.portal_sperren((select (wert ->> 'zugang_id')::uuid from t where name = 'ein'), 'Haus verkauft') $$, 'Sperren mit Grund');
reset role;
set local role service_role;
select throws_ok($$ select public.portal_sicht((select wert ->> 'token' from t where name = 'an')) $$, '28000', 'portal.sitzung',
  'nach der Sperre ist die Sitzung sofort beendet');

-- ---------- Fassungen ----------
reset role;
insert into public.dokument_fassungen (id, art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, freigegeben_am, freigegeben_von, mandant) values
  ('00000000-0000-0000-0000-0000000099e1', 'werkvertrag', 'kontakte', '00000000-0000-0000-0000-0000000099c1', 1, 'Werkvertrag H-TEST',
   'portal/test/werkvertrag-1.pdf', repeat('ab', 32), now(), '00000000-0000-0000-0000-0000000099b1', 'halora');
select throws_ok($$ update public.dokument_fassungen set titel = 'geändert' where id = '00000000-0000-0000-0000-0000000099e1' $$, 'P0001', 'fassung.fest',
  'eine freigegebene Fassung lässt sich nicht mehr ändern');
select lives_ok($$ update public.dokument_fassungen set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Preis geändert' where id = '00000000-0000-0000-0000-0000000099e1' $$,
  'aber mit Grund zurückziehen');

select * from finish();
rollback;
