-- «Kontakt erfassen» (Prüfung 1.1.2027, VERKAUF-17/18): ein vereinbarter Rückruf gilt auch, wenn der Lead
-- schon wartet, «Nicht erreicht» zieht ihn nicht vor, und ein leerer Anruf wird nicht gespeichert.
-- Ausführen: npm run db:test
begin;
select plan(7);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000009a1', 'lr-verkauf@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000009b1', 'lr_verkauf', 'Rita Rückruf', '00000000-0000-0000-0000-0000000009a1', 'verkauf', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009a1", "role": "authenticated"}', true);

create temporary table tl (vc uuid) on commit drop;
grant all on tl to authenticated;
insert into tl (vc) select public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Rolf', 'nachname', 'Testrueckruf'),
  'objekt', jsonb_build_object('strasse', 'Rückrufweg 1', 'plz', '5630', 'ort', 'Muri AG')));

select throws_ok(format($$ select public.lead_kontakt_erfassen(%L, 'anruf', 'aus', null, '  ', '{}') $$, (select vc from tl)),
  'kontakt.leer', 'Anruf ohne Ergebnis und Notiz wird nicht gespeichert');
select is((select stufe from public.verkaufschancen where id = (select vc from tl)), 'neu', 'Lead bleibt neu');

-- Rückruf vereinbart: «Später kontaktieren» am vereinbarten Tag, dann ein zweiter Rückruf an einem anderen Tag
select public.lead_kontakt_erfassen((select vc from tl), 'anruf', 'aus', 'rueckruf', null,
  jsonb_build_object('datum', current_date + 3, 'grund', 'Rückruf vereinbart'));
select is((select wiedervorlage_am from public.verkaufschancen where id = (select vc from tl)), current_date + 3,
  'erster Rückruf gesetzt');
select public.lead_kontakt_erfassen((select vc from tl), 'anruf', 'aus', 'rueckruf', null,
  jsonb_build_object('datum', current_date + 7, 'grund', 'Rückruf vereinbart'));
select is((select wiedervorlage_am from public.verkaufschancen where id = (select vc from tl)), current_date + 7,
  'neues Datum gilt auch, wenn der Lead schon wartet');

-- Nicht erreicht mit früherem Datum: der vereinbarte Rückruf bleibt
select public.lead_kontakt_erfassen((select vc from tl), 'anruf', 'aus', 'combox', null,
  jsonb_build_object('datum', current_date + 1));
select is((select wiedervorlage_am from public.verkaufschancen where id = (select vc from tl)), current_date + 7,
  'Combox zieht den vereinbarten Rückruf nicht vor');
select is((select wiedervorlage_grund from public.verkaufschancen where id = (select vc from tl)), 'Rückruf vereinbart',
  'Grund des vereinbarten Rückrufs bleibt');

-- Zweimal nicht erreicht: das neue, frühere Datum gilt (nur ein vereinbarter Rückruf bleibt stehen)
update public.verkaufschancen set wiedervorlage_am = current_date + 5, wiedervorlage_grund = 'Nicht erreicht'
 where id = (select vc from tl);
select public.lead_kontakt_erfassen((select vc from tl), 'anruf', 'aus', 'nicht_erreicht', null,
  jsonb_build_object('datum', current_date + 2));
select is((select wiedervorlage_am from public.verkaufschancen where id = (select vc from tl)), current_date + 2,
  'früheres «nicht erreicht»-Datum ersetzt ein späteres');

select * from finish();
rollback;
