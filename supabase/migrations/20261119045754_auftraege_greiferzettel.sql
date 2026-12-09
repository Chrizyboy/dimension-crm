-- Aufträge aus bestehenden Offerten und Greiferzettel beim Auftrag (Chris 08.12.2026):
-- «bestehende offerten müssen übernommen werden in aufträge. offene und dann später abgeschlossene. die aufträge
-- dann in die bauplanung. bei den aufträgen soll man die greiferzettel rauslassen können. auf der offerte ist nicht
-- alles drauf. man muss noch die möglichkeit haben, manuell artikel aus dem lager hinzuzufügen.»

/**
 * Angenommene Offerten ohne Auftrag als Aufträge übernehmen (Projekt mit derselben Nummer, Stand «Auftrag», dann in
 * der Bauplanung). Ohne Zahlungsplan und ohne Werkvertrag, weil das bei bestehenden Aufträgen schon erledigt ist
 * (sonst kämen alte Raten als «offen» in die Rechnungen). p_fertig = true: die Anlage ist schon gebaut, das Projekt
 * kommt als «Abgeschlossen» und reserviert nichts im Lager. Gibt die Zahl der neuen Aufträge zurück; Offerten mit
 * Auftrag werden übersprungen, darum wiederholbar.
 */
create or replace function public.auftraege_uebernehmen(p_offerten uuid[], p_fertig boolean default false) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  o public.offerten;
  pr uuid;
  n int := 0;
begin
  for o in
    select * from public.offerten
     where id = any (p_offerten) and geloescht_am is null and status = 'angenommen'
       and not exists (select 1 from public.projekte p where p.offerte_id = offerten.id and p.geloescht_am is null)
     order by nummer
  loop
    insert into public.projekte (nummer, kontakt_id, objekt_id, offerte_id, verkaufschance_id, titel, status, standort_id,
                                 verantwortlich_id, unterzeichnet_am, vertragswert_rappen, vertrag_sprache,
                                 zahlungskonditionen, ablauf_vorlage_id)
    values (case when exists (select 1 from public.projekte where nummer = o.nummer) then o.nummer || '-A' else o.nummer end,
            o.kontakt_id, o.objekt_id, o.id, o.verkaufschance_id, o.titel,
            case when p_fertig then 'abgeschlossen' else 'auftrag' end, o.standort_id, o.verantwortlich_id,
            coalesce(o.entscheid_am, o.angebot_am, current_date),
            case when o.betrag_rappen > 0 then round(o.betrag_rappen * (1 + public.mwst_satz() / 100))::bigint end,
            o.sprache, 'normal', intern.ablauf_fuer_offerte(o))
    returning id into pr;
    perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, pr,
      format('Auftrag aus bestehender Offerte %s übernommen%s', o.nummer, case when p_fertig then ' (schon gebaut)' else '' end),
      jsonb_build_object('offerte_id', o.id, 'projekt_id', pr, 'uebernommen', true));
    n := n + 1;
  end loop;
  return n;
end
$$;

/** Material vorschlagen und reservieren nur für laufende Aufträge, nicht für schon gebaute. */
create or replace function intern.material_bei_auftrag() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.offerte_id is not null and new.geloescht_am is null and new.alt_id is null
     and new.status in ('auftrag', 'im_bau') then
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
 * Greiferzettel eines Auftrags: die Materialliste des Projekts (aus der Offerte und von Hand ergänzt) mit Platz,
 * Bestand, Reserviertem und was noch zu bestellen ist. Fehlt die Liste noch, wird sie zuerst aus der Offerte
 * vorgeschlagen und reserviert (z. B. bei Aufträgen von vor dem Greiferzettel). Läuft als Eigentümer, weil Artikel
 * und Materialliste sonst das Recht «preise» brauchen; sehen darf ihn jede angemeldete Person mit «basis».
 */
create or replace function public.projekt_greiferzettel(p_projekt uuid)
returns table (nr int, material_id uuid, von_hand boolean, gruppe text, bezeichnung text, menge numeric, einheit text,
               artikel_id uuid, artikelnummer text, artikel text, sicher boolean, lagerort_id uuid, lagerplatz text,
               bestand numeric, frei numeric, reserviert numeric, entnommen numeric, zu_bestellen numeric,
               gemeldet boolean)
language plpgsql security definer set search_path = '' as $$
declare
  pr public.projekte;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  select * into pr from public.projekte where id = p_projekt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'projekt.nicht_gefunden'; end if;
  if pr.offerte_id is not null and pr.status in ('auftrag', 'im_bau')
     and not exists (select 1 from public.projekt_material where projekt_id = p_projekt and geloescht_am is null) then
    begin
      perform public.projekt_material_vorschlagen(p_projekt);
      perform intern.material_reservieren(p_projekt);
    exception when others then
      null; -- Ohne Stückliste bleibt der Zettel leer; Artikel lassen sich von Hand hinzufügen.
    end;
  end if;
  return query
  select (row_number() over (order by m.reihenfolge, m.erstellt_am))::int, m.id, m.quelle = 'hand',
         case when m.quelle = 'hand' then 'Von Hand' else '' end, m.bezeichnung, m.menge,
         coalesce(nullif(m.einheit, ''), a.einheit), m.artikel_id, a.artikelnummer, a.name, m.artikel_id is not null,
         lb.lagerort_id, lb.lagerplatz, lb.menge, coalesce(lb.menge - lb.reserviert, 0), m.reserviert, m.entnommen,
         greatest(m.menge - m.entnommen - m.reserviert - coalesce(lb.menge - lb.reserviert, 0), 0),
         lb.gemeldet_am is not null
    from public.projekt_material m
    left join public.artikel a on a.id = m.artikel_id
    left join lateral (select l.* from public.lagerbestand l
                        where l.artikel_id = m.artikel_id and l.geloescht_am is null
                        order by (l.reserviert > 0) desc, l.menge - l.reserviert desc limit 1) lb on true
   where m.projekt_id = p_projekt and m.geloescht_am is null and m.menge > 0
   order by lb.lagerplatz nulls last, m.reihenfolge, m.bezeichnung;
end
$$;

/**
 * Artikel aus dem Lager von Hand auf den Greiferzettel eines Auftrags setzen (was nicht auf der Offerte steht).
 * Steht derselbe Artikel schon von Hand drauf, wird die Menge erhöht. Bei laufenden Aufträgen wird gleich
 * reserviert, was frei ist. Gibt die Materialzeile zurück.
 */
create or replace function public.projekt_material_hinzufuegen(p_projekt uuid, p_artikel uuid, p_menge numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  pr public.projekte;
  a public.artikel;
  v_id uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  if coalesce(p_menge, 0) <= 0 then raise exception using errcode = 'P0001', message = 'einkauf.menge_ungueltig'; end if;
  select * into pr from public.projekte where id = p_projekt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'projekt.nicht_gefunden'; end if;
  select * into a from public.artikel where id = p_artikel and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'einkauf.artikel_fehlt'; end if;

  select id into v_id from public.projekt_material
   where projekt_id = p_projekt and artikel_id = p_artikel and quelle = 'hand' and geloescht_am is null limit 1;
  if v_id is null then
    insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, einheit, quelle, reihenfolge)
    values (p_projekt, a.id, a.name, p_menge, coalesce(nullif(a.einheit, ''), 'Stk'), 'hand',
            coalesce((select max(reihenfolge) from public.projekt_material where projekt_id = p_projekt), 0) + 10)
    returning id into v_id;
  else
    update public.projekt_material set menge = menge + p_menge where id = v_id;
  end if;
  if pr.status in ('auftrag', 'im_bau') then
    perform intern.material_reservieren(p_projekt);
  end if;
  return v_id;
end
$$;

/**
 * Von Hand hinzugefügte Zeile wieder vom Greiferzettel nehmen: Reserviertes geht zurück ins Lager, die Zeile in den
 * Papierkorb. Schon Entnommenes bleibt gebucht (dann geht nur der Rest weg). Zeilen aus der Offerte bleiben.
 */
create or replace function public.projekt_material_entfernen(p_material uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  m public.projekt_material;
  l record;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  select * into m from public.projekt_material where id = p_material and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'einkauf.material_fehlt'; end if;
  if m.quelle <> 'hand' then raise exception using errcode = 'P0001', message = 'einkauf.nur_von_hand'; end if;
  if m.reserviert > 0 then
    for l in select lagerort_id, least(reserviert, m.reserviert) as menge from public.lagerbestand
              where artikel_id = m.artikel_id and geloescht_am is null and reserviert > 0 order by reserviert desc limit 1
    loop
      perform public.lager_buchen(jsonb_build_object('art', 'freigabe', 'projekt_material_id', m.id,
        'lagerort_id', l.lagerort_id, 'menge', l.menge, 'notiz', 'Vom Greiferzettel genommen'));
    end loop;
  end if;
  if m.entnommen > 0 then
    update public.projekt_material set menge = entnommen where id = m.id;
  else
    update public.projekt_material set geloescht_am = now() where id = m.id;
  end if;
end
$$;

revoke execute on function public.auftraege_uebernehmen(uuid[], boolean) from public, anon;
revoke execute on function public.projekt_greiferzettel(uuid) from public, anon;
revoke execute on function public.projekt_material_hinzufuegen(uuid, uuid, numeric) from public, anon;
revoke execute on function public.projekt_material_entfernen(uuid) from public, anon;
grant execute on function public.auftraege_uebernehmen(uuid[], boolean) to authenticated;
grant execute on function public.projekt_greiferzettel(uuid) to authenticated;
grant execute on function public.projekt_material_hinzufuegen(uuid, uuid, numeric) to authenticated;
grant execute on function public.projekt_material_entfernen(uuid) to authenticated;
