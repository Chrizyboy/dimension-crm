-- Sprachen je Mandat (Chris, 01.01.2027, Karte «Halora nur noch Deutsch»): Halora bietet nur Deutsch an, Dimension
-- Solaire bleibt bei Deutsch und Französisch. Ausblenden über die Einstellung, nichts wird gelöscht.
-- Ausführen: npm run db:test
begin;
select plan(28);

-- Das Portal ist für den Test eingeschaltet (im Betrieb bleibt es aus, bis Chris es einschaltet).
update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

create temporary table t (name text primary key, wert jsonb) on commit drop;
grant all on t to authenticated, service_role;

-- 1–8: die eine Stelle, die sagt, in welcher Sprache ein Mandat schreibt
select is(intern.mandat_sprachen('halora'), array['de'], 'Halora bietet nur Deutsch an');
select is(intern.mandat_sprachen('dimension'), array['de', 'fr'], 'Dimension Solaire: Deutsch und Französisch wie bisher');
select is(intern.mandat_sprachen('gibt-es-nicht'), array['de', 'fr'], 'Ohne Eintrag gelten beide Sprachen');
select is(intern.mandat_sprache('fr', 'halora'), 'de', 'Französisch wird bei Halora zu Deutsch');
select is(intern.mandat_sprache('fr', 'dimension'), 'fr', 'Französisch bleibt bei Dimension Solaire');
select is(intern.mandat_sprache(null, 'dimension'), 'de', 'Leer ist wie bisher Deutsch');
select is(intern.mandat_sprache('it', 'halora'), 'de', 'Unbekanntes ist Deutsch');
select is(public.portal_sprachen('halora'), array['de'], 'Die Anmeldeseite des Portals erfährt: nur Deutsch');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000093a1', 'sp-verkauf@test.local'),
  ('00000000-0000-0000-0000-0000000093a2', 'sp-montage@test.local'),
  ('00000000-0000-0000-0000-0000000093a3', 'sp-dimension@test.local');
insert into public.personen (id, kuerzel, name, auth_user_id, rolle, rechte, sprache, mandate, mandant_aktiv) values
  ('00000000-0000-0000-0000-0000000093b1', 'sp_v', 'Vera Verkauf', '00000000-0000-0000-0000-0000000093a1', 'verkauf', '{}', 'fr', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000093b2', 'sp_m', 'Marc Monteur', '00000000-0000-0000-0000-0000000093a2', 'montage', '{}', 'fr', '{dimension,halora}', 'halora'),
  ('00000000-0000-0000-0000-0000000093b3', 'sp_d', 'Dora Dimension', '00000000-0000-0000-0000-0000000093a3', 'verkauf', '{}', 'fr', '{dimension}', 'dimension');
insert into public.kontakte (id, vorname, nachname, email, sprache, mandant) values
  ('00000000-0000-0000-0000-0000000093c1', 'Hélène', 'Halora', 'helene@sprachen.test', 'fr', 'halora'),
  ('00000000-0000-0000-0000-0000000093c2', 'Denis', 'Dimension', 'denis@sprachen.test', 'fr', 'dimension');

-- 9–11: Halora Work. Die Monteure behalten ihre Sprache, alle anderen sehen im Mandat Halora Deutsch.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a1", "role": "authenticated"}', true);
select is(public.meine_sprachen(), '{"kunden": ["de"], "oberflaeche": ["de"]}'::jsonb,
  'Verkauf im Mandat Halora: App und Kundensprache nur Deutsch');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a2", "role": "authenticated"}', true);
select is(public.meine_sprachen(), '{"kunden": ["de"], "oberflaeche": ["de", "fr"]}'::jsonb,
  'Monteur im Mandat Halora: behält seine Sprache in der App');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a3", "role": "authenticated"}', true);
select is(public.meine_sprachen(), '{"kunden": ["de", "fr"], "oberflaeche": ["de", "fr"]}'::jsonb,
  'Dimension Solaire: alles wie bisher');
reset role;

-- 12–13: Die Sprache am Kunden bleibt stehen (nichts geht verloren), auch wenn Halora sie nicht anbietet.
select is((select sprache from public.kontakte where id = '00000000-0000-0000-0000-0000000093c1'), 'fr',
  'Am Kunden bleibt Französisch eingetragen');
update public.kontakte set sprache = 'fr' where id = '00000000-0000-0000-0000-0000000093c1';
select is((select sprache from public.kontakte where id = '00000000-0000-0000-0000-0000000093c1'), 'fr',
  'Auch nach dem Speichern');

-- 14–19: Neue Unterlagen entstehen bei Halora auf Deutsch, bei Dimension in der gewünschten Sprache.
insert into public.offerten (id, nummer, kontakt_id, sprache, mandant) values
  ('00000000-0000-0000-0000-0000000093d1', 'T93-O1', '00000000-0000-0000-0000-0000000093c1', 'fr', 'halora'),
  ('00000000-0000-0000-0000-0000000093d2', 'T93-O2', '00000000-0000-0000-0000-0000000093c2', 'fr', 'dimension');
select is((select sprache from public.offerten where id = '00000000-0000-0000-0000-0000000093d1'), 'de',
  'Offerte von Halora: Deutsch');
select is((select sprache from public.offerten where id = '00000000-0000-0000-0000-0000000093d2'), 'fr',
  'Offerte von Dimension Solaire: Französisch bleibt');
insert into public.werkvertraege (id, nummer, kontakt_id, sprache, mandant, status) values
  ('00000000-0000-0000-0000-0000000093f1', 'T93-W1', '00000000-0000-0000-0000-0000000093c1', 'fr', 'halora', 'entwurf'),
  ('00000000-0000-0000-0000-0000000093f2', 'T93-W2', '00000000-0000-0000-0000-0000000093c2', 'fr', 'dimension', 'entwurf');
select is((select sprache from public.werkvertraege where id = '00000000-0000-0000-0000-0000000093f1'), 'de',
  'Werkvertrag von Halora: Deutsch');
select is((select sprache from public.werkvertraege where id = '00000000-0000-0000-0000-0000000093f2'), 'fr',
  'Werkvertrag von Dimension Solaire: Französisch bleibt');
update public.werkvertraege set sprache = 'fr' where id = '00000000-0000-0000-0000-0000000093f1';
select is((select sprache from public.werkvertraege where id = '00000000-0000-0000-0000-0000000093f1'), 'de',
  'Auch ein späteres Umstellen auf Französisch greift bei Halora nicht');
select is((select count(*)::int from pg_trigger
            where tgname = 'ab_sprache' and not tgisinternal
              and tgrelid::regclass::text in ('portal_zugaenge', 'offerten', 'werkvertraege', 'rechnungen', 'wartungsvertraege')),
  5, 'Der Trigger hängt an Offerten, Werkverträgen, Rechnungen, Wartungsverträgen und Portal-Zugängen');

-- 20–25: Kundenportal. Zugang, Einladung und Sprachwahl nur Deutsch.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000093a1", "role": "authenticated"}', true);
insert into t values ('zugang', public.portal_zugang_anlegen('00000000-0000-0000-0000-0000000093c1'));
insert into t values ('ein', public.portal_einladen('00000000-0000-0000-0000-0000000093c1'));
reset role;
select ok((select wert ->> 'zugang_id' is not null from t where name = 'zugang'),
  'Zugang für die französisch eingetragene Kundin entsteht');
select ok((select k.sprache = 'de' and k.betreff like 'Ihr persönlicher Zugang%'
             from t join public.ausgangskorb k on k.id = (t.wert ->> 'ausgang_id')::uuid where t.name = 'ein'),
  'Die Einladung liegt auf Deutsch im Ausgangskorb');
select is((select sprache from public.portal_zugaenge where kontakt_id = '00000000-0000-0000-0000-0000000093c1'), 'de',
  'Der Zugang ist deutsch');
update public.portal_zugaenge set status = 'aktiv' where kontakt_id = '00000000-0000-0000-0000-0000000093c1';
set local role service_role;
insert into t
select 'code', public.portal_code_anfordern('halora', 'helene@sprachen.test');
insert into t
select 'sitzung', public.portal_anmelden('halora', 'helene@sprachen.test', (select wert ->> 'code' from t where name = 'code'));
select is((select wert ->> 'sprache' from t where name = 'code'), 'de', 'Der Anmelde-Code geht auf Deutsch hinaus');
select throws_ok($$ select public.portal_sprache_setzen((select wert ->> 'token' from t where name = 'sitzung'), 'fr') $$,
  'P0001', 'portal.sprache', 'Im Portal lässt sich bei Halora nicht auf Französisch umstellen');
select is(public.portal_kontakt('halora', 'fr'), public.portal_kontakt('halora', 'de'),
  'Telefon und Links der Anmeldeseite: die deutschen');
reset role;

-- 26–28: Wieder einschalten ist eine Einstellung. Danach gilt Französisch sofort wieder.
select set_config('request.jwt.claims', '', true);
update public.einstellungen set wert = jsonb_set(wert, '{mandate,halora}', '["de", "fr"]') where schluessel = 'sprachen';
select is(intern.mandat_sprachen('halora'), array['de', 'fr'], 'Eingeschaltet: Halora bietet wieder beide an');
set local role service_role;
select ok((select r @> '{"ok": true, "sprache": "fr"}'
             from public.portal_sprache_setzen((select wert ->> 'token' from t where name = 'sitzung'), 'fr') r),
  'Die Kundin kann wieder Französisch wählen');
reset role;
insert into public.offerten (id, nummer, kontakt_id, sprache, mandant) values
  ('00000000-0000-0000-0000-0000000093d3', 'T93-O3', '00000000-0000-0000-0000-0000000093c1', 'fr', 'halora');
select is((select sprache from public.offerten where id = '00000000-0000-0000-0000-0000000093d3'), 'fr',
  'Neue Offerten von Halora dürfen wieder französisch sein');

select * from finish();
rollback;
