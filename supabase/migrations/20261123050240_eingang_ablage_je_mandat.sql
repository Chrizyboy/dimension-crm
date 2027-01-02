-- Lieferantenrechnungen je Mandat ablegen (Prüfrunde 6, S9 «Compta › factures», 02.01.2027). Bisher legte der
-- Zeitplan jede hochgeladene Rechnung in Dimensions Bibliothek «Administration», Ordner «Compta/factures <Jahr>»,
-- auch die von Halora. Jetzt: Dimension wie bisher (einstellungen.finanzen.eingang.ablage), jedes andere Mandat nur,
-- wenn unter …ablage.mandate.<mandat> Bibliothek und Ordner stehen. Ohne Eintrag bleibt die Rechnung in Work und
-- geht wie bisher an AbaNinja, nur nicht in SharePoint. Die Akte zeigt den Ordner aus der Einstellung.

/** Ablage-Einstellung eines Mandats {bibliothek, ordner}, null = nicht ablegen. */
create or replace function intern.eingang_ablage_cfg(p_mandant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when jsonb_typeof(a -> 'mandate' -> p_mandant) = 'object' then
      jsonb_build_object('bibliothek', coalesce(nullif(a -> 'mandate' -> p_mandant ->> 'bibliothek', ''), 'Administration'),
                         'ordner', coalesce(nullif(a -> 'mandate' -> p_mandant ->> 'ordner', ''), 'Compta/factures {jahr}'))
    when coalesce(p_mandant, 'dimension') = 'dimension' then
      jsonb_build_object('bibliothek', coalesce(nullif(a ->> 'bibliothek', ''), 'Administration'),
                         'ordner', coalesce(nullif(a ->> 'ordner', ''), 'Compta/factures {jahr}'))
  end
  from (select coalesce(intern.fin_cfg() #> '{eingang,ablage}', '{}') as a) x
$$;

/** Ordner für die Anzeige, z. B. «Administration › Compta › factures 2027»; null = wird nicht abgelegt. */
create or replace function intern.eingang_ablage_anzeige(p_mandant text, p_jahr integer) returns text
language sql stable security definer set search_path = '' as $$
  select c ->> 'bibliothek' || ' › '
         || replace(trim(both '/' from replace(c ->> 'ordner', '{jahr}', p_jahr::text)), '/', ' › ')
    from (select intern.eingang_ablage_cfg(p_mandant) as c) x
   where c is not null
$$;

/** Liste: neu hinten der Ablage-Ordner des Mandats (null = für dieses Mandat wird nicht abgelegt). */
create or replace view public.eingangsrechnungen_liste with (security_invoker = true) as
select e.id, e.quelle, e.lieferant, e.nummer, e.datum, e.faellig_am, e.betrag_rappen, e.offen_rappen, e.skonto_prozent,
       e.skonto_bis, e.projekt_id, p.nummer as projekt_nummer, p.titel as projekt_titel, intern.kontaktname(k) as kunde,
       e.bestellung_id, b.nummer as bestellung_nummer, e.dokument_id, e.text, e.status,
       e.visum_pl_person_id, pl.name as visum_pl_person, e.visum_pl_von, vpl.name as visum_pl_von_name, e.visum_pl_am,
       e.visum_pl_bemerkung, e.visum_gl_noetig, e.visum_gl_von, vgl.name as visum_gl_von_name, e.visum_gl_am,
       e.visum_gl_bemerkung, ab.name as abgelehnt_von_name, e.abgelehnt_grund, e.bezahlt_am, e.erstellt_am,
       e.status in ('neu', 'visum_pl', 'visum_gl', 'bereit') and e.faellig_am < (now() at time zone 'Europe/Zurich')::date as ueberfaellig,
       coalesce(case
         when e.quelle = 'upload' then e.status = 'visum_pl'
                                       and (select intern.meine_person_id()) = any (intern.eingang_pruefer())
                                       and e.hochgeladen_von is distinct from (select intern.meine_person_id())
         when e.status = 'visum_pl' then e.visum_pl_person_id = (select intern.meine_person_id())
                              or (select intern.meine_person_id()) = any (intern.visum_gl_personen())
         when e.status = 'visum_gl' then (select intern.meine_person_id()) = any (intern.visum_gl_personen())
                              and e.visum_pl_von is distinct from (select intern.meine_person_id())
         else false end, false) as ich_visiere,
       e.grund, e.mwst_rappen, e.iban, e.referenz, e.periode_von, e.periode_bis, e.hochgeladen_von,
       hv.name as hochgeladen_von_name,
       intern.eingang_dateiname(e.datum, e.lieferant, e.nummer, e.grund) as dateiname,
       intern.eingang_ablage_jahr(e.datum, e.periode_von) as ablage_jahr,
       intern.eingang_abgrenzung(e.datum, e.periode_von, e.periode_bis, e.betrag_rappen) as abgrenzung,
       e.ablage_url, e.ablage_fehler,
       e.ablage_url is not null and e.ablage_name = intern.eingang_dateiname(e.datum, e.lieferant, e.nummer, e.grund)
         and e.ablage_jahr_ist = intern.eingang_ablage_jahr(e.datum, e.periode_von) as abgelegt,
       e.abaninja_ausgang_id is not null as an_abaninja,
       intern.eingang_ablage_anzeige(e.mandant, intern.eingang_ablage_jahr(e.datum, e.periode_von)) as ablage_ordner
  from public.eingangsrechnungen e
  left join public.projekte p on p.id = e.projekt_id
  left join public.kontakte k on k.id = p.kontakt_id
  left join public.bestellungen b on b.id = e.bestellung_id
  left join public.personen pl on pl.id = e.visum_pl_person_id
  left join public.personen vpl on vpl.id = e.visum_pl_von
  left join public.personen vgl on vgl.id = e.visum_gl_von
  left join public.personen ab on ab.id = e.abgelehnt_von
  left join public.personen hv on hv.id = e.hochgeladen_von
 where e.geloescht_am is null;

/** Zeitplan: offene Ablagen mit Bibliothek und Ordner des Mandats; Mandate ohne Ordner fehlen. */
drop function if exists public.eingang_ablage_offen(integer);
create function public.eingang_ablage_offen(p_limit integer) returns table (
  id uuid, speicher_pfad text, dateiname text, jahr integer, item_id text, bibliothek text, ordner text)
language sql stable security definer set search_path = '' as $$
  select e.id, d.speicher_pfad, intern.eingang_dateiname(e.datum, e.lieferant, e.nummer, e.grund),
         intern.eingang_ablage_jahr(e.datum, e.periode_von), e.ablage_item_id,
         c.cfg ->> 'bibliothek', c.cfg ->> 'ordner'
    from public.eingangsrechnungen e
    join public.dokumente d on d.id = e.dokument_id and d.speicher_pfad is not null
    cross join lateral (select intern.eingang_ablage_cfg(e.mandant) as cfg) c
   where e.geloescht_am is null and e.quelle = 'upload' and e.status <> 'storniert' and c.cfg is not null
     and (e.ablage_name is distinct from intern.eingang_dateiname(e.datum, e.lieferant, e.nummer, e.grund)
          or e.ablage_jahr_ist is distinct from intern.eingang_ablage_jahr(e.datum, e.periode_von))
     -- nach einem Fehler höchstens stündlich neu versuchen
     and (e.ablage_fehler is null or e.ablage_versucht_am < now() - interval '1 hour')
   order by e.erstellt_am
   limit greatest(1, least(p_limit, 50))
$$;
revoke execute on function public.eingang_ablage_offen(integer) from public, anon, authenticated;
grant execute on function public.eingang_ablage_offen(integer) to service_role;
revoke execute on function intern.eingang_ablage_cfg(text) from public, anon;
revoke execute on function intern.eingang_ablage_anzeige(text, integer) from public, anon;
grant execute on function intern.eingang_ablage_cfg(text) to authenticated;
grant execute on function intern.eingang_ablage_anzeige(text, integer) to authenticated;

select intern.mandatslogik_einrichten();
