-- Kundenportal «Mein Halora»: Zahlungen und Rechnungen.
--
-- Chris 29.12.2026 (Auswahl, Paket 26 «Rechnungen und Zahlungen sehen»: Ja), 31.12.2026: «nein alles gleich machen».
--
--   * Der Kunde sieht je Projekt seinen Zahlungsplan: jede Rate mit Betrag und Stand («folgt», «offen» mit Zahlbar-bis,
--     «teilweise bezahlt», «bezahlt» mit Datum). Dazu die übrigen Rechnungen (Service, Wartung, einzelne Rechnungen).
--   * Quelle sind `zahlungsplan` und `rechnungen`, also dieselben Zahlen wie in der Buchhaltung des CRM. Entwürfe und
--     stornierte Rechnungen erscheinen nie. Keine Mahnstufen, keine internen Notizen.
--   * Sehen darf das nur der Kontakt, auf den die Rechnung lautet, und bei Projekten nur mit einer Rolle am Gebäude,
--     die Preise sieht.
--   * Das PDF gibt es im Portal, wenn es im CRM abgelegt ist (`rechnungen.dokument_id`). Die Datei geht nie durch
--     das Portal: der Server bekommt einen Link, der nach einer Minute erlischt. Jedes Öffnen wird vermerkt.

/** Sieht dieser Zugang an diesem Gebäude Beträge? (Rolle mit «preise», gültig.) */
create or replace function intern.portal_preise_am(p_zugang uuid, p_objekt uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.portal_rollen r
      join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
     where r.zugang_id = p_zugang and r.objekt_id = p_objekt and r.geloescht_am is null
       and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
       and coalesce((a.eigenschaften ->> 'preise')::boolean, false))
$$;

/** Die Rechnungen, die ein Zugang sehen darf: gestellt oder bezahlt, auf seinen Kontakt, in seinem Mandat. */
create or replace function intern.portal_rechnungen_sichtbar(p_zugang uuid) returns setof public.rechnungen
language sql stable security definer set search_path = '' as $$
  select r.*
    from public.portal_zugaenge z
    join public.rechnungen r on r.kontakt_id = z.kontakt_id and r.mandant = z.mandant
    left join public.projekte p on p.id = r.projekt_id
   where z.id = p_zugang and z.geloescht_am is null
     and r.geloescht_am is null and r.status in ('gestellt', 'teilbezahlt', 'bezahlt')
     and (p.id is null or p.objekt_id is null or intern.portal_preise_am(z.id, p.objekt_id))
$$;

/** Eine Rechnung, wie sie der Kunde sieht. Die Nummer ist die auf dem Papier (aus der Buchhaltung, sonst die eigene). */
create or replace function intern.portal_rechnung_zeile(r public.rechnungen) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', r.id,
    'nummer', coalesce(nullif(r.abaninja_nummer, ''), r.nummer),
    'art', r.art,
    'titel', nullif(r.titel, ''),
    'datum', r.datum,
    'faellig_am', r.faellig_am,
    'betrag_rappen', r.total_rappen,
    'bezahlt_rappen', r.bezahlt_rappen,
    'offen_rappen', greatest(r.total_rappen - r.bezahlt_rappen - coalesce(r.ausgebucht_rappen, 0), 0),
    'stand', case r.status when 'bezahlt' then 'bezahlt' when 'teilbezahlt' then 'teilbezahlt' else 'offen' end,
    'bezahlt_am', case when r.status = 'bezahlt' then r.bezahlt_am end,
    'pdf', exists (select 1 from public.dokumente d
                    where d.id = r.dokument_id and d.geloescht_am is null and d.speicher = 'intern'
                      and d.speicher_pfad is not null)))
$$;

/**
 * Zahlungen eines Zugangs: `zahlungen[]` je Projekt mit den Raten des Zahlungsplans, `rechnungen[]` mit allem, was
 * nicht zu einer gezeigten Rate gehört. Eine Rate «folgt», solange sie nicht verrechnet ist; ein Entwurf zählt nicht.
 */
create or replace function intern.portal_rechnungen_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with z as (
    select * from public.portal_zugaenge where id = p_zugang and geloescht_am is null
  ), raten as (
    select p.id as projekt_id, p.titel, p.erstellt_am as p_am, t.id as rate_id, t.reihenfolge, t.erstellt_am as t_am,
           t.bezeichnung, coalesce((s.r).total_rappen, t.betrag_rappen) as betrag,
           case when (s.r).status = 'bezahlt' or ((s.r).id is null and t.bezahlt_am is not null) then 'bezahlt'
                when (s.r).status = 'teilbezahlt' then 'teilbezahlt'
                when (s.r).id is not null then 'offen'
                -- Direkt in der Buchhaltung verrechnet, ohne Rechnung im CRM.
                when t.rechnung_am is not null and not exists (
                       select 1 from public.rechnungen e where e.zahlungsplan_id = t.id and e.geloescht_am is null) then 'offen'
                else 'folgt' end as stand,
           s.r as rechnung, coalesce((s.r).bezahlt_am, t.bezahlt_am) as bezahlt_am, t.rechnung_am
      from z
      join public.projekte p on p.kontakt_id = z.kontakt_id and p.mandant = z.mandant and p.geloescht_am is null
                            and (p.objekt_id is null or intern.portal_preise_am(z.id, p.objekt_id))
      join public.zahlungsplan t on t.projekt_id = p.id and t.geloescht_am is null
      left join lateral (
        select x as r from intern.portal_rechnungen_sichtbar(p_zugang) x
         where x.zahlungsplan_id = t.id order by x.datum desc nulls last limit 1) s on true
  ), je_projekt as (
    select r.projekt_id, min(r.titel) as titel, min(r.p_am) as p_am,
           sum(r.betrag) as summe,
           sum(case r.stand when 'bezahlt' then r.betrag when 'teilbezahlt' then (r.rechnung).bezahlt_rappen else 0 end) as bezahlt,
           jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'text', r.bezeichnung, 'betrag_rappen', r.betrag, 'stand', r.stand,
             'bezahlt_am', case when r.stand = 'bezahlt' then r.bezahlt_am end,
             'verrechnet_am', case when r.stand = 'offen' and (r.rechnung).id is null then r.rechnung_am end,
             'rechnung', case when (r.rechnung).id is not null then intern.portal_rechnung_zeile(r.rechnung) end))
             order by r.reihenfolge, r.t_am) as raten
      from raten r group by r.projekt_id
  )
  select jsonb_build_object(
    'zahlungen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'projekt_id', j.projekt_id, 'titel', j.titel, 'summe_rappen', j.summe, 'bezahlt_rappen', j.bezahlt,
               'raten', j.raten) order by j.p_am desc)
        from je_projekt j), '[]'::jsonb),
    'rechnungen', coalesce((
      select jsonb_agg(intern.portal_rechnung_zeile(s) order by s.datum desc nulls last, s.erstellt_am desc)
        from intern.portal_rechnungen_sichtbar(p_zugang) s
       where not exists (select 1 from raten r where (r.rechnung).id = s.id)), '[]'::jsonb))
$$;

/**
 * Das abgelegte PDF einer Rechnung: Pfad im Speicher «dokumente» für einen kurzlebigen Link. Nur für Rechnungen, die der Zugang
 * sehen darf; jedes Öffnen steht im Verlauf des Zugangs.
 */
create or replace function public.portal_rechnung_datei(p_token text, p_rechnung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z uuid := intern.portal_sitzung(p_token);
  r public.rechnungen;
  d public.dokumente;
begin
  select * into r from intern.portal_rechnungen_sichtbar(z) x where x.id = p_rechnung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select * into d from public.dokumente x
   where x.id = r.dokument_id and x.geloescht_am is null and x.speicher = 'intern' and x.speicher_pfad is not null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  perform intern.portal_vermerk(z, 'kunde', 'rechnung_geoeffnet',
    jsonb_build_object('rechnung_id', r.id, 'nummer', coalesce(nullif(r.abaninja_nummer, ''), r.nummer)));
  return jsonb_build_object('pfad', d.speicher_pfad,
    'titel', coalesce(nullif(r.abaninja_nummer, ''), r.nummer));
end
$$;

create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', v.liste,
              'projekte', intern.portal_projekte_aus(p_zugang, v.liste))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
         || intern.portal_wahl_fuer(p_zugang)
         || intern.portal_rechnungen_fuer(p_zugang)
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

revoke execute on function intern.portal_preise_am(uuid, uuid) from public, anon, authenticated;
revoke execute on function intern.portal_rechnungen_sichtbar(uuid) from public, anon, authenticated;
revoke execute on function intern.portal_rechnung_zeile(public.rechnungen) from public, anon, authenticated;
revoke execute on function intern.portal_rechnungen_fuer(uuid) from public, anon, authenticated;
revoke execute on function public.portal_rechnung_datei(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_rechnung_datei(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
