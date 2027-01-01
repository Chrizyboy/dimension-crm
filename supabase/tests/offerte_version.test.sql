-- «Neue Version» einer Offerte (Prüfung 1.1.2027, VERKAUF-03): Unsinn-Werte werden abgelehnt, eine Version
-- stellt eine noch nicht versendete Offerte nie auf «Gesendet», und bei einer versendeten Offerte beginnt
-- das Nachfassen am ersten Tag des Plans neu.
-- Ausführen: npm run db:test
begin;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000008a1', 'ov-innen@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000008b1', 'ov_innen', 'Ina Version', '00000000-0000-0000-0000-0000000008a1', 'innendienst', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000008a1", "role": "authenticated"}', true);

create temporary table tv (vc uuid, o uuid) on commit drop;
grant all on tv to authenticated;
insert into tv (vc) select public.lead_anlegen(jsonb_build_object(
  'kontakt', jsonb_build_object('vorname', 'Vera', 'nachname', 'Testversion'),
  'objekt', jsonb_build_object('strasse', 'Versionweg 1', 'plz', '5630', 'ort', 'Muri AG')));
select public.setze_stand((select vc from tv), 'offerte', jsonb_build_object('richtofferte', true, 'notiz', 'Richtofferte bitte'));
update tv set o = public.offerte_status_setzen((select vc from tv), 'bearbeitung');

select throws_ok(format($$ select public.offerte_version_erfassen(%L, '{"text": "x", "kwp": -5}') $$, (select o from tv)),
  'offerte.wert_ungueltig', 'negative kWp werden abgelehnt');
select throws_ok(format($$ select public.offerte_version_erfassen(%L, '{"text": "x", "betrag_rappen": 0}') $$, (select o from tv)),
  'offerte.wert_ungueltig', 'Betrag 0 wird abgelehnt');

-- Noch nicht versendet: Werte werden übernommen, Stand und Datum bleiben
select is(public.offerte_version_erfassen((select o from tv), jsonb_build_object(
  'text', 'Batterie ergänzt', 'betrag_rappen', 2500000, 'kwp', 10.5, 'uebernehmen', true)), 1,
  'ohne bisherige Werte ist die erste Version V1');
select is((select status from public.offerten where id = (select o from tv)), 'in_arbeit',
  'nicht versendete Offerte bleibt in Arbeit');
select ok((select angebot_am is null from public.offerten where id = (select o from tv)), 'kein Sendedatum gesetzt');
select is((select betrag_rappen from public.offerten where id = (select o from tv)), 2500000::bigint, 'Betrag übernommen');
select is((select offerte_status from public.offerten_eingang where id = (select vc from tv)), 'bearbeitung',
  'Lead bleibt in «Neue Offerten»');

-- Versendet: eine neue Version am selben Tag setzt das Nachfassen auf den ersten Plan-Tag
select public.offerte_status_setzen((select vc from tv), 'offeriert', jsonb_build_object('datum', current_date));
update public.offerten set nachfassen_am = current_date + 30 where id = (select o from tv);
select public.offerte_version_erfassen((select o from tv), jsonb_build_object('text', 'Preis angepasst', 'betrag_rappen', 2400000,
  'uebernehmen', true));
select is((select nachfassen_am from public.offerten where id = (select o from tv)),
  current_date + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()), 'Nachfassen beginnt am ersten Plan-Tag neu');
select is((select status from public.offerten where id = (select o from tv)), 'offeriert', 'versendete Offerte bleibt offeriert');

-- Entschieden: übernehmen geht nicht mehr, ablegen schon
update public.offerten set status = 'verloren' where id = (select o from tv);
select throws_ok(format($$ select public.offerte_version_erfassen(%L, '{"text": "x", "uebernehmen": true}') $$, (select o from tv)),
  'offerte.entschieden', 'abgelehnte Offerte übernimmt keine Werte');
select lives_ok(format($$ select public.offerte_version_erfassen(%L, '{"text": "nur ablegen"}') $$, (select o from tv)),
  'Version ohne Übernehmen lässt sich ablegen');

select * from finish();
rollback;
