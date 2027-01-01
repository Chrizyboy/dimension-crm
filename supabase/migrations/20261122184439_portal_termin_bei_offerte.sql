-- Kundenportal: ein Termin zählt auch, wenn die Anfrage schon bei der Offerte ist
--
-- Bisher zeigte das Portal einen Termin nur im Stand «Termin vereinbart». Wird ein Termin abgemacht, während die
-- Offerte schon in Arbeit ist (zum Beispiel nach «Termin anfragen» zu einer Richtofferte), bleibt der Stand bei
-- «Zur Offerte». Der Kunde sah dann im Portal keinen Termin, obwohl einer abgemacht war.
-- Neu zählt der Zeitpunkt: ein Termin in der Zukunft bei «Termin vereinbart» oder «Zur Offerte».
-- Andere Stände bleiben draussen, damit ein alter Zeitpunkt (nicht erreicht, kein Interesse) nie als Termin erscheint.

/**
 * Die Anfrage zu einem Termin, wenn der Zugang sie sehen darf (eigener Kontakt, Rolle am Gebäude) und der Termin
 * noch bevorsteht. Sonst keine Zeile.
 */
create or replace function intern.portal_termin_lead(p_zugang uuid, p_termin uuid) returns public.verkaufschancen
language sql stable security definer set search_path = '' as $$
  select v.* from public.verkaufschancen v
    join public.portal_zugaenge z on z.id = p_zugang and z.geloescht_am is null
   where v.id = p_termin and v.kontakt_id = z.kontakt_id and v.mandant = z.mandant and v.geloescht_am is null
     and v.stufe in ('termin_vereinbart', 'zur_offerte') and v.termin_am > now()
     and (v.objekt_id is null or exists (
            select 1 from public.portal_rollen r
             where r.zugang_id = z.id and r.objekt_id = v.objekt_id and r.geloescht_am is null
               and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())))
$$;

select intern.mandatslogik_einrichten();
