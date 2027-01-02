-- Angenommene Offerte beendet das automatische Nachfassen (Prüfrunde 6, Verkauf N10). Ausführen: npm run db:test
begin;
select plan(3);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000098a1', 'na-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000098b1', 'na_verkauf', 'Nina Nachfass', '00000000-0000-0000-0000-0000000098a1', 'verkauf', '{}');
create temporary table na (name text, id uuid) on commit drop;
grant all on na to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000098a1", "role": "authenticated"}', true);
insert into na select 'lead', public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Nora', 'nachname', 'Nachfass'),
  'objekt', jsonb_build_object('strasse', 'Lindenweg 2', 'plz', '5630', 'ort', 'Muri AG')));
insert into na select 'of', public.offerte_anlegen(jsonb_build_object('verkaufschance_id', (select id from na where name = 'lead'),
  'betrag_rappen', 2500000));
reset role;

insert into intern.automation_signale (ereignis, schluessel, verteilt) values ('offerte.gesendet', 'test:na', true);
insert into public.automation_laeufe (automation_id, signal_id, ereignis, tabelle, bezug_id, titel, stand, schritt, weiter_am)
select a.id, (select max(id) from intern.automation_signale where schluessel = 'test:na'), 'offerte.gesendet', 'offerten', (select id from na where name = 'of'), 'Nachfassen', 'wartet', 1, now() + interval '3 days'
  from public.automationen a where a.ausloeser = 'offerte.gesendet' order by a.erstellt_am limit 1;
select is((select count(*)::int from public.automation_laeufe where bezug_id = (select id from na where name = 'of') and stand = 'wartet'),
  1, 'Nachfassen wartet');

update public.offerten set status = 'offeriert' where id = (select id from na where name = 'of');
select is((select stand from public.automation_laeufe where bezug_id = (select id from na where name = 'of')), 'wartet',
  'solange offeriert, läuft das Nachfassen weiter');
update public.offerten set status = 'angenommen' where id = (select id from na where name = 'of');
select is((select stand from public.automation_laeufe where bezug_id = (select id from na where name = 'of')), 'fertig',
  'angenommen: Nachfassen ist beendet');

select * from finish();
rollback;
