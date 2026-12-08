-- Greiferzettel aus der Eturnity-Offerte (Chris 08.12.2026): «Offerte hineinziehen, Kunde anfügen, daraus ein
-- Greiferzettel: was muss bestellt werden, was haben wir an welchem Platz, und der Bestand rechnet sich selbst.»
-- Reserviert wird erst, wenn der Auftrag da ist (Chris 08.12.2026, Auswahl 1); ausgebucht wird weiter per Klick.
-- Dazu «Bestand stimmt nicht» melden (Chris 08.12.2026): jede Person, die das Lager sieht, die Glocke geht an «admin».

-- Eturnity-Bezeichnungen, die einmal einem Artikel zugeordnet wurden; danach findet der Zettel den Artikel sicher.
alter table public.artikel add column if not exists eturnity_namen text[] not null default '{}';

alter table public.lagerbestand add column if not exists gemeldet_am timestamptz;
alter table public.lagerbestand add column if not exists gemeldet_von uuid references public.personen (id);
alter table public.lagerbestand add column if not exists gemeldet_text text;

/** Vergleichbare Form einer Eturnity-Bezeichnung: klein, Leerräume zusammengezogen. */
create or replace function intern.eturnity_name(p text) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(trim(coalesce(p, '')), '\s+', ' ', 'g'))
$$;

/**
 * Artikel zu einer Position der Eturnity-Stückliste: zuerst eine gemerkte Zuordnung, dann gleicher Name oder eine
 * Artikelnummer im Text (sicher), sonst der ähnlichste Name (bei bekanntem Typ nur in dessen Kategorie, nur ein Vorschlag).
 */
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
    (select a.id, true, 2, length(a.artikelnummer)::real from public.artikel a
      where a.geloescht_am is null and a.archiviert_am is null and length(a.artikelnummer) >= 4
        and position(lower(a.artikelnummer) in lower(p_text)) > 0
      order by length(a.artikelnummer) desc limit 1)
    union all
    (select a.id, false, 3, public.similarity(lower(a.name), lower(p_text)) from public.artikel a
      where a.geloescht_am is null and a.archiviert_am is null
        and (p_kategorie is null or a.kategorie = p_kategorie)
        and public.similarity(lower(a.name), lower(p_text)) > 0.3
      order by public.similarity(lower(a.name), lower(p_text)) desc limit 1)
  ) x order by x.rang limit 1
$$;

/** Kategorie des Artikels aus dem Typ einer Eturnity-Position. */
create or replace function intern.kategorie_aus_typ(p_typ text) returns text
language sql immutable set search_path = '' as $$
  select case p_typ when 'modul' then 'module' when 'batterie' then 'batteriespeicher'
                    when 'wechselrichter' then 'wechselrichter' when 'optimierer' then 'optimierer'
                    when 'unterkonstruktion' then 'unterkonstruktion' end
$$;

/**
 * Eine Eturnity-Bezeichnung einem Artikel zuordnen (merken). Eine Bezeichnung gehört höchstens einem Artikel; die
 * alte Zuordnung wird dabei gelöst. Darf jede angemeldete Person, die das Lager sieht (wie artikel_code_merken).
 */
create or replace function public.artikel_eturnity_merken(p_artikel uuid, p_bezeichnung text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  n text := intern.eturnity_name(p_bezeichnung);
begin
  if auth.uid() is null then raise exception 'nicht_angemeldet'; end if;
  if length(n) < 3 or length(n) > 300 then raise exception 'lager.code_ungueltig'; end if;
  update public.artikel set eturnity_namen = array_remove(eturnity_namen, n)
   where id <> p_artikel and n = any (eturnity_namen);
  update public.artikel
     set eturnity_namen = case when n = any (eturnity_namen) then eturnity_namen else eturnity_namen || n end
   where id = p_artikel and geloescht_am is null;
  if not found then raise exception 'lager.artikel_fehlt'; end if;
end
$$;

/**
 * Greiferzettel einer Offerte: jede Material-Position der Eturnity-Stückliste (ohne Optionen und Leistungen) mit
 * Artikel, Lagerplatz, Bestand, frei, für den Auftrag reserviert und was zu bestellen ist. Gibt es den Auftrag schon,
 * zählt das schon Entnommene als erledigt. Läuft als Eigentümer, weil Artikel sonst nur mit Recht «preise» lesbar
 * sind (Einkaufspreise); der Zettel zeigt keine Preise und braucht das Recht «basis».
 */
create or replace function public.offerte_greiferzettel(p_offerte uuid)
returns table (nr int, gruppe text, bezeichnung text, menge numeric, einheit text, artikel_id uuid,
               artikelnummer text, artikel text, sicher boolean, lagerort_id uuid, lagerplatz text, bestand numeric,
               frei numeric, reserviert numeric, entnommen numeric, zu_bestellen numeric, gemeldet boolean)
language sql stable security definer set search_path = '' as $$
  with pos as (
    select i::int as nr, coalesce(x ->> 'gruppe', '') as gruppe, x ->> 'bezeichnung' as bezeichnung,
           (x ->> 'menge')::numeric as menge,
           case x ->> 'einheit' when 'St.' then 'Stk' when 'Stk.' then 'Stk' when 'pcs' then 'Stk' when 'pce' then 'Stk'
                                when 'm2' then 'm²' else x ->> 'einheit' end as einheit,
           intern.kategorie_aus_typ(x ->> 'typ') as kategorie
      from public.offerten o, jsonb_array_elements(coalesce(o.stueckliste, '[]')) with ordinality as t (x, i)
     where o.id = p_offerte and o.geloescht_am is null and intern.hat_recht('basis')
       and x ->> 'art' = 'material' and not coalesce((x ->> 'optional')::boolean, false)
       and coalesce((x ->> 'menge')::numeric, 0) > 0 and coalesce(x ->> 'bezeichnung', '') <> ''
  ), mit as (
    select p.*, z.artikel_id, z.sicher from pos p left join lateral intern.artikel_fuer_position(p.bezeichnung, p.kategorie) z on true
  ), auftrag as (
    select m.artikel_id, sum(m.reserviert) as reserviert, sum(m.entnommen) as entnommen
      from public.projekt_material m join public.projekte pr on pr.id = m.projekt_id
     where pr.offerte_id = p_offerte and pr.geloescht_am is null and m.geloescht_am is null and m.artikel_id is not null
     group by m.artikel_id
  )
  select w.nr, w.gruppe, w.bezeichnung, w.menge, coalesce(w.einheit, a.einheit), w.artikel_id, a.artikelnummer, a.name,
         coalesce(w.sicher, false), lb.lagerort_id, lb.lagerplatz, lb.menge, coalesce(lb.menge - lb.reserviert, 0),
         coalesce(au.reserviert, 0), coalesce(au.entnommen, 0),
         greatest(w.menge - coalesce(au.entnommen, 0) - coalesce(au.reserviert, 0) - coalesce(lb.menge - lb.reserviert, 0), 0),
         lb.gemeldet_am is not null
    from mit w
    left join public.artikel a on a.id = w.artikel_id
    left join auftrag au on au.artikel_id = w.artikel_id
    left join lateral (select l.* from public.lagerbestand l
                        where l.artikel_id = w.artikel_id and l.geloescht_am is null
                        order by l.menge - l.reserviert desc limit 1) lb on true
   order by lb.lagerplatz nulls last, w.nr
$$;

/**
 * Materialliste eines Projekts vorschlagen, wenn noch keine da ist: aus der Kalkulation der Offerte (ohne
 * Dienstleistungen), sonst aus der Stückliste von Eturnity (nur Material, ohne Optionen; Artikel wie auf dem
 * Greiferzettel), sonst aus den Offert-Angaben (Module, Wechselrichter, Batterie). Gibt die Zahl der Zeilen zurück.
 */
create or replace function public.projekt_material_vorschlagen(p_projekt uuid) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  pr public.projekte;
  o public.offerten;
  v_kalk jsonb;
  v_n int := 0;
begin
  select * into pr from public.projekte where id = p_projekt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'projekt.nicht_gefunden'; end if;
  if exists (select 1 from public.projekt_material where projekt_id = p_projekt and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'einkauf.material_schon_da';
  end if;

  select k.positionen into v_kalk from public.kalkulationen k
   where k.offerte_id = pr.offerte_id and pr.offerte_id is not null and k.geloescht_am is null
   order by k.geaendert_am desc limit 1;
  insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, einheit, quelle, reihenfolge)
  select p_projekt, a.id, coalesce(nullif(x ->> 'name', ''), a.name), (x ->> 'menge')::numeric,
         coalesce(nullif(x ->> 'einheit', ''), a.einheit, 'Stk'), 'kalkulation', i::int * 10
    from jsonb_array_elements(coalesce(v_kalk, '[]')) with ordinality as t (x, i)
    left join public.artikel a on a.id = nullif(x ->> 'artikelId', '')::uuid
   where coalesce(x ->> 'kategorie', '') <> 'dienstleistungen' and coalesce((x ->> 'menge')::numeric, 0) > 0
     and (a.id is not null or coalesce(x ->> 'name', '') <> '');
  get diagnostics v_n = row_count;
  if v_n > 0 then return v_n; end if;

  select * into o from public.offerten where id = pr.offerte_id;

  insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, einheit, quelle, reihenfolge, notiz)
  select p_projekt, (select z.artikel_id from intern.artikel_fuer_position(s.bezeichnung, s.kategorie) z),
         s.bezeichnung, s.menge,
         case s.einheit when 'St.' then 'Stk' when 'Stk.' then 'Stk' when 'pcs' then 'Stk' when 'pce' then 'Stk'
                        when 'm2' then 'm²' else s.einheit end,
         'offerte', s.i::int * 10, 'Aus Eturnity'
    from (select x ->> 'bezeichnung' as bezeichnung, (x ->> 'menge')::numeric as menge, x ->> 'einheit' as einheit, i,
                 intern.kategorie_aus_typ(x ->> 'typ') as kategorie
            from jsonb_array_elements(coalesce(o.stueckliste, '[]')) with ordinality as t (x, i)
           where x ->> 'art' = 'material' and not coalesce((x ->> 'optional')::boolean, false)
             and coalesce((x ->> 'menge')::numeric, 0) > 0 and coalesce(x ->> 'bezeichnung', '') <> '') s;
  get diagnostics v_n = row_count;
  if v_n > 0 then return v_n; end if;

  if coalesce(o.anzahl_module, 0) > 0 then
    insert into public.projekt_material (projekt_id, bezeichnung, menge, quelle, reihenfolge, notiz)
    values (p_projekt, 'PV-Module', o.anzahl_module, 'offerte', 10, 'Modultyp wählen');
    v_n := v_n + 1;
  end if;
  -- Wechselrichter und Batterie stehen in der Offerte als Text: den ähnlichsten Artikel vorschlagen, prüfen bleibt nötig.
  -- Steht bei der Batterie nur eine Zahl (Import aus V233), ist es die Kapazität in kWh.
  insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, quelle, reihenfolge)
  select p_projekt, (select a.id from public.artikel a
                      where a.kategorie = w.kategorie and a.geloescht_am is null and a.archiviert_am is null
                        and public.similarity(lower(a.name), lower(w.text)) > 0.3
                      order by public.similarity(lower(a.name), lower(w.text)) desc limit 1),
         case when w.text ~ '^[0-9.,]+$' then w.name || ' ' || w.text || ' kWh' else w.text end, 1, 'offerte', w.r
    from (values (nullif(trim(o.wechselrichter), ''), 'wechselrichter', 20, 'Wechselrichter'),
                 (nullif(trim(o.batterie), ''), 'batteriespeicher', 30, 'Batterie')) as w (text, kategorie, r, name)
   where w.text is not null;
  get diagnostics v_n = row_count;
  v_n := v_n + case when coalesce(o.anzahl_module, 0) > 0 then 1 else 0 end;
  if v_n = 0 then raise exception using errcode = 'P0001', message = 'einkauf.keine_quelle'; end if;
  return v_n;
end
$$;

/**
 * Freies Lager für die Materialliste eines Projekts reservieren, so weit es reicht (nur Zeilen mit Artikel).
 * Gibt die Zahl der Reservierungen zurück.
 */
create or replace function intern.material_reservieren(p_projekt uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  m record;
  n int := 0;
begin
  for m in
    select pm.id, pm.menge - pm.reserviert - pm.entnommen as fehlt, lb.lagerort_id, lb.menge - lb.reserviert as frei
      from public.projekt_material pm
      join lateral (select l.* from public.lagerbestand l
                     where l.artikel_id = pm.artikel_id and l.geloescht_am is null and l.menge - l.reserviert > 0
                     order by l.menge - l.reserviert desc limit 1) lb on true
     where pm.projekt_id = p_projekt and pm.geloescht_am is null and pm.artikel_id is not null
       and pm.menge - pm.reserviert - pm.entnommen > 0
  loop
    perform public.lager_buchen(jsonb_build_object('art', 'reservierung', 'projekt_material_id', m.id,
      'lagerort_id', m.lagerort_id, 'menge', least(m.fehlt, m.frei), 'notiz', 'Auftrag'));
    n := n + 1;
  end loop;
  return n;
end
$$;

/** Auftrag da (Projekt aus einer Offerte): Materialliste vorschlagen und Vorhandenes im Lager reservieren. */
create or replace function intern.material_bei_auftrag() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.offerte_id is not null and new.geloescht_am is null and new.alt_id is null then
    -- Läuft als Eigentümer, damit auch Verkauf ohne Recht «preise» den Auftrag anlegen kann; Fehler stoppen den Auftrag nicht.
    begin
      perform public.projekt_material_vorschlagen(new.id);
    exception when others then
      -- Ohne Kalkulation und ohne Angaben in der Offerte gibt es nichts vorzuschlagen; das ist kein Fehler.
      if sqlerrm = 'einkauf.keine_quelle' then return new; end if;
      raise warning 'Materialliste für % nicht vorgeschlagen: %', new.nummer, sqlerrm;
      return new;
    end;
    begin
      perform intern.material_reservieren(new.id);
    exception when others then
      raise warning 'Material für % nicht reserviert: %', new.nummer, sqlerrm;
    end;
  end if;
  return new;
end
$$;

/**
 * «Bestand stimmt nicht» melden: am Artikel im Lager vermerkt (mit gezählter Menge, wenn bekannt) und die Glocke
 * geht an alle mit Recht «admin». Eine Korrektur oder Inventur löscht die Meldung, ebenso «Stimmt».
 */
create or replace function public.lager_bestand_melden(p_artikel uuid, p_menge numeric, p_notiz text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  z public.lagerbestand;
  a public.artikel;
  v_text text;
begin
  if auth.uid() is null then raise exception 'nicht_angemeldet'; end if;
  select * into a from public.artikel where id = p_artikel and geloescht_am is null;
  if not found then raise exception 'lager.artikel_fehlt'; end if;
  select * into z from public.lagerbestand where artikel_id = p_artikel and geloescht_am is null
   order by menge desc limit 1;
  if not found then
    z := intern.lager_zeile((select id from public.lagerorte where aktiv and geloescht_am is null order by erstellt_am limit 1),
                            p_artikel);
  end if;
  v_text := nullif(trim(concat_ws(' · ',
    case when p_menge is not null then 'Gezählt ' || trim(to_char(p_menge, 'FM999999990.###')) || ' ' || coalesce(a.einheit, '') end,
    nullif(trim(p_notiz), ''))), '');
  update public.lagerbestand
     set gemeldet_am = now(), gemeldet_von = intern.meine_person_id(), gemeldet_text = left(v_text, 500)
   where id = z.id;
  perform intern.benachrichtige_admins(intern.meine_person_id(), 'warnung',
    'Bestand stimmt nicht: ' || a.name, 'Stock incorrect : ' || a.name,
    concat_ws(' · ', nullif(z.lagerplatz, ''), 'im System ' || trim(to_char(z.menge, 'FM999999990.###')), v_text),
    '#/stock' || case when nullif(z.lagerplatz, '') is not null then '?platz=' || z.lagerplatz else '' end);
end
$$;

/** Meldung «Bestand stimmt nicht» erledigen, ohne zu buchen (der Bestand stimmt doch). */
create or replace function public.lager_meldung_erledigt(p_artikel uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'nicht_angemeldet'; end if;
  update public.lagerbestand set gemeldet_am = null, gemeldet_von = null, gemeldet_text = null
   where artikel_id = p_artikel and gemeldet_am is not null;
end
$$;

/** Korrektur oder Inventur gebucht: eine offene Meldung zu diesem Artikel ist damit erledigt. */
create or replace function intern.lager_meldung_nach_korrektur() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.lagerbestand set gemeldet_am = null, gemeldet_von = null, gemeldet_text = null
   where artikel_id = new.artikel_id and lagerort_id = new.lagerort_id and gemeldet_am is not null;
  return new;
end
$$;
create trigger lager_meldung_nach_korrektur after insert on public.lagerbewegungen
  for each row when (new.art = 'korrektur') execute function intern.lager_meldung_nach_korrektur();

-- Lager-Übersicht wie bisher, dazu die Meldung (am Ende angehängt).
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
       (select pe.kurzzeichen from public.personen pe where pe.id = lb.gemeldet_von) as gemeldet_von
  from public.lagerbestand lb
  join public.lagerorte lo on lo.id = lb.lagerort_id
  join public.artikel a on a.id = lb.artikel_id
 where lb.geloescht_am is null;
grant select on public.lager_uebersicht to authenticated;

revoke execute on function public.artikel_eturnity_merken(uuid, text) from public, anon;
revoke execute on function public.offerte_greiferzettel(uuid) from public, anon;
revoke execute on function public.lager_bestand_melden(uuid, numeric, text) from public, anon;
revoke execute on function public.lager_meldung_erledigt(uuid) from public, anon;
grant execute on function public.artikel_eturnity_merken(uuid, text) to authenticated;
grant execute on function public.offerte_greiferzettel(uuid) to authenticated;
grant execute on function public.lager_bestand_melden(uuid, numeric, text) to authenticated;
grant execute on function public.lager_meldung_erledigt(uuid) to authenticated;
