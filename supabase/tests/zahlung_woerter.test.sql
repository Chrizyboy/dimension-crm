-- Prüft die Namen der Rechnungen je Rate (1.1.2027): 50/30/20 = Anzahlung, Zwischenrechnung, Schlussrechnung;
-- 70/30 = Anzahlung, Schlussrechnung; vier eigene Raten = zwei Zwischenrechnungen mit Nummer, auch auf Französisch.
-- Ausführen: npm run db:test
begin;
select plan(9);
set local timezone = 'Europe/Zurich';

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ac0a1', 'zw-gl@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000ac0b1', 'zw_gl', 'Gabi Raten', '00000000-0000-0000-0000-0000000ac0a1', 'admin',
   '{finanzen,preise}');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000ac0a1", "role": "authenticated"}', true);

insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email) values
  ('00000000-0000-0000-0000-0000000ac0c1', 'person', 'privat', 'Rita', 'Rate', 'de', 'rita@beispiel.test'),
  ('00000000-0000-0000-0000-0000000ac0c2', 'person', 'privat', 'Rémy', 'Tranche', 'fr', 'remy@beispiel.test');
insert into public.objekte (id, kontakt_id, strasse, plz, ort) values
  ('00000000-0000-0000-0000-0000000ac0d1', '00000000-0000-0000-0000-0000000ac0c1', 'Ratenweg 1', '5630', 'Muri AG');
insert into public.projekte (id, nummer, kontakt_id, objekt_id, status, standort_id, vertragswert_rappen) values
  ('00000000-0000-0000-0000-0000000ac0e1', 'ZW-3', '00000000-0000-0000-0000-0000000ac0c1', '00000000-0000-0000-0000-0000000ac0d1',
   'auftrag', (select id from public.standorte where kuerzel = 'muri'), 1000000),
  ('00000000-0000-0000-0000-0000000ac0e2', 'ZW-2', '00000000-0000-0000-0000-0000000ac0c1', '00000000-0000-0000-0000-0000000ac0d1',
   'auftrag', (select id from public.standorte where kuerzel = 'muri'), 1000000),
  ('00000000-0000-0000-0000-0000000ac0e3', 'ZW-4', '00000000-0000-0000-0000-0000000ac0c1', '00000000-0000-0000-0000-0000000ac0d1',
   'auftrag', (select id from public.standorte where kuerzel = 'muri'), 1000000),
  ('00000000-0000-0000-0000-0000000ac0e4', 'ZW-4F', '00000000-0000-0000-0000-0000000ac0c2', '00000000-0000-0000-0000-0000000ac0d1',
   'auftrag', (select id from public.standorte where kuerzel = 'muri'), 1000000);
insert into public.zahlungsplan (id, projekt_id, bezeichnung, betrag_rappen, reihenfolge) values
  ('00000000-0000-0000-0000-0000000ac0f1', '00000000-0000-0000-0000-0000000ac0e1', '50 %', 500000, 1),
  ('00000000-0000-0000-0000-0000000ac0f2', '00000000-0000-0000-0000-0000000ac0e1', '30 %', 300000, 2),
  ('00000000-0000-0000-0000-0000000ac0f3', '00000000-0000-0000-0000-0000000ac0e1', '20 %', 200000, 3),
  ('00000000-0000-0000-0000-0000000ac1f1', '00000000-0000-0000-0000-0000000ac0e2', '70 %', 700000, 1),
  ('00000000-0000-0000-0000-0000000ac1f2', '00000000-0000-0000-0000-0000000ac0e2', '30 %', 300000, 2),
  ('00000000-0000-0000-0000-0000000ac2f1', '00000000-0000-0000-0000-0000000ac0e3', '40 %', 400000, 1),
  ('00000000-0000-0000-0000-0000000ac2f2', '00000000-0000-0000-0000-0000000ac0e3', '20 %', 200000, 2),
  ('00000000-0000-0000-0000-0000000ac2f3', '00000000-0000-0000-0000-0000000ac0e3', '20 %', 200000, 3),
  ('00000000-0000-0000-0000-0000000ac2f4', '00000000-0000-0000-0000-0000000ac0e3', '20 %', 200000, 4),
  ('00000000-0000-0000-0000-0000000ac3f2', '00000000-0000-0000-0000-0000000ac0e4', '20 %', 200000, 2),
  ('00000000-0000-0000-0000-0000000ac3f1', '00000000-0000-0000-0000-0000000ac0e4', '40 %', 400000, 1),
  ('00000000-0000-0000-0000-0000000ac3f3', '00000000-0000-0000-0000-0000000ac0e4', '20 %', 200000, 3),
  ('00000000-0000-0000-0000-0000000ac3f4', '00000000-0000-0000-0000-0000000ac0e4', '20 %', 200000, 4);

create temp table t_titel (zp uuid, id uuid, titel text);
insert into t_titel (zp, id)
select z.id, public.rechnung_entwurf(jsonb_build_object('zahlungsplan_id', z.id))
  from public.zahlungsplan z where z.projekt_id::text like '00000000-0000-0000-0000-0000000ac0e%';
update t_titel t set titel = r.titel from public.rechnungen r where r.id = t.id;

select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac0f1'), 'Anzahlungsrechnung ZW-3', '50/30/20: Anzahlung');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac0f2'), 'Zwischenrechnung ZW-3', '50/30/20: eine Zwischenrechnung ohne Nummer');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac0f3'), 'Schlussrechnung ZW-3', '50/30/20: Schluss');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac1f1'), 'Anzahlungsrechnung ZW-2', '70/30: Anzahlung');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac1f2'), 'Schlussrechnung ZW-2', '70/30: Schluss');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac2f2'), '1. Zwischenrechnung ZW-4', 'vier Raten: 1. Zwischenrechnung');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac2f3'), '2. Zwischenrechnung ZW-4', 'vier Raten: 2. Zwischenrechnung');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac3f2'), '1re facture intermédiaire ZW-4F', 'FR: 1re facture intermédiaire');
select is((select titel from t_titel where zp = '00000000-0000-0000-0000-0000000ac3f3'), '2e facture intermédiaire ZW-4F', 'FR: 2e facture intermédiaire');

select * from finish();
rollback;
