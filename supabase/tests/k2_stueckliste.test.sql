-- Prüft das Übernehmen der K2-Artikelliste: ersetzt die zusammengefasste K2-Zeile der Offerte, beim laufenden
-- Auftrag auch dessen K2-Material (Reservierung freigegeben und neu gesetzt), von Hand Dazugefügtes bleibt.
-- Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000069c0a1', 'k2-montage@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000069c0b1', 'k2_mo', 'Karl Kaza', 'k2-montage@test.local',
   '00000000-0000-0000-0000-00000069c0a1', 'montage', '{}');
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache) values
  ('00000000-0000-0000-0000-00000069c0c1', 'person', 'privat', 'Kim', 'Kazetwo', 'de');
insert into public.artikel (id, name, kategorie, einheit, artikelnummer) values
  ('00000000-0000-0000-0000-00000069c0d1', 'Dachhaken K2-Test', 'unterkonstruktion', 'Stk', 'QK2-7001'),
  ('00000000-0000-0000-0000-00000069c0d2', 'Silikon K2-Test', 'kleinteile', 'Stk', 'QK2-7002');
insert into public.lagerbestand (lagerort_id, artikel_id, menge, lagerplatz) values
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000069c0d1', 100, 'R1C1'),
  ((select id from public.lagerorte where name = 'Lager Bulle'), '00000000-0000-0000-0000-00000069c0d2', 10, 'K4C1');
insert into public.offerten (id, nummer, kontakt_id, status, entscheid, entscheid_am, betrag_rappen, stueckliste) values
  ('00000000-0000-0000-0000-00000069c0f1', 'T69-1', '00000000-0000-0000-0000-00000069c0c1', 'angenommen', 'angenommen',
   '2026-11-20', 1000000, '[{"gruppe": "Solarstromanlage", "typ": "modul", "bezeichnung": "Modul Test 450", "menge": 20, "einheit": "St.", "art": "material", "optional": false},
    {"gruppe": "Solarstromanlage", "typ": "unterkonstruktion", "bezeichnung": "K2 Systems (29.9.2026, 15:31)", "menge": 1, "einheit": "St.", "art": "material", "optional": false}]');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000069c0a1", "role": "authenticated"}', true);
select is(public.auftraege_uebernehmen(array['00000000-0000-0000-0000-00000069c0f1']::uuid[]), 1, 'Auftrag da');
select public.projekt_material_hinzufuegen((select id from public.projekte where offerte_id = '00000000-0000-0000-0000-00000069c0f1'),
  '00000000-0000-0000-0000-00000069c0d2', 2);

select is(public.k2_liste_uebernehmen('00000000-0000-0000-0000-00000069c0f1',
  '[{"artikelnummer": "QK2-7001", "name": "SingleHook 3S", "menge": 42}, {"artikelnummer": "2004112", "name": "Wood screw 8x100", "menge": 84}]'),
  2, 'Zwei K2-Teile übernommen');
select is((select string_agg(x ->> 'bezeichnung', ' | ' order by i) from public.offerten o,
            jsonb_array_elements(o.stueckliste) with ordinality t (x, i) where o.id = '00000000-0000-0000-0000-00000069c0f1'),
  'Modul Test 450 | SingleHook 3S · K2 QK2-7001 | Wood screw 8x100 · K2 2004112', 'Stückliste: K2-Zeile durch die Teile ersetzt');
select is((select string_agg(m.bezeichnung || '=' || m.reserviert, ' | ' order by m.reihenfolge) from public.projekt_material m
            join public.projekte p on p.id = m.projekt_id
           where p.offerte_id = '00000000-0000-0000-0000-00000069c0f1' and m.geloescht_am is null and m.notiz = 'Aus K2 Base'),
  'SingleHook 3S · K2 QK2-7001=42.000 | Wood screw 8x100 · K2 2004112=0.000', 'Auftrag: K2-Teile mit Reservierung, was im Lager ist');
select is((select count(*)::int from public.projekt_material m join public.projekte p on p.id = m.projekt_id
            where p.offerte_id = '00000000-0000-0000-0000-00000069c0f1' and m.geloescht_am is null
              and (m.bezeichnung like 'K2 Systems%' or m.quelle = 'hand')), 1, 'Alte K2-Zeile weg, von Hand Dazugefügtes bleibt');

select is(public.k2_liste_uebernehmen('00000000-0000-0000-0000-00000069c0f1',
  '[{"artikelnummer": "QK2-7001", "name": "SingleHook 3S", "menge": 30}]'), 1, 'Neuer Bericht ersetzt den alten');
reset role;
select is((select reserviert from public.lagerbestand where artikel_id = '00000000-0000-0000-0000-00000069c0d1'), 30::numeric,
  'Reservierung im Lager folgt dem neuen Bericht');

select * from finish();
rollback;
