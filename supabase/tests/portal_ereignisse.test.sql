-- Kundenportal Stufe 1 Teil 1 (Entscheid 0074): Die festen Ereignisse entstehen aus den Abläufen im CRM, nur im
-- Mandat mit eingeschaltetem Portal, je Schritt einmal, und verschwinden, wenn der Schritt zurückgenommen wird.
-- Ausführen: npm run db:test
begin;
select plan(19);

insert into public.kontakte (id, vorname, nachname, email, mandant) values
  ('00000000-0000-0000-0000-0000000098c1', 'Erika', 'Ereignis', 'erika@portal-ereignis.test', 'halora'),
  ('00000000-0000-0000-0000-0000000098c2', 'Dora', 'Dimension', 'dora@portal-ereignis.test', 'dimension');
insert into public.objekte (id, kontakt_id, strasse, plz, ort, mandant) values
  ('00000000-0000-0000-0000-0000000098d1', '00000000-0000-0000-0000-0000000098c1', 'Testweg 1', '5630', 'Muri', 'halora');

create function pg_temp.zahl(p_art text) returns int language sql as $$
  select count(*)::int from public.portal_ereignisse
   where kontakt_id = '00000000-0000-0000-0000-0000000098c1' and art = p_art and geloescht_am is null
$$;

-- ---------- Portal aus: nichts geschieht ----------
update public.einstellungen set wert = wert || '{"aktiv": false}' where schluessel = 'portal';
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant, termin_am) values
  ('00000000-0000-0000-0000-0000000098f0', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1', 'halora',
   '2027-01-12 09:00+01');
select is((select count(*)::int from public.portal_ereignisse where kontakt_id = '00000000-0000-0000-0000-0000000098c1'), 0,
  'Portal aus: ein Termin vermerkt nichts');

update public.einstellungen set wert = wert || '{"aktiv": true, "mandate": ["halora"]}' where schluessel = 'portal';

-- ---------- Termin ----------
insert into public.verkaufschancen (id, kontakt_id, objekt_id, mandant) values
  ('00000000-0000-0000-0000-0000000098f1', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1', 'halora');
select is(pg_temp.zahl('termin_bestaetigt'), 0, 'Lead ohne Termin: noch kein Satz');
update public.verkaufschancen set termin_am = '2027-01-14 10:00+01' where id = '00000000-0000-0000-0000-0000000098f1';
select ok((select e.mandant = 'halora' and e.verkaufschance_id = '00000000-0000-0000-0000-0000000098f1'
             and e.objekt_id = '00000000-0000-0000-0000-0000000098d1'
             from public.portal_ereignisse e where e.art = 'termin_bestaetigt' and e.geloescht_am is null
              and e.kontakt_id = '00000000-0000-0000-0000-0000000098c1'),
  'Termin gesetzt: ein Satz im Mandat des Kunden, mit Lead und Gebäude');
update public.verkaufschancen set termin_am = '2027-01-14 14:00+01' where id = '00000000-0000-0000-0000-0000000098f1';
select is(pg_temp.zahl('termin_bestaetigt'), 1, 'Nur die Uhrzeit verschoben: kein zweiter Satz');
update public.verkaufschancen set termin_am = '2027-01-20 14:00+01' where id = '00000000-0000-0000-0000-0000000098f1';
select is(pg_temp.zahl('termin_bestaetigt'), 1, 'Auf einen anderen Tag verschoben: der alte Satz geht, der neue kommt');
update public.verkaufschancen set termin_am = null where id = '00000000-0000-0000-0000-0000000098f1';
select is(pg_temp.zahl('termin_bestaetigt'), 0, 'Termin abgesagt: der Satz verschwindet');

-- ---------- Offerte ----------
insert into public.offerten (id, nummer, kontakt_id, objekt_id, verkaufschance_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000098a1', 'T98-1', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1',
   '00000000-0000-0000-0000-0000000098f1', 'halora', 'in_arbeit');
select is(pg_temp.zahl('offerte_bereit'), 0, 'Offerte in Arbeit: noch kein Satz');
update public.offerten set status = 'offeriert' where id = '00000000-0000-0000-0000-0000000098a1';
select is(pg_temp.zahl('offerte_bereit'), 1, 'Offerte gesendet: «Wir haben Ihre Offerte erstellt»');
update public.offerten set status = 'angenommen' where id = '00000000-0000-0000-0000-0000000098a1';
select is(pg_temp.zahl('offerte_bereit'), 1, 'Angenommen nimmt den Satz nicht zurück');

-- ---------- Projekt: Vertrag, Gesuch, Netz, Material, Montage, Betrieb ----------
insert into public.projekte (id, nummer, kontakt_id, objekt_id, mandant, unterzeichnet_am) values
  ('00000000-0000-0000-0000-0000000098e1', 'T98-P1', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098d1',
   'halora', current_date);
insert into public.werkvertraege (id, nummer, kontakt_id, projekt_id, mandant, status) values
  ('00000000-0000-0000-0000-0000000098b1', 'T98-W1', '00000000-0000-0000-0000-0000000098c1', '00000000-0000-0000-0000-0000000098e1',
   'halora', 'versendet');
select is(pg_temp.zahl('vertrag_unterzeichnet'), 0,
  'Auftrag angelegt und Vertrag versendet: noch nicht «unterzeichnet», auch wenn das Projekt ein Datum trägt');
update public.werkvertraege set status = 'unterschrieben', unterschrieben_am = now() where id = '00000000-0000-0000-0000-0000000098b1';
select is(pg_temp.zahl('vertrag_unterzeichnet'), 1, 'Werkvertrag unterschrieben: Satz erscheint');
update public.werkvertraege set status = 'storniert' where id = '00000000-0000-0000-0000-0000000098b1';
select is(pg_temp.zahl('vertrag_unterzeichnet'), 0, 'Vertrag storniert: Satz verschwindet');

insert into public.projekt_schritte (projekt_id, schluessel, stand, eingereicht_am) values
  ('00000000-0000-0000-0000-0000000098e1', 'gemeinde', 'offen', current_date),
  ('00000000-0000-0000-0000-0000000098e1', 'netz', 'offen', null),
  ('00000000-0000-0000-0000-0000000098e1', 'schema', 'erledigt', null);
select is(pg_temp.zahl('gesuch_eingereicht') || ':' || pg_temp.zahl('netz_angemeldet'), '1:0',
  'Gesuch eingereicht meldet sich, das offene Anschlussgesuch und andere Schritte nicht');
update public.projekt_schritte set stand = 'erledigt' where projekt_id = '00000000-0000-0000-0000-0000000098e1' and schluessel = 'netz';
select is(pg_temp.zahl('netz_angemeldet'), 1, 'Anschlussgesuch erledigt: beim Netzbetreiber angemeldet');

update public.projekte set material_status = 'bestellt' where id = '00000000-0000-0000-0000-0000000098e1';
update public.projekte set material_status = 'lager' where id = '00000000-0000-0000-0000-0000000098e1';
select is(pg_temp.zahl('material_bestellt'), 1, 'Material bestellt: ein Satz, auch wenn es danach am Lager ist');
update public.projekte set bau_status = 'ibn' where id = '00000000-0000-0000-0000-0000000098e1';
select is(pg_temp.zahl('montage_fertig'), 1, 'Montage abgeschlossen');
update public.projekte set bau_status = 'terminiert' where id = '00000000-0000-0000-0000-0000000098e1';
select is(pg_temp.zahl('montage_fertig'), 0, 'Montage «Rückgängig»: der Satz verschwindet wieder');

insert into public.anlagen (id, projekt_id, objekt_id, mandant, ibn_am) values
  ('00000000-0000-0000-0000-00000000989a', '00000000-0000-0000-0000-0000000098e1', '00000000-0000-0000-0000-0000000098d1', 'halora', current_date);
select is(pg_temp.zahl('in_betrieb'), 1, 'Anlage mit Inbetriebnahme: «in Betrieb»');

-- ---------- Anderes Mandat bleibt stumm ----------
insert into public.verkaufschancen (id, kontakt_id, mandant, termin_am) values
  ('00000000-0000-0000-0000-0000000098f2', '00000000-0000-0000-0000-0000000098c2', 'dimension', '2027-01-12 09:00+01');
select is((select count(*)::int from public.portal_ereignisse where kontakt_id = '00000000-0000-0000-0000-0000000098c2'), 0,
  'Dimension Solaire hat kein Portal: dort entsteht nichts');

select * from finish();
rollback;
