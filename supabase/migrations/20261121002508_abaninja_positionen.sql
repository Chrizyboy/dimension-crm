-- Rechnungen aus AbaNinja mit ihren Positionen (Chris 30.12.2026: «Rechnungen aus AbaNinja reinziehen, und dann
-- soll es in das Format geändert werden»). Der Abgleich übernimmt direkt in AbaNinja gestellte Rechnungen schon seit
-- 20261117111222, bisher mit einer einzigen Zeile (Titel und Total). Neu kommen die Positionen mit, wenn AbaNinja sie
-- liefert, damit das eigene PDF (Halora-Briefblatt) dieselben Zeilen zeigt wie die Rechnung in AbaNinja.
--
-- Sicher: Positionen gelten nur, wenn ihre Summe nach der Rechenregel der Rechnung (`intern.rechnung_rechnen`) auf den
-- Rappen das Total aus AbaNinja ergibt. Sonst bleibt es bei der einen Zeile mit dem Total, damit Offen und Zahlungen
-- weiter stimmen. Schon übernommene Rechnungen bleiben, wie sie sind (gestellte Rechnungen sind fest).

create or replace function intern.abaninja_positionen(x jsonb, p_total bigint)
returns jsonb
language plpgsql
stable
set search_path = ''
as $function$
declare
  v_pos jsonb;
  v_inkl boolean := coalesce((x ->> 'inkl_mwst')::boolean, false);
  v_satz numeric := coalesce(nullif(x ->> 'mwst_satz', '')::numeric, public.mwst_satz());
  v_summe numeric;
  v_rechnet bigint;
begin
  if jsonb_typeof(x -> 'positionen') is distinct from 'array' or jsonb_array_length(x -> 'positionen') = 0 then
    return null;
  end if;
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'text', left(e ->> 'text', 2000),
           'menge', coalesce(nullif(e ->> 'menge', '')::numeric, 1),
           'einheit', nullif(e ->> 'einheit', ''),
           'preis_rappen', (e ->> 'preis_rappen')::bigint)) order by n),
         sum(round(coalesce(nullif(e ->> 'menge', '')::numeric, 1) * (e ->> 'preis_rappen')::numeric))
    into v_pos, v_summe
    from jsonb_array_elements(x -> 'positionen') with ordinality as t(e, n)
   where nullif(btrim(e ->> 'text'), '') is not null and (e ->> 'preis_rappen') ~ '^-?[0-9]+$';
  if v_pos is null or jsonb_array_length(v_pos) <> jsonb_array_length(x -> 'positionen') then return null; end if;
  v_rechnet := case when v_inkl then v_summe else v_summe + round(v_summe * v_satz / 100) end;
  if v_rechnet <> p_total then return null; end if;
  return jsonb_build_object('positionen', v_pos, 'inkl_mwst', v_inkl, 'mwst_satz', v_satz);
exception when others then
  -- Unlesbare Angaben aus AbaNinja dürfen den Abgleich nie abbrechen.
  return null;
end
$function$;

revoke execute on function intern.abaninja_positionen(jsonb, bigint) from public, anon;
grant execute on function intern.abaninja_positionen(jsonb, bigint) to authenticated, service_role;

create or replace function public.abaninja_abgleich_anwenden(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  x jsonb;
  r public.rechnungen;
  v_diff bigint;
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
  n_re int := 0; n_za int := 0; n_be int := 0; n_zu int := 0; n_neu int := 0; n_ohne int := 0;
  v_projekt uuid;
  v_id uuid;
  v_kontakt uuid;
  v_status text;
  v_total bigint;
  v_offen bigint;
  v_nummer text;
  v_sprache text;
  v_pos jsonb;
begin
  -- Der Zeitplan gleicht jede Nacht ab (Dienst-Rolle); aus der App nur mit Recht «finanzen».
  if not (intern.hat_recht('finanzen') or coalesce(auth.role(), '') = 'service_role') then raise exception using errcode = 'P0001', message = 'finanzen.kein_recht'; end if;
  for x in select * from jsonb_array_elements(coalesce(p -> 'rechnungen', '[]')) loop
    v_status := lower(coalesce(x ->> 'status', ''));
    select * into r from public.rechnungen
     where geloescht_am is null
       and (abaninja_uuid = x ->> 'uuid'
            or (abaninja_uuid is null and nullif(x ->> 'reference', '') is not null and nummer = x ->> 'reference'))
     limit 1;

    if not found then
      -- Direkt in AbaNinja gestellt: übernehmen, wenn gestellt und der Kunde bekannt ist.
      continue when v_status in ('', 'draft', 'entwurf', 'cancelled', 'canceled', 'storniert', 'deleted')
                 or coalesce((x ->> 'total_rappen')::bigint, 0) <= 0;
      v_kontakt := intern.abaninja_kontakt(x);
      if v_kontakt is null then n_ohne := n_ohne + 1; continue; end if;
      v_total := (x ->> 'total_rappen')::bigint;
      v_offen := least(greatest(coalesce((x ->> 'offen_rappen')::bigint, v_total), 0), v_total);
      select pr.id into v_projekt from public.projekte pr
       where pr.geloescht_am is null and pr.nummer <> ''
         and (coalesce(x ->> 'reference', '') || ' ' || coalesce(x ->> 'titel', '')) ~ ('\m' || pr.nummer || '\M')
       limit 1;
      select coalesce(sprache, 'de') into v_sprache from public.kontakte where id = v_kontakt;
      -- Nummer von AbaNinja; ist sie im CRM schon vergeben, bleibt sie nur in abaninja_nummer.
      v_nummer := nullif(x ->> 'nummer', '');
      if v_nummer is null or exists (select 1 from public.rechnungen where nummer = v_nummer) then
        v_nummer := 'AN-' || coalesce(v_nummer, left(x ->> 'uuid', 8));
      end if;
      -- Positionen aus AbaNinja, wenn sie mitkommen und auf den Rappen zum Total passen; sonst eine Zeile mit dem Total.
      v_pos := intern.abaninja_positionen(x, v_total);
      insert into public.rechnungen (nummer, art, status, kontakt_id, projekt_id, firma_id, sprache, titel, datum,
                                     faellig_am, inkl_mwst, mwst_satz, positionen, quelle, abaninja_uuid, abaninja_nummer,
                                     abaninja_status, abaninja_offen_rappen, abaninja_abgeglichen_am)
      values (v_nummer, 'frei', 'gestellt', v_kontakt, v_projekt, intern.firma_fuer(v_projekt, v_sprache),
              v_sprache, coalesce(nullif(x ->> 'titel', ''), 'Rechnung ' || coalesce(nullif(x ->> 'nummer', ''), 'AbaNinja')),
              nullif(x ->> 'datum', '')::date, nullif(x ->> 'faellig_am', '')::date,
              coalesce((v_pos ->> 'inkl_mwst')::boolean, true),
              coalesce((v_pos ->> 'mwst_satz')::numeric, public.mwst_satz()),
              coalesce(v_pos -> 'positionen',
                       jsonb_build_array(jsonb_build_object('text', coalesce(nullif(x ->> 'titel', ''), 'Rechnung aus AbaNinja'),
                                                            'menge', 1, 'einheit', 'pauschal', 'preis_rappen', v_total))),
              'abaninja', x ->> 'uuid', nullif(x ->> 'nummer', ''), x ->> 'status', v_offen, now())
      returning id into v_id;
      -- Nichts automatisch auslösen (Erinnerung, «bezahlt»): Basis-Signale gleich vermerken.
      perform intern.abaninja_rechnung_still(v_id);
      if v_total - v_offen > 0 then
        insert into public.rechnung_zahlungen (rechnung_id, datum, betrag_rappen, quelle, notiz)
        values (v_id, coalesce(nullif(x ->> 'datum', '')::date, v_heute), v_total - v_offen, 'abaninja',
                'Übernommen aus AbaNinja');
      end if;
      -- Über die Kundennummer gefunden: gleich verknüpfen, damit die Akte die Rechnungen aus AbaNinja zeigt.
      update public.kontakte set abaninja_id = (x -> 'empfaenger' ->> 0), abaninja_abgeglichen_am = now()
       where id = v_kontakt and abaninja_id is null and nullif(x -> 'empfaenger' ->> 0, '') is not null;
      n_neu := n_neu + 1;
      continue;
    end if;

    n_re := n_re + 1;
    update public.rechnungen set abaninja_uuid = x ->> 'uuid', abaninja_nummer = coalesce(nullif(x ->> 'nummer', ''), abaninja_nummer),
           abaninja_status = x ->> 'status', abaninja_offen_rappen = (x ->> 'offen_rappen')::bigint, abaninja_abgeglichen_am = now()
     where id = r.id;
    -- In AbaNinja storniert: eine von dort übernommene Rechnung auch hier stornieren.
    if r.quelle = 'abaninja' and v_status in ('cancelled', 'canceled', 'storniert') and r.status <> 'storniert' then
      update public.rechnungen set status = 'storniert', storniert_grund = 'In AbaNinja storniert' where id = r.id;
      continue;
    end if;
    if r.status in ('gestellt', 'teilbezahlt') and x ? 'offen_rappen' then
      v_diff := (r.total_rappen - (x ->> 'offen_rappen')::bigint) - r.bezahlt_rappen;
      if v_diff > 0 then
        insert into public.rechnung_zahlungen (rechnung_id, datum, betrag_rappen, quelle, notiz)
        values (r.id, v_heute, v_diff, 'abaninja', 'Abgleich AbaNinja');
        n_za := n_za + 1;
      end if;
    end if;
  end loop;

  for x in select * from jsonb_array_elements(coalesce(p -> 'belege', '[]')) loop
    -- Projekt aus Referenz oder Titel: Projektnummer (6 Ziffern) oder Bestellnummer (B0026).
    select coalesce(
      (select pr.id from public.projekte pr where pr.geloescht_am is null and pr.nummer <> ''
          and (coalesce(x ->> 'reference', '') || ' ' || coalesce(x ->> 'titel', '')) ~ ('\m' || pr.nummer || '\M') limit 1),
      (select b.projekt_id from public.bestellungen b where b.geloescht_am is null and b.projekt_id is not null
          and (coalesce(x ->> 'reference', '') || ' ' || coalesce(x ->> 'titel', '')) ~* ('\m' || b.nummer || '\M') limit 1))
      into v_projekt;
    select id into v_id from public.kreditor_zahlungen where abaninja_uuid = x ->> 'uuid';
    if v_id is null then
      insert into public.kreditor_zahlungen (abaninja_uuid, firma, text, kategorie, rechnung_nr, rechnung_am, betrag_rappen,
                                             faellig_am, prioritaet, status, quelle, projekt_id, offen_rappen, bezahlt_am,
                                             lieferant_id)
      values (x ->> 'uuid', x ->> 'lieferant', coalesce(nullif(x ->> 'titel', ''), x ->> 'reference'),
              case when v_projekt is not null then 'Lieferant' end, coalesce(x ->> 'nummer', x ->> 'reference'),
              nullif(x ->> 'datum', '')::date, (x ->> 'total_rappen')::bigint, nullif(x ->> 'faellig_am', '')::date,
              'normal', case when (x ->> 'storniert')::boolean then 'storniert'
                             when (x ->> 'offen_rappen')::bigint = 0 then 'bezahlt' else 'offen' end,
              'abaninja', v_projekt, (x ->> 'offen_rappen')::bigint,
              case when (x ->> 'offen_rappen')::bigint = 0 then v_heute end,
              (select l.id from public.lieferanten l where l.geloescht_am is null and lower(l.name) = lower(x ->> 'lieferant') limit 1));
      n_be := n_be + 1;
      if v_projekt is not null then n_zu := n_zu + 1; end if;
    else
      update public.kreditor_zahlungen set
        betrag_rappen = (x ->> 'total_rappen')::bigint, offen_rappen = (x ->> 'offen_rappen')::bigint,
        faellig_am = coalesce(nullif(x ->> 'faellig_am', '')::date, faellig_am),
        status = case when (x ->> 'storniert')::boolean then 'storniert'
                      when (x ->> 'offen_rappen')::bigint = 0 then 'bezahlt' else status end,
        bezahlt_am = case when (x ->> 'offen_rappen')::bigint = 0 then coalesce(bezahlt_am, v_heute) end,
        projekt_id = coalesce(projekt_id, v_projekt)
      where id = v_id;
    end if;
  end loop;
  return jsonb_build_object('rechnungen', n_re, 'zahlungen', n_za, 'belege_neu', n_be, 'belege_zugeordnet', n_zu,
                            'rechnungen_neu', n_neu, 'ohne_kunde', n_ohne,
                            'gelesen', jsonb_array_length(coalesce(p -> 'rechnungen', '[]')));
end
$function$;
