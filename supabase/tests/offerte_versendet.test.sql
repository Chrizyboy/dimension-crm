-- «Versendet» gibt überall dasselbe Bild (Prüfung 1.1.2027, VERKAUF-13): eine offerierte Offerte hat immer
-- ein Nachfass-Datum nach Plan, und ihr Lead liegt nicht mehr in «Neue Offerten».
-- Ausführen: npm run db:test
begin;
select plan(6);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000a0a1', 'os-innen@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000000a0b1', 'os_innen', 'Sina Senden', '00000000-0000-0000-0000-00000000a0a1', 'innendienst', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000a0a1", "role": "authenticated"}', true);

create temporary table ts (vc uuid, o uuid) on commit drop;
grant all on ts to authenticated;
insert into ts (vc) select public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Sepp', 'nachname', 'Testsenden'),
  'objekt', jsonb_build_object('strasse', 'Sendeweg 1', 'plz', '5630', 'ort', 'Muri AG')));
select public.setze_stand((select vc from ts), 'offerte', jsonb_build_object('richtofferte', true, 'notiz', 'Richtofferte bitte'));
update ts set o = public.offerte_status_setzen((select vc from ts), 'bearbeitung');

-- Stand «Offeriert» über die Pipeline: der Lead verlässt «Neue Offerten», das Nachfassen steht nach Plan
select public.setze_stand((select vc from ts), 'offeriert', jsonb_build_object('datum', current_date));
select is((select stufe from public.verkaufschancen where id = (select vc from ts)), 'abgeschlossen',
  'Lead liegt nicht mehr in «Neue Offerten»');
select is((select nachfassen_am from public.offerten where id = (select o from ts)),
  current_date + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()), 'Nachfassen am ersten Plan-Tag');

-- Nochmals offeriert am selben Tag (früher blieb das Datum leer)
update public.offerten set nachfassen_am = null where id = (select o from ts);
select is((select nachfassen_am from public.offerten where id = (select o from ts)),
  current_date + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()), 'leeres Nachfass-Datum wird neu gerechnet');
select is((select faellig_am from public.offerten_liste where id = (select o from ts)),
  current_date + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()), 'Liste zeigt dasselbe Datum');

-- Alte Offerte ohne Nachfass-Datum (wie aus V233 übernommen): eine andere Änderung lässt alles stehen
reset role;
set local session_replication_role = replica;
update public.offerten set nachfassen_am = null, nachfass_ergebnis = 'interessiert', nachfass_schritt = 2
 where id = (select o from ts);
set local session_replication_role = origin;
update public.offerten set titel = 'Neuer Titel' where id = (select o from ts);
select ok((select nachfassen_am is null from public.offerten where id = (select o from ts)), 'Datum bleibt leer');
select is((select nachfass_ergebnis || ':' || nachfass_schritt from public.offerten where id = (select o from ts)),
  'interessiert:2', 'Ergebnis und Schritt bleiben');

select * from finish();
rollback;
