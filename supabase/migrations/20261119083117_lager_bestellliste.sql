-- Bestellliste und «Bestand prüfen» (Chris 08.12.2026):
-- «Alles, was zu bestellen ist, nicht zusammen auf dem Greiferzettel, sondern getrennt. Daraus eine Bestellliste
-- (neues Register), auf dem Greiferzettel abhaken, wenn es eingetroffen ist.»
-- «Zeigt der Lagerbestand 10 Stück oder weniger, zählt der Mitarbeiter kurz nach; stimmt es nicht, Bestand anpassen.»
-- Nach dem Zählen fragt der Zettel «Nachbestellen?», der Mitarbeiter entscheidet (Pop-up 08.12.2026 «Nur fragen»).

-- Was zuletzt gezählt wurde: so fragt der Zettel erst wieder, wenn sich der Bestand ändert.
alter table public.lagerbestand
  add column geprueft_menge numeric(12, 3),
  add column geprueft_am timestamptz,
  add column geprueft_von uuid references public.personen (id);

/** Bis zu welchem Bestand nachgezählt wird; Wert in `einstellungen` «lager» `pruefen_bis`, sonst 10. */
create or replace function intern.lager_pruefen_bis() returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce((select nullif(wert ->> 'pruefen_bis', '')::numeric from public.einstellungen where schluessel = 'lager'), 10)
$$;

create table public.lager_bestellliste (
  id uuid primary key default gen_random_uuid(),
  -- Woher: Greiferzettel einer Offerte, eines Auftrags oder das Lager selbst (Bestand geprüft, 10 oder weniger).
  quelle text not null check (quelle in ('offerte', 'projekt', 'lager')),
  offerte_id uuid references public.offerten (id),
  projekt_id uuid references public.projekte (id),
  artikel_id uuid references public.artikel (id),
  -- Gleiche Zeile wiederfinden: «a:<artikel>» oder «b:<bezeichnung klein>».
  schluessel text not null,
  bezeichnung text not null,
  menge numeric(12, 3),
  einheit text,
  bestellt_am timestamptz,
  bestellt_von uuid references public.personen (id),
  eingetroffen_am timestamptz,
  eingetroffen_von uuid references public.personen (id),
  notiz text
);
select intern.richte_fachtabelle_ein('lager_bestellliste');
create index lager_bestellliste_offerte_idx on public.lager_bestellliste (offerte_id) where geloescht_am is null;
create index lager_bestellliste_projekt_idx on public.lager_bestellliste (projekt_id) where geloescht_am is null;

/** Schlüssel einer Zettel-Zeile, gleich wie in der App (`lib/bestellliste.ts`). */
create or replace function intern.bestell_schluessel(p_artikel uuid, p_bezeichnung text) returns text
language sql immutable set search_path = '' as $$
  select case when p_artikel is not null then 'a:' || p_artikel else 'b:' || lower(trim(coalesce(p_bezeichnung, ''))) end
$$;

/**
 * Aus dem Greiferzettel (Offerte oder Auftrag) alles, was zu bestellen ist, auf die Bestellliste setzen. Wiederholbar:
 * schon Bestelltes und Eingetroffenes bleibt, noch nicht Bestelltes bekommt die neue Menge. Eine Offerte mit Auftrag
 * nimmt die Materialliste des Auftrags; Zeilen, die noch an der Offerte hängen, wandern zum Auftrag.
 */
create or replace function public.bestellliste_erstellen(p_offerte uuid default null, p_projekt uuid default null)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_projekt uuid := p_projekt;
  v_offerte uuid := p_offerte;
  r record;
  n int := 0;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  if v_projekt is null and v_offerte is not null then
    select id into v_projekt from public.projekte
     where offerte_id = v_offerte and geloescht_am is null order by erstellt_am desc limit 1;
  end if;
  if v_projekt is not null then
    select offerte_id into v_offerte from public.projekte where id = v_projekt;
    update public.lager_bestellliste set projekt_id = v_projekt, quelle = 'projekt'
     where offerte_id = v_offerte and projekt_id is null and geloescht_am is null;
    for r in select * from public.projekt_greiferzettel(v_projekt) g where g.zu_bestellen > 0 loop
      n := n + intern.bestellzeile_setzen('projekt', v_offerte, v_projekt, r.artikel_id, coalesce(r.artikel, r.bezeichnung),
                                          r.zu_bestellen, r.einheit);
    end loop;
  elsif v_offerte is not null then
    for r in select * from public.offerte_greiferzettel(v_offerte) g where g.zu_bestellen > 0 loop
      n := n + intern.bestellzeile_setzen('offerte', v_offerte, null, r.artikel_id, coalesce(r.artikel, r.bezeichnung),
                                          r.zu_bestellen, r.einheit);
    end loop;
  end if;
  return n;
end
$$;

/** Eine Zeile anlegen oder (wenn noch nicht bestellt) die Menge nachführen. Gibt 1 zurück, wenn sich etwas tat. */
create or replace function intern.bestellzeile_setzen(p_quelle text, p_offerte uuid, p_projekt uuid, p_artikel uuid,
                                                      p_bezeichnung text, p_menge numeric, p_einheit text)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_schluessel text := intern.bestell_schluessel(p_artikel, p_bezeichnung);
  z public.lager_bestellliste;
begin
  select * into z from public.lager_bestellliste
   where schluessel = v_schluessel and geloescht_am is null
     and (case when p_projekt is not null then projekt_id = p_projekt
               when p_offerte is not null then offerte_id = p_offerte and projekt_id is null
               else quelle = 'lager' and eingetroffen_am is null end)
   order by erstellt_am desc limit 1;
  if found then
    if z.bestellt_am is not null or z.eingetroffen_am is not null or z.menge is not distinct from p_menge then
      return 0;
    end if;
    update public.lager_bestellliste set menge = p_menge where id = z.id;
    return 1;
  end if;
  insert into public.lager_bestellliste (quelle, offerte_id, projekt_id, artikel_id, schluessel, bezeichnung, menge, einheit)
  values (p_quelle, p_offerte, p_projekt, p_artikel, v_schluessel, p_bezeichnung, p_menge, p_einheit);
  return 1;
end
$$;

/** Häkchen «bestellt» / «eingetroffen» setzen oder wegnehmen, Menge ändern. Null lässt den Wert, wie er ist. */
create or replace function public.bestellliste_setzen(p_id uuid, p_bestellt boolean default null,
                                                      p_eingetroffen boolean default null, p_menge numeric default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  update public.lager_bestellliste set
    bestellt_am = case when p_bestellt is null then bestellt_am when p_bestellt then coalesce(bestellt_am, now()) end,
    bestellt_von = case when p_bestellt is null then bestellt_von when p_bestellt then coalesce(bestellt_von, intern.meine_person_id()) end,
    eingetroffen_am = case when p_eingetroffen is null then eingetroffen_am when p_eingetroffen then coalesce(eingetroffen_am, now()) end,
    eingetroffen_von = case when p_eingetroffen is null then eingetroffen_von
                            when p_eingetroffen then coalesce(eingetroffen_von, intern.meine_person_id()) end,
    menge = coalesce(p_menge, menge)
   where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'einkauf.bestellzeile_fehlt'; end if;
end
$$;

/** Bestellliste mit Auftrag/Offerte und Kunde, offene zuerst. `p_alle` zeigt auch Eingetroffenes. */
create or replace function public.bestellliste(p_alle boolean default false)
returns table (id uuid, quelle text, offerte_id uuid, projekt_id uuid, nummer text, kunde text, artikel_id uuid,
               artikelnummer text, bezeichnung text, menge numeric, einheit text, bestellt_am timestamptz,
               bestellt_von text, eingetroffen_am timestamptz, eingetroffen_von text, erstellt_am timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.id, b.quelle, b.offerte_id, b.projekt_id,
         coalesce(pr.nummer, o.nummer::text),
         nullif(trim(coalesce(nullif(k.firma, ''), concat_ws(' ', k.vorname, k.nachname))), ''),
         b.artikel_id, a.artikelnummer, b.bezeichnung, b.menge, coalesce(b.einheit, a.einheit),
         b.bestellt_am, (select pe.kurzzeichen from public.personen pe where pe.id = b.bestellt_von),
         b.eingetroffen_am, (select pe.kurzzeichen from public.personen pe where pe.id = b.eingetroffen_von),
         b.erstellt_am
    from public.lager_bestellliste b
    left join public.projekte pr on pr.id = b.projekt_id
    left join public.offerten o on o.id = coalesce(b.offerte_id, pr.offerte_id)
    left join public.kontakte k on k.id = coalesce(pr.kontakt_id, o.kontakt_id)
    left join public.artikel a on a.id = b.artikel_id
   where b.geloescht_am is null and intern.hat_recht('basis') and (p_alle or b.eingetroffen_am is null)
   order by (b.eingetroffen_am is not null), (b.bestellt_am is not null), coalesce(pr.nummer, o.nummer::text) nulls first,
            b.bezeichnung
$$;

/**
 * Bestand prüfen (10 oder weniger): der Mitarbeiter zählt. Weicht es ab, bucht es eine Inventur (der Bestand ist dann
 * richtig). Nachbestellen ist ein eigener Klick (`bestellliste_nachbestellen`). Gibt {korrigiert, auf_liste} zurück.
 */
create or replace function public.lager_bestand_pruefen(p_artikel uuid, p_gezaehlt numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z public.lagerbestand;
  a public.artikel;
  v_korr boolean := false;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  if p_gezaehlt is null or p_gezaehlt < 0 then raise exception using errcode = 'P0001', message = 'einkauf.menge_ungueltig'; end if;
  select * into a from public.artikel where id = p_artikel and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'lager.artikel_fehlt'; end if;
  select * into z from public.lagerbestand where artikel_id = p_artikel and geloescht_am is null
   order by menge desc limit 1;
  if not found then raise exception using errcode = 'P0002', message = 'lager.artikel_fehlt'; end if;
  if z.menge <> p_gezaehlt then
    perform public.lager_buchen(jsonb_build_object('art', 'inventur', 'lagerort_id', z.lagerort_id,
      'artikel_id', p_artikel, 'menge', p_gezaehlt, 'notiz', 'Bestand geprüft (10 oder weniger)'));
    v_korr := true;
  end if;
  update public.lagerbestand
     set geprueft_menge = p_gezaehlt, geprueft_am = now(), geprueft_von = intern.meine_person_id(),
         gemeldet_am = null, gemeldet_von = null, gemeldet_text = null
   where id = z.id;
  return jsonb_build_object('korrigiert', v_korr, 'auf_liste', exists (
    select 1 from public.lager_bestellliste where quelle = 'lager' and artikel_id = p_artikel
       and eingetroffen_am is null and geloescht_am is null));
end
$$;

/** Artikel fürs Lager auf die Bestellliste setzen («Nachbestellen?» nach dem Zählen). Menge darf leer bleiben. */
create or replace function public.bestellliste_nachbestellen(p_artikel uuid, p_menge numeric default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a public.artikel;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  select * into a from public.artikel where id = p_artikel and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'lager.artikel_fehlt'; end if;
  perform intern.bestellzeile_setzen('lager', null, null, p_artikel, a.name, p_menge, a.einheit);
end
$$;

/** Welche dieser Artikel nachzuzählen sind (10 oder weniger, seit der letzten Zählung verändert); für den Zettel. */
create or replace function public.lager_pruefen_offen(p_artikel uuid[]) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct lb.artikel_id from public.lagerbestand lb
   where lb.artikel_id = any (p_artikel) and lb.geloescht_am is null and intern.hat_recht('basis')
     and lb.menge <= intern.lager_pruefen_bis() and lb.geprueft_menge is distinct from lb.menge
$$;

-- Lager-Übersicht wie bisher, dazu «prüfen» (am Ende angehängt): 10 oder weniger und seit der letzten Zählung verändert.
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
       a.lager_ekp_rappen as ekp_rappen,
       case when a.lager_ekp_rappen is not null then round(greatest(lb.menge, 0) * a.lager_ekp_rappen)::bigint end
         as lagerwert_rappen,
       lb.bereich,
       lb.notiz,
       lb.gemeldet_am,
       lb.gemeldet_text,
       (select pe.kurzzeichen from public.personen pe where pe.id = lb.gemeldet_von) as gemeldet_von,
       (lb.menge <= intern.lager_pruefen_bis() and lb.geprueft_menge is distinct from lb.menge) as pruefen,
       lb.geprueft_am
  from public.lagerbestand lb
  join public.lagerorte lo on lo.id = lb.lagerort_id
  join public.artikel a on a.id = lb.artikel_id
 where lb.geloescht_am is null;
grant select on public.lager_uebersicht to authenticated;

revoke execute on function public.bestellliste_erstellen(uuid, uuid) from public, anon;
revoke execute on function public.bestellliste_setzen(uuid, boolean, boolean, numeric) from public, anon;
revoke execute on function public.bestellliste(boolean) from public, anon;
revoke execute on function public.lager_pruefen_offen(uuid[]) from public, anon;
revoke execute on function public.lager_bestand_pruefen(uuid, numeric) from public, anon;
revoke execute on function public.bestellliste_nachbestellen(uuid, numeric) from public, anon;
grant execute on function public.bestellliste_erstellen(uuid, uuid) to authenticated;
grant execute on function public.bestellliste_setzen(uuid, boolean, boolean, numeric) to authenticated;
grant execute on function public.bestellliste(boolean) to authenticated;
grant execute on function public.lager_pruefen_offen(uuid[]) to authenticated;
grant execute on function public.lager_bestand_pruefen(uuid, numeric) to authenticated;
grant execute on function public.bestellliste_nachbestellen(uuid, numeric) to authenticated;
