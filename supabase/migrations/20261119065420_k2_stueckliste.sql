-- K2-Stückliste in die Offerte und den Auftrag (Chris 08.12.2026): Eturnity fasst die Unterkonstruktion oft zu einer
-- Zeile «K2 Systems (Datum)» zusammen. Die Artikelliste aus dem K2-Base-Bericht ersetzt diese Zeile(n), damit jedes
-- K2-Teil einzeln auf den Greiferzettel kommt. Die App liest das PDF; hier wird nur übernommen.

/** Gehört eine Stücklisten-Zeile zur Unterkonstruktion von K2 (und wird von der K2-Liste ersetzt)? */
create or replace function intern.ist_k2_zeile(p jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p ->> 'quelle', '') = 'k2'
      or coalesce(p ->> 'typ', '') = 'unterkonstruktion'
      or coalesce(p ->> 'gruppe', '') ~* '^(unterkonstruktion|sous-construction|singlerail|k2)'
      or coalesce(p ->> 'bezeichnung', '') ~* '(article number|^k2 systems)'
$$;

/**
 * Artikelliste aus dem K2-Base-Bericht übernehmen: ersetzt in der Stückliste der Offerte die K2-Zeilen durch die
 * Liste (je Teil eine Zeile mit K2-Nummer, so findet der Greiferzettel den Lagerartikel sicher). Gibt es den Auftrag
 * schon, werden dessen K2-Zeilen ebenso ersetzt: Reservierungen freigegeben, schon Entnommenes bleibt, und für einen
 * laufenden Auftrag wird neu reserviert. Wiederholbar (ein neuer Bericht ersetzt den alten). Gibt die Zahl der Teile zurück.
 */
create or replace function public.k2_liste_uebernehmen(p_offerte uuid, p_positionen jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  o public.offerten;
  pr public.projekte;
  m record;
  l record;
  v_neu jsonb;
  v_n int;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = 'P0001', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'offerte.nicht_gefunden'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'gruppe', 'Unterkonstruktion K2', 'typ', null, 'quelle', 'k2',
           'bezeichnung', left(trim(x ->> 'name'), 150) || ' · K2 ' || trim(x ->> 'artikelnummer'),
           'menge', (x ->> 'menge')::numeric, 'einheit', 'Stk', 'ep_rappen', 0, 'preis_rappen', 0,
           'art', 'material', 'optional', false) order by i), '[]'), count(*)
    into v_neu, v_n
    from jsonb_array_elements(coalesce(p_positionen, '[]')) with ordinality as t (x, i)
   where coalesce(trim(x ->> 'artikelnummer'), '') ~ '^[0-9A-Za-z.-]{3,30}$'
     and coalesce(trim(x ->> 'name'), '') <> '' and coalesce((x ->> 'menge')::numeric, 0) > 0;
  if v_n = 0 then raise exception using errcode = 'P0001', message = 'einkauf.k2_leer'; end if;

  update public.offerten
     set stueckliste = coalesce((select jsonb_agg(x order by i) from jsonb_array_elements(coalesce(stueckliste, '[]'))
                                   with ordinality as t (x, i) where not intern.ist_k2_zeile(x)), '[]') || v_neu
   where id = o.id;

  select * into pr from public.projekte where offerte_id = o.id and geloescht_am is null
   order by erstellt_am desc limit 1;
  if pr.id is null or pr.status not in ('auftrag', 'im_bau') then return v_n; end if;

  -- K2-Zeilen des Auftrags ersetzen (aus Eturnity oder einem früheren K2-Bericht; von Hand Dazugefügtes bleibt).
  for m in select * from public.projekt_material
            where projekt_id = pr.id and geloescht_am is null and quelle = 'offerte'
              and (notiz = 'Aus K2 Base' or bezeichnung ~* '(article number|^k2 systems)')
  loop
    if m.reserviert > 0 then
      for l in select lagerort_id, least(reserviert, m.reserviert) as menge from public.lagerbestand
                where artikel_id = m.artikel_id and geloescht_am is null and reserviert > 0 order by reserviert desc limit 1
      loop
        perform public.lager_buchen(jsonb_build_object('art', 'freigabe', 'projekt_material_id', m.id,
          'lagerort_id', l.lagerort_id, 'menge', l.menge, 'notiz', 'Ersetzt durch K2-Stückliste'));
      end loop;
    end if;
    if m.entnommen > 0 then
      update public.projekt_material set menge = entnommen where id = m.id;
    else
      update public.projekt_material set geloescht_am = now() where id = m.id;
    end if;
  end loop;

  insert into public.projekt_material (projekt_id, artikel_id, bezeichnung, menge, einheit, quelle, reihenfolge, notiz)
  select pr.id, (select z.artikel_id from intern.artikel_fuer_position(x ->> 'bezeichnung', 'unterkonstruktion') z),
         x ->> 'bezeichnung', (x ->> 'menge')::numeric, 'Stk', 'offerte', 500 + i::int, 'Aus K2 Base'
    from jsonb_array_elements(v_neu) with ordinality as t (x, i);
  perform intern.material_reservieren(pr.id);
  return v_n;
end
$$;

revoke execute on function public.k2_liste_uebernehmen(uuid, jsonb) from public, anon;
grant execute on function public.k2_liste_uebernehmen(uuid, jsonb) to authenticated;
