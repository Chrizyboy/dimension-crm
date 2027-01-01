-- Offert-Mail gesendet = Offerte versendet (Prüfung 1.1.2027, Runde 4 B3), wie der Ausgangskorb es ansagt.
-- Ausführen: npm run db:test
begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000a1a1', 'om-innen@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-00000000a1b1', 'om_innen', 'Mira Mail', '00000000-0000-0000-0000-00000000a1a1', 'innendienst', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000a1a1", "role": "authenticated"}', true);

create temporary table tm (vc uuid, o uuid, a uuid) on commit drop;
grant all on tm to authenticated;
insert into tm (vc) select public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Mia', 'nachname', 'Testmail', 'email', 'mia.testmail@example.ch'),
  'objekt', jsonb_build_object('strasse', 'Mailweg 2', 'plz', '5630', 'ort', 'Muri AG')));
select public.setze_stand((select vc from tm), 'offerte', jsonb_build_object('richtofferte', true, 'notiz', 'bitte offerieren'));
update tm set o = public.offerte_status_setzen((select vc from tm), 'bearbeitung');

-- Der Zeitplan sendet die Mail (ohne angemeldete Person); die Prüf-Trigger beim Anlegen sind hier nicht Thema.
reset role;
select set_config('request.jwt.claims', '', true);
set local session_replication_role = replica;
insert into public.ausgangskorb (kanal, art, an, betreff, text, status, offerte_id, verkaufschance_id, mandant)
values ('mail', 'offerte', 'mia.testmail@example.ch', 'Ihre Offerte', 'Guten Tag', 'wird_gesendet',
        (select o from tm), (select vc from tm), (select mandant from public.offerten where id = (select o from tm)));
update tm set a = (select id from public.ausgangskorb where offerte_id = (select o from tm));
set local session_replication_role = origin;
select public.ausgang_ergebnis((select a from tm), true, null, 'x-1');

select is((select status from public.offerten where id = (select o from tm)), 'offeriert', 'Offerte ist versendet');
select is((select angebot_am from public.offerten where id = (select o from tm)), (now() at time zone 'Europe/Zurich')::date,
  'Versanddatum = heute (Tag in Zürich, wie die Datenbank ihn setzt)');
select is((select nachfassen_am from public.offerten where id = (select o from tm)),
  (now() at time zone 'Europe/Zurich')::date + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()),
  'Nachfassen nach Plan');
select is((select stufe from public.verkaufschancen where id = (select vc from tm)), 'abgeschlossen',
  'Lead liegt nicht mehr in «Neue Offerten»');

-- Eine schon entschiedene Offerte bleibt, wie sie ist
update public.offerten set status = 'verloren' where id = (select o from tm);
update public.ausgangskorb set status = 'wird_gesendet' where id = (select a from tm);
select public.ausgang_ergebnis((select a from tm), true, null, 'x-2');
select is((select status from public.offerten where id = (select o from tm)), 'verloren', 'Entschiedene bleibt');

select * from finish();
rollback;
