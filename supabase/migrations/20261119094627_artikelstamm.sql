-- Artikelstamm (Chris 09.12.2026): «Verknüpfe die Artikel mit unseren Preislisten. Mach einen richtigen Artikelstamm
-- daraus, damit wir unsere Artikel bewirtschaften können.» Regel Chris 08.12.2026: gleicher Artikel verschiedener
-- Lieferanten = EIN Artikel mit beiden Nummern.
--
-- * Weitere Nummern eines Artikels (K2, Solarstand, Krannich …) stehen in `lieferantenpreise.artikelnummer`, auch ohne
--   Preis und ohne Lieferant. Die Hauptnummer `artikel.artikelnummer` bleibt, damit Preis-Import und Eturnity weiter
--   dieselbe Nummer finden.
-- * Zusammenführen nur über `artikel_zusammenfuehren` (Recht «preise»): alles hängt danach am behaltenen Artikel, der
--   andere geht in den Papierkorb (`zusammengefuehrt_in`). Doppelt erfasster Bestand zählt nur einmal.
-- * EKP im Lager: eigener Lager-EKP, sonst der günstigste EK aus der Preisliste.
-- * Sicht `artikel_stamm`: jeder Artikel einmal, mit Nummern, Preis, Bestand und Platz.

alter table public.artikel add column if not exists zusammengefuehrt_in uuid references public.artikel (id);

/** Alle Nummern eines Artikels (Hauptnummer zuerst), für Suche, Scannen und Greiferzettel. */
create or replace function intern.artikel_nummern(p_artikel uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select array(
    select distinct on (lower(n)) n from (
      select a.artikelnummer as n, 0 as r from public.artikel a where a.id = p_artikel
      union all
      select lp.artikelnummer, 1 from public.lieferantenpreise lp
       where lp.artikel_id = p_artikel and lp.geloescht_am is null
    ) x where nullif(trim(n), '') is not null order by lower(n), r
  )
$$;

/** Günstigster gültiger EK aus der Preisliste (wie Sicht `preisliste`). */
create or replace function intern.preisliste_ek(p_artikel uuid) returns bigint
language sql stable set search_path = '' as $$
  select min(lp.ek_rappen) from public.lieferantenpreise lp
   where lp.artikel_id = p_artikel and lp.geloescht_am is null and lp.ek_rappen is not null
$$;

/**
 * Zwei Artikel zu einem zusammenführen (p_weg → p_behalten). Nummern, Lieferantenpreise, Codes, Eturnity-Namen,
 * Bestand und alle Verweise wandern mit. `p_doppelt`: derselbe Bestand war zweimal erfasst (gleiche Ware) → die
 * Menge des weggelegten Artikels wird nicht dazugezählt. Gibt die Zahl der umgehängten Zeilen zurück.
 */
create or replace function intern.artikel_zusammenfuehren(p_behalten uuid, p_weg uuid, p_doppelt boolean default false)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  b public.artikel;
  w public.artikel;
  r record;
  lb public.lagerbestand;
  v_n int;
  v_total int := 0;
begin
  if p_behalten = p_weg then raise exception using errcode = 'P0001', message = 'lager.zusammenfuehren_gleich'; end if;
  select * into b from public.artikel where id = p_behalten and geloescht_am is null for update;
  select * into w from public.artikel where id = p_weg and geloescht_am is null for update;
  if b.id is null or w.id is null then raise exception using errcode = 'P0001', message = 'lager.zusammenfuehren_fehlt'; end if;

  -- Lieferantenpreise: gleicher Lieferant schon da → Nummer/Preis nur ergänzen, sonst umhängen.
  for r in select * from public.lieferantenpreise where artikel_id = p_weg and geloescht_am is null loop
    if r.lieferant_id is not null and exists (select 1 from public.lieferantenpreise
         where artikel_id = p_behalten and lieferant_id = r.lieferant_id) then
      update public.lieferantenpreise x
         set artikelnummer = coalesce(x.artikelnummer, r.artikelnummer), ek_rappen = coalesce(x.ek_rappen, r.ek_rappen),
             geloescht_am = null
       where x.artikel_id = p_behalten and x.lieferant_id = r.lieferant_id;
      update public.lieferantenpreise set geloescht_am = now() where id = r.id;
    else
      update public.lieferantenpreise set artikel_id = p_behalten where id = r.id;
    end if;
    v_total := v_total + 1;
  end loop;
  -- Die Hauptnummer des weggelegten Artikels bleibt als weitere Nummer erhalten.
  if nullif(trim(w.artikelnummer), '') is not null
     and not (lower(w.artikelnummer) = any (select lower(n) from unnest(intern.artikel_nummern(p_behalten)) n)) then
    if w.bevorzugter_lieferant_id is not null and not exists (select 1 from public.lieferantenpreise
         where artikel_id = p_behalten and lieferant_id = w.bevorzugter_lieferant_id) then
      insert into public.lieferantenpreise (artikel_id, lieferant_id, artikelnummer)
      values (p_behalten, w.bevorzugter_lieferant_id, w.artikelnummer);
    else
      insert into public.lieferantenpreise (artikel_id, artikelnummer) values (p_behalten, w.artikelnummer);
    end if;
  end if;

  -- Bestand je Lagerort: eine Zeile pro Artikel und Lager.
  for lb in select * from public.lagerbestand where artikel_id = p_weg and geloescht_am is null loop
    if exists (select 1 from public.lagerbestand where artikel_id = p_behalten and lagerort_id = lb.lagerort_id) then
      update public.lagerbestand x set
        menge = case when x.geloescht_am is not null then lb.menge
                     when p_doppelt then x.menge else x.menge + lb.menge end,
        reserviert = case when x.geloescht_am is not null then lb.reserviert
                          when p_doppelt then greatest(x.reserviert, lb.reserviert) else x.reserviert + lb.reserviert end,
        lagerplatz = case when x.geloescht_am is null then coalesce(x.lagerplatz, lb.lagerplatz) else lb.lagerplatz end,
        bereich = case when x.geloescht_am is null then coalesce(x.bereich, lb.bereich) else lb.bereich end,
        mindestmenge = greatest(x.mindestmenge, lb.mindestmenge),
        notiz = nullif(concat_ws(' · ', x.notiz, lb.notiz), ''),
        geloescht_am = null
       where x.artikel_id = p_behalten and x.lagerort_id = lb.lagerort_id;
      update public.lagerbestand set geloescht_am = now() where id = lb.id;
    else
      update public.lagerbestand set artikel_id = p_behalten where id = lb.id;
    end if;
    v_total := v_total + 1;
  end loop;

  -- Alle übrigen Verweise per Fremdschlüssel umhängen (auch Tabellen, die später dazukommen).
  for r in
    select c.conrelid::regclass as tabelle, a.attname as spalte
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and c.confrelid = 'public.artikel'::regclass and array_length(c.conkey, 1) = 1
       and c.conrelid not in ('public.lagerbestand'::regclass, 'public.lieferantenpreise'::regclass)
  loop
    if r.tabelle = 'public.artikel'::regclass then
      execute format('update %s set %I = $1 where %I = $2 and id <> $1', r.tabelle, r.spalte, r.spalte)
        using p_behalten, p_weg;
    else
      execute format('update %s set %I = $1 where %I = $2', r.tabelle, r.spalte, r.spalte) using p_behalten, p_weg;
    end if;
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
  end loop;

  update public.artikel set
    lager_codes = (select coalesce(array_agg(distinct c), '{}') from unnest(coalesce(b.lager_codes, '{}') || coalesce(w.lager_codes, '{}')) c),
    eturnity_namen = (select coalesce(array_agg(distinct c), '{}') from unnest(coalesce(b.eturnity_namen, '{}') || coalesce(w.eturnity_namen, '{}')) c),
    lager_ekp_rappen = coalesce(b.lager_ekp_rappen, w.lager_ekp_rappen),
    bevorzugter_lieferant_id = coalesce(b.bevorzugter_lieferant_id, w.bevorzugter_lieferant_id),
    gewicht_kg = coalesce(b.gewicht_kg, w.gewicht_kg),
    masse = coalesce(b.masse, w.masse)
   where id = p_behalten;
  update public.artikel set geloescht_am = now(), zusammengefuehrt_in = p_behalten,
         lager_codes = '{}', eturnity_namen = '{}'
   where id = p_weg;
  return v_total;
end
$$;
revoke execute on function intern.artikel_zusammenfuehren(uuid, uuid, boolean) from public, anon, authenticated;

/** Aus der App: nur mit Recht «preise» (oder Administration). Der SQL-Editor ruft die interne Funktion direkt. */
create or replace function public.artikel_zusammenfuehren(p_behalten uuid, p_weg uuid, p_doppelt boolean default false)
returns int
language plpgsql security definer set search_path = '' as $$
begin
  if not (intern.hat_recht('preise') or intern.hat_recht('admin')) then
    raise exception using errcode = '42501', message = 'lager.zusammenfuehren_kein_recht';
  end if;
  return intern.artikel_zusammenfuehren(p_behalten, p_weg, p_doppelt);
end
$$;
revoke execute on function public.artikel_zusammenfuehren(uuid, uuid, boolean) from public, anon;
grant execute on function public.artikel_zusammenfuehren(uuid, uuid, boolean) to authenticated;

-- Greiferzettel: eine weitere Nummer (z. B. K2 im K2-Base-Bericht) im Text findet den Artikel genauso sicher.
create or replace function intern.artikel_fuer_position(p_text text, p_kategorie text)
returns table (artikel_id uuid, sicher boolean)
language sql stable set search_path = '' as $$
  select x.id, x.sicher from (
    (select a.id, true as sicher, 1 as rang, 0::real as s from public.artikel a
      where a.geloescht_am is null and intern.eturnity_name(p_text) = any (a.eturnity_namen) limit 1)
    union all
    (select a.id, true, 2, 0::real from public.artikel a
      where a.geloescht_am is null and a.archiviert_am is null and intern.eturnity_name(a.name) = intern.eturnity_name(p_text)
      limit 1)
    union all
    (select n.artikel_id, true, 2, length(n.nummer)::real from (
        select a.id as artikel_id, a.artikelnummer as nummer from public.artikel a
         where a.geloescht_am is null and a.archiviert_am is null
        union all
        select lp.artikel_id, lp.artikelnummer from public.lieferantenpreise lp
          join public.artikel a on a.id = lp.artikel_id and a.geloescht_am is null and a.archiviert_am is null
         where lp.geloescht_am is null
      ) n
      where length(n.nummer) >= 4 and position(lower(n.nummer) in lower(p_text)) > 0
      order by length(n.nummer) desc limit 1)
    union all
    (select a.id, false, 3, public.similarity(lower(a.name), lower(p_text)) from public.artikel a
      where a.geloescht_am is null and a.archiviert_am is null
        and (p_kategorie is null or a.kategorie = p_kategorie)
        and public.similarity(lower(a.name), lower(p_text)) > 0.3
      order by public.similarity(lower(a.name), lower(p_text)) desc limit 1)
  ) x order by x.rang limit 1
$$;

-- Lager-Übersicht wie bisher; EKP fällt ohne eigenen Lager-EKP auf den EK der Preisliste zurück, dazu am Ende
-- die weiteren Nummern (für Suche und Anzeige).
create or replace view public.lager_uebersicht with (security_invoker = true) as
select lb.id, lb.lagerort_id, lo.name as lagerort, lb.artikel_id, a.name as artikel, a.artikelnummer, a.kategorie,
       a.einheit, lb.menge, lb.reserviert, lb.menge - lb.reserviert as frei, lb.mindestmenge,
       coalesce((select sum(greatest(p.menge - p.geliefert_menge, 0))
                   from public.bestellpositionen p join public.bestellungen b on b.id = p.bestellung_id
                  where p.artikel_id = lb.artikel_id and b.lagerort_id = lb.lagerort_id and p.projekt_material_id is null
                    and p.geloescht_am is null and b.geloescht_am is null
                    and b.status in ('entwurf', 'freigegeben', 'bestellt', 'teilgeliefert')), 0) as unterwegs,
       (lb.mindestmenge is not null and lb.menge - lb.reserviert < lb.mindestmenge) as unter_mindest,
       lb.geaendert_am,
       lb.lagerplatz,
       coalesce(a.lager_ekp_rappen, intern.preisliste_ek(a.id)) as ekp_rappen,
       case when coalesce(a.lager_ekp_rappen, intern.preisliste_ek(a.id)) is not null
            then round(greatest(lb.menge, 0) * coalesce(a.lager_ekp_rappen, intern.preisliste_ek(a.id)))::bigint end
         as lagerwert_rappen,
       lb.bereich,
       lb.notiz,
       lb.gemeldet_am,
       lb.gemeldet_text,
       (select pe.kurzzeichen from public.personen pe where pe.id = lb.gemeldet_von) as gemeldet_von,
       (lb.menge <= intern.lager_pruefen_bis() and lb.geprueft_menge is distinct from lb.menge) as pruefen,
       lb.geprueft_am,
       array_remove(intern.artikel_nummern(a.id), a.artikelnummer) as weitere_nummern
  from public.lagerbestand lb
  join public.lagerorte lo on lo.id = lb.lagerort_id
  join public.artikel a on a.id = lb.artikel_id
 where lb.geloescht_am is null;
grant select on public.lager_uebersicht to authenticated;

/**
 * Artikelstamm: jeder Artikel einmal (Preisliste und Lager), mit allen Nummern, Lieferant, VK, EK (nur Recht «preise»),
 * Bestand, Platz und Mindestmenge. Die Preise rechnet weiter die Sicht `preisliste`.
 */
drop view if exists public.artikel_stamm;
create view public.artikel_stamm with (security_invoker = true) as
-- EK: Preisliste, sonst der geschätzte EKP des Lagers (beides nur mit Recht «preise» lesbar).
select p.id, p.artikelnummer, p.name, p.kategorie, p.hersteller_gruppe, p.einheit, p.vk_rappen,
       coalesce(p.ek_rappen, (select a.lager_ekp_rappen from public.artikel a where a.id = p.id)) as ek_rappen,
       p.lieferant, p.archiviert_am,
       array_remove(intern.artikel_nummern(p.id), p.artikelnummer) as weitere_nummern,
       (select json_agg(json_build_object('lieferant', l.name, 'nummer', lp.artikelnummer,
                                         'ek_rappen', case when intern.hat_recht('preise') then lp.ek_rappen end)
                        order by lp.ek_rappen nulls last, l.name)
          from public.lieferantenpreise lp left join public.lieferanten l on l.id = lp.lieferant_id
         where lp.artikel_id = p.id and lp.geloescht_am is null) as lieferanten,
       (p.vk_rappen is not null or p.ek_rappen is not null
        or exists (select 1 from public.lieferantenpreise lp
                    where lp.artikel_id = p.id and lp.geloescht_am is null and lp.ek_rappen is not null)) as in_preisliste,
       lb.menge as bestand, lb.reserviert, lb.menge - lb.reserviert as frei, lb.mindestmenge, lb.lagerplatz, lb.bereich,
       lb.id as lagerbestand_id
  from public.preisliste p
  left join lateral (
    select sum(x.menge) as menge, sum(x.reserviert) as reserviert, max(x.mindestmenge) as mindestmenge,
           string_agg(distinct x.lagerplatz, ', ') as lagerplatz, max(x.bereich) as bereich, (array_agg(x.id))[1] as id
      from public.lagerbestand x where x.artikel_id = p.id and x.geloescht_am is null
  ) lb on true;
grant select on public.artikel_stamm to authenticated;
