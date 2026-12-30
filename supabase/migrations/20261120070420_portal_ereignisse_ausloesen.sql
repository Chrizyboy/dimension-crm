-- Kundenportal «Mein Halora», Stufe 1 Teil 1 (Entscheid 0074): Die festen Ereignisse entstehen von selbst aus den
-- Abläufen in Halora Work. Niemand tippt etwas doppelt: Termin, Offerte, Werkvertrag, Gesuche, Material, Montage und
-- Inbetriebnahme melden sich über Trigger, das Portal zeigt dazu den einmal freigegebenen Satz.
--
-- Regeln:
--   * Nur in Mandaten mit eingeschaltetem Portal (`intern.portal_an`). Ist es aus, geschieht nichts.
--   * Das Portal hält nie einen Ablauf auf: Geht beim Vermerken etwas schief, gibt es eine Warnung im Log, der
--     eigentliche Schritt (Offerte senden, Vertrag unterschreiben …) läuft durch.
--   * Wird ein Schritt zurückgenommen (Montage «Rückgängig», Vertrag storniert, Gesuch doch nicht eingereicht),
--     verschwindet auch der Satz beim Kunden; kommt der Schritt wieder, erscheint er mit dem neuen Datum.
--   * «Unterlagen erhalten» und «Beim Netzbetreiber nachgefragt» haben noch keinen Ablauf im CRM und bleiben stumm.

/**
 * Setzt oder entfernt ein Ereignis für das Portal. `p_gilt` = der Schritt ist jetzt erledigt. Wiederholbar: derselbe
 * Schlüssel gibt nie zwei Zeilen.
 */
create or replace function intern.portal_melde(p_mandant text, p_gilt boolean, p_art text, p_kontakt uuid, p_schluessel text,
  p_objekt uuid default null, p_verkaufschance uuid default null, p_projekt uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_kontakt is null or not coalesce(intern.portal_an(p_mandant), false) then return; end if;
  if p_gilt then
    update public.portal_ereignisse set geloescht_am = null, am = now()
     where schluessel = p_schluessel and geloescht_am is not null;
    if not found then
      perform intern.portal_ereignis(p_art, p_kontakt, p_schluessel, p_objekt, p_verkaufschance, p_projekt);
    end if;
  else
    update public.portal_ereignisse set geloescht_am = now() where schluessel = p_schluessel and geloescht_am is null;
  end if;
exception when others then
  -- Bewusst kein Abbruch: das Portal ist Zusatz, der Ablauf im CRM geht vor.
  raise warning 'Portal-Ereignis % (%) nicht vermerkt: %', p_art, p_schluessel, sqlerrm;
end
$$;
revoke execute on function intern.portal_melde(text, boolean, text, uuid, text, uuid, uuid, uuid) from public, anon, authenticated;

-- ---------- Termin vereinbart (Lead) ----------
create or replace function intern.portal_aus_termin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  -- Ein Satz je Termin-Tag: Wer nur die Uhrzeit verschiebt, löst nichts Neues aus.
  neu text := 'termin:' || new.id || ':' || to_char(new.termin_am at time zone 'Europe/Zurich', 'YYYY-MM-DD');
  alt text := case when tg_op = 'UPDATE'
                   then 'termin:' || old.id || ':' || to_char(old.termin_am at time zone 'Europe/Zurich', 'YYYY-MM-DD') end;
begin
  -- Übernommenes aus dem alten CRM (alt_id beim Anlegen) meldet nichts, nur neue Termine.
  if neu is not distinct from alt or (tg_op = 'INSERT' and new.alt_id is not null) then return null; end if;
  if alt is not null then
    perform intern.portal_melde(new.mandant, false, 'termin_bestaetigt', new.kontakt_id, alt);
  end if;
  if neu is not null then
    perform intern.portal_melde(new.mandant, true, 'termin_bestaetigt', new.kontakt_id, neu, new.objekt_id, new.id, null);
  end if;
  return null;
end
$$;
drop trigger if exists zz_portal on public.verkaufschancen;
create trigger zz_portal after insert or update of termin_am on public.verkaufschancen
  for each row execute function intern.portal_aus_termin();

-- ---------- Offerte bereit ----------
create or replace function intern.portal_aus_offerte() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  jetzt boolean := new.status = 'offeriert' and new.geloescht_am is null;
  vorher boolean := tg_op = 'UPDATE' and old.status = 'offeriert' and old.geloescht_am is null;
begin
  if tg_op = 'INSERT' and new.alt_id is not null then return null; end if;
  -- Angenommen oder verloren nimmt den Satz nicht zurück: die Offerte lag ja bereit. Nur «zurück in Arbeit».
  if jetzt and not vorher then
    perform intern.portal_melde(new.mandant, true, 'offerte_bereit', new.kontakt_id, 'offerte:' || new.id,
      new.objekt_id, new.verkaufschance_id, null);
  elsif vorher and (new.status = 'in_arbeit' or new.geloescht_am is not null) then
    perform intern.portal_melde(new.mandant, false, 'offerte_bereit', new.kontakt_id, 'offerte:' || new.id);
  end if;
  return null;
end
$$;
drop trigger if exists zz_portal on public.offerten;
create trigger zz_portal after insert or update of status, geloescht_am on public.offerten
  for each row execute function intern.portal_aus_offerte();

-- ---------- Werkvertrag unterzeichnet ----------
-- Massgebend ist der Stand des Werkvertrags selbst, nicht `projekte.unterzeichnet_am` (das setzt schon der Auftrag).
create or replace function intern.portal_aus_vertrag() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  jetzt boolean := new.status = 'unterschrieben' and new.geloescht_am is null;
  vorher boolean := tg_op = 'UPDATE' and old.status = 'unterschrieben' and old.geloescht_am is null;
begin
  if tg_op = 'INSERT' and new.alt_id is not null then return null; end if;
  if jetzt is distinct from vorher then
    perform intern.portal_melde(new.mandant, jetzt, 'vertrag_unterzeichnet', new.kontakt_id, 'vertrag:' || new.id,
      (select p.objekt_id from public.projekte p where p.id = new.projekt_id), null, new.projekt_id);
  end if;
  return null;
end
$$;
drop trigger if exists zz_portal on public.werkvertraege;
create trigger zz_portal after insert or update of status, geloescht_am on public.werkvertraege
  for each row execute function intern.portal_aus_vertrag();

-- ---------- Gesuch bei der Gemeinde, Anmeldung beim Netzbetreiber (Schritte im Fahrplan) ----------
create or replace function intern.portal_aus_schritt() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  p public.projekte;
  jetzt boolean := new.geloescht_am is null and (new.eingereicht_am is not null or new.stand = 'erledigt');
  vorher boolean := tg_op = 'UPDATE' and old.geloescht_am is null and (old.eingereicht_am is not null or old.stand = 'erledigt');
begin
  if new.schluessel not in ('gemeinde', 'netz') or jetzt is not distinct from vorher then return null; end if;
  if tg_op = 'INSERT' and new.alt_id is not null then return null; end if;
  select * into p from public.projekte where id = new.projekt_id;
  if not found then return null; end if;
  perform intern.portal_melde(p.mandant, jetzt,
    case new.schluessel when 'gemeinde' then 'gesuch_eingereicht' else 'netz_angemeldet' end,
    p.kontakt_id, new.schluessel || ':' || p.id, p.objekt_id, null, p.id);
  return null;
end
$$;
drop trigger if exists zz_portal on public.projekt_schritte;
create trigger zz_portal after insert or update of stand, eingereicht_am, geloescht_am on public.projekt_schritte
  for each row execute function intern.portal_aus_schritt();

-- ---------- Material bestellt, Montage abgeschlossen (Projekt) ----------
create or replace function intern.portal_aus_projekt() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  mat_jetzt boolean := coalesce(new.material_status, '') in ('bestellt', 'lager');
  mat_vorher boolean := coalesce(old.material_status, '') in ('bestellt', 'lager');
  bau_jetzt boolean := coalesce(new.bau_status, '') in ('ibn', 'fertig');
  bau_vorher boolean := coalesce(old.bau_status, '') in ('ibn', 'fertig');
begin
  -- «Bestellt» sagen wir nur, wenn wirklich bestellt wurde; Ware direkt ab Lager meldet nichts Neues.
  if mat_jetzt is distinct from mat_vorher and (not mat_jetzt or new.material_status = 'bestellt') then
    perform intern.portal_melde(new.mandant, mat_jetzt, 'material_bestellt', new.kontakt_id, 'material:' || new.id,
      new.objekt_id, null, new.id);
  end if;
  if bau_jetzt is distinct from bau_vorher then
    perform intern.portal_melde(new.mandant, bau_jetzt, 'montage_fertig', new.kontakt_id, 'montage:' || new.id,
      new.objekt_id, null, new.id);
  end if;
  return null;
end
$$;
drop trigger if exists zz_portal on public.projekte;
create trigger zz_portal after update of material_status, bau_status on public.projekte
  for each row execute function intern.portal_aus_projekt();

-- ---------- In Betrieb (Anlage entsteht mit der IBN) ----------
create or replace function intern.portal_aus_anlage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  jetzt boolean := new.ibn_am is not null and new.geloescht_am is null;
  vorher boolean := tg_op = 'UPDATE' and old.ibn_am is not null and old.geloescht_am is null;
  v_kontakt uuid;
begin
  if jetzt is not distinct from vorher or (tg_op = 'INSERT' and new.alt_id is not null) then return null; end if;
  select coalesce((select p.kontakt_id from public.projekte p where p.id = new.projekt_id),
                  (select o.kontakt_id from public.objekte o where o.id = new.objekt_id)) into v_kontakt;
  perform intern.portal_melde(new.mandant, jetzt, 'in_betrieb', v_kontakt, 'betrieb:' || new.id,
    new.objekt_id, null, new.projekt_id);
  return null;
end
$$;
drop trigger if exists zz_portal on public.anlagen;
create trigger zz_portal after insert or update of ibn_am, geloescht_am on public.anlagen
  for each row execute function intern.portal_aus_anlage();

select intern.mandatslogik_einrichten();
