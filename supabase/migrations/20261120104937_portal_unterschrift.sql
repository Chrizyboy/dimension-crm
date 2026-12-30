-- Kundenportal Stufe 1 Teil 3 (Entscheid 0074): Werkvertrag im Portal verbindlich bestätigen.
--
--   * Wer eine Fassung bestätigen muss, steht in `portal_unterschriften` (eine Zeile je Person und Fassung).
--     Beim Freigeben entsteht sie für jeden Zugang des Kunden, dessen Rolle unterschreiben darf.
--   * Der Kunde bestätigt in zwei Schritten: Erklärungen anhaken und Code anfordern (`portal_unterschrift_code`),
--     dann Code eingeben (`portal_unterschreiben`). Der Code gilt nur für diese Person und diese Fassung, einmal.
--   * Abgeschlossen ist der Vertrag erst, wenn alle Zeilen der Fassung unterzeichnet sind. Dann setzt die Datenbank
--     den Werkvertrag auf «unterschrieben», genau einmal.
--   * Wer den Vertrag im CRM von Hand als unterschrieben erfasst (Papier), schliesst die offenen Zeilen mit Weg
--     «papier». Portal und Papier verarbeiten darum nie doppelt.
--   * Eigener Schalter `einstellungen.portal.unterschrift.aktiv` (Standard aus): Das Portal kann laufen, ohne dass
--     schon jemand darin unterschreibt.

update public.einstellungen
   set wert = jsonb_build_object('unterschrift', jsonb_build_object(
         'aktiv', false,
         'arten', jsonb_build_array('werkvertrag'),
         'kanal', 'sms',
         'sms_absender', 'Halora',
         'erklaerungen', jsonb_build_object(
           'de', jsonb_build_object(
             'zustimmung', 'Ich habe den Werkvertrag und die Bedingungen gelesen und bin damit einverstanden.',
             'berechtigung', 'Ich bin berechtigt, diesen Vertrag in der angegebenen Funktion abzuschliessen.'),
           'fr', jsonb_build_object(
             'zustimmung', 'J’ai lu le contrat d’entreprise et les conditions et je les accepte.',
             'berechtigung', 'Je suis autorisé(e) à conclure ce contrat dans la fonction indiquée.')),
         'sms', jsonb_build_object(
           'de', '{absender}: Ihr Code für den Werkvertrag {nummer} lautet {code}. Er gilt {min} Minuten. Geben Sie ihn niemandem weiter.',
           'fr', '{absender} : votre code pour le contrat {nummer} est {code}. Valable {min} minutes. Ne le communiquez à personne.')
       )) || wert
 where schluessel = 'portal';

create table public.portal_unterschriften (
  id uuid primary key default gen_random_uuid(),
  fassung_id uuid not null references public.dokument_fassungen (id),
  zugang_id uuid references public.portal_zugaenge (id),
  kontakt_id uuid not null references public.kontakte (id),
  name text not null,
  funktion text not null default 'eigentuemer',
  status text not null default 'offen' check (status in ('offen', 'unterzeichnet', 'entfallen')),
  weg text check (weg in ('portal', 'papier')),
  -- Was die Person bestätigt hat: Wortlaut der Erklärungen, Sprache, Zeit. Nie der Code.
  erklaerungen jsonb,
  kanal text check (kanal in ('mail', 'sms')),
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  unterzeichnet_am timestamptz,
  erfasst_von uuid references public.personen (id),
  check (status <> 'unterzeichnet' or (unterzeichnet_am is not null and weg is not null and sha256 is not null))
);
create index portal_unterschriften_fassung on public.portal_unterschriften (fassung_id);
select intern.richte_fachtabelle_ein('portal_unterschriften');
select intern.richte_mandat_ein('portal_unterschriften');
-- Je Person und Fassung höchstens eine laufende Zeile (der Papierkorb kommt mit richte_fachtabelle_ein).
create unique index portal_unterschriften_person on public.portal_unterschriften (fassung_id, zugang_id)
  where geloescht_am is null and zugang_id is not null and status <> 'entfallen';
-- Schreiben nur über die Funktionen unten.
drop policy if exists anlegen on public.portal_unterschriften;
drop policy if exists aendern on public.portal_unterschriften;

create or replace function intern.mandatstabellen()
returns text[]
language sql
immutable
as $$
  select array[
    'kontakte', 'objekte', 'verkaufschancen', 'offerten', 'kalkulationen', 'projekte', 'werkvertraege', 'zahlungsplan',
    'einsaetze', 'rapporte', 'nachtraege', 'baustellen_meldungen', 'rechnungen', 'rechnung_zahlungen',
    'service_faelle', 'garantiefaelle', 'anlagen', 'wartungsvertraege', 'wartung_angebote', 'aufgaben',
    'ausgangskorb', 'kalender_eintraege', 'aktivitaeten', 'dokumente', 'grossprojekte', 'ausschreibungen',
    'anschreiben', 'eingangsrechnungen', 'kreditor_zahlungen', 'bestellungen', 'lager_bestellliste',
    'erwartete_eingaenge', 'material_zahlungen', 'fixkosten', 'konto_buchungen', 'zahllaeufe', 'mwst_abrechnungen',
    'monatsabschluesse', 'finanz_konten', 'finanz_einstellungen', 'spesen', 'spesen_auszahlungen', 'kampagnen',
    'marketing_kampagnen', 'newsletter', 'social_posts', 'lead_einkauf', 'empfehlungen', 'bewertungsanfragen',
    'eturnity_eingang', 'posteingang', 'firmen', 'fahrzeuge',
    'werbe_kampagnen', 'werbe_kosten', 'anfrage_stufen', 'werbe_entscheide',
    'marketing_plaene', 'marketing_plan_aufgaben', 'marketing_plan_kosten', 'website_zahlen',
    'portal_zugaenge', 'portal_rollen', 'dokument_fassungen', 'portal_ereignisse', 'portal_unterschriften'
  ]::text[]
$$;

/** Eine geleistete Unterschrift bleibt, wie sie ist: kein Ändern, kein Löschen, auch nicht in den Papierkorb. */
create or replace function intern.unterschrift_fest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'unterzeichnet' then
    if tg_op = 'DELETE'
       or (to_jsonb(new) - array['geaendert_am']) is distinct from (to_jsonb(old) - array['geaendert_am']) then
      raise exception using errcode = 'P0001', message = 'unterschrift.fest';
    end if;
  end if;
  return coalesce(new, old);
end
$$;
create trigger fest before update or delete on public.portal_unterschriften
  for each row execute function intern.unterschrift_fest();

-- ---------- Hilfen ----------

/** Einstellungen der Unterschrift; `aktiv` gilt nur, wenn auch das Portal im Mandat an ist. */
create or replace function intern.portal_unterschrift_cfg(p_mandant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(e.wert -> 'unterschrift', '{}'::jsonb)
         || jsonb_build_object('aktiv', intern.portal_an(p_mandant) and coalesce((e.wert -> 'unterschrift' ->> 'aktiv')::boolean, false))
    from public.einstellungen e where e.schluessel = 'portal'
$$;

/** Darf dieser Zugang für das Gebäude unterschreiben? Ohne Gebäude am Dokument reicht eine solche Rolle irgendwo. */
create or replace function intern.portal_darf_unterschreiben(p_zugang uuid, p_objekt uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.portal_rollen r
      join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
     where r.zugang_id = p_zugang and r.geloescht_am is null
       and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
       and (p_objekt is null or r.objekt_id = p_objekt)
       and coalesce((a.eigenschaften ->> 'unterschreiben')::boolean, false))
$$;

/** Stand einer Fassung: offen, teil (einige haben unterzeichnet) oder unterzeichnet (alle, mindestens eine Person). */
create or replace function intern.portal_fassung_stand(p_fassung uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
           when count(*) filter (where u.status = 'unterzeichnet') = 0 then 'offen'
           when count(*) filter (where u.status = 'offen') > 0 then 'teil'
           else 'unterzeichnet'
         end
    from public.portal_unterschriften u
   where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'
$$;

/** Wer hat unterzeichnet, wer noch nicht: für die Kundensicht und die Antwort nach der Bestätigung. */
create or replace function intern.portal_unterzeichner(p_fassung uuid, p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'funktion', u.funktion, 'am', u.unterzeichnet_am,
           'weg', u.weg, 'ich', u.zugang_id is not distinct from p_zugang) order by u.erstellt_am, u.name), '[]')
    from public.portal_unterschriften u
   where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'
$$;

-- ---------- Wer muss unterschreiben ----------

/** Legt beim Freigeben für jeden Zugang des Kunden, der unterschreiben darf, eine offene Zeile an. */
create or replace function intern.portal_unterzeichner_anlegen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  b record;
begin
  if new.freigegeben_am is null or new.zurueckgezogen_am is not null then return new; end if;
  if not (coalesce(intern.portal_unterschrift_cfg(new.mandant) -> 'arten', '[]'::jsonb) ? new.art) then return new; end if;
  select * into b from intern.portal_bezug(new.art, new.bezug_id);
  if b.kontakt_id is null then return new; end if;
  insert into public.portal_unterschriften (fassung_id, zugang_id, kontakt_id, name, mandant)
  select new.id, z.id, z.kontakt_id, intern.kontaktname(k), new.mandant
    from public.portal_zugaenge z join public.kontakte k on k.id = z.kontakt_id
   where z.kontakt_id = b.kontakt_id and z.mandant = new.mandant and z.geloescht_am is null and z.status <> 'gesperrt'
     and intern.portal_darf_unterschreiben(z.id, b.objekt_id)
  on conflict do nothing;
  return new;
end
$$;
create trigger zz_unterzeichner after insert on public.dokument_fassungen
  for each row execute function intern.portal_unterzeichner_anlegen();

/**
 * Zurückziehen: Eine abgeschlossene Fassung (alle haben unterzeichnet) bleibt. Sonst entfallen die offenen Zeilen
 * und die noch gültigen Codes dieser Fassung.
 */
create or replace function intern.portal_unterschrift_bei_rueckzug() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.zurueckgezogen_am is null or old.zurueckgezogen_am is not null then return new; end if;
  if tg_when = 'BEFORE' then
    if intern.portal_fassung_stand(new.id) = 'unterzeichnet' then
      raise exception using errcode = 'P0001', message = 'fassung.unterzeichnet';
    end if;
    return new;
  end if;
  update public.portal_unterschriften set status = 'entfallen'
   where fassung_id = new.id and status = 'offen' and geloescht_am is null;
  update intern.portal_codes set verbraucht_am = now()
   where zweck = 'unterschrift' and bezug = new.id::text and verbraucht_am is null;
  return new;
end
$$;
create trigger aa_unterschrift_pruefen before update on public.dokument_fassungen
  for each row execute function intern.portal_unterschrift_bei_rueckzug();
create trigger zz_unterschrift_entfaellt after update on public.dokument_fassungen
  for each row execute function intern.portal_unterschrift_bei_rueckzug();

/** Weitere Person, die unterschreiben muss (z. B. Ehepartner mit eigenem Zugang). Nur solange die Fassung gilt. */
create or replace function public.portal_unterzeichner_setzen(p_fassung uuid, p_zugang uuid, p_funktion text default 'eigentuemer')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  f public.dokument_fassungen;
  z public.portal_zugaenge;
  id uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into f from public.dokument_fassungen
   where dokument_fassungen.id = p_fassung and geloescht_am is null and freigegeben_am is not null and zurueckgezogen_am is null
     for update;
  if not found then raise exception using errcode = 'P0002', message = 'fassung.unbekannt'; end if;
  if intern.portal_fassung_stand(f.id) = 'unterzeichnet' then
    raise exception using errcode = 'P0001', message = 'fassung.unterzeichnet';
  end if;
  select * into z from public.portal_zugaenge where portal_zugaenge.id = p_zugang and geloescht_am is null and mandant = f.mandant;
  if not found then raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt'; end if;
  select u.id into id from public.portal_unterschriften u
   where u.fassung_id = f.id and u.zugang_id = z.id and u.geloescht_am is null and u.status <> 'entfallen';
  if id is not null then return id; end if;
  insert into public.portal_unterschriften (fassung_id, zugang_id, kontakt_id, name, funktion, mandant)
  select f.id, z.id, z.kontakt_id, intern.kontaktname(k), coalesce(nullif(trim(p_funktion), ''), 'eigentuemer'), f.mandant
    from public.kontakte k where k.id = z.kontakt_id
  returning portal_unterschriften.id into id;
  return id;
end
$$;
revoke execute on function public.portal_unterzeichner_setzen(uuid, uuid, text) from public, anon;
grant execute on function public.portal_unterzeichner_setzen(uuid, uuid, text) to authenticated;

/** Nimmt eine Person wieder heraus, solange sie nicht unterzeichnet hat. */
create or replace function public.portal_unterzeichner_entfernen(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  update public.portal_unterschriften set status = 'entfallen' where id = p_id and status = 'offen' and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'unterschrift.fest'; end if;
end
$$;
revoke execute on function public.portal_unterzeichner_entfernen(uuid) from public, anon;
grant execute on function public.portal_unterzeichner_entfernen(uuid) to authenticated;

-- ---------- Abschluss ----------

/**
 * Haben alle unterzeichnet, ist der Vertrag geschlossen: Werkvertrag auf «unterschrieben», Vermerk beim Kunden,
 * Glocke an die Zuständigen. Wirkt genau einmal, weil ein unterschriebener Vertrag übersprungen wird.
 */
create or replace function intern.portal_abschluss_pruefen(p_fassung uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  f public.dokument_fassungen;
  w public.werkvertraege;
  heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  select * into f from public.dokument_fassungen where id = p_fassung;
  if f.art <> 'werkvertrag' or intern.portal_fassung_stand(f.id) <> 'unterzeichnet' then return; end if;
  select * into w from public.werkvertraege where id = f.bezug_id and geloescht_am is null for update;
  if not found or w.status in ('unterschrieben', 'storniert') then return; end if;
  update public.werkvertraege
     set status = 'unterschrieben', unterschrieben_am = heute,
         unterschrift = coalesce(unterschrift, '{}'::jsonb)
           || jsonb_build_object('weg', 'portal', 'fassung', f.fassung, 'fassung_id', f.id, 'am', now())
   where id = w.id;
  if w.projekt_id is not null then
    update public.projekte set unterzeichnet_am = heute where id = w.projekt_id;
  end if;
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    'Werkvertrag ' || w.nummer || ': im Kundenportal unterzeichnet (Fassung ' || f.fassung || ')',
    jsonb_build_object('werkvertrag_id', w.id, 'fassung_id', f.id, 'status', 'unterschrieben'));
  perform intern.glocke(
    array[(select k.betreuer_id from public.kontakte k where k.id = w.kontakt_id),
          (select p.verantwortlich_id from public.projekte p where p.id = w.projekt_id), f.freigegeben_von],
    'ok', 'Werkvertrag im Portal unterzeichnet', 'Contrat signé dans le portail',
    'Werkvertrag ' || w.nummer || ' ist verbindlich abgeschlossen.', 'Le contrat ' || w.nummer || ' est conclu.',
    '/workcontracts?vertrag=' || w.id);
end
$$;

/**
 * Papierweg: Wird der Werkvertrag im CRM von Hand als unterschrieben erfasst, gelten die offenen Zeilen der
 * gültigen Fassung als auf Papier unterzeichnet. Kommt danach noch eine Bestätigung im Portal, ändert sie nichts.
 */
create or replace function intern.portal_unterschrift_papier() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'unterschrieben' or old.status = 'unterschrieben' then return new; end if;
  if new.unterschrift ->> 'weg' = 'portal' then return new; end if;
  update public.portal_unterschriften u
     set status = 'unterzeichnet', weg = 'papier', sha256 = f.sha256,
         unterzeichnet_am = coalesce(new.unterschrieben_am::timestamptz, now()),
         erfasst_von = intern.meine_person_id()
    from public.dokument_fassungen f
   where f.id = u.fassung_id and f.art = 'werkvertrag' and f.bezug_id = new.id
     and f.freigegeben_am is not null and f.zurueckgezogen_am is null and f.geloescht_am is null
     and u.status = 'offen' and u.geloescht_am is null;
  return new;
exception when others then
  -- Der Ablauf im CRM geht immer vor: scheitert das Nachführen, bleibt die Zeile offen.
  raise warning 'portal_unterschrift_papier: %', sqlerrm;
  return new;
end
$$;
create trigger zz_portal_papier after update of status on public.werkvertraege
  for each row execute function intern.portal_unterschrift_papier();

/**
 * Dokumente eines Zugangs wie bisher, dazu jene, bei denen die Person ausdrücklich als Unterzeichnerin eingetragen
 * ist (Ehepartner oder Miteigentümerin mit eigenem Kontakt). Die Rolle mit «preise» am Gebäude braucht es weiterhin.
 */
create or replace function intern.portal_dokumente_fuer(p_zugang uuid)
returns table (id uuid, art text, titel text, fassung integer, freigegeben_am timestamptz, annahme_bis timestamptz,
  offen boolean, objekt_id uuid, speicher_pfad text, sha256 text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.art, f.titel, f.fassung, f.freigegeben_am, f.annahme_bis,
         f.annahme_bis is null or f.annahme_bis > now(), b.objekt_id, f.speicher_pfad, f.sha256
    from public.portal_zugaenge z
    join public.dokument_fassungen f on f.mandant = z.mandant and f.art in ('offerte', 'werkvertrag')
     and f.freigegeben_am is not null and f.zurueckgezogen_am is null and f.geloescht_am is null
    cross join lateral intern.portal_bezug(f.art, f.bezug_id) b
   where z.id = p_zugang and z.geloescht_am is null
     and (b.kontakt_id = z.kontakt_id or exists (
           select 1 from public.portal_unterschriften u
            where u.fassung_id = f.id and u.zugang_id = z.id and u.geloescht_am is null and u.status <> 'entfallen'))
     and (b.objekt_id is null or exists (
           select 1 from public.portal_rollen r
             join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
            where r.zugang_id = z.id and r.objekt_id = b.objekt_id and r.geloescht_am is null
              and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
              and coalesce((a.eigenschaften ->> 'preise')::boolean, false)))
     and (b.objekt_id is not null or exists (
           select 1 from public.portal_rollen r
             join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
            where r.zugang_id = z.id and r.geloescht_am is null
              and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
              and coalesce((a.eigenschaften ->> 'preise')::boolean, false)))
$$;

-- ---------- Aus dem Portal (nur der Server) ----------

/**
 * Schritt 2 im Portal: Die Person hat beide Erklärungen angehakt und fordert den Bestätigungscode an. Gibt dem
 * Server Empfänger, Kanal und Code zurück (nie dem Browser). `senden = false` mit Grund, wenn es nicht geht.
 */
create or replace function public.portal_unterschrift_code(p_token text, p_fassung uuid, p_erklaerungen jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  k public.kontakte;
  d record;
  u public.portal_unterschriften;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  uc jsonb;
  b record;
  kanal text;
  an text;
  code text;
  minuten integer;
begin
  select * into z from public.portal_zugaenge where id = z_id;
  uc := intern.portal_unterschrift_cfg(z.mandant);
  if not coalesce((uc ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if not (coalesce(uc -> 'arten', '[]'::jsonb) ? d.art) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  if not d.offen then raise exception using errcode = 'P0001', message = 'portal.frist_vorbei'; end if;
  if coalesce((p_erklaerungen ->> 'zustimmung')::boolean, false) is not true
     or coalesce((p_erklaerungen ->> 'berechtigung')::boolean, false) is not true then
    raise exception using errcode = 'P0001', message = 'portal.erklaerung_fehlt';
  end if;

  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.geloescht_am is null and x.status <> 'entfallen' for update;
  if not found then
    -- Zugang erst nach der Freigabe eingeladen: die Zeile entsteht jetzt, wenn die Rolle unterschreiben darf.
    if not intern.portal_darf_unterschreiben(z_id, d.objekt_id) then
      raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
    end if;
    select * into k from public.kontakte where id = z.kontakt_id;
    insert into public.portal_unterschriften (fassung_id, zugang_id, kontakt_id, name, mandant)
    values (p_fassung, z_id, z.kontakt_id, intern.kontaktname(k), z.mandant) returning * into u;
  end if;
  if u.status = 'unterzeichnet' then return jsonb_build_object('senden', false, 'grund', 'unterzeichnet'); end if;

  if (select count(*) from intern.portal_codes c
       where c.zugang_id = z_id and c.zweck = 'unterschrift' and c.erstellt_am > now() - interval '1 hour')
     >= coalesce((cfg ->> 'codes_pro_stunde')::int, 5) then
    perform intern.portal_vermerk(z_id, 'system', 'code_gebremst');
    return jsonb_build_object('senden', false, 'grund', 'gebremst');
  end if;

  select * into k from public.kontakte where id = z.kontakt_id;
  kanal := case when uc ->> 'kanal' = 'mail' then 'mail' else 'sms' end;
  if kanal = 'sms' then
    -- Der zweite Weg muss ein Handy sein. Ohne Handynummer bleibt der Papierweg.
    if not intern.ist_handy(k.telefon) then return jsonb_build_object('senden', false, 'grund', 'keine_nummer'); end if;
    an := intern.sms_nummer(k.telefon);
  else
    an := z.email;
  end if;

  minuten := coalesce((cfg ->> 'code_gueltig_min')::int, 10);
  code := lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
  update intern.portal_codes set verbraucht_am = now()
   where zugang_id = z_id and zweck = 'unterschrift' and verbraucht_am is null;
  insert into intern.portal_codes (zugang_id, zweck, bezug, kanal, code_hash, gueltig_bis)
  values (z_id, 'unterschrift', p_fassung::text, kanal, intern.portal_hash(z_id, code), now() + make_interval(mins => minuten));
  update public.portal_unterschriften
     set erklaerungen = jsonb_build_object('sprache', z.sprache, 'bestaetigt_am', now(),
           'texte', coalesce(uc -> 'erklaerungen' -> z.sprache, uc -> 'erklaerungen' -> 'de'))
   where id = u.id;
  select * into b from intern.portal_bezug(d.art, (select bezug_id from public.dokument_fassungen where id = p_fassung));
  perform intern.portal_vermerk(z_id, 'kunde', 'unterschrift_code', jsonb_build_object('fassung_id', p_fassung, 'kanal', kanal));
  return jsonb_build_object('senden', true, 'kanal', kanal, 'an', an,
    'an_kurz', case when kanal = 'sms' then '… ' || right(an, 2) else regexp_replace(an, '^(.).*(@.*)$', '\1…\2') end,
    'code', code, 'sprache', z.sprache, 'name', intern.kontaktname(k),
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''), 'gueltig_min', minuten, 'nummer', b.nummer,
    'sms_absender', coalesce(uc ->> 'sms_absender', 'Halora'),
    'text', replace(replace(replace(replace(coalesce(uc -> 'sms' ->> z.sprache, uc -> 'sms' ->> 'de', '{code}'),
      '{absender}', coalesce(cfg -> 'absender' ->> z.mandant, '')), '{nummer}', coalesce(b.nummer, '')),
      '{code}', code), '{min}', minuten::text));
end
$$;
revoke execute on function public.portal_unterschrift_code(text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.portal_unterschrift_code(text, uuid, jsonb) to service_role;

/**
 * Schritt 3 im Portal: Code prüfen und verbindlich bestätigen. Zweimal gedrückt oder die Verbindung bricht ab:
 * Die zweite Anfrage bekommt dieselbe Antwort, ohne dass etwas doppelt geschieht. Falscher Code zählt als Versuch.
 */
create or replace function public.portal_unterschreiben(p_token text, p_fassung uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  f public.dokument_fassungen;
  u public.portal_unterschriften;
  d record;
  c intern.portal_codes;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  -- Die Fassung sperren: gleichzeitige Bestätigungen und ein Rückzug laufen nacheinander.
  select * into f from public.dokument_fassungen where id = p_fassung and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.geloescht_am is null and x.status <> 'entfallen' for update;
  if found and u.status = 'unterzeichnet' then
    return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
      'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
  end if;
  if not coalesce((intern.portal_unterschrift_cfg(z.mandant) ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found or u.id is null then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if not d.offen then raise exception using errcode = 'P0001', message = 'portal.frist_vorbei'; end if;
  if u.erklaerungen is null then raise exception using errcode = 'P0001', message = 'portal.erklaerung_fehlt'; end if;

  select * into c from intern.portal_codes
   where zugang_id = z_id and zweck = 'unterschrift' and bezug = p_fassung::text and verbraucht_am is null and gueltig_bis > now()
   order by erstellt_am desc limit 1 for update;
  if not found then return jsonb_build_object('ok', false, 'grund', 'code'); end if;
  if c.code_hash is distinct from intern.portal_hash(z_id, regexp_replace(coalesce(p_code, ''), '\D', '', 'g')) then
    update intern.portal_codes
       set versuche = versuche + 1,
           verbraucht_am = case when versuche + 1 >= coalesce((cfg ->> 'code_versuche')::int, 5) then now() end
     where id = c.id;
    perform intern.portal_vermerk(z_id, 'kunde', 'code_falsch', jsonb_build_object('fassung_id', p_fassung));
    return jsonb_build_object('ok', false, 'grund', 'code');
  end if;
  update intern.portal_codes set verbraucht_am = now() where id = c.id;
  update public.portal_unterschriften
     set status = 'unterzeichnet', weg = 'portal', kanal = c.kanal, sha256 = f.sha256, unterzeichnet_am = now()
   where id = u.id;
  perform intern.portal_vermerk(z_id, 'kunde', 'unterzeichnet',
    jsonb_build_object('fassung_id', p_fassung, 'fassung', f.fassung, 'kanal', c.kanal));
  perform intern.portal_abschluss_pruefen(f.id);
  return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
    'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
end
$$;
revoke execute on function public.portal_unterschreiben(text, uuid, text) from public, anon, authenticated;
grant execute on function public.portal_unterschreiben(text, uuid, text) to service_role;

-- ---------- Kundensicht ----------

/** Kundensicht mit Dokumenten und, wo unterschrieben wird, dem Stand der Unterschriften. */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', d.offen and coalesce(ich.status, 'offen') = 'offen'
                         and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)),
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true), '[]'))
$$;

select intern.mandatslogik_einrichten();
