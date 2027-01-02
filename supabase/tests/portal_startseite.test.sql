-- Kundenportal Stufe 1 Teil 4 (Entscheid 0074): Startseite des Kunden aus dem CRM gerechnet.
-- Ausführen: npm run db:test
begin;
select plan(18);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000095a1', 'start-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000095b1', 'sta_a', 'Stefan Start', '00000000-0000-0000-0000-0000000095a1', 'admin', '{admin}', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000095b2', 'sta_v', 'Vreni Verkauf', null, 'verkauf', '{}', '{halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000095b3', 'sta_p', 'Paul Projekt', null, 'projektleitung', '{}', '{halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, betreuer_id, mandant) values
  ('00000000-0000-0000-0000-0000000095c1', 'Sina', 'Start', 'sina@portal-start.test', '00000000-0000-0000-0000-0000000095b2', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000095d1', '00000000-0000-0000-0000-0000000095c1', 'Startweg 1', '5630', 'Muri', 'halora'),
  ('00000000-0000-0000-0000-0000000095d2', '00000000-0000-0000-0000-0000000095c1', 'Ferienweg 2', '6390', 'Engelberg', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009591', '00000000-0000-0000-0000-0000000095c1', 'sina@portal-start.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009591', '00000000-0000-0000-0000-0000000095d1', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';
-- Diese Datei prüft den Ablauf ohne die Regel «nur die Zeichnenden» (die prüft werkvertrag_freigabe.test.sql).
update public.einstellungen set wert = wert #- '{mandate,halora,zeichner}' where schluessel = 'werkvertrag';
update public.einstellungen set wert = wert || '{"ziel_arbeitstage": 5}' where schluessel = 'offerten';

/** Das eine Vorhaben am Startweg, wie es der Kunde sieht. */
create function pg_temp.v() returns jsonb language sql as $$
  select intern.portal_vorgaenge_fuer('00000000-0000-0000-0000-000000009591') -> 0
$$;

-- ---------- Beratung ----------
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant, interesse) values
  ('00000000-0000-0000-0000-0000000095f1', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095d1', 'halora', '{pv,waermepumpe}');
select ok((select v @> '{"station": 0, "phase": "anfrage", "titel": "Photovoltaik, Wärmepumpe", "rueckmeldung": null}'
             and v ->> 'satz' like 'Vielen Dank für Ihre Anfrage%' and v -> 'zustaendig' ->> 'name' = 'Vreni Verkauf'
             from pg_temp.v() v),
  'Neue Anfrage: Station Beratung, Titel aus dem Interesse, zuständig ist die Betreuung des Kunden');
update public.verkaufschancen set termin_am = now() + interval '3 days' where id = '00000000-0000-0000-0000-0000000095f1';
select ok((select v @> '{"station": 0, "phase": "termin_vereinbart"}' and v -> 'rueckmeldung' ->> 'art' = 'treffen'
             and (v -> 'rueckmeldung' ->> 'am')::timestamptz > now() from pg_temp.v() v),
  'Termin vereinbart: «Wir sehen uns» mit dem Termin');

-- ---------- Offerte ----------
update public.verkaufschancen set termin_am = now() - interval '1 day', stufe = 'zur_offerte', zur_offerte_am = current_date
 where id = '00000000-0000-0000-0000-0000000095f1';
select ok((select v @> '{"station": 1, "phase": "offerte_in_arbeit"}'
             and v -> 'rueckmeldung' @> '{"art": "melden", "spaetestens": true, "ueberfaellig": false}'
             and (v -> 'rueckmeldung' ->> 'am')::date = intern.arbeitstage_plus(current_date, 5) from pg_temp.v() v),
  'Offerte in Arbeit: wir melden uns spätestens nach fünf Arbeitstagen');
update public.verkaufschancen set zur_offerte_am = current_date - 20 where id = '00000000-0000-0000-0000-0000000095f1';
select ok((select (v -> 'rueckmeldung' ->> 'ueberfaellig')::boolean from pg_temp.v() v),
  'Ist der Tag vorbei, sagt die Sicht ehrlich, dass die Rückmeldung überfällig ist');
update public.einstellungen set wert = jsonb_set(wert, '{rueckmeldung,offerte}', 'false') where schluessel = 'portal';
select ok((select v -> 'rueckmeldung' = 'null'::jsonb from pg_temp.v() v),
  'Ohne die Einstellung verspricht das Portal keinen Tag');
update public.einstellungen set wert = jsonb_set(wert, '{rueckmeldung,offerte}', 'true') where schluessel = 'portal';

insert into public.offerten (id, nummer, kontakt_id, objekt_id, verkaufschance_id, mandant, status, titel, nachfassen_am, verantwortlich_id, betrag_rappen) values
  ('00000000-0000-0000-0000-0000000095a9', 'T95-1', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095d1',
   '00000000-0000-0000-0000-0000000095f1', 'halora', 'offeriert', 'Photovoltaik 12 kWp', current_date + 3, '00000000-0000-0000-0000-0000000095b3', 2985000);
select ok((select v @> '{"station": 1, "phase": "offerte_gesendet", "titel": "Photovoltaik 12 kWp"}'
             and (v -> 'rueckmeldung' ->> 'am')::date = current_date + 3 and v -> 'zustaendig' ->> 'name' = 'Vreni Verkauf'
             and not v::text like '%2985000%' and not v::text like '%betrag%'
             from pg_temp.v() v),
  'Offerte gesendet: nächstes Nachfassen als Rückmeldung, kein Betrag, zuständig bleibt die Betreuung');
insert into storage.objects (bucket_id, name) values ('portal', 'halora/start-o.pdf'), ('portal', 'halora/start-w.pdf');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000095a1", "role": "authenticated"}', true);
select public.portal_fassung_freigeben('offerte', '00000000-0000-0000-0000-0000000095a9', 'halora/start-o.pdf', repeat('a', 64), 1000);
select is(pg_temp.v() ->> 'phase', 'offerte_bereit', 'Fürs Portal freigegeben: «Ihre Offerte ist bereit»');
reset role;
update public.offerten set status = 'in_arbeit' where id = '00000000-0000-0000-0000-0000000095a9';
select is(pg_temp.v() ->> 'phase', 'offerte_bereit',
  'Liegt die Offerte im Portal, ist sie für den Kunden bereit, auch wenn der Stand im Verkauf noch «in Arbeit» ist');
update public.offerten set status = 'offeriert' where id = '00000000-0000-0000-0000-0000000095a9';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000095a1", "role": "authenticated"}', true);
select ok((select jsonb_array_length(s -> 'vorgaenge') = 1 and jsonb_array_length(s -> 'dokumente') = 1
             from public.portal_vorschau('00000000-0000-0000-0000-000000009591') s),
  '«So sieht es der Kunde» enthält die Vorhaben und die Dokumente');
reset role;
select set_config('request.jwt.claims', '', true);

-- ---------- Vertrag bis Betrieb ----------
update public.offerten set status = 'angenommen' where id = '00000000-0000-0000-0000-0000000095a9';
insert into public.projekte (id, nummer, kontakt_id, objekt_id, offerte_id, verkaufschance_id, mandant, titel, verantwortlich_id) values
  ('00000000-0000-0000-0000-0000000095e1', 'T95-P1', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095d1',
   '00000000-0000-0000-0000-0000000095a9', '00000000-0000-0000-0000-0000000095f1', 'halora', 'Solaranlage Startweg', '00000000-0000-0000-0000-0000000095b3');
insert into public.werkvertraege (id, nummer, kontakt_id, projekt_id, offerte_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000095ee', 'T95-W1', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095e1',
   '00000000-0000-0000-0000-0000000095a9', 'halora', 'erstellt');
select ok((select v @> '{"station": 2, "phase": "vertrag_in_arbeit", "titel": "Solaranlage Startweg"}'
             and v -> 'zustaendig' ->> 'name' = 'Paul Projekt' and v ->> 'id' = '00000000-0000-0000-0000-0000000095e1'
             from pg_temp.v() v),
  'Auftrag angelegt: Station Vertrag, zuständig ist jetzt die Projektleitung');
update public.projekte set unterzeichnet_am = current_date where id = '00000000-0000-0000-0000-0000000095e1';
select is(pg_temp.v() ->> 'phase', 'vertrag_in_arbeit',
  'Das Datum am Projekt allein sagt dem Kunden nicht «bestätigt», solange der Werkvertrag nicht unterschrieben ist');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000095a1", "role": "authenticated"}', true);
select public.portal_fassung_freigeben('werkvertrag', '00000000-0000-0000-0000-0000000095ee', 'halora/start-w.pdf', repeat('b', 64), 1000);
select is(pg_temp.v() ->> 'phase', 'vertrag_bereit', 'Werkvertrag freigegeben: «Ihr Werkvertrag ist bereit»');
select public.werkvertrag_status('00000000-0000-0000-0000-0000000095ee', 'unterschrieben', jsonb_build_object('datum', current_date));
reset role;
select set_config('request.jwt.claims', '', true);
select ok((select v @> '{"station": 3, "phase": "vorbereitung"}' from pg_temp.v() v), 'Unterschrieben: Vorbereitung');
update public.projekte set bau_status = 'terminiert', baubeginn = current_date + 10 where id = '00000000-0000-0000-0000-0000000095e1';
select ok((select v @> '{"station": 3, "phase": "montage_geplant"}' and v -> 'rueckmeldung' ->> 'art' = 'montage'
             and (v -> 'rueckmeldung' ->> 'am')::date = current_date + 10 from pg_temp.v() v),
  'Bautermin fixiert: der Montagetermin steht als Rückmeldung');
update public.projekte set baubeginn = current_date - 1 where id = '00000000-0000-0000-0000-0000000095e1';
select ok((select v @> '{"station": 4, "phase": "montage"}' from pg_temp.v() v), 'Ab Baubeginn: Montage');
update public.projekte set bau_status = 'fertig' where id = '00000000-0000-0000-0000-0000000095e1';
select ok((select v @> '{"station": 6, "phase": "in_betrieb"}' and v ->> 'satz' = 'Ihre Anlage ist in Betrieb.' from pg_temp.v() v),
  'Abgeschlossen mit Inbetriebnahme: alle sechs Stationen erledigt');

-- ---------- Was der Kunde nicht sieht ----------
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant, stufe) values
  ('00000000-0000-0000-0000-0000000095f2', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095d2', 'halora', 'neu'),
  ('00000000-0000-0000-0000-0000000095f3', '00000000-0000-0000-0000-0000000095c1', '00000000-0000-0000-0000-0000000095d1', 'halora', 'kein_interesse');
select is(jsonb_array_length(intern.portal_vorgaenge_fuer('00000000-0000-0000-0000-000000009591')), 1,
  'Ein Vorhaben an einem Gebäude ohne Rolle und eine Anfrage ohne Interesse erscheinen nicht');

-- ---------- Verlorene Offerte ----------
reset role;
select set_config('request.jwt.claims', '', true);
update public.offerten set status = 'verloren' where id = '00000000-0000-0000-0000-0000000095a9';
select is((select count(*)::int from public.dokument_fassungen f
            where f.art = 'offerte' and f.bezug_id = '00000000-0000-0000-0000-0000000095a9' and f.zurueckgezogen_am is null), 0,
  'Eine verlorene Offerte liegt nicht mehr als gültige Fassung im Portal');

select * from finish();
rollback;
