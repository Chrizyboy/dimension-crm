-- Chris 1.1.2027 «Eine gemeinsame Liste»: weg_zum_vertrag() liefert Termin, Offerte und Vertrag eines Verkaufs in
-- einer Abfrage, mit RLS der Person. Ausführen: npm run db:test
begin;
select plan(6);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000e4a01', 'weg-admin@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte) values
  ('00000000-0000-0000-0000-0000000e4b01', 'weg_admin', 'Wanda Weg', '00000000-0000-0000-0000-0000000e4a01', 'admin', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000e4a01", "role": "authenticated"}', true);
insert into public.kontakte (id, art, kontaktart, vorname, nachname, sprache, email) values
  ('00000000-0000-0000-0000-0000000e4c01', 'person', 'privat', 'Walter', 'Weg', 'de', 'walter@test.local');
insert into public.verkaufschancen (id, kontakt_id, stufe, termin_am, besichtigung) values
  ('00000000-0000-0000-0000-0000000e4e01', '00000000-0000-0000-0000-0000000e4c01', 'termin', now() + interval '2 days',
   '{"ergebnis": "unterlagen", "offen": "Stromrechnung fehlt", "abgeschlossenAm": "2027-01-01T10:00:00Z"}');

select is((public.weg_zum_vertrag('00000000-0000-0000-0000-0000000e4e01') -> 'lead' ->> 'vor_ort_offen'),
  'Stromrechnung fehlt', 'Lead: was nach dem Termin offen ist');
select is((public.weg_zum_vertrag('00000000-0000-0000-0000-0000000e4e01') -> 'offerte'), 'null'::jsonb,
  'ohne Offerte bleibt sie leer');

insert into public.offerten (id, nummer, kontakt_id, verkaufschance_id, standort_id, sprache, status, titel, betrag_rappen,
  varianten) values
  ('00000000-0000-0000-0000-0000000e4d01', '197101', '00000000-0000-0000-0000-0000000e4c01',
   '00000000-0000-0000-0000-0000000e4e01', (select id from public.standorte where kuerzel = 'muri'), 'de', 'offeriert',
   'PV 10 kWp', 2000000, '[{"k": "A"}, {"k": "B"}]');

select is((public.weg_zum_vertrag('00000000-0000-0000-0000-0000000e4e01') -> 'offerte' ->> 'varianten')::int, 2,
  'Offerte: Anzahl Varianten');
select is((public.weg_zum_vertrag('00000000-0000-0000-0000-0000000e4e01') -> 'offerte' ->> 'email'), 'walter@test.local',
  'Offerte: Mail des Kunden');
select is((public.weg_zum_vertrag(p_offerte_id => '00000000-0000-0000-0000-0000000e4d01') -> 'lead' ->> 'id'),
  '00000000-0000-0000-0000-0000000e4e01', 'von der Offerte aus findet sie den Lead');

-- Fremdes sieht niemand: ohne Anmeldung kommt nichts zurück
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-00000000ffff", "role": "authenticated"}', true);
select is((public.weg_zum_vertrag('00000000-0000-0000-0000-0000000e4e01') -> 'lead'), 'null'::jsonb,
  'ohne Recht bleibt alles leer (RLS)');

select * from finish();
rollback;
