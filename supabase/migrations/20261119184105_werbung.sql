-- Werbe-Kontrolle (Chris 27.12.2026, Entscheid 0069): Woher kommt jede Anfrage, was kostet die Werbung je Bereich
-- (Solar, Wärmepumpe, Klima, Dach) und Kanal (Google Ads automatisch, die übrigen Kanäle monatlich von Hand), was
-- bringt sie (Besichtigung, Offerte, Auftrag mit Deckungsbeitrag), und eine Monatsprüfung mit Entscheid-Protokoll.
--
-- Tabellen
--   werbe_kampagnen  je Kanal und Bereich eine Kampagne mit Tagesbudget und Zielwert (höchstens CHF je Anfrage)
--   werbe_kosten     Kosten je Tag und Ebene (Kampagne, Keyword, Anzeige); Google über die Edge Function «werbung»
--   anfrage_stufen   Anfrage → Besichtigung → Offerte → Auftrag (oder verloren), je Stufe einmal mit Datum
--   werbe_entscheide Monatsprüfung: altes/neues Tagesbudget, Entscheid, Grund, wer und wann
-- Die Herkunft der Anfrage (gclid, utm_* …) steht schon in verkaufschancen.herkunft (Website-Eingang).
-- Kosten und Deckungsbeitrag sieht nur, wer Werbekosten sehen darf (intern.marketing_kosten_sichtbar).
-- Das CRM schaltet in Google nichts ein und ändert dort kein Budget: das neue Tagesbudget trägt man in Google selbst ein.

-- ---------------------------------------------------------------------------------------------------------------
-- Einstellungen (Konfiguration statt Code, Regel 8): Bereiche, Kanäle, Regel der Monatsprüfung, Rückmeldung an Google
insert into public.einstellungen (schluessel, wert) values ('werbung', jsonb_build_object(
  'bereiche', jsonb_build_array(
    jsonb_build_object('id', 'solar', 'de', 'Solar', 'fr', 'Solaire', 'interesse', jsonb_build_array('pv', 'batterie', 'wallbox')),
    jsonb_build_object('id', 'waermepumpe', 'de', 'Wärmepumpe', 'fr', 'Pompe à chaleur', 'interesse', jsonb_build_array('waermepumpe')),
    jsonb_build_object('id', 'klima', 'de', 'Klima', 'fr', 'Climatisation', 'interesse', jsonb_build_array('klima')),
    jsonb_build_object('id', 'dach', 'de', 'Dach', 'fr', 'Toiture', 'interesse', jsonb_build_array('dach'))),
  'kanaele', jsonb_build_array(
    jsonb_build_object('id', 'google-ads', 'de', 'Google Ads', 'fr', 'Google Ads', 'automatisch', true),
    jsonb_build_object('id', 'meta', 'de', 'Facebook/Instagram', 'fr', 'Facebook/Instagram'),
    jsonb_build_object('id', 'solarguide', 'de', 'Solarguide', 'fr', 'Solarguide', 'pro_lead_rappen', 8500),
    jsonb_build_object('id', 'flyer', 'de', 'Flyer', 'fr', 'Flyers'),
    jsonb_build_object('id', 'zeitung', 'de', 'Zeitung', 'fr', 'Journal'),
    jsonb_build_object('id', 'brief', 'de', 'Briefe', 'fr', 'Lettres'),
    jsonb_build_object('id', 'messe', 'de', 'Messen', 'fr', 'Salons'),
    jsonb_build_object('id', 'sonstiges', 'de', 'Sonstige Werbung', 'fr', 'Autre publicité')),
  'regel', jsonb_build_object('erhoehen_min_prozent', 20, 'erhoehen_max_prozent', 30, 'zielwert_faktor', 0.5),
  'rueckmeldung', jsonb_build_object('conversion_name', 'Auftrag', 'tage', 90)))
on conflict (schluessel) do nothing;

-- Halora verkauft auch Klima und Dachsanierung; ohne diese Interessen bekäme eine Anfrage ohne Kampagne keinen Bereich.
insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge, eigenschaften) values
  ('interesse', 'klima', 'Klimaanlage', 'Climatisation', 50, '{}'),
  ('interesse', 'dach', 'Dachsanierung', 'Rénovation de toiture', 60, '{}')
on conflict (liste, schluessel) do nothing;

-- ---------------------------------------------------------------------------------------------------------------
create table public.werbe_kampagnen (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  kanal              text not null default 'google-ads',  -- Herkunft-Code aus einstellungen.werbung.kanaele
  bereich            text not null,
  -- Google: Kampagnen-ID ({campaignid} im Anzeigen-Suffix), sonst Kennzeichen in utm_campaign. Leer = über den Namen.
  extern_id          text,
  status             text not null default 'geplant' check (status in ('geplant', 'laeuft', 'pausiert', 'beendet')),
  tagesbudget_rappen bigint not null default 0 check (tagesbudget_rappen >= 0),
  zielwert_rappen    bigint check (zielwert_rappen > 0),          -- höchstens so viel je Anfrage
  saison_monate      int[] not null default '{}',                 -- leer = ganzes Jahr, Klima {5,6,7,8}
  start_ab           date,
  reihenfolge        int not null default 0,
  notiz              text
);
select intern.richte_fachtabelle_ein('werbe_kampagnen', 'preise');
comment on table public.werbe_kampagnen is 'Werbe-Kontrolle: Kampagne je Kanal und Bereich mit Tagesbudget und Zielwert (Entscheid 0069).';

create table public.werbe_kosten (
  id                  uuid primary key default gen_random_uuid(),
  tag                 date not null,
  kanal               text not null default 'google-ads',
  ebene               text not null check (ebene in ('kampagne', 'keyword', 'anzeige')),
  kampagne_ref        text not null,            -- Google-Kampagnen-ID, bei Handeinträgen die ID der werbe_kampagne
  kampagne_name       text,
  anzeigengruppe_ref  text not null default '',
  anzeigengruppe      text,
  schluessel          text not null default '', -- Keyword-ID oder Anzeigen-ID, leer auf Ebene Kampagne
  keyword             text,
  keyword_typ         text,
  anzeige             text,
  zielseite           text,
  impressionen        int not null default 0,
  klicks              int not null default 0,
  kosten_rappen       bigint not null default 0,
  conversions         numeric(12, 2) not null default 0,
  von_hand            boolean not null default false
);
select intern.richte_fachtabelle_ein('werbe_kosten', 'preise');
comment on table public.werbe_kosten is 'Werbekosten je Tag und Ebene; Google über die Edge Function «werbung» (Neusenden überschreibt).';

create table public.anfrage_stufen (
  id                     uuid primary key default gen_random_uuid(),
  verkaufschance_id      uuid not null references public.verkaufschancen (id),
  stufe                  text not null check (stufe in ('anfrage', 'besichtigung', 'offerte', 'auftrag', 'verloren')),
  am                     timestamptz not null,
  projekt_id             uuid references public.projekte (id),
  betrag_rappen          bigint,      -- Auftragssumme (Vertragswert inkl. MWST), änderbar
  deckungsbeitrag_rappen bigint,      -- von Hand beim Auftrag, Wert für die Rückmeldung an Google
  unique (verkaufschance_id, stufe)
);
select intern.richte_fachtabelle_ein('anfrage_stufen', 'preise');
create index anfrage_stufen_stufe_idx on public.anfrage_stufen (stufe, am);
comment on table public.anfrage_stufen is 'Stufen einer Anfrage mit Datum, je Stufe einmal (Trigger auf Lead, Offerte, Projekt).';

create table public.werbe_entscheide (
  id                  uuid primary key default gen_random_uuid(),
  werbe_kampagne_id   uuid not null references public.werbe_kampagnen (id),
  monat               date not null check (monat = date_trunc('month', monat)::date),
  budget_alt_rappen   bigint not null,
  budget_neu_rappen   bigint not null check (budget_neu_rappen >= 0),
  vorschlag           text,
  entscheid           text not null check (entscheid in ('erhoehen', 'gleich', 'umbauen', 'kuerzen', 'pausieren', 'starten')),
  grund               text not null check (length(btrim(grund)) > 0),
  zahlen              jsonb not null default '{}',   -- Kosten, Anfragen, Kosten je Anfrage, DB je Franken im Monat
  entschieden_von     uuid references public.personen (id),
  entschieden_am      timestamptz not null default now()
);
select intern.richte_fachtabelle_ein('werbe_entscheide', 'preise');
create unique index werbe_entscheide_monat_idx on public.werbe_entscheide (werbe_kampagne_id, monat) where geloescht_am is null;
comment on table public.werbe_entscheide is 'Monatsprüfung der Werbung: jede Budget-Änderung mit Grund, wer und wann.';

-- Mandate (Entscheid 0068): eigene Datensätze je Mandat, ziehen beim Verschieben einer Anfrage mit.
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
    'werbe_kampagnen', 'werbe_kosten', 'anfrage_stufen', 'werbe_entscheide'
  ]::text[]
$$;
select intern.richte_mandat_ein('werbe_kampagnen');
select intern.richte_mandat_ein('werbe_kosten');
select intern.richte_mandat_ein('anfrage_stufen');
select intern.richte_mandat_ein('werbe_entscheide');
-- Je Mandat eindeutig, damit Neusenden derselben Zeile überschreibt.
create unique index werbe_kosten_zeile_idx
  on public.werbe_kosten (mandant, kanal, tag, ebene, kampagne_ref, anzeigengruppe_ref, schluessel);

-- Geplante Kampagnen von Halora (Chris 27.12.2026): Fokus Solar, dann Wärmepumpe, Klima nur Mai bis August,
-- Dach ab März klein. Alles «geplant»: eingeschaltet wird in Google erst nach Chris' Ja.
insert into public.werbe_kampagnen (mandant, name, kanal, bereich, tagesbudget_rappen, saison_monate, start_ab, reihenfolge, notiz)
select 'halora', x.name, 'google-ads', x.bereich, x.budget, x.saison, x.start_ab, x.r, x.notiz
  from (values ('Solar', 'solar', 1200::bigint, '{}'::int[], null::date, 10, 'Fokus; 50 km um Muri AG und Lupfig'),
               ('Wärmepumpe', 'waermepumpe', 800, '{}', null, 20, '50 km um Muri AG und Lupfig'),
               ('Klima', 'klima', 0, '{5,6,7,8}', null, 30, 'Nur Mai bis August'),
               ('Dach', 'dach', 0, '{}', date '2027-03-01', 40, 'Ab März, klein')) x (name, bereich, budget, saison, start_ab, r, notiz)
 where exists (select 1 from public.mandanten where schluessel = 'halora');
-- Solarguide (Marketingplan 2027): Kosten = Leads × CHF 85, darum ohne Tagesbudget und ohne Monatsprüfung.
insert into public.werbe_kampagnen (mandant, name, kanal, bereich, status, reihenfolge, notiz)
select 'halora', 'Solarguide', 'solarguide', 'solar', 'laeuft', 5, 'CHF 85 je Lead, Menge nach Stufenplan'
 where exists (select 1 from public.mandanten where schluessel = 'halora');

-- ---------------------------------------------------------------------------------------------------------------
-- Stufen: Trigger auf Lead, Offerte und Projekt schreiben jede Stufe einmal (erstes Datum bleibt).

/** Datum ohne Uhrzeit als Zeitpunkt: heute = jetzt, sonst Mittag Zürcher Zeit (für die Rückmeldung an Google). */
create or replace function intern.tag_als_zeit(p date) returns timestamptz
language sql stable set search_path = '' as $$
  select case when p is null then null
              when p >= (now() at time zone 'Europe/Zurich')::date then now()
              else (p::timestamp + interval '12 hours') at time zone 'Europe/Zurich' end
$$;

/** Stufe einer Anfrage merken. Auftrag: Projekt und Auftragssumme nachführen, Deckungsbeitrag bleibt. */
create or replace function intern.anfrage_stufe_merken(p_lead uuid, p_stufe text, p_am timestamptz,
                                                       p_projekt uuid default null, p_betrag bigint default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_lead is null or p_am is null then return; end if;
  insert into public.anfrage_stufen as s (verkaufschance_id, stufe, am, projekt_id, betrag_rappen, mandant)
  select p_lead, p_stufe, p_am, p_projekt, p_betrag, v.mandant from public.verkaufschancen v where v.id = p_lead
  on conflict (verkaufschance_id, stufe) do update
     set projekt_id = coalesce(excluded.projekt_id, s.projekt_id),
         betrag_rappen = coalesce(excluded.betrag_rappen, s.betrag_rappen),
         geloescht_am = null
   where s.stufe = 'auftrag'
     and (s.projekt_id is distinct from coalesce(excluded.projekt_id, s.projekt_id)
          or s.betrag_rappen is distinct from coalesce(excluded.betrag_rappen, s.betrag_rappen)
          or s.geloescht_am is not null);
end
$$;

create or replace function intern.anfrage_stufen_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform intern.anfrage_stufe_merken(new.id, 'anfrage', coalesce(intern.tag_als_zeit(new.eingang_am), now()));
  end if;
  if new.termin_am is not null then
    perform intern.anfrage_stufe_merken(new.id, 'besichtigung', new.termin_am);
  end if;
  if exists (select 1 from public.auswahlwerte a where a.liste = 'verkaufsstufe' and a.schluessel = new.stufe
               and a.eigenschaften ->> 'abschluss' = 'verloren') then
    perform intern.anfrage_stufe_merken(new.id, 'verloren', now());
  end if;
  return null;
end
$$;
create trigger werbung_stufen after insert or update of termin_am, stufe on public.verkaufschancen
  for each row execute function intern.anfrage_stufen_lead();

create or replace function intern.anfrage_stufen_offerte() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.verkaufschance_id is not null and new.angebot_am is not null and new.geloescht_am is null then
    perform intern.anfrage_stufe_merken(new.verkaufschance_id, 'offerte', intern.tag_als_zeit(new.angebot_am));
  end if;
  return null;
end
$$;
create trigger werbung_stufen after insert or update of angebot_am, verkaufschance_id on public.offerten
  for each row execute function intern.anfrage_stufen_offerte();

create or replace function intern.anfrage_stufen_projekt() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_lead uuid := coalesce(new.verkaufschance_id, (select o.verkaufschance_id from public.offerten o where o.id = new.offerte_id));
begin
  if v_lead is not null and new.unterzeichnet_am is not null and new.geloescht_am is null then
    perform intern.anfrage_stufe_merken(v_lead, 'auftrag', intern.tag_als_zeit(new.unterzeichnet_am), new.id,
                                        new.vertragswert_rappen);
  end if;
  return null;
end
$$;
create trigger werbung_stufen after insert or update of unterzeichnet_am, vertragswert_rappen, verkaufschance_id, offerte_id
  on public.projekte for each row execute function intern.anfrage_stufen_projekt();

-- Bestehende Anfragen nachtragen (aus vorhandenen Daten, nichts erfunden). Ohne Protokoll: tausende Zeilen,
-- die nur aus anderen Tabellen abgeleitet sind.
alter table public.anfrage_stufen disable trigger protokoll;
insert into public.anfrage_stufen (verkaufschance_id, stufe, am, mandant)
select v.id, 'anfrage', coalesce((v.eingang_am::timestamp + interval '12 hours') at time zone 'Europe/Zurich', v.erstellt_am), v.mandant
  from public.verkaufschancen v
on conflict do nothing;
insert into public.anfrage_stufen (verkaufschance_id, stufe, am, mandant)
select v.id, 'besichtigung', v.termin_am, v.mandant from public.verkaufschancen v where v.termin_am is not null
on conflict do nothing;
insert into public.anfrage_stufen (verkaufschance_id, stufe, am, mandant)
select v.id, 'offerte', min((o.angebot_am::timestamp + interval '12 hours') at time zone 'Europe/Zurich'), v.mandant
  from public.offerten o join public.verkaufschancen v on v.id = o.verkaufschance_id
 where o.angebot_am is not null and o.geloescht_am is null
 group by v.id, v.mandant
on conflict do nothing;
insert into public.anfrage_stufen (verkaufschance_id, stufe, am, projekt_id, betrag_rappen, mandant)
select distinct on (l.lead) l.lead, 'auftrag', (p.unterzeichnet_am::timestamp + interval '12 hours') at time zone 'Europe/Zurich',
       p.id, p.vertragswert_rappen, v.mandant
  from public.projekte p
  cross join lateral (select coalesce(p.verkaufschance_id,
                        (select o.verkaufschance_id from public.offerten o where o.id = p.offerte_id)) as lead) l
  join public.verkaufschancen v on v.id = l.lead
 where p.unterzeichnet_am is not null and p.geloescht_am is null
 order by l.lead, p.unterzeichnet_am
on conflict do nothing;
insert into public.anfrage_stufen (verkaufschance_id, stufe, am, mandant)
select v.id, 'verloren', v.geaendert_am, v.mandant
  from public.verkaufschancen v join public.auswahlwerte a on a.liste = 'verkaufsstufe' and a.schluessel = v.stufe
 where a.eigenschaften ->> 'abschluss' = 'verloren'
on conflict do nothing;
alter table public.anfrage_stufen enable trigger protokoll;

-- ---------------------------------------------------------------------------------------------------------------
-- Zuordnung einer Anfrage zu Kanal, Kampagne und Bereich (eine Stelle für Übersicht und Rückmeldung).

/**
 * Herkunft-Code einer Anfrage (Codes des Marketingplans 2027 Halora: solarguide, google-ads, meta, rechner, website,
 * empfehlung, messe, telefon …). Von Hand gewählt (`herkunft.code`) geht vor; sonst Google-Klick-ID, Meta-Klick-ID,
 * utm_source, dann die Quelle des Leads. Eine Stelle für Werbung, Marketingplan und Rückmeldung an Google.
 */
create or replace function intern.herkunft_code(h jsonb, p_quelle text) returns text
language sql stable set search_path = '' as $$
  select case
    when nullif(h ->> 'code', '') is not null then h ->> 'code'
    when coalesce(h ->> 'gclid', h ->> 'gbraid', h ->> 'wbraid') is not null then 'google-ads'
    when h ->> 'utm_source' ~* 'google' and coalesce(h ->> 'utm_medium', '') ~* 'cpc|ppc|paid' then 'google-ads'
    when h ->> 'fbclid' is not null or h ->> 'utm_source' ~* 'facebook|instagram|meta|^fb$|^ig$' then 'meta'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'flyer|print|promopost' then 'flyer'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'zeitung|inserat' then 'zeitung'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'brief' then 'brief'
    when p_quelle = 'solar_guide' then 'solarguide'
    when p_quelle = 'messe' then 'messe'
    when p_quelle = 'empfehlung' then 'empfehlung'
    when p_quelle = 'direktkontakt' then 'telefon'
    when p_quelle = 'webseite' and (h ? 'rechner' or coalesce(h ->> 'formular', '') ~* 'rechner') then 'rechner'
    when p_quelle = 'webseite' then 'website'
    when nullif(h ->> 'utm_source', '') is not null and coalesce(h ->> 'utm_medium', '') ~* 'cpc|ppc|paid|ads' then 'sonstiges'
  end
$$;

/** Werbe-Kanal: der Herkunft-Code, wenn er ein Kanal mit Werbekosten ist (Liste einstellungen.werbung.kanaele). */
create or replace function intern.werbe_kanal(h jsonb, p_quelle text) returns text
language sql stable set search_path = '' as $$
  select c from (select intern.herkunft_code(h, p_quelle) as c) x
   where exists (select 1 from public.einstellungen e, jsonb_array_elements(e.wert -> 'kanaele') k
                  where e.schluessel = 'werbung' and k ->> 'id' = x.c)
$$;

/** Bereich aus den Interessen in der Reihenfolge der Einstellung (Solar vor Wärmepumpe …). */
create or replace function intern.werbe_bereich(p_interesse text[]) returns text
language sql stable set search_path = '' as $$
  select b ->> 'id'
    from public.einstellungen e, jsonb_array_elements(e.wert -> 'bereiche') with ordinality x (b, n)
   where e.schluessel = 'werbung'
     and exists (select 1 from jsonb_array_elements_text(b -> 'interesse') i where i = any (coalesce(p_interesse, '{}')))
   order by x.n limit 1
$$;

/** Kampagne zu Kanal und Kampagnen-Bezug (Google-ID, Kennzeichen, Name oder ID der Kampagne). */
create or replace function intern.werbe_kampagne_fuer(p_kanal text, p_ref text, p_name text) returns uuid
language sql stable security definer set search_path = '' as $$
  select k.id from public.werbe_kampagnen k
   where k.geloescht_am is null and k.kanal = p_kanal and intern.im_mandat(k.mandant)
     and (k.id::text = p_ref or k.extern_id = p_ref or lower(k.name) = lower(coalesce(p_name, p_ref))
          or lower(k.name) = lower(p_ref))
   order by (k.id::text = p_ref) desc, (k.extern_id = p_ref) desc limit 1
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Lesen für die Seite «Werbung» (Marketing). Nur wer Werbekosten sehen darf.

create or replace function intern.werbung_pruefe_recht() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.marketing_kosten_sichtbar() then
    raise exception using errcode = 'P0001', message = 'werbung.kein_recht';
  end if;
end
$$;

/** Kampagnen des aktiven Mandats. */
create or replace function public.werbung_kampagnen()
returns setof public.werbe_kampagnen
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query select * from public.werbe_kampagnen k
                where k.geloescht_am is null and intern.im_mandat(k.mandant) order by k.reihenfolge, k.name;
end
$$;

/** Kampagne anlegen oder ändern (Name, Kanal, Bereich, Google-ID, Stand, Tagesbudget, Zielwert, Saison, Start, Notiz). */
create or replace function public.werbe_kampagne_speichern(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform intern.werbung_pruefe_recht();
  if nullif(btrim(p ->> 'name'), '') is null or nullif(p ->> 'bereich', '') is null then
    raise exception using errcode = 'P0001', message = 'werbung.angaben_fehlen';
  end if;
  if v_id is null then
    insert into public.werbe_kampagnen (name, kanal, bereich, extern_id, status, tagesbudget_rappen, zielwert_rappen,
                                        saison_monate, start_ab, reihenfolge, notiz)
    values (btrim(p ->> 'name'), coalesce(nullif(p ->> 'kanal', ''), 'google-ads'), p ->> 'bereich', nullif(btrim(p ->> 'extern_id'), ''),
            coalesce(nullif(p ->> 'status', ''), 'geplant'), coalesce((p ->> 'tagesbudget_rappen')::bigint, 0),
            nullif(p ->> 'zielwert_rappen', '')::bigint,
            coalesce((select array_agg(x::int) from jsonb_array_elements_text(p -> 'saison_monate') x), '{}'),
            nullif(p ->> 'start_ab', '')::date, coalesce((p ->> 'reihenfolge')::int, 100), nullif(p ->> 'notiz', ''))
    returning id into v_id;
  else
    update public.werbe_kampagnen k set
      name = btrim(p ->> 'name'), kanal = coalesce(nullif(p ->> 'kanal', ''), k.kanal), bereich = p ->> 'bereich',
      extern_id = nullif(btrim(p ->> 'extern_id'), ''), status = coalesce(nullif(p ->> 'status', ''), k.status),
      zielwert_rappen = nullif(p ->> 'zielwert_rappen', '')::bigint,
      saison_monate = coalesce((select array_agg(x::int) from jsonb_array_elements_text(p -> 'saison_monate') x), '{}'),
      start_ab = nullif(p ->> 'start_ab', '')::date, notiz = nullif(p ->> 'notiz', '')
     where k.id = v_id and intern.im_mandat(k.mandant);
    -- Das Tagesbudget ändert nur die Monatsprüfung (mit Grund), ausser bei einer noch geplanten Kampagne.
    update public.werbe_kampagnen k set tagesbudget_rappen = (p ->> 'tagesbudget_rappen')::bigint
     where k.id = v_id and k.status = 'geplant' and p ? 'tagesbudget_rappen';
  end if;
  return v_id;
end
$$;

/** Kampagne in den Papierkorb. */
create or replace function public.werbe_kampagne_papierkorb(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  update public.werbe_kampagnen set geloescht_am = now() where id = p_id and intern.im_mandat(mandant);
end
$$;

/**
 * Anfragen im Zeitraum (Eingang) mit Kanal, Kampagne, Bereich, Suchbegriff, Anzeige, Zielseite und Stufen. Nur
 * Anfragen mit Werbe-Kanal; die App zählt daraus Kacheln und Tabelle, damit Zahl und Liste übereinstimmen.
 */
create or replace function public.werbung_anfragen(p_von date, p_bis date)
returns table (verkaufschance_id uuid, nummer text, eingang_am date, kanal text, werbe_kampagne_id uuid,
               kampagne_ref text, bereich text, keyword text, anzeige text, zielseite text, gclid text,
               besichtigung_am timestamptz, offerte_am timestamptz, auftrag_am timestamptz, verloren_am timestamptz,
               betrag_rappen bigint, deckungsbeitrag_rappen bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  with a as (
    select v.id, v.nummer, coalesce(v.eingang_am, (v.erstellt_am at time zone 'Europe/Zurich')::date) as tag,
           v.herkunft h, v.interesse, intern.werbe_kanal(v.herkunft, v.quelle) as kanal
      from public.verkaufschancen v
     where v.geloescht_am is null and intern.im_mandat(v.mandant)
       and coalesce(v.eingang_am, (v.erstellt_am at time zone 'Europe/Zurich')::date) between p_von and p_bis)
  select a.id, a.nummer, a.tag, a.kanal, k.id, coalesce(a.h ->> 'utm_campaign', ''),
         coalesce(k.bereich, intern.werbe_bereich(a.interesse)),
         nullif(a.h ->> 'utm_term', ''), nullif(a.h ->> 'utm_content', ''),
         nullif(coalesce(a.h ->> 'einstieg', a.h ->> 'seite'), ''), nullif(a.h ->> 'gclid', ''),
         s.besichtigung, s.offerte, s.auftrag, s.verloren, s.betrag, s.db
    from a
    left join lateral (select intern.werbe_kampagne_fuer(a.kanal, coalesce(a.h ->> 'utm_campaign', a.kanal), null) as id) kid on true
    left join public.werbe_kampagnen k on k.id = kid.id
    left join lateral (
      select max(x.am) filter (where x.stufe = 'besichtigung') as besichtigung,
             max(x.am) filter (where x.stufe = 'offerte') as offerte,
             max(x.am) filter (where x.stufe = 'auftrag') as auftrag,
             max(x.am) filter (where x.stufe = 'verloren') as verloren,
             max(x.betrag_rappen) filter (where x.stufe = 'auftrag') as betrag,
             max(x.deckungsbeitrag_rappen) filter (where x.stufe = 'auftrag') as db
        from public.anfrage_stufen x where x.verkaufschance_id = a.id and x.geloescht_am is null) s on true
   where a.kanal is not null
   order by a.tag desc;
end
$$;

/** Kosten im Zeitraum, je Monat zusammengezählt, mit zugeordneter Kampagne und Bereich. */
create or replace function public.werbung_kosten(p_von date, p_bis date)
returns table (monat date, kanal text, ebene text, kampagne_ref text, kampagne_name text, werbe_kampagne_id uuid,
               bereich text, anzeigengruppe text, schluessel text, keyword text, anzeige text, zielseite text,
               impressionen bigint, klicks bigint, kosten_rappen bigint, conversions numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  select date_trunc('month', c.tag)::date, c.kanal, c.ebene, c.kampagne_ref, max(c.kampagne_name), k.id, k.bereich,
         max(c.anzeigengruppe), c.schluessel, max(c.keyword), max(c.anzeige), max(c.zielseite),
         sum(c.impressionen)::bigint, sum(c.klicks)::bigint, sum(c.kosten_rappen)::bigint, sum(c.conversions)
    from public.werbe_kosten c
    left join lateral (select intern.werbe_kampagne_fuer(c.kanal, c.kampagne_ref, c.kampagne_name) as id) kid on true
    left join public.werbe_kampagnen k on k.id = kid.id
   where c.geloescht_am is null and intern.im_mandat(c.mandant) and c.tag between p_von and p_bis
   group by 1, c.kanal, c.ebene, c.kampagne_ref, k.id, k.bereich, c.anzeigengruppe_ref, c.schluessel
  union all
  -- Kanäle mit Preis je Lead (Solarguide CHF 85): Kosten = Anzahl Leads mit diesem Herkunft-Code × Preis.
  select date_trunc('month', l.tag)::date, l.code, 'kampagne', l.code, min(n.name), kid.id, coalesce(k.bereich, min(l.bereich)),
         null, '', null, null, null, 0::bigint, 0::bigint, (count(*) * l.preis)::bigint, 0::numeric
    from (select coalesce(v.eingang_am, (v.erstellt_am at time zone 'Europe/Zurich')::date) as tag,
                 intern.herkunft_code(v.herkunft, v.quelle) as code, intern.werbe_bereich(v.interesse) as bereich,
                 (kn ->> 'pro_lead_rappen')::bigint as preis
            from public.verkaufschancen v
            join public.einstellungen e on e.schluessel = 'werbung'
            cross join lateral jsonb_array_elements(e.wert -> 'kanaele') kn
           where v.geloescht_am is null and intern.im_mandat(v.mandant) and kn ? 'pro_lead_rappen'
             and kn ->> 'id' = intern.herkunft_code(v.herkunft, v.quelle)) l
    cross join lateral (select l.code || ' (' || (l.preis / 100)::text || ' CHF je Lead)' as name) n
    left join lateral (select intern.werbe_kampagne_fuer(l.code, l.code, null) as id) kid on true
    left join public.werbe_kampagnen k on k.id = kid.id
   where l.tag between p_von and p_bis
   group by 1, l.code, l.preis, kid.id, k.bereich;
end
$$;

/** Aufträge mit Werbe-Kanal ohne Deckungsbeitrag (zum Nachtragen) und alle der letzten 90 Tage. */
create or replace function public.werbung_auftraege()
returns table (verkaufschance_id uuid, nummer text, kunde text, kanal text, auftrag_am timestamptz, projekt_id uuid,
               projekt_nummer text, betrag_rappen bigint, deckungsbeitrag_rappen bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  select v.id, v.nummer, intern.kontaktname(kt), intern.werbe_kanal(v.herkunft, v.quelle), s.am, s.projekt_id, p.nummer,
         s.betrag_rappen, s.deckungsbeitrag_rappen
    from public.anfrage_stufen s
    join public.verkaufschancen v on v.id = s.verkaufschance_id
    left join public.kontakte kt on kt.id = v.kontakt_id
    left join public.projekte p on p.id = s.projekt_id
   where s.stufe = 'auftrag' and s.geloescht_am is null and v.geloescht_am is null and intern.im_mandat(s.mandant)
     and intern.werbe_kanal(v.herkunft, v.quelle) is not null
     and (s.deckungsbeitrag_rappen is null or s.am >= now() - interval '90 days')
   order by s.deckungsbeitrag_rappen is null desc, s.am desc;
end
$$;

/** Auftragssumme und Deckungsbeitrag eines Auftrags erfassen (Wert für die Rückmeldung an Google). */
create or replace function public.werbung_auftrag_setzen(p_verkaufschance uuid, p_betrag bigint, p_db bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  update public.anfrage_stufen s set betrag_rappen = coalesce(p_betrag, s.betrag_rappen), deckungsbeitrag_rappen = p_db
   where s.verkaufschance_id = p_verkaufschance and s.stufe = 'auftrag' and intern.im_mandat(s.mandant);
  if not found then
    raise exception using errcode = 'P0001', message = 'werbung.kein_auftrag';
  end if;
end
$$;

/** Kosten eines Kanals ohne Schnittstelle (Meta, Print, Messe …) für einen Monat von Hand; 0 = entfernt. */
create or replace function public.werbe_kosten_erfassen(p_kampagne uuid, p_monat date, p_kosten bigint,
                                                        p_klicks int default 0, p_impressionen int default 0)
returns void language plpgsql security definer set search_path = '' as $$
declare
  k public.werbe_kampagnen;
begin
  perform intern.werbung_pruefe_recht();
  select * into k from public.werbe_kampagnen where id = p_kampagne and geloescht_am is null and intern.im_mandat(mandant);
  if k.id is null or p_kosten is null or p_kosten < 0 then
    raise exception using errcode = 'P0001', message = 'werbung.angaben_fehlen';
  end if;
  insert into public.werbe_kosten as c (mandant, tag, kanal, ebene, kampagne_ref, kampagne_name, klicks, impressionen,
                                        kosten_rappen, von_hand)
  values (k.mandant, date_trunc('month', p_monat)::date, k.kanal, 'kampagne', k.id::text, k.name,
          coalesce(p_klicks, 0), coalesce(p_impressionen, 0), p_kosten, true)
  on conflict (mandant, kanal, tag, ebene, kampagne_ref, anzeigengruppe_ref, schluessel) do update
     set kosten_rappen = excluded.kosten_rappen, klicks = excluded.klicks, impressionen = excluded.impressionen,
         kampagne_name = excluded.kampagne_name, geloescht_am = case when excluded.kosten_rappen = 0 then now() end;
end
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Monatsprüfung mit Entscheid-Protokoll

/** Alle Entscheide des aktiven Mandats (für Verlauf und Protokoll), neueste zuerst. */
create or replace function public.werbung_entscheide()
returns table (id uuid, werbe_kampagne_id uuid, monat date, budget_alt_rappen bigint, budget_neu_rappen bigint,
               vorschlag text, entscheid text, grund text, zahlen jsonb, entschieden_von uuid, von_name text,
               entschieden_am timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  select e.id, e.werbe_kampagne_id, e.monat, e.budget_alt_rappen, e.budget_neu_rappen, e.vorschlag, e.entscheid, e.grund,
         e.zahlen, e.entschieden_von, coalesce(p.kurzzeichen, p.name), e.entschieden_am
    from public.werbe_entscheide e left join public.personen p on p.id = e.entschieden_von
   where e.geloescht_am is null and intern.im_mandat(e.mandant)
   order by e.monat desc, e.entschieden_am desc;
end
$$;

/**
 * Entscheid der Monatsprüfung speichern und das Tagesbudget der Kampagne nachführen. Nie in einem Schritt verdoppeln.
 * Ein zweiter Entscheid für denselben Monat ersetzt den ersten (das alte Budget bleibt das vom Monatsanfang).
 */
create or replace function public.werbung_entscheiden(p_kampagne uuid, p_monat date, p_budget_neu bigint, p_entscheid text,
                                                      p_vorschlag text, p_grund text, p_zahlen jsonb default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  k public.werbe_kampagnen;
  v_monat date := date_trunc('month', p_monat)::date;
  v_alt bigint;
  v_id uuid;
begin
  perform intern.werbung_pruefe_recht();
  select * into k from public.werbe_kampagnen where id = p_kampagne and geloescht_am is null and intern.im_mandat(mandant);
  if k.id is null or p_budget_neu is null or p_budget_neu < 0 or nullif(btrim(p_grund), '') is null then
    raise exception using errcode = 'P0001', message = 'werbung.grund_fehlt';
  end if;
  select e.id, e.budget_alt_rappen into v_id, v_alt from public.werbe_entscheide e
   where e.werbe_kampagne_id = k.id and e.monat = v_monat and e.geloescht_am is null;
  v_alt := coalesce(v_alt, k.tagesbudget_rappen);
  if v_alt > 0 and p_budget_neu >= 2 * v_alt then
    raise exception using errcode = 'P0001', message = 'werbung.verdoppeln';
  end if;
  if v_id is null then
    insert into public.werbe_entscheide (mandant, werbe_kampagne_id, monat, budget_alt_rappen, budget_neu_rappen, vorschlag,
                                         entscheid, grund, zahlen, entschieden_von)
    values (k.mandant, k.id, v_monat, v_alt, p_budget_neu, p_vorschlag, p_entscheid, btrim(p_grund),
            coalesce(p_zahlen, '{}'), intern.meine_person_id())
    returning id into v_id;
  else
    update public.werbe_entscheide set budget_neu_rappen = p_budget_neu, vorschlag = p_vorschlag, entscheid = p_entscheid,
           grund = btrim(p_grund), zahlen = coalesce(p_zahlen, '{}'), entschieden_von = intern.meine_person_id(),
           entschieden_am = now()
     where id = v_id;
  end if;
  update public.werbe_kampagnen set tagesbudget_rappen = p_budget_neu,
         status = case when p_entscheid = 'pausieren' then 'pausiert'
                       when p_entscheid = 'starten' or (status = 'pausiert' and p_budget_neu > 0) then 'laeuft'
                       else status end
   where id = k.id;
  return v_id;
end
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Server: Kosten aus dem Google-Ads-Skript und Rückmeldung der Aufträge (nur Edge Function «werbung», service_role).

/** Kostenzeilen einlesen (Neusenden überschreibt; unveränderte Zeilen bleiben unberührt). */
create or replace function public.werbe_kosten_einlesen(p_mandant text, p_zeilen jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_gueltig int;
  v_geschrieben int;
begin
  if not exists (select 1 from public.mandanten where schluessel = p_mandant) then
    raise exception using errcode = 'P0001', message = 'werbung.mandant';
  end if;
  perform set_config('app.mandant', p_mandant, true);
  with x as (
    select distinct on (x.tag, x.ebene, x.kampagne_id, coalesce(x.anzeigengruppe_id, ''), coalesce(x.schluessel, '')) x.*
      from jsonb_to_recordset(case when jsonb_typeof(p_zeilen) = 'array' then p_zeilen else '[]' end) as x (
             tag date, ebene text, kampagne_id text, kampagne text, anzeigengruppe_id text, anzeigengruppe text,
             schluessel text, keyword text, keyword_typ text, anzeige text, zielseite text, impressionen int, klicks int,
             kosten_micros numeric, conversions numeric)
     where x.tag is not null and x.tag > current_date - 400 and x.tag <= current_date + 1
       and x.ebene in ('kampagne', 'keyword', 'anzeige') and nullif(x.kampagne_id, '') is not null
       and (x.ebene = 'kampagne' or nullif(x.schluessel, '') is not null)),
  zaehlen as (select count(*)::int as n from x),
  geschrieben as (
    insert into public.werbe_kosten as c (mandant, tag, kanal, ebene, kampagne_ref, kampagne_name, anzeigengruppe_ref,
                                          anzeigengruppe, schluessel, keyword, keyword_typ, anzeige, zielseite,
                                          impressionen, klicks, kosten_rappen, conversions)
    select p_mandant, x.tag, 'google-ads', x.ebene, x.kampagne_id, left(x.kampagne, 200), coalesce(x.anzeigengruppe_id, ''),
           left(x.anzeigengruppe, 200), coalesce(x.schluessel, ''), left(x.keyword, 200), left(x.keyword_typ, 20),
           left(x.anzeige, 200), left(x.zielseite, 500), greatest(coalesce(x.impressionen, 0), 0),
           greatest(coalesce(x.klicks, 0), 0), greatest(round(coalesce(x.kosten_micros, 0) / 10000.0), 0)::bigint,
           greatest(coalesce(x.conversions, 0), 0)
      from x
    on conflict (mandant, kanal, tag, ebene, kampagne_ref, anzeigengruppe_ref, schluessel) do update
       set kampagne_name = excluded.kampagne_name, anzeigengruppe = excluded.anzeigengruppe, keyword = excluded.keyword,
           keyword_typ = excluded.keyword_typ, anzeige = excluded.anzeige, zielseite = excluded.zielseite,
           impressionen = excluded.impressionen, klicks = excluded.klicks, kosten_rappen = excluded.kosten_rappen,
           conversions = excluded.conversions, geloescht_am = null
     where (c.kampagne_name, c.anzeigengruppe, c.keyword, c.anzeige, c.zielseite, c.impressionen, c.klicks,
            c.kosten_rappen, c.conversions, c.geloescht_am)
           is distinct from (excluded.kampagne_name, excluded.anzeigengruppe, excluded.keyword, excluded.anzeige,
                             excluded.zielseite, excluded.impressionen, excluded.klicks, excluded.kosten_rappen,
                             excluded.conversions, null::timestamptz)
    returning 1)
  select (select n from zaehlen), (select count(*)::int from geschrieben) into v_gueltig, v_geschrieben;
  return jsonb_build_object('erhalten', jsonb_array_length(case when jsonb_typeof(p_zeilen) = 'array' then p_zeilen else '[]' end),
                            'gueltig', v_gueltig, 'geschrieben', v_geschrieben);
end
$$;

/**
 * Aufträge für Googles geplanten Upload «Conversions aus Klicks»: nur mit gclid, Deckungsbeitrag erfasst, Auftrag in
 * den letzten 90 Tagen und Klick höchstens 90 Tage davor. Keine Namen oder Kontaktdaten.
 */
create or replace function public.werbung_rueckmeldung(p_mandant text)
returns table (gclid text, conversion_name text, conversion_time text, wert numeric, waehrung text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_name text;
  v_tage int;
begin
  perform set_config('app.mandant', p_mandant, true);
  select coalesce(e.wert #>> '{rueckmeldung,conversion_name}', 'Auftrag'),
         coalesce((e.wert #>> '{rueckmeldung,tage}')::int, 90)
    into v_name, v_tage from public.einstellungen e where e.schluessel = 'werbung';
  return query
  select v.herkunft ->> 'gclid', coalesce(v_name, 'Auftrag'),
         to_char(s.am at time zone 'Europe/Zurich', 'YYYY-MM-DD HH24:MI:SS'),
         round(s.deckungsbeitrag_rappen / 100.0, 2), 'CHF'
    from public.anfrage_stufen s join public.verkaufschancen v on v.id = s.verkaufschance_id
   where s.mandant = p_mandant and s.stufe = 'auftrag' and s.geloescht_am is null and v.geloescht_am is null
     and nullif(v.herkunft ->> 'gclid', '') is not null and s.deckungsbeitrag_rappen is not null
     and s.am >= now() - make_interval(days => coalesce(v_tage, 90))
     and coalesce(v.eingang_am, (v.erstellt_am at time zone 'Europe/Zurich')::date)
         >= (s.am at time zone 'Europe/Zurich')::date - coalesce(v_tage, 90)
   order by s.am;
end
$$;

revoke execute on function public.werbung_kampagnen(), public.werbe_kampagne_speichern(jsonb),
  public.werbe_kampagne_papierkorb(uuid), public.werbung_anfragen(date, date), public.werbung_kosten(date, date),
  public.werbung_auftraege(), public.werbung_auftrag_setzen(uuid, bigint, bigint),
  public.werbe_kosten_erfassen(uuid, date, bigint, int, int), public.werbung_entscheide(),
  public.werbung_entscheiden(uuid, date, bigint, text, text, text, jsonb) from public, anon;
grant execute on function public.werbung_kampagnen(), public.werbe_kampagne_speichern(jsonb),
  public.werbe_kampagne_papierkorb(uuid), public.werbung_anfragen(date, date), public.werbung_kosten(date, date),
  public.werbung_auftraege(), public.werbung_auftrag_setzen(uuid, bigint, bigint),
  public.werbe_kosten_erfassen(uuid, date, bigint, int, int), public.werbung_entscheide(),
  public.werbung_entscheiden(uuid, date, bigint, text, text, text, jsonb) to authenticated;
revoke execute on function public.werbe_kosten_einlesen(text, jsonb), public.werbung_rueckmeldung(text)
  from public, anon, authenticated;
grant execute on function public.werbe_kosten_einlesen(text, jsonb), public.werbung_rueckmeldung(text) to service_role;

select intern.mandatslogik_einrichten();
