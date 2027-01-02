-- Prüft die Ablage der Lieferantenrechnungen je Mandat (Prüfrunde 6, 02.01.2027): Dimension in Compta wie bisher,
-- Halora ohne eigenen Ordner nicht in SharePoint (Akte sagt es), mit eigenem Ordner dort.
-- Ausführen: npm run db:test
begin;
select plan(5);

insert into public.dokumente (id, name, mime_typ, ordner, speicher, speicher_pfad, bezug_tabelle) values
  ('00000000-0000-0000-0000-0000000093d1', 'a.pdf', 'application/pdf', 'eingang', 'intern', 'eingang/x/a.pdf', 'eingangsrechnungen'),
  ('00000000-0000-0000-0000-0000000093d2', 'b.pdf', 'application/pdf', 'eingang', 'intern', 'eingang/x/b.pdf', 'eingangsrechnungen');
insert into public.eingangsrechnungen (id, quelle, lieferant, nummer, datum, faellig_am, betrag_rappen, dokument_id, mandant) values
  ('00000000-0000-0000-0000-0000000093e1', 'upload', 'Lieferant Dim', 'D-1', '2027-01-02', '2027-02-01', 10000,
   '00000000-0000-0000-0000-0000000093d1', 'dimension'),
  ('00000000-0000-0000-0000-0000000093e2', 'upload', 'Lieferant Hal', 'H-1', '2027-01-02', '2027-02-01', 10000,
   '00000000-0000-0000-0000-0000000093d2', 'halora');

select is((select bibliothek || '|' || ordner from public.eingang_ablage_offen(50) where id = '00000000-0000-0000-0000-0000000093e1'),
  'Administration|Compta/factures {jahr}', 'Dimension: Compta wie bisher');
select is((select count(*)::int from public.eingang_ablage_offen(50) where id = '00000000-0000-0000-0000-0000000093e2'), 0,
  'Halora ohne eigenen Ordner: nicht in Dimensions SharePoint');
select is(intern.eingang_ablage_anzeige('halora', 2027), null, 'Akte: kein Ordner für Halora');

update public.einstellungen
   set wert = jsonb_set(wert, '{eingang}', coalesce(wert -> 'eingang', '{}') || jsonb_build_object('ablage',
         coalesce(wert #> '{eingang,ablage}', '{}') || '{"mandate": {"halora": {"bibliothek": "Halora", "ordner": "Buchhaltung/Kreditoren {jahr}"}}}'::jsonb))
 where schluessel = 'finanzen';
select is((select bibliothek || '|' || ordner from public.eingang_ablage_offen(50) where id = '00000000-0000-0000-0000-0000000093e2'),
  'Halora|Buchhaltung/Kreditoren {jahr}', 'Halora mit eigenem Ordner: dort');
select is(intern.eingang_ablage_anzeige('halora', 2027), 'Halora › Buchhaltung › Kreditoren 2027', 'Akte zeigt den Halora-Ordner');

select * from finish();
rollback;
