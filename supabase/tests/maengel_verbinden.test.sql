-- Prüft «Mängel an einem Ort» (Prüfung 1.1.2027, S11): Vorbehalt der Abnahme und Reklamation aus dem Portal werden
-- Mängel im Projekt; Service-Fall erledigt → Mangel erledigt; alle Mängel des Vorbehalts erledigt → Aufgabe erledigt.
-- Ausführen: npm run db:test
begin;
select plan(9);

insert into public.kontakte (id, vorname, nachname) values ('00000000-0000-0000-0000-0000000ab8c1', 'Mara', 'Mangel');
insert into public.projekte (id, nummer, titel, kontakt_id) values
  ('00000000-0000-0000-0000-0000000ab8e1', '299001', 'Mängel-Test', '00000000-0000-0000-0000-0000000ab8c1');
insert into public.rapporte (id, art, projekt_id, datum, vorbehalte) values
  ('00000000-0000-0000-0000-0000000ab8a1', 'montage', '00000000-0000-0000-0000-0000000ab8e1', current_date,
   '[{"text": "Kabelkanal Dach fehlt"}, {"text": "Abdeckung WR lose"}]');
insert into public.aufgaben (titel, faellig_am, bezug_tabelle, bezug_id) values
  ('Abnahme mit Vorbehalt TEST', current_date + 7, 'rapporte', '00000000-0000-0000-0000-0000000ab8a1');

-- 1. Vorbehalt der Abnahme → zwei Mängel im Projekt, einmal
update public.rapporte set abgeschlossen_am = now() where id = '00000000-0000-0000-0000-0000000ab8a1';
select is((select count(*)::int from public.projekt_maengel where rapport_id = '00000000-0000-0000-0000-0000000ab8a1'
             and quelle = 'abnahme' and status = 'offen'), 2, 'jeder Vorbehalt ist ein offener Mangel im Projekt');
update public.rapporte set abgeschlossen_am = null where id = '00000000-0000-0000-0000-0000000ab8a1';
update public.rapporte set abgeschlossen_am = now() where id = '00000000-0000-0000-0000-0000000ab8a1';
select is((select count(*)::int from public.projekt_maengel where rapport_id = '00000000-0000-0000-0000-0000000ab8a1'), 2,
  'nochmals abschliessen verdoppelt nichts');
select is(public.projekt_maengel_offen('00000000-0000-0000-0000-0000000ab8e1'), 2, 'Projekt zählt sie als offen');

-- 2. Alle Mängel des Vorbehalts erledigt → Aufgabe erledigt (erst nach dem letzten)
update public.projekt_maengel set status = 'erledigt', erledigt_am = now()
 where rapport_id = '00000000-0000-0000-0000-0000000ab8a1' and text = 'Kabelkanal Dach fehlt';
select ok((select erledigt_am is null from public.aufgaben where bezug_id = '00000000-0000-0000-0000-0000000ab8a1'),
  'ein Mangel noch offen: Aufgabe bleibt');
update public.projekt_maengel set status = 'erledigt', erledigt_am = now()
 where rapport_id = '00000000-0000-0000-0000-0000000ab8a1' and status = 'offen';
select ok((select erledigt_am is not null from public.aufgaben where bezug_id = '00000000-0000-0000-0000-0000000ab8a1'),
  'alle erledigt: Aufgabe «Abnahme mit Vorbehalt» erledigt');

-- 3. Reklamation aus dem Portal → Mangel, Service-Fall erledigt → Mangel erledigt, wieder offen → offen
insert into public.service_faelle (id, nummer, titel, beschreibung, kategorie, quelle, kontakt_id, projekt_id) values
  ('00000000-0000-0000-0000-0000000ab8f1', 'S9901', 'Mangel gemeldet · Mara Mangel', 'Fleck am Dach', 'reklamation',
   'portal', '00000000-0000-0000-0000-0000000ab8c1', '00000000-0000-0000-0000-0000000ab8e1');
select is((select quelle || '|' || text || '|' || status from public.projekt_maengel
            where service_fall_id = '00000000-0000-0000-0000-0000000ab8f1'), 'portal|Fleck am Dach|offen',
  'Kundenmangel aus dem Portal steht im Projekt');
update public.service_faelle set status = 'erledigt' where id = '00000000-0000-0000-0000-0000000ab8f1';
select is((select status from public.projekt_maengel where service_fall_id = '00000000-0000-0000-0000-0000000ab8f1'),
  'erledigt', 'Service-Fall erledigt: Mangel erledigt');
update public.service_faelle set status = 'in_arbeit' where id = '00000000-0000-0000-0000-0000000ab8f1';
select is((select status from public.projekt_maengel where service_fall_id = '00000000-0000-0000-0000-0000000ab8f1'),
  'offen', 'Fall wieder offen: Mangel wieder offen');

-- 4. Akte zeigt die Herkunft
select is((select m ->> 'herkunft' from jsonb_array_elements(public.projekt_akte('00000000-0000-0000-0000-0000000ab8e1') -> 'maengel') m
            where m ->> 'quelle' = 'portal'), 'S9901', 'Akte nennt den Service-Fall');

select * from finish();
rollback;
