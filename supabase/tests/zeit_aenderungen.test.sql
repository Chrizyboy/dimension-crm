-- Prüft den Vermerk gegen Betrug (Chris 2.12.2026): gestempelt ohne Vermerk, von Hand erfasst = nachgetragen,
-- spätere Änderung mit alter Zeit; den Vermerk kann niemand überschreiben. Ausführen: npm run db:test
begin;
select plan(5);

insert into public.personen (id, kuerzel, name, rolle, rechte, sprache, profil) values
  ('00000000-0000-0000-0000-00000000e6b1', 'za_a', 'Vera Vermerk', 'verkauf', '{}', 'de', '{}');
insert into public.zeiten (id, person_id, intern, start, art) values
  ('00000000-0000-0000-0000-00000000e6d1', '00000000-0000-0000-0000-00000000e6b1', 'buero', now() - interval '2 hours', 'arbeit');
insert into public.zeiten (id, person_id, intern, start, stopp, art) values
  ('00000000-0000-0000-0000-00000000e6d2', '00000000-0000-0000-0000-00000000e6b1', 'buero', now() - interval '30 hours',
   now() - interval '22 hours', 'arbeit');

update public.zeiten set stopp = now() where id = '00000000-0000-0000-0000-00000000e6d1';
select is((select nachgetragen_am is null and aenderungen = '[]' from public.zeiten where id = '00000000-0000-0000-0000-00000000e6d1'),
  true, 'gestempelt: kein Vermerk');
select isnt((select nachgetragen_am from public.zeiten where id = '00000000-0000-0000-0000-00000000e6d2'), null, 'von Hand: nachgetragen');

update public.zeiten set stopp = stopp + interval '1 hour', aenderungen = '[]', nachgetragen_am = null
 where id = '00000000-0000-0000-0000-00000000e6d2';
select is((select aenderungen -> 0 ->> 'was' from public.zeiten where id = '00000000-0000-0000-0000-00000000e6d2'),
  'geaendert', 'spätere Änderung vermerkt');
select isnt((select nachgetragen_am from public.zeiten where id = '00000000-0000-0000-0000-00000000e6d2'), null,
  'Vermerk lässt sich nicht löschen');
select ok((select (aenderungen -> 0 -> 'alt' ->> 'stopp')::timestamptz < stopp from public.zeiten
            where id = '00000000-0000-0000-0000-00000000e6d2'), 'alte Zeit steht im Vermerk');

select * from finish();
rollback;
