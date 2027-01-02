-- «Verbindliche Offerte erstellen» räumt die Richtofferte auf (Prüfrunde 6, Verkauf N3/N4, Kundin N1): Varianten
-- aus der Richtofferte, Vorauswahl und Auswahl im Portal fallen weg, die Portal-Fassung wird zurückgezogen, der Titel
-- richtet sich nach der Leistung. Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000096a1', 'vr-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000096b1', 'vr_verkauf', 'Vreni Richt', '00000000-0000-0000-0000-0000000096a1', 'verkauf', '{}');

create temporary table vr (name text, id uuid) on commit drop;
grant all on vr to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000096a1", "role": "authenticated"}', true);
insert into vr select 'lead', public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Rita', 'nachname', 'Richtpreis'),
  'objekt', jsonb_build_object('strasse', 'Kirchweg 5', 'plz', '5630', 'ort', 'Muri AG')));
insert into vr select 'of', public.offerte_anlegen(jsonb_build_object(
  'verkaufschance_id', (select id from vr where name = 'lead'), 'titel', 'Richtofferte', 'betrag_rappen', 3000000,
  'leistung_kwp', 10.8));
reset role;

update public.offerten
   set richtofferte = true, batterie = '9 kWh', variante = 'B',
       varianten = '[{"k": "A", "titel": "Ohne Batterie", "betragRappen": 2600000, "quelle": "richtofferte"},
                     {"k": "B", "titel": "Mit Batterie", "betragRappen": 3000000, "quelle": "richtofferte"}]',
       portal_wahl = '{"fassung_id": "x"}'
 where id = (select id from vr where name = 'of');
insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, bytes,
                                       freigegeben_am, freigegeben_von, mandant)
values ('offerte', 'offerten', (select id from vr where name = 'of'), 1, 'Richtofferte', 'x/ro.pdf', repeat('a', 64), 100,
        now(), '00000000-0000-0000-0000-0000000096b1', (select mandant from public.offerten where id = (select id from vr where name = 'of')));

set local role authenticated;
select public.offerte_version_erfassen((select id from vr where name = 'of'), '{"text": "Planung aus Eturnity",
  "betrag_rappen": 2700000, "uebernehmen": true, "verbindlich": true, "dokument": {"pfad": "x/planung.pdf", "name": "planung.pdf"}}');
reset role;

select is((select richtofferte from public.offerten where id = (select id from vr where name = 'of')), false, 'verbindlich');
select is((select jsonb_array_length(varianten) from public.offerten where id = (select id from vr where name = 'of')), 0,
  'Varianten aus der Richtofferte sind weg');
select is((select variante from public.offerten where id = (select id from vr where name = 'of')), null,
  'keine Vorauswahl mehr');
select is((select portal_wahl from public.offerten where id = (select id from vr where name = 'of')), '{}'::jsonb,
  'Auswahl im Portal ist aus');
select ok((select zurueckgezogen_am is not null from public.dokument_fassungen where bezug_id = (select id from vr where name = 'of')),
  'Richtofferte ist im Portal zurückgezogen');
select is((select titel from public.offerten where id = (select id from vr where name = 'of')),
  'Photovoltaik 10.8 kWp mit Batterie', 'Titel nach der Leistung statt «Richtofferte»');
select is((select betrag_rappen from public.offerten where id = (select id from vr where name = 'of')), 2700000::bigint,
  'Betrag der Planung gilt');

select * from finish();
rollback;
