-- Rechner-Zahlen der Website halora.ch (Chris 29.12.2026, Rechner-Prüfung Punkt 13): Berechnungen ohne Kontakt lösen
-- keine Mail und keinen Lead mehr aus, sondern werden nur gezählt. Der Zeitplan holt die Tageszahlen stündlich von
-- GET https://www.halora.ch/api/zahlen/ (gleicher Schlüssel wie der Webhook, HALORA_WEBSITE_SCHLUESSEL) und schreibt
-- sie hier hinein; die Werbe-Kontrolle zeigt sie (geöffnet, Ergebnis, Bericht, Anfrage, Abbruch-Schritt).
-- Neusenden überschreibt den Tag, damit spätere Korrekturen der Website ankommen. Keine Personendaten, nur Zahlen.

create table public.website_zahlen (
  id          uuid primary key default gen_random_uuid(),
  tag         date not null,
  quelle      text not null default '',   -- utm_source, google-ads, meta-ads oder leer (direkt)
  ereignis    text not null,              -- rechner_offen, rechner_ergebnis, anfrage_gesendet, view …
  teil        text not null default '',   -- bei rechner_abbruch der Schritt, z. B. «solarrechner-dach»
  anzahl      int not null default 0 check (anzahl >= 0),
  besucher    int not null default 0 check (besucher >= 0)
);
select intern.richte_fachtabelle_ein('website_zahlen', 'preise');
comment on table public.website_zahlen is
  'Tageszahlen der Website (Rechner, Anfragen) aus GET /api/zahlen/ der Website, nur über website_zahlen_einlesen.';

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
    'marketing_plaene', 'marketing_plan_aufgaben', 'marketing_plan_kosten', 'website_zahlen'
  ]::text[]
$$;
select intern.richte_mandat_ein('website_zahlen');
create unique index website_zahlen_eindeutig on public.website_zahlen (mandant, tag, quelle, ereignis, teil);

-- Einlesen durch den Zeitplan (nur service_role). Der Zeitraum der Antwort ersetzt die Tage darin ganz: was die Website
-- für einen Tag nicht mehr meldet, verschwindet. Unbekannte Ereignisse werden trotzdem gespeichert (die App zeigt nur
-- die bekannten), damit ein neues Ereignis der Website nicht verloren geht.
create or replace function public.website_zahlen_einlesen(p_mandant text, p_von date, p_bis date, p_tage jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_n int;
begin
  if not exists (select 1 from public.mandanten where schluessel = p_mandant) then
    raise exception using errcode = 'P0001', message = 'werbung.mandant';
  end if;
  if p_von is null or p_bis is null or p_bis < p_von or p_bis - p_von > 400 then
    raise exception using errcode = 'P0001', message = 'werbung.zeitraum';
  end if;
  perform set_config('app.mandant', p_mandant, true);
  delete from public.website_zahlen where mandant = p_mandant and tag between p_von and p_bis;
  insert into public.website_zahlen (mandant, tag, quelle, ereignis, teil, anzahl, besucher)
  select p_mandant, x.tag, left(coalesce(x.quelle, ''), 100), left(x.ereignis, 60), left(coalesce(x.teil, ''), 100),
         sum(greatest(coalesce(x.anzahl, 0), 0)), sum(greatest(coalesce(x.besucher, 0), 0))
    from jsonb_to_recordset(case when jsonb_typeof(p_tage) = 'array' then p_tage else '[]' end)
         as x (tag date, quelle text, ereignis text, teil text, anzahl int, besucher int)
   where x.tag between p_von and p_bis and nullif(x.ereignis, '') is not null
   group by x.tag, left(coalesce(x.quelle, ''), 100), left(x.ereignis, 60), left(coalesce(x.teil, ''), 100);
  get diagnostics v_n = row_count;
  return v_n;
end
$$;
revoke execute on function public.website_zahlen_einlesen(text, date, date, jsonb) from public, anon, authenticated;
grant execute on function public.website_zahlen_einlesen(text, date, date, jsonb) to service_role;

-- Für die Werbe-Kontrolle (wer Werbekosten sehen darf, nur das aktive Mandat): Summen je Quelle, Ereignis und Teil.
create or replace function public.website_zahlen(p_von date, p_bis date)
returns table (quelle text, ereignis text, teil text, anzahl bigint, besucher bigint, letzter_tag date)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  select z.quelle, z.ereignis, z.teil, sum(z.anzahl)::bigint, sum(z.besucher)::bigint, max(z.tag)
    from public.website_zahlen z
   where z.geloescht_am is null and intern.im_mandat(z.mandant) and z.tag between p_von and p_bis
   group by z.quelle, z.ereignis, z.teil;
end
$$;
revoke execute on function public.website_zahlen(date, date) from public, anon;
grant execute on function public.website_zahlen(date, date) to authenticated;

select intern.mandatslogik_einrichten();
