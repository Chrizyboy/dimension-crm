-- Halora-Korrekturen aus dem Probelauf vom 29.12.2026 (erfundene Fälle im Mandat Halora):
--  1. Automations-Texte nennen im Mandat Halora die eigene Firma statt «Dimension Solaire».
--  2. Die Empfehlungs-Gutschrift löst auch aus, wenn «Auftrag erstellen» das Projekt gleich mit Unterschrift anlegt.
--  3. Die Aufgabe «Erstkontakt innert 24 h» schliesst sich, sobald der erste Kontakt erfasst ist.
-- Nichts davon ändert die Bedienung; Dimension Solaire bleibt unverändert.

-- ===== 1. Firmenname je Mandat in Vorlagen =====
-- Vorlagen (Automationen) sind gemeinsame Konfiguration und für Dimension Solaire geschrieben. Für einen Datensatz
-- eines anderen Mandats werden Name, Mail-Adresse und Website in der VORLAGE getauscht, bevor die Platzhalter
-- gefüllt werden. Was Kundinnen, Kunden oder Mitarbeitende selbst schreiben, bleibt so unberührt.

/** Tauscht in einer Vorlage Name, Mail und Website von Dimension Solaire gegen jene des Mandats. */
create or replace function intern.marke_im_text(p_text text, p_mandant text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  d public.mandanten;
  m public.mandanten;
  t text := p_text;
  host_d text;
  host_m text;
begin
  if p_text is null or p_mandant is null or p_mandant = 'dimension' then return p_text; end if;
  select * into d from public.mandanten where schluessel = 'dimension';
  select * into m from public.mandanten where schluessel = p_mandant;
  if d.schluessel is null or m.schluessel is null then return p_text; end if;
  t := replace(t, d.name, m.name);
  if nullif(d.email, '') is not null and nullif(m.email, '') is not null then t := replace(t, d.email, m.email); end if;
  host_d := regexp_replace(coalesce(d.website, ''), '^https?://', '');
  host_m := regexp_replace(coalesce(m.website, ''), '^https?://', '');
  if host_d <> '' and host_m <> '' then
    -- Nur die blosse Adresse: Unterseiten (…/de/termin/) gibt es auf der anderen Website nicht.
    t := regexp_replace(t, regexp_replace(host_d, '([.\-])', '\\\1', 'g') || '(?!/[[:alnum:]])', host_m, 'g');
  end if;
  return t;
end
$function$;

/** Mandat eines Datensatzes (Tabelle + ID); null, wenn die Tabelle kein Mandat führt oder es den Datensatz nicht gibt. */
create or replace function intern.mandant_von(p_tabelle text, p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  m text;
begin
  if p_tabelle is null or p_id is null or not exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = p_tabelle and column_name = 'mandant') then
    return null;
  end if;
  execute format('select mandant from public.%I where id = $1', p_tabelle) into m using p_id;
  return m;
end
$function$;

-- Bisher «immutable»; liest jetzt das Mandat des Datensatzes aus dem Kontext (tabelle, id).
create or replace function intern.automation_text(p_vorlage text, p_kontext jsonb)
returns text
language sql
stable
set search_path = ''
as $function$
  select intern.as_text(
    intern.marke_im_text(p_vorlage, intern.mandant_von(p_kontext ->> 'tabelle', nullif(p_kontext ->> 'id', '')::uuid)),
    coalesce(p_kontext -> 'platzhalter', '{}'))
$function$;

revoke execute on function intern.marke_im_text(text, text) from public, anon;
revoke execute on function intern.mandant_von(text, uuid) from public, anon;
grant execute on function intern.marke_im_text(text, text) to authenticated, service_role;
grant execute on function intern.mandant_von(text, uuid) to authenticated, service_role;

-- ===== 2. Empfehlung: Gutschrift auch beim Anlegen des Projekts =====
create or replace function intern.provision_bei_vertrag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  emp public.empfehlungen;
  pct numeric;
  betrag bigint;
begin
  -- Auch beim Anlegen: «Auftrag erstellen» legt das Projekt gleich mit Unterschrift an. Übernommenes (alt_id) nie.
  if new.unterzeichnet_am is null or new.verkaufschance_id is null or new.alt_id is not null then return new; end if;
  if tg_op = 'UPDATE' and old.unterzeichnet_am is not null then return new; end if;
  select * into emp from public.empfehlungen where verkaufschance_id = new.verkaufschance_id and status = 'lead'
     and geloescht_am is null;
  if not found then return new; end if;
  select nullif(r.angaben ->> 'provision_prozent', '')::numeric into pct from public.kontakt_rollen r
   where r.kontakt_id = emp.empfehler_id and r.rolle = 'vermittler' and r.aktiv and r.geloescht_am is null;
  if pct is null or pct <= 0 then return new; end if;
  betrag := round(coalesce(new.vertragswert_rappen, 0) / (1 + public.mwst_satz() / 100) * pct / 100);
  update public.empfehlungen set status = 'auftrag', projekt_id = new.id, gutschrift_rappen = betrag,
         gutschrift_am = new.unterzeichnet_am
   where id = emp.id;
  return new;
end
$function$;

create or replace function intern.empfehlung_bei_vertrag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  e jsonb := coalesce((select wert from public.einstellungen where schluessel = 'empfehlung'), '{}');
  emp public.empfehlungen;
  k public.kontakte;
  betrag bigint := coalesce((e ->> 'gutschrift_rappen')::bigint, 0);
  spr text;
  v_ausgang uuid;
  v_wer uuid[] := intern.automation_empfaenger('["rolle:buchhaltung", "rolle:admin"]'::jsonb, '{}'::jsonb);
  v_vorher text;
begin
  -- Auch beim Anlegen: «Auftrag erstellen» legt das Projekt gleich mit Unterschrift an. Übernommenes (alt_id) nie.
  if new.unterzeichnet_am is null or new.verkaufschance_id is null or new.alt_id is not null then return new; end if;
  if tg_op = 'UPDATE' and old.unterzeichnet_am is not null then return new; end if;
  select * into emp from public.empfehlungen where verkaufschance_id = new.verkaufschance_id and status = 'lead'
     and geloescht_am is null;
  if not found then return new; end if;
  select * into k from public.kontakte where id = emp.empfehler_id;
  spr := coalesce(k.sprache, 'de');
  if k.email is not null and not coalesce(k.werbesperre, false) then
    -- Absender ist die verantwortliche Person, nicht wer gerade unterschreibt: wie bei Automationen erlaubt.
    v_vorher := current_setting('intern.automation', true);
    perform set_config('intern.automation', 'an', true);
    v_ausgang := public.ausgang_anlegen(jsonb_build_object(
      'art', 'empfehlung_dank', 'an', k.email, 'sprache', spr, 'kontakt_id', k.id,
      'absender_person_id', coalesce(new.verantwortlich_id, v_wer[1]),
      'bezug_tabelle', 'empfehlungen', 'bezug_id', emp.id, 'schluessel', 'empfehlung_dank:' || emp.id,
      'betreff', e #>> array['dank_mail', spr, 'betreff'],
      'text', intern.empfehlung_text(e #>> array['dank_mail', spr, 'text'], jsonb_build_object(
        'Anrede', intern.anrede_text(k.vorname, k.nachname, spr), 'Gutschrift', intern.chf_text(betrag),
        'Absender', coalesce((select name from public.personen where id = coalesce(new.verantwortlich_id, v_wer[1])), '')))));
    perform set_config('intern.automation', coalesce(v_vorher, ''), true);
  end if;
  update public.empfehlungen set status = 'auftrag', projekt_id = new.id, gutschrift_rappen = betrag,
         gutschrift_am = new.unterzeichnet_am, dank_ausgang_id = v_ausgang
   where id = emp.id;
  insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id)
  select 'Gutschrift Empfehlung vormerken: ' || intern.kontaktname(k), intern.chf_text(betrag) || ' für die Empfehlung von '
           || coalesce(new.nummer, '') || '. Mit der nächsten Wartung oder Rechnung verrechnen, dann unter Marketing › Empfehlungen als ausbezahlt markieren.',
         (now() at time zone 'Europe/Zurich')::date + 7, x, 'kontakte', k.id
    from unnest(v_wer) x;
  return new;
end
$function$;

drop trigger if exists empfehlung_a_provision on public.projekte;
create trigger empfehlung_a_provision after insert or update of unterzeichnet_am on public.projekte
  for each row execute function intern.provision_bei_vertrag();
drop trigger if exists empfehlung_vertrag on public.projekte;
create trigger empfehlung_vertrag after insert or update of unterzeichnet_am on public.projekte
  for each row execute function intern.empfehlung_bei_vertrag();

-- ===== 3. Erstkontakt erfasst: Aufgabe aus «Neuer Lead» ist erledigt =====
create or replace function intern.lead_erstkontakt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.verkaufschance_id is not null and new.geloescht_am is null
     and new.art in ('anruf', 'mail', 'sms', 'besuch', 'brief') and coalesce(new.richtung, 'aus') = 'aus' then
    update public.verkaufschancen set erstkontakt_am = new.zeitpunkt
     where id = new.verkaufschance_id and (erstkontakt_am is null or erstkontakt_am > new.zeitpunkt);
    -- Die Aufgabe «Erstkontakt innert 24 h» stammt aus der Automation «Neuer Lead». Mit dem ersten Kontakt ist sie
    -- erledigt; sonst steht Erledigtes weiter auf «Mein Tag».
    update public.aufgaben a
       set erledigt_am = now(), erledigt_von = coalesce(new.person_id, intern.meine_person_id()),
           erledigt_notiz = 'Erstkontakt erfasst'
     where a.bezug_tabelle = 'verkaufschancen' and a.bezug_id = new.verkaufschance_id
       and a.erledigt_am is null and a.geloescht_am is null
       and a.lauf_id in (select l.id from public.automation_laeufe l
                           join public.automationen au on au.id = l.automation_id
                          where au.vorlage = 'lead_neu');
  end if;
  return new;
end
$function$;

-- ===== 4. Firma je Mandat =====
-- Bisher bekam jeder Auftrag die Firma des Standorts (Muri = Dimension Solaire GmbH), auch im Mandat Halora. Weil
-- «firmen» je Mandat getrennt ist, blieb dort die Rechnungsliste leer und der Werkvertrag ohne Firmenangaben.
--  a) Neue Aufträge und Rechnungen nehmen die Firma des Mandats.
--  b) Belege, die eine Firma des anderen Mandats tragen (vor dem Umzug von Dimension Solaire gestellt), bleiben, wie
--     sie sind, und sind mit ihren Firmenangaben lesbar. Die Firma selbst bleibt im anderen Mandat unsichtbar.

/** Firma des Mandats, wenn die gegebene Firma nicht zu diesem Mandat gehört; ohne eigene Firma bleibt die gegebene. */
create or replace function intern.firma_im_mandat(p_firma uuid, p_mandant text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when p_mandant is null then p_firma
    when exists (select 1 from public.firmen f where f.id = p_firma and f.mandant = p_mandant) then p_firma
    else coalesce((select f.id from public.firmen f
                    where f.mandant = p_mandant and f.geloescht_am is null order by f.kuerzel limit 1), p_firma)
  end
$function$;

/**
 * Firmenangaben für einen Beleg: die eigene Firma, oder eine des anderen Mandats, wenn ein Beleg (Rechnung,
 * Werkvertrag) des aktiven Mandats sie trägt. Liest über die Mandate hinweg, darum Ausnahme in der Mandatslogik.
 */
create or replace function public.firma_fuer_beleg(p_firma uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select to_jsonb(f) - 'alt_daten' from public.firmen f
   where f.id = p_firma
     and (auth.uid() is null or (select intern.hat_recht('basis')))
     and (intern.mandant() is null or f.mandant = intern.mandant()
          or exists (select 1 from public.rechnungen r where r.firma_id = f.id and r.mandant = intern.mandant())
          or exists (select 1 from public.werkvertraege w where w.firma_id = f.id and w.mandant = intern.mandant()))
$function$;

revoke execute on function intern.firma_im_mandat(uuid, text) from public, anon;
revoke execute on function public.firma_fuer_beleg(uuid) from public, anon;
grant execute on function intern.firma_im_mandat(uuid, text) to authenticated, service_role;
grant execute on function public.firma_fuer_beleg(uuid) to authenticated, service_role;

create or replace function intern.mandatslogik_ausnahme(p_oid oid)
returns boolean
language sql
stable
as $function$
  select p.proname in ('mandant', 'mandant_setzen', 'meine_mandate', 'mandant_wechseln', 'kunde_mandant_setzen',
                       'mandat_verschieben', 'firma_fuer_beleg')
      or pg_get_functiondef(p.oid) ~* '(vault\.|\mnet\.|\mcron\.|storage\.|auth\.users|auth\.identities|auth\.sessions|supabase_migrations|(alter|create|drop)\s+(table|policy|trigger|index|function|role))'
    from pg_proc p where p.oid = p_oid
$function$;

create or replace function intern.firma_fuer(p_projekt uuid, p_sprache text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $function$
  select intern.firma_im_mandat(coalesce(
    (select w.firma_id from public.werkvertraege w where w.projekt_id = p_projekt and w.geloescht_am is null
        and w.status <> 'storniert' and w.firma_id is not null order by w.erstellt_am desc limit 1),
    (select s.firma_id from public.projekte p join public.standorte s on s.id = p.standort_id where p.id = p_projekt),
    (select id from public.firmen where kuerzel = case when p_sprache = 'fr' then 'sarl' else 'gmbh' end),
    (select id from public.firmen order by kuerzel limit 1)),
    coalesce((select p.mandant from public.projekte p where p.id = p_projekt), intern.mandant()))
$function$;

CREATE OR REPLACE FUNCTION public.auftrag_erstellen(p_offerte uuid, p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  std uuid;
  spr text;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  wert bigint := nullif(p ->> 'vertragswert_rappen', '')::bigint;
  unterz date := coalesce(nullif(p ->> 'unterzeichnet_am', '')::date, current_date);
  -- Ohne «angaben» bleiben die gespeicherten Texte (z. B. Aufruf aus einer Online-Annahme).
  ang jsonb := case when p ? 'angaben' then intern.werkvertrag_angaben(p -> 'angaben') end;
  pr public.projekte;
  wv public.werkvertraege;
  firma uuid;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if o.status in ('verloren', 'archiviert') then raise exception using message = 'auftrag.offerte_verloren'; end if;
  if wert is null or wert <= 0 then raise exception using message = 'auftrag.wert_fehlt'; end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  -- Prüft die Bedingung, bevor etwas gespeichert wird (z. B. Anzahlung fehlt).
  perform 1 from public.zahlungsplan_vorschlag(wert, zahlung, 'de', unterz);
  std := coalesce(nullif(p ->> 'standort_id', '')::uuid, o.standort_id);
  spr := coalesce(nullif(p ->> 'sprache', ''), (select sprache from public.standorte where id = std), o.sprache);
  select firma_id into firma from public.standorte where id = std;
  -- Der Standort gehört zu Dimension Solaire; im Mandat Halora ist die Firma des Mandats Vertragspartnerin.
  firma := intern.firma_im_mandat(firma, o.mandant);

  update public.offerten set status = 'angenommen', entscheid = 'angenommen',
         entscheid_am = coalesce(entscheid_am, unterz), entscheid_von = intern.mein_vorname()
   where id = o.id;

  select * into pr from public.projekte where offerte_id = o.id and geloescht_am is null order by erstellt_am desc limit 1;
  if pr.id is null then
    insert into public.projekte (nummer, kontakt_id, objekt_id, offerte_id, verkaufschance_id, titel, status, standort_id,
                                 verantwortlich_id, unterzeichnet_am, vertragswert_rappen, vertrag_sprache, zahlungskonditionen,
                                 ablauf_vorlage_id)
    values (case when exists (select 1 from public.projekte where nummer = o.nummer) then o.nummer || '-A' else o.nummer end,
            o.kontakt_id, o.objekt_id, o.id, o.verkaufschance_id, o.titel, 'auftrag', std,
            o.verantwortlich_id, unterz, wert, spr, kond, intern.ablauf_fuer_offerte(o))
    returning * into pr;
  else
    update public.projekte set standort_id = std, unterzeichnet_am = unterz, vertragswert_rappen = wert,
           vertrag_sprache = spr, zahlungskonditionen = kond,
           ablauf_vorlage_id = coalesce(ablauf_vorlage_id, intern.ablauf_fuer_offerte(o))
     where id = pr.id returning * into pr;
  end if;

  if not exists (select 1 from public.zahlungsplan z where z.projekt_id = pr.id and z.geloescht_am is null
                  and (z.rechnung_nr is not null or z.bezahlt_am is not null or z.abaninja_id is not null
                       or exists (select 1 from public.rechnungen r where r.zahlungsplan_id = z.id
                                     and r.geloescht_am is null and r.status <> 'storniert'))) then
    -- Papierkorb statt Löschen: der alte Plan bleibt nachvollziehbar.
    update public.zahlungsplan set geloescht_am = now() where projekt_id = pr.id and geloescht_am is null;
    insert into public.zahlungsplan (projekt_id, bezeichnung, betrag_rappen, faellig_am)
    select pr.id, z.bezeichnung, z.betrag_rappen, z.faellig_am
      from public.zahlungsplan_vorschlag(wert, zahlung, spr, unterz, pr.baubeginn) z order by z.nr;
  end if;

  if coalesce((p ->> 'werkvertrag')::boolean, true) then
    select * into wv from public.werkvertraege
     where offerte_id = o.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
    if wv.id is null then
      insert into public.werkvertraege (nummer, offerte_id, projekt_id, kontakt_id, firma_id, sprache, betrag_rappen,
                                        status, erstellt_datum, notiz, angaben)
      values (case when exists (select 1 from public.werkvertraege where nummer = o.nummer)
                   then o.nummer || '-' || (select count(*) + 1 from public.werkvertraege where nummer like o.nummer || '%')
                   else o.nummer end,
              o.id, pr.id, o.kontakt_id, firma, spr, wert, 'erstellt', current_date, kond,
              coalesce(ang, '{}') || jsonb_build_object('zahlung', zahlung));
    elsif wv.status in ('entwurf', 'erstellt', 'versendet') then
      ang := coalesce(ang, intern.werkvertrag_angaben(wv.angaben)) || jsonb_build_object('zahlung', zahlung);
      update public.werkvertraege
         set projekt_id = pr.id, firma_id = firma, sprache = spr, betrag_rappen = wert, notiz = kond,
             angaben = ang,
             version = case when wv.status = 'versendet' or betrag_rappen is distinct from wert
                              or sprache is distinct from spr or angaben is distinct from ang
                            then version + 1 else version end,
             status = 'erstellt', versendet_am = null, erstellt_datum = current_date
       where id = wv.id;
    end if;
  end if;

  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, pr.id,
    format('Auftrag erstellt: %s · CHF %s inkl. MWST', o.nummer, to_char(wert / 100.0, 'FM999G999G990D00')),
    jsonb_build_object('offerte_id', o.id, 'projekt_id', pr.id, 'kondition', kond, 'meilenstein', true));
  return pr.id;
end
$function$;

create or replace view public.rechnungen_liste with (security_invoker = true) as
 SELECT r.id,
    r.nummer,
    r.art,
    r.status,
    r.titel,
    r.datum,
    r.faellig_am,
    r.sprache,
    r.inkl_mwst,
    r.netto_rappen,
    r.mwst_rappen,
    r.total_rappen,
    r.bezahlt_rappen,
    r.total_rappen - r.bezahlt_rappen - r.ausgebucht_rappen AS offen_rappen,
    r.bezahlt_am,
    r.mahnstufe,
    r.gemahnt_am,
    r.mahnfrist,
    r.abaninja_uuid,
    r.abaninja_status,
    r.abaninja_abgeglichen_am,
    (r.status = ANY (ARRAY['gestellt'::text, 'teilbezahlt'::text])) AND r.faellig_am < (now() AT TIME ZONE 'Europe/Zurich'::text)::date AS ueberfaellig,
    r.kontakt_id,
    intern.kontaktname(k.*) AS kunde,
    k.kundennummer,
    r.projekt_id,
    p.nummer AS projekt_nummer,
    r.zahlungsplan_id,
    r.rapport_id,
    r.wartungsvertrag_id,
    r.firma_id,
    f.kuerzel AS firma,
    r.erstellt_am,
    r.rechnung_an,
    r.kunden_referenz,
    r.versandweg,
    r.mahnsperre_bis,
    r.mahnsperre_grund,
    r.zusage_bis,
    r.erinnert_am,
    r.ausgebucht_rappen,
    r.ausgebucht_art,
    r.ausgebucht_grund,
        CASE
            WHEN r.status = ANY (ARRAY['gestellt'::text, 'teilbezahlt'::text]) THEN intern.rechnung_versendet(r.id)
            ELSE NULL::boolean
        END AS versendet,
    GREATEST((now() AT TIME ZONE 'Europe/Zurich'::text)::date - r.faellig_am, 0) AS tage_ueberfaellig,
    p.titel AS projekt_titel,
    p.verantwortlich_id AS projektleiter_id,
    ( SELECT pe.name
           FROM public.personen pe
          WHERE pe.id = p.verantwortlich_id) AS projektleiter
   FROM public.rechnungen r
     JOIN public.kontakte k ON k.id = r.kontakt_id
     LEFT JOIN LATERAL jsonb_populate_record(NULL::public.firmen, public.firma_fuer_beleg(r.firma_id)) f ON true
     LEFT JOIN public.projekte p ON p.id = r.projekt_id
  WHERE r.geloescht_am IS NULL;

create or replace view public.werkvertraege_liste with (security_invoker = true) as
 SELECT w.id,
    w.nummer,
    w.status,
    w.sprache,
    w.version,
    w.betrag_rappen,
    w.erstellt_datum,
    w.versendet_am,
    w.unterschrieben_am,
    w.notiz,
    w.offerte_id,
    w.projekt_id,
    w.kontakt_id,
    w.firma_id,
    w.geaendert_am,
    intern.kontaktname(k.*) AS name,
    k.kundennummer,
    k.anrede,
    k.vorname,
    k.nachname,
    k.firma AS kontakt_firma,
    k.email,
    k.telefon,
    ko.strasse AS kontakt_strasse,
    ko.plz AS kontakt_plz,
    ko.ort AS kontakt_ort,
    ob.strasse AS objekt_strasse,
    ob.plz AS objekt_plz,
    ob.ort AS objekt_ort,
    f.name AS firma_name,
    f.strasse AS firma_strasse,
    f.plz AS firma_plz,
    f.ort AS firma_ort,
    f.mwst_nr AS firma_mwst_nr,
    o.nummer AS offerte_nummer,
    o.titel,
    o.leistung_kwp,
    o.anzahl_module,
    o.wechselrichter,
    o.batterie,
    o.betrag_rappen AS offerte_rappen,
    o.angebot_am,
    p.nummer AS projekt_nummer,
    p.baubeginn,
    p.zahlungskonditionen,
    st.kuerzel AS standort,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('bezeichnung', z.bezeichnung, 'betrag_rappen', z.betrag_rappen, 'faellig_am', z.faellig_am, 'bezahlt_am', z.bezahlt_am) ORDER BY z.faellig_am, z.erstellt_am) AS jsonb_agg
           FROM public.zahlungsplan z
          WHERE z.projekt_id = w.projekt_id AND z.geloescht_am IS NULL), '[]'::jsonb) AS zahlungsplan,
    lower(concat_ws(' '::text, w.nummer, intern.kontaktname(k.*), ob.ort, ob.plz, o.nummer)) AS suchtext,
    w.angaben,
    f.telefon AS firma_telefon,
    f.email AS firma_email,
    ( SELECT jsonb_build_object('betrag_rappen', z.betrag_rappen, 'rechnung_nr', COALESCE(r.nummer, z.rechnung_nr), 'rechnung_id', r.id, 'rechnung_status', r.status, 'bezahlt_am', z.bezahlt_am, 'abaninja', z.abaninja_id IS NOT NULL) AS jsonb_build_object
           FROM public.zahlungsplan z
             LEFT JOIN LATERAL ( SELECT x.id,
                    x.nummer,
                    x.status
                   FROM public.rechnungen x
                  WHERE x.zahlungsplan_id = z.id AND x.geloescht_am IS NULL AND x.status <> 'storniert'::text
                  ORDER BY x.erstellt_am DESC
                 LIMIT 1) r ON true
          WHERE z.projekt_id = w.projekt_id AND z.geloescht_am IS NULL
          ORDER BY z.faellig_am, z.betrag_rappen DESC
         LIMIT 1) AS anzahlung
   FROM public.werkvertraege w
     JOIN public.kontakte k ON k.id = w.kontakt_id
     LEFT JOIN public.offerten o ON o.id = w.offerte_id
     LEFT JOIN public.projekte p ON p.id = w.projekt_id
     LEFT JOIN public.objekte ob ON ob.id = COALESCE(p.objekt_id, o.objekt_id)
     LEFT JOIN LATERAL ( SELECT x.strasse,
            x.plz,
            x.ort
           FROM public.objekte x
          WHERE x.kontakt_id = k.id AND x.geloescht_am IS NULL
          ORDER BY x.erstellt_am
         LIMIT 1) ko ON true
     LEFT JOIN public.standorte st ON st.id = COALESCE(p.standort_id, o.standort_id)
     LEFT JOIN LATERAL jsonb_populate_record(NULL::public.firmen, public.firma_fuer_beleg(COALESCE(w.firma_id, st.firma_id))) f ON true
  WHERE w.geloescht_am IS NULL;

-- Noch nicht gestellte Rechnungen und noch nicht versandte Werkverträge bekommen die Firma ihres Mandats.
-- Gestelltes, Bezahltes und Unterschriebenes bleibt unverändert.
update public.rechnungen r
   set firma_id = intern.firma_im_mandat(r.firma_id, r.mandant)
 where r.status = 'entwurf' and r.geloescht_am is null
   and r.firma_id is distinct from intern.firma_im_mandat(r.firma_id, r.mandant);
update public.werkvertraege w
   set firma_id = intern.firma_im_mandat(w.firma_id, w.mandant)
 where w.status = 'erstellt' and w.geloescht_am is null and w.firma_id is not null
   and w.firma_id is distinct from intern.firma_im_mandat(w.firma_id, w.mandant);

-- ===== 5. Keine SMS ans Festnetz =====
-- Eine Schweizer Festnetznummer kann keine SMS empfangen. Bisher entstand trotzdem ein Entwurf im Ausgangskorb.
-- Ausländische und nicht lesbare Nummern bleiben wie bisher (dort kann die App Handy und Festnetz nicht unterscheiden).

/** Ist das sicher eine Schweizer Festnetznummer (+41, aber nicht 075–079)? */
create or replace function intern.nur_festnetz(p_nummer text)
returns boolean
language sql
immutable
set search_path = ''
as $function$
  select coalesce(intern.sms_nummer(p_nummer) like '+41%' and not intern.ist_handy(p_nummer), false)
$function$;

grant execute on function intern.nur_festnetz(text) to authenticated, service_role;

CREATE OR REPLACE FUNCTION intern.automation_nach_aussen(a automationen, l automation_laeufe, nr integer, x jsonb, ctx jsonb, p_als uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
<<nach_aussen_ki>>
declare
  kanal text := case when x ->> 'art' = 'sms' then 'sms' else 'mail' end;
  spr text := ctx ->> 'sprache';
  an text := case when kanal = 'sms' then ctx #>> '{kontakt,telefon}' else ctx #>> '{kontakt,email}' end;
  absender uuid := coalesce((intern.automation_empfaenger(coalesce(x -> 'absender', '["zustaendig"]'), ctx))[1], p_als);
  frei boolean := a.modus = 'automatisch';
  v_schluessel text := 'automation:' || l.id || ':' || nr;
  sende_ab timestamptz;
  termin timestamptz;
  art text := coalesce(x ->> 'ausgang_art', case when x ->> 'art' = 'zahlungserinnerung' then 'mahnung' else 'automation' end);
  betreff text;
  id uuid;
begin
  if an is null or (kanal = 'sms' and intern.nur_festnetz(an)) then
    return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', case when kanal = 'sms' then 'kein_telefon' else 'keine_mail' end);
  end if;
  if coalesce((x ->> 'werbung')::boolean, false) and coalesce((ctx #>> '{kontakt,werbesperre}')::boolean, false) then
    return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'werbesperre');
  end if;
  if x ->> 'art' = 'zahlungserinnerung' and coalesce((ctx #>> '{rechnung,offen_chf}')::numeric, 0) <= 0 then
    return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'schon_bezahlt');
  end if;
  if kanal = 'sms' and x ->> 'sende' = 'vortag_termin' and l.tabelle = 'verkaufschancen' then
    select v.termin_am into termin from public.verkaufschancen v where v.id = l.bezug_id;
    if termin is null or termin < now() then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'kein_termin');
    end if;
    -- Gleicher Schlüssel wie die SMS-Erinnerung aus Phase 8: so geht nie eine zweite SMS für denselben Termin.
    v_schluessel := 'sms_erinnerung:' || l.bezug_id || ':' || to_char(termin at time zone 'Europe/Zurich', 'YYYY-MM-DD"T"HH24:MI');
    art := 'sms_erinnerung';
    sende_ab := (((termin at time zone 'Europe/Zurich')::date - 1)
                 + coalesce((select (wert ->> 'uhrzeit')::time from public.einstellungen e where e.schluessel = 'sms_erinnerung'),
                            '16:00'::time)) at time zone 'Europe/Zurich';
    if sende_ab < now() then sende_ab := null; end if;
  end if;
  -- {Absender} ist, wer unterschreibt und sendet (die Mail geht über deren Outlook), nicht unbedingt die zuständige Person.
  ctx := jsonb_set(ctx, '{platzhalter,Absender}',
                   to_jsonb(coalesce((select p.name from public.personen p where p.id = absender), ctx #>> '{platzhalter,Absender}', '')));
  betreff := intern.automation_text(intern.zweisprachig(x -> 'betreff', spr), ctx);
  begin
    id := public.ausgang_anlegen(jsonb_build_object(
      'kanal', kanal, 'art', art, 'an', an, 'betreff', betreff,
      'text', intern.automation_text(intern.zweisprachig(x -> 'text', spr), ctx), 'sprache', spr,
      'absender_person_id', absender, 'kontakt_id', ctx #>> '{kontakt,id}',
      'verkaufschance_id', case when l.tabelle = 'verkaufschancen' then l.bezug_id end,
      'offerte_id', case when l.tabelle = 'offerten' then l.bezug_id end,
      'projekt_id', case when l.tabelle = 'projekte' then l.bezug_id end,
      'bezug_tabelle', l.tabelle, 'bezug_id', l.bezug_id, 'schluessel', v_schluessel, 'sende_ab', sende_ab,
      'freigeben', frei));
  exception when others then
    if sqlerrm = 'ausgang.doppelt' then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'schon_im_ausgang');
    end if;
    raise;
  end;
  -- Phase 13: Soll die KI den Text schreiben, bleibt der Vorlagentext als Rückfall stehen, bis der Zeitplan den
  -- KI-Entwurf eingesetzt hat. Nur «mit Freigabe»: was automatisch hinausgeht, schreibt nie die KI (Bau-Auftrag 3.4).
  if kanal = 'mail' and not frei and nullif(x ->> 'ki', '') is not null then
    update public.ausgangskorb
       set ki_status = 'wartet',
           ki_auftrag = jsonb_build_object('art', x ->> 'ki', 'tabelle', l.tabelle, 'bezug_id', l.bezug_id,
                                           'sprache', spr, 'person_id', absender, 'wunsch', x ->> 'ki_wunsch',
                                           'automation', a.name_de)
     where ausgangskorb.id = nach_aussen_ki.id;
  end if;
  if not frei then
    perform intern.automation_melden(array[absender], 'info',
      jsonb_build_object('de', 'Entwurf wartet auf Freigabe: ' || coalesce(nullif(betreff, ''), 'SMS'),
                         'fr', 'Brouillon à valider : ' || coalesce(nullif(betreff, ''), 'SMS')),
      jsonb_build_object('de', '{Name} · ' || a.name_de, 'fr', '{Name} · ' || a.name_fr),
      ctx, intern.automation_ziel('ausgangskorb', id), l.id);
  end if;
  return jsonb_build_object('ergebnis', 'ok', 'meldung', case when frei then kanal || '_freigegeben' else kanal || '_wartet' end,
                            'werte', jsonb_build_object('an', an, 'absender', intern.personen_namen(array[absender])),
                            'ziel', intern.automation_ziel('ausgangskorb', id));
end
$function$;

CREATE OR REPLACE FUNCTION public.automation_probelauf(p jsonb, p_tabelle text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ctx jsonb;
  spr text;
  t timestamptz := now();
  x jsonb;
  nr int := 0;
  aus jsonb := '[]';
  nicht jsonb;
  ids uuid[];
  an text;
  hinweis text;
  fenster jsonb := p -> 'versandfenster';
begin
  perform intern.automation_sehen();
  ctx := intern.automation_kontext(p_tabelle, p_id, '{}');
  spr := coalesce(ctx ->> 'sprache', 'de');
  nicht := intern.automation_nicht_erfuellt(ctx, p -> 'bedingungen');
  aus := aus || jsonb_build_array(jsonb_build_object('nr', 0, 'art', 'bedingungen', 'wann', t,
    'ergebnis', case when nicht is null then 'ok' else 'uebersprungen' end,
    'werte', case when nicht is null then null else nicht || jsonb_build_object('ist', intern.automation_wert(ctx, nicht ->> 'feld')) end));
  if nicht is not null then return jsonb_build_object('titel', ctx ->> 'titel', 'sprache', spr, 'schritte', aus); end if;

  for x in select * from jsonb_array_elements(coalesce(p -> 'aktionen', '[]')) loop
    nr := nr + 1;
    hinweis := null;
    an := null;
    if x ->> 'art' = 'warten' then
      t := intern.automation_warte_bis(x, t);
      aus := aus || jsonb_build_array(jsonb_build_object('nr', nr, 'art', 'warten', 'wann', t, 'ergebnis', 'wartet'));
      continue;
    end if;
    if x ->> 'art' = 'pruefen' then
      nicht := intern.automation_nicht_erfuellt(ctx, x -> 'bedingungen');
      aus := aus || jsonb_build_array(jsonb_build_object('nr', nr, 'art', 'pruefen', 'wann', t,
        'ergebnis', case when nicht is null then 'ok' else 'uebersprungen' end,
        'meldung', case when t > now() + interval '1 minute' then 'erst_dann' end,
        'werte', case when nicht is null then null else nicht || jsonb_build_object('ist', intern.automation_wert(ctx, nicht ->> 'feld')) end));
      continue;
    end if;
    if x ->> 'art' in ('mail', 'sms', 'zahlungserinnerung') then
      an := case when x ->> 'art' = 'sms' then ctx #>> '{kontakt,telefon}' else ctx #>> '{kontakt,email}' end;
      if coalesce(x ->> 'sende', '') <> 'vortag_termin' then
        if intern.automation_im_fenster(fenster, t) > t then hinweis := 'versandfenster'; end if;
        t := intern.automation_im_fenster(fenster, t);
      end if;
      ids := intern.automation_empfaenger(coalesce(x -> 'absender', '["zustaendig"]'), ctx);
      if an is null or (x ->> 'art' = 'sms' and intern.nur_festnetz(an)) then
        hinweis := case when x ->> 'art' = 'sms' then 'kein_telefon' else 'keine_mail' end;
      elsif coalesce((x ->> 'werbung')::boolean, false) and coalesce((ctx #>> '{kontakt,werbesperre}')::boolean, false) then
        hinweis := 'werbesperre';
      end if;
    elsif x ->> 'art' in ('aufgabe', 'benachrichtigung', 'dubletten', 'zielgruppe') then
      ids := intern.automation_empfaenger(coalesce(x -> 'an', '["zustaendig"]'), ctx);
      if coalesce(cardinality(ids), 0) = 0 then hinweis := 'kein_empfaenger'; end if;
    else
      ids := null;
    end if;
    if hinweis is null and ids is not null and exists (
        select 1 from public.abwesenheiten w where w.person_id = ids[1] and w.geloescht_am is null
           and (t at time zone 'Europe/Zurich')::date between w.von and w.bis) then
      hinweis := 'abwesend';
    end if;
    aus := aus || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('nr', nr, 'art', x ->> 'art', 'wann', t,
      'ergebnis', case when hinweis in ('keine_mail', 'kein_telefon', 'werbesperre', 'kein_empfaenger') then 'uebersprungen' else 'ok' end,
      'meldung', hinweis, 'an', an, 'personen', intern.personen_namen(ids),
      'betreff', intern.automation_text(intern.zweisprachig(coalesce(x -> 'betreff', x -> 'titel'), spr), ctx),
      'text', intern.automation_text(intern.zweisprachig(x -> 'text', spr), ctx),
      'faellig', case when x ? 'faellig_tage' then ((t at time zone 'Europe/Zurich')::date + (x ->> 'faellig_tage')::int) end)));
  end loop;
  return jsonb_build_object('titel', ctx ->> 'titel', 'sprache', spr, 'schritte', aus);
end
$function$;

CREATE OR REPLACE FUNCTION public.lead_kontakt_erfassen(p_verkaufschance uuid, p_art text, p_richtung text DEFAULT NULL::text, p_ergebnis text DEFAULT NULL::text, p_text text DEFAULT NULL::text, p_angaben jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v public.verkaufschancen;
  neu uuid;
  offen boolean;
  d date := nullif(p_angaben ->> 'datum', '')::date;
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'verkauf'), '{}');
  k public.kontakte;
  ich public.personen;
  sms text;
begin
  select * into v from public.verkaufschancen where id = p_verkaufschance and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  offen := v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart')
           and not exists (select 1 from public.offerten o where o.verkaufschance_id = v.id and o.geloescht_am is null);

  insert into public.aktivitaeten (art, richtung, ergebnis, text, person_id, kontakt_id, verkaufschance_id, zeitpunkt)
  values (p_art, p_richtung, nullif(p_ergebnis, ''), nullif(trim(coalesce(p_text, '')), ''), intern.meine_person_id(),
          v.kontakt_id, v.id, coalesce(nullif(p_angaben ->> 'zeitpunkt', '')::timestamptz, now()))
  returning id into neu;

  if offen then
    if p_ergebnis = 'termin' then
      perform public.setze_stand(v.id, 'termin', p_angaben);
    elsif p_ergebnis in ('rueckruf', 'meldet_sich') and d is not null then
      perform public.setze_stand(v.id, 'lead_spaeter', p_angaben);
    elsif p_ergebnis in ('kein_interesse', 'ungueltig') then
      perform public.setze_stand(v.id, 'kein', p_angaben);
      if nullif(p_angaben ->> 'wiedervorlage_am', '') is not null then
        update public.verkaufschancen set wiedervorlage_am = (p_angaben ->> 'wiedervorlage_am')::date,
               wiedervorlage_grund = coalesce(p_angaben ->> 'grund', wiedervorlage_grund)
         where id = v.id;
      end if;
    elsif p_ergebnis = 'will_preis' then
      perform public.setze_stand(v.id, 'offerte', p_angaben || jsonb_build_object('richtofferte', true,
        'notiz', coalesce(nullif(trim(p_angaben ->> 'notiz'), ''), nullif(trim(coalesce(p_text, '')), ''),
                          'Kunde will zuerst einen Preis, Offerte ohne Besuch')));
    elsif p_ergebnis in ('nicht_erreicht', 'combox') and d is not null then
      update public.verkaufschancen
         set stufe = case when stufe = 'neu' then 'offen' else stufe end, wiedervorlage_am = d,
             wiedervorlage_grund = 'Nicht erreicht'
       where id = v.id;
    elsif v.stufe = 'neu' then
      update public.verkaufschancen set stufe = 'offen' where id = v.id;
    end if;
  end if;

  -- SMS-Entwurf nach «nicht erreicht»: wartet im Ausgangskorb, bis die Person ihn freigibt.
  if p_ergebnis in ('nicht_erreicht', 'combox') and coalesce((p_angaben ->> 'sms')::boolean, false) then
    select * into k from public.kontakte where id = v.kontakt_id;
    select * into ich from public.personen where id = intern.meine_person_id();
    sms := cfg -> 'sms_nicht_erreicht' ->> coalesce(nullif(k.sprache, ''), 'de');
    -- Vorlage nennt Dimension Solaire: im anderen Mandat dessen Namen. Ans Festnetz geht keine SMS.
    sms := intern.marke_im_text(sms, v.mandant);
    if sms is not null and nullif(k.telefon, '') is not null and not intern.nur_festnetz(k.telefon) and not exists (
      select 1 from public.ausgangskorb a where a.schluessel = 'nicht_erreicht:' || v.id || ':' || current_date
         and a.status <> 'verworfen' and a.geloescht_am is null) then
      sms := replace(replace(replace(sms,
        '{name}', intern.kontaktname(k)),
        '{telefon}', coalesce(nullif(ich.profil ->> 'telefon', ''), cfg ->> ('telefon_' || coalesce(k.sprache, 'de')), '')),
        '{verkaeufer}', coalesce(ich.name, 'Dimension Solaire'));
      perform public.ausgang_anlegen(jsonb_build_object('kanal', 'sms', 'art', 'nicht_erreicht', 'an', k.telefon,
        'text', sms, 'sprache', coalesce(k.sprache, 'de'), 'kontakt_id', k.id, 'verkaufschance_id', v.id,
        'schluessel', 'nicht_erreicht:' || v.id || ':' || current_date));
    end if;
  end if;
  return neu;
end
$function$;

select intern.mandatslogik_einrichten();
