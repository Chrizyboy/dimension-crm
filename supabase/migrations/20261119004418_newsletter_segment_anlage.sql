-- Newsletter-Segmente wie V234 (Entscheid 0067, 03.12.2026): Kunden mit Batterie, ohne Batterie, ohne Wallbox.
-- Neuer Schlüssel `segment.anlage`; einzelne Empfänger ohne Kundenbeziehung gehören nie zu einem Anlage-Segment.
create or replace function public.newsletter_empfaenger_fuer(p_newsletter uuid)
returns table (kontakt_id uuid, empfaenger_id uuid, email text, name text, anrede text, vorname text, nachname text,
               firma text, sprache text, versandgrund text, abmelde_schluessel uuid, erhalten boolean)
language sql stable security invoker set search_path = '' as $$
  with n as (select segment from public.newsletter where id = p_newsletter and geloescht_am is null),
  alle as (
    select z.id as kontakt_id, null::uuid as empfaenger_id, lower(trim(z.email)) as email, z.name, z.anrede, z.vorname,
           z.nachname, z.firma, z.sprache, z.versandgrund, k.abmelde_schluessel, 1 as rang
      from public.marketing_zielgruppe z
      join public.kontakte k on k.id = z.id
      cross join n
     where z.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and not z.werbesperre and z.versandgrund is not null
       and (coalesce(jsonb_array_length(n.segment -> 'gruppen'), 0) = 0 or z.gruppe in (select jsonb_array_elements_text(n.segment -> 'gruppen')))
       and (nullif(n.segment ->> 'sprache', '') is null or z.sprache = n.segment ->> 'sprache')
       and (nullif(n.segment ->> 'standort', '') is null or z.standort = n.segment ->> 'standort')
       and (coalesce(jsonb_array_length(n.segment -> 'kantone'), 0) = 0 or z.kanton in (select jsonb_array_elements_text(n.segment -> 'kantone')))
       and case coalesce(n.segment ->> 'anlage', '')
             when 'batterie' then coalesce(z.batterie, false)
             when 'ohne_batterie' then not coalesce(z.batterie, false)
             when 'ohne_wallbox' then not coalesce(z.wallbox, false)
             else true
           end
    union all
    select e.kontakt_id, e.id, lower(trim(e.email)), e.name, null, null, null, null,
           coalesce(nullif(e.einwilligung ->> 'sprache', ''), 'de'), 'einwilligung', e.abmelde_schluessel, 2
      from public.newsletter_empfaenger e cross join n
     where e.geloescht_am is null and not e.gesperrt and e.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
       and coalesce((n.segment ->> 'einzelne')::boolean, true)
       and coalesce(n.segment ->> 'anlage', '') = ''
       and (nullif(n.segment ->> 'sprache', '') is null or coalesce(nullif(e.einwilligung ->> 'sprache', ''), 'de') = n.segment ->> 'sprache')
       and (e.kontakt_id is null or not exists (select 1 from public.kontakte x where x.id = e.kontakt_id and x.werbesperre))
  )
  select distinct on (a.email) a.kontakt_id, a.empfaenger_id, a.email, a.name, a.anrede, a.vorname, a.nachname, a.firma,
         a.sprache, a.versandgrund, a.abmelde_schluessel,
         exists (select 1 from public.ausgangskorb g
                  where g.schluessel = 'newsletter:' || p_newsletter::text || ':' || a.email
                    and g.status <> 'verworfen' and g.geloescht_am is null) as erhalten
    from alle a
   order by a.email, a.rang
$$;
