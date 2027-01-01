-- Kundenportal: Seite «Projekt» mit Meilensteinen (Chris 29.12.2026 «Nur Meilensteine»).
-- Der Kunde sieht den Fahrplan aus dem CRM, aber nur Schritte mit Wortlaut für Kunden, ohne Fristen, Notizen, Beträge.
-- Ausführen: npm run db:test
begin;
select plan(19);

-- Die französische Fassung bleibt im Portal. Halora blendet sie nur aus (einstellungen.sprachen, Chris 01.01.2027):
-- Für diesen Test ist sie eingeschaltet, damit sie geprüft bleibt.
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]')
 where schluessel = 'sprachen';

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000092a1', 'projekt-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000092b1', 'prj_a', 'Petra Projekt', '00000000-0000-0000-0000-0000000092a1', 'admin', '{admin}', '{dimension,halora}', 'halora');
insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000092c1', 'Fritz', 'Fahrplan', 'fritz@portal-projekt.test', 'halora');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000092d1', '00000000-0000-0000-0000-0000000092c1', 'Planweg 4', '5630', 'Muri', 'halora');
insert into public.portal_zugaenge (id, kontakt_id, email, sprache, mandant, status) values
  ('00000000-0000-0000-0000-000000009291', '00000000-0000-0000-0000-0000000092c1', 'fritz@portal-projekt.test', 'de', 'halora', 'aktiv');
insert into public.portal_rollen (zugang_id, objekt_id, rolle, mandant) values
  ('00000000-0000-0000-0000-000000009291', '00000000-0000-0000-0000-0000000092d1', 'eigentuemer', 'halora');
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

-- Ein übernommener Auftrag ohne Anfrage, mit dem Fahrplan «Photovoltaik».
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, titel, verantwortlich_id, ablauf_vorlage_id) values
  ('00000000-0000-0000-0000-0000000092e1', 'T92-P1', '00000000-0000-0000-0000-0000000092c1', '00000000-0000-0000-0000-0000000092d1',
   'halora', 'Solaranlage Planweg', '00000000-0000-0000-0000-0000000092b1',
   (select id from public.ablauf_vorlagen where schluessel = 'pv' and geloescht_am is null));

/** Das Projekt, wie es Fritz (Eigentümer, deutsch) sieht. */
create function pg_temp.p() returns jsonb language sql as $$
  select intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009291') -> 'projekte' -> 0
$$;
/** Ein Schritt aus Fritz' Sicht, gesucht über den Wortlaut. */
create function pg_temp.schritt(p_text text) returns jsonb language sql as $$
  select s from jsonb_array_elements(pg_temp.p() -> 'meilensteine') m, jsonb_array_elements(m -> 'schritte') s
   where s ->> 'text' = p_text
$$;

select is(intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009291') -> 'projekte', '[]'::jsonb,
  'Vor der Unterschrift gibt es für den Kunden noch kein Projekt');

update public.projekte set unterzeichnet_am = current_date - 5 where id = '00000000-0000-0000-0000-0000000092e1';
select ok((select p @> '{"id": "00000000-0000-0000-0000-0000000092e1", "titel": "Solaranlage Planweg", "station": 3}'
             and p -> 'zustaendig' ->> 'name' = 'Petra Projekt' and not p ? 'montage_ab' from pg_temp.p() p),
  'Nach der Unterschrift: das Projekt mit Titel, Station und Projektleitung, noch ohne Montagetermin');
select is((select jsonb_agg(m ->> 'titel') from jsonb_array_elements(pg_temp.p() -> 'meilensteine') m),
  '["Auftrag", "Bewilligungen und Förderung", "Vorbereitung", "Montage", "Inbetriebnahme und Abnahme", "Abschluss"]'::jsonb,
  'Sechs Meilensteine in der Reihenfolge der Vorlage, mit den Titeln aus den Einstellungen');
select ok((select not p::text ~* 'Installationsanzeige|IAT|Kontrollorgan|Beglaubigung'
             and (select count(*) from jsonb_array_elements(p -> 'meilensteine') m, jsonb_array_elements(m -> 'schritte')) = 17
             from pg_temp.p() p),
  'Interne Schritte ohne Wortlaut für Kunden erscheinen nie: 17 von 21 Schritten');
select is(pg_temp.schritt('Werkvertrag unterschrieben') ->> 'stand', 'erledigt',
  'Automatische Schritte stehen wie im CRM: der Werkvertrag ist unterschrieben');

-- Die Projektleitung arbeitet im CRM, das Portal zeigt dasselbe.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a1", "role": "authenticated"}', true);
select public.projekt_schritt_setzen('00000000-0000-0000-0000-0000000092e1', 'gemeinde',
  jsonb_build_object('stand', 'erledigt', 'datum', current_date - 2, 'notiz', 'Nur intern: Herr Amtmann war mühsam'));
select public.projekt_schritt_setzen('00000000-0000-0000-0000-0000000092e1', 'netz',
  jsonb_build_object('stand', 'teilweise', 'datum', current_date - 1, 'frist', current_date + 30));
select public.projekt_schritt_setzen('00000000-0000-0000-0000-0000000092e1', 'foerd', jsonb_build_object('stand', 'nicht_noetig'));
reset role;
select set_config('request.jwt.claims', '', true);

select ok((select s @> '{"stand": "erledigt"}' and (s ->> 'am')::date = current_date - 2
             from pg_temp.schritt('Meldung oder Baugesuch bei der Gemeinde') s),
  'Erledigt mit dem Datum aus dem CRM');
select ok((select s @> '{"stand": "laeuft"}' and (s ->> 'eingereicht_am')::date = current_date - 1 and not s ? 'am'
             from pg_temp.schritt('Anschlussgesuch beim Netzbetreiber') s),
  'Eingereicht: der Schritt läuft, mit dem Tag der Eingabe');
select ok(pg_temp.schritt('Förderung bei Kanton oder Gemeinde beantragt') is null,
  'Was es bei diesem Projekt nicht braucht, steht auch beim Kunden nicht');
select ok((select not p::text like '%Amtmann%' and not p::text like '%frist%' and not p::text like '%notiz%'
             and not p::text like '%rappen%' from pg_temp.p() p),
  'Keine Notizen, keine Fristen, keine Beträge');
-- Im Alltag wird nicht der Reihe nach abgehakt: «Jetzt» ist, wo am weitesten gearbeitet wird. Was davor noch offen
-- ist (hier die Anzahlung), ist als Nachzug gekennzeichnet und heisst beim Kunden «noch offen», nicht «folgt».
select ok((select m0 @> '{"phase": "auftrag", "stand": "laeuft", "jetzt": false, "nachzug": true}'
             and m1 @> '{"phase": "bew", "stand": "laeuft", "jetzt": true}' and not m1 ? 'nachzug'
             and m2 @> '{"phase": "vorb", "stand": "offen", "jetzt": false}' and not m2 ? 'nachzug'
             from (select pg_temp.p() -> 'meilensteine' -> 0 as m0, pg_temp.p() -> 'meilensteine' -> 1 as m1,
                          pg_temp.p() -> 'meilensteine' -> 2 as m2) x),
  '«Jetzt» trägt der Meilenstein, bis zu dem die Arbeit gekommen ist; Offenes davor ist Nachzug');

update public.projekte set bau_status = 'terminiert', baubeginn = current_date + 12 where id = '00000000-0000-0000-0000-0000000092e1';
select is((pg_temp.p() ->> 'montage_ab')::date, current_date + 12, 'Ist der Bautermin fixiert, steht der Montagetermin');

-- ---------- Zahlungen im Fahrplan ----------
-- Raten eines Plans entstehen im selben Augenblick und haben oft kein Fälligkeitsdatum. Welche die erste ist,
-- entscheidet dann die Reihenfolge des Plans, nicht der Zufall (Fund vom 01.01.2027).
insert into public.zahlungsplan (id, projekt_id, bezeichnung, betrag_rappen, reihenfolge, mandant) values
  ('00000000-0000-0000-0000-0000000092f1', '00000000-0000-0000-0000-0000000092e1', '40 % bei Vertragsunterzeichnung', 1200000, 1, 'halora'),
  ('00000000-0000-0000-0000-0000000092f2', '00000000-0000-0000-0000-0000000092e1', '30 % bei Montagebeginn', 900000, 2, 'halora'),
  ('00000000-0000-0000-0000-0000000092f3', '00000000-0000-0000-0000-0000000092e1', '30 % nach Inbetriebnahme', 900000, 3, 'halora');
update public.zahlungsplan set bezahlt_am = current_date - 1 where id = '00000000-0000-0000-0000-0000000092f1';
select is(pg_temp.schritt('Anzahlung eingegangen') ->> 'stand', 'erledigt',
  'Ist die erste Rate des Plans bezahlt, ist die Anzahlung erledigt (auch ohne Fälligkeitsdatum)');
select is(pg_temp.schritt('Schlussrechnung bezahlt') ->> 'stand', 'offen',
  'Eine bezahlte Anzahlung macht die Schlusszahlung für den Kunden nicht «in Arbeit»');

-- ---------- Was «hinter uns» heisst (vierte Prüfung, 01.01.2027) ----------
-- Ein später Schritt lässt sich in Halora Work von Hand abhaken, bevor gebaut ist. Das beweist nichts: Vorbereitung
-- und Montage bleiben, wie sie sind, und «Jetzt» springt nicht ans Ende.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000092a1", "role": "authenticated"}', true);
select public.projekt_schritt_setzen('00000000-0000-0000-0000-0000000092e1', 'uebergabe',
  jsonb_build_object('stand', 'erledigt', 'datum', current_date));
reset role;
select set_config('request.jwt.claims', '', true);
select ok((select m2 @> '{"phase": "vorb"}' and m2 ->> 'stand' <> 'erledigt'
             and m3 @> '{"phase": "montage", "stand": "offen"}' and not coalesce((m5 ->> 'jetzt')::boolean, false)
             from (select pg_temp.p() -> 'meilensteine' -> 2 as m2, pg_temp.p() -> 'meilensteine' -> 3 as m3,
                          pg_temp.p() -> 'meilensteine' -> 5 as m5) x),
  'Ein von Hand abgehakter später Schritt macht Vorbereitung und Montage nicht «abgeschlossen»');
-- Ist wirklich montiert (den Schritt setzt Halora Work selbst), liegt die Vorbereitung hinter uns.
update public.projekte set bau_status = 'ibn' where id = '00000000-0000-0000-0000-0000000092e1';
select ok((select m2 @> '{"phase": "vorb", "stand": "erledigt"}' and m3 @> '{"phase": "montage"}' and m3 ->> 'stand' <> 'offen'
             from (select pg_temp.p() -> 'meilensteine' -> 2 as m2, pg_temp.p() -> 'meilensteine' -> 3 as m3) x),
  'Ist montiert, ist die Vorbereitung abgeschlossen');
select ok((select not exists (select 1 from jsonb_array_elements(pg_temp.p() -> 'meilensteine' -> 2 -> 'schritte') x
                               where x ->> 'stand' <> 'erledigt' or x ->> 'text' = 'Material bestellt')),
  'Einzelne Schritte, die niemand bestätigt hat, nennt das Portal nicht als erledigt');

-- ---------- Französisch, und eine Rolle ohne Preise ----------
update public.portal_zugaenge set sprache = 'fr' where id = '00000000-0000-0000-0000-000000009291';
select ok((select p -> 'meilensteine' -> 0 ->> 'titel' = 'Commande' and p -> 'meilensteine' -> 3 ->> 'titel' = 'Montage'
             and p::text like '%Contrat d’entreprise signé%' and p::text like '%Acompte reçu%' from pg_temp.p() p),
  'Französisch: Titel und Schritte in der Sprache des Zugangs');
update public.portal_rollen set rolle = 'technik' where zugang_id = '00000000-0000-0000-0000-000000009291';
select ok((select not p::text like '%Acompte%' and not p::text like '%Facture finale%' and p::text like '%Contrat d’entreprise signé%'
             from pg_temp.p() p),
  'Wer am Gebäude keine Preise sieht, sieht auch die Schritte zu Zahlungen nicht');

-- ---------- Ohne Rolle am Gebäude ----------
update public.portal_rollen set geloescht_am = now() where zugang_id = '00000000-0000-0000-0000-000000009291';
select is(intern.portal_sicht_ganz('00000000-0000-0000-0000-000000009291') -> 'projekte', '[]'::jsonb,
  'Ohne gültige Rolle am Gebäude gibt es kein Projekt zu sehen');

select * from finish();
rollback;
