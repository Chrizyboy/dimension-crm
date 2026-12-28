-- Prüft «Termin vor Ort ab» der Richtofferte (28.12.2026): erster freier Termin der Personen aus
-- einstellungen.richtofferte.termin_personen; Outlook-Termine zählen über beide Mandate. Ausführen: npm run db:test
begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000d1a1', 'rt-a@test.local');
insert into public.personen (id, kuerzel, name, email, auth_user_id, rolle, rechte, sprache, profil, mandate) values
  ('00000000-0000-0000-0000-00000000d1b1', 'rt_a', 'Rita Termin', 'rt-a@test.local', '00000000-0000-0000-0000-00000000d1a1',
   'verkauf', '{}', 'de', '{}', '{dimension,halora}'),
  ('00000000-0000-0000-0000-00000000d1b2', 'rt_b', 'Bruno Termin', 'rt-b@test.local', null, 'verkauf', '{}', 'de', '{}',
   '{dimension,halora}');
-- Jeden Tag 08–17 Uhr, ohne Vorlauf und Feiertage, damit der Test nicht vom Wochentag abhängt.
update public.einstellungen
   set wert = jsonb_set(jsonb_set(wert, '{termin_link,zeiten}', '{"1":["08:00","17:00"],"2":["08:00","17:00"],
     "3":["08:00","17:00"],"4":["08:00","17:00"],"5":["08:00","17:00"],"6":["08:00","17:00"],"7":["08:00","17:00"]}'),
     '{termin_link,vorlauf_stunden}', '24') || '{"feiertage": []}'
 where schluessel = 'verkauf';
update public.einstellungen set wert = wert || '{"feiertage": []}' where schluessel = 'posteingang';
insert into public.einstellungen (schluessel, wert) values ('richtofferte', '{"termin_personen": ["rt_a"]}')
  on conflict (schluessel) do update set wert = public.einstellungen.wert || excluded.wert;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000d1a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d1a1', true);
select is((public.richtofferte_termin_ab() ->> 'name'), 'Rita Termin', 'Vorschlag kommt von der eingestellten Person');
select ok((public.richtofferte_termin_ab() ->> 'beginn')::timestamptz >= now() + interval '24 hours', 'Vorlauf gilt');
reset role;

-- Rita ist die nächsten 30 Tage ganz belegt, der Termin liegt im ANDEREN Mandat: zählt trotzdem.
insert into public.kalender_eintraege (person_id, beginn, ende, anzeige_als, betreff, mandant)
  select '00000000-0000-0000-0000-00000000d1b1', now(), now() + interval '30 days', 'busy', 'Ferien', 'halora';
update public.personen set mandant_aktiv = 'dimension' where id = '00000000-0000-0000-0000-00000000d1b1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000d1a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d1a1', true);
select is(public.richtofferte_termin_ab(), null, 'Outlook-Termin aus dem anderen Mandat blockiert');
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);

update public.einstellungen set wert = wert || '{"termin_personen": ["rt_a", "rt_b"]}' where schluessel = 'richtofferte';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000d1a1", "role": "authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d1a1', true);
select is((public.richtofferte_termin_ab() ->> 'name'), 'Bruno Termin', 'Dann der Erste, der frei ist');
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);

select is(public.richtofferte_termin_ab(), null, 'Ohne Login kein Vorschlag');
select * from finish();
rollback;
