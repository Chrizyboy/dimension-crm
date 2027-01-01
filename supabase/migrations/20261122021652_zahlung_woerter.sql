-- Ein Wort je Zahlung (Prüfung 1.1.2027): «Anzahlung», «Zwischenrechnung», «Schlussrechnung» in Halora Work, PDF,
-- Mail und Portal (FR «Acompte», «Facture intermédiaire», «Facture finale»). Statt «Teilrechnung» heisst der
-- Titel einer neuen Rechnung zwischen Anzahlung und Schluss jetzt «Zwischenrechnung». Bestehende Rechnungen und
-- fertige Werkverträge behalten ihren Titel.

CREATE OR REPLACE FUNCTION public.rechnung_entwurf(p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_zp public.zahlungsplan;
  v_pr public.projekte;
  v_ra public.rapporte;
  v_wv public.wartungsvertraege;
  v_art text := nullif(p ->> 'art', '');
  v_kontakt uuid := nullif(p ->> 'kontakt_id', '')::uuid;
  v_projekt uuid := nullif(p ->> 'projekt_id', '')::uuid;
  v_satz numeric := public.mwst_satz();
  v_inkl boolean := false;
  v_pos jsonb := '[]';
  v_titel text;
  v_zw_nr integer;
  v_sprache text;
  v_cfg jsonb := intern.fin_cfg();
  v_id uuid;
  v_rest int;
  v_prozent numeric := nullif(p ->> 'prozent', '')::numeric;
  v_stunden numeric;
begin
  if not intern.hat_recht('finanzen') then raise exception using errcode = 'P0001', message = 'finanzen.kein_recht'; end if;

  if nullif(p ->> 'zahlungsplan_id', '') is not null then
    select * into v_zp from public.zahlungsplan where id = (p ->> 'zahlungsplan_id')::uuid and geloescht_am is null;
    if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
    select id into v_id from public.rechnungen
     where zahlungsplan_id = v_zp.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
    if v_id is not null then
      if (select status from public.rechnungen where id = v_id) = 'entwurf' then return v_id; end if;
      raise exception using errcode = 'P0001', message = 'finanzen.schon_verrechnet';
    end if;
    v_projekt := v_zp.projekt_id;
    -- Art nach der Reihenfolge im Zahlungsplan, nicht nach der Reihenfolge der Entwürfe: erste Tranche =
    -- Anzahlung, letzte = Schluss, dazwischen Teilrechnung (Prüfung 1.1.2027).
    -- Bei vier Raten gibt es zwei Zwischenrechnungen: sie bekommen eine Nummer («1. Zwischenrechnung»), damit
    -- man sie in Liste, PDF und Portal unterscheiden kann.
    select case when x.n > 1 and x.nr = x.n then 'schluss' when x.nr = 1 then 'anzahlung' else 'teilzahlung' end,
           case when x.n > 3 and x.nr > 1 and x.nr < x.n then x.nr - 1 end
      into v_art, v_zw_nr
      from (select z.id, row_number() over (order by z.reihenfolge nulls last, z.faellig_am nulls last, z.erstellt_am, z.id) as nr,
                   count(*) over () as n
              from public.zahlungsplan z where z.projekt_id = v_projekt and z.geloescht_am is null) x
     where x.id = v_zp.id;
    v_inkl := true;
    v_pos := jsonb_build_array(jsonb_build_object('text', v_zp.bezeichnung, 'menge', 1, 'einheit', 'pauschal',
                                                  'preis_rappen', v_zp.betrag_rappen, 'bezug', 'tranche', 'bezug_id', v_zp.id));
    -- Bestätigte Nachträge wie bisher auf den zuletzt angelegten Entwurf (keine andere Tranche mehr offen), auch wenn
    -- die Tranche mit der höchsten Reihenfolge früher verrechnet wurde: sonst gingen sie verloren.
    select count(*) into v_rest from public.zahlungsplan z
     where z.projekt_id = v_projekt and z.geloescht_am is null and z.id <> v_zp.id
       and not exists (select 1 from public.rechnungen r where r.zahlungsplan_id = z.id and r.geloescht_am is null
                         and r.status <> 'storniert');
    if v_rest = 0 and (select count(*) from public.zahlungsplan where projekt_id = v_projekt and geloescht_am is null) > 1 then
      v_pos := v_pos || intern.nachtrag_positionen(v_projekt, null, true, v_satz);
    end if;

  elsif nullif(p ->> 'rapport_id', '') is not null then
    select * into v_ra from public.rapporte where id = (p ->> 'rapport_id')::uuid and geloescht_am is null;
    if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
    if v_ra.verrechnung in ('garantie', 'kulanz', 'vertrag') then
      raise exception using errcode = 'P0001', message = 'finanzen.rapport_nicht_verrechenbar';
    end if;
    select id into v_id from public.rechnungen where rapport_id = v_ra.id and geloescht_am is null and status <> 'storniert' limit 1;
    if v_id is not null then
      if (select status from public.rechnungen where id = v_id) = 'entwurf' then return v_id; end if;
      raise exception using errcode = 'P0001', message = 'finanzen.schon_verrechnet';
    end if;
    v_art := case when v_ra.art = 'wartung' then 'wartung' else 'service' end;
    v_projekt := v_ra.projekt_id;
    select coalesce(v_kontakt, f.kontakt_id, pp.kontakt_id) into v_kontakt
      from (select 1) x left join public.service_faelle f on f.id = v_ra.service_fall_id
      left join public.projekte pp on pp.id = coalesce(v_ra.projekt_id, f.projekt_id);
    if v_kontakt is null then
      select w.kontakt_id into v_kontakt from public.wartungsvertraege w where w.id = v_ra.wartungsvertrag_id;
    end if;
    -- Arbeit: erfasste Zeiten des Rapports (Stunden auf Viertelstunden gerundet) zum Service-Stundensatz.
    select (round(coalesce(sum(extract(epoch from (z.stopp - z.start)) / 3600 - coalesce(z.pause_min, 0) / 60.0), 0) * 4) / 4)::numeric(8, 2)
      into v_stunden from public.zeiten z where z.rapport_id = v_ra.id and z.stopp is not null and z.geloescht_am is null;
    if v_stunden > 0 then
      v_pos := v_pos || jsonb_build_array(jsonb_build_object(
        'text', 'Arbeit Rapport ' || v_ra.nummer || ' vom ' || to_char(v_ra.datum, 'DD.MM.YYYY'), 'menge', v_stunden,
        'einheit', 'h', 'preis_rappen', coalesce((v_cfg ->> 'service_stundensatz_rappen')::bigint, 12000),
        'bezug', 'zeit', 'bezug_id', v_ra.id));
    end if;
    v_pos := v_pos || coalesce((
      select jsonb_agg(jsonb_build_object('text', coalesce(a.name, m ->> 'bezeichnung', ''),
                                          'menge', coalesce((m ->> 'menge')::numeric, 1),
                                          'einheit', coalesce(m ->> 'einheit', a.einheit, 'Stk'),
                                          'preis_rappen', coalesce(a.verkauf_rappen, 0),
                                          'bezug', 'material', 'bezug_id', a.id))
        from jsonb_array_elements(v_ra.material) m
        left join public.artikel a on a.id = nullif(m ->> 'artikel_id', '')::uuid), '[]');
    v_pos := v_pos || intern.nachtrag_positionen(null, v_ra.id, false, v_satz);

  elsif nullif(p ->> 'wartungsvertrag_id', '') is not null then
    select * into v_wv from public.wartungsvertraege where id = (p ->> 'wartungsvertrag_id')::uuid and geloescht_am is null;
    if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
    v_art := 'wartung';
    v_kontakt := coalesce(v_kontakt, v_wv.kontakt_id);
    v_projekt := v_wv.projekt_id;
    v_inkl := true;  -- Preis des Vertrags ist inkl. MWST
    v_pos := jsonb_build_array(jsonb_build_object(
      'text', 'Wartungsvertrag ' || coalesce(v_wv.nummer, '') || ', ' || extract(year from current_date)::text,
      'menge', 1, 'einheit', 'Jahr', 'preis_rappen', coalesce(v_wv.preis_rappen, 0), 'bezug', 'wartung', 'bezug_id', v_wv.id));

  elsif v_projekt is not null then
    select * into v_pr from public.projekte where id = v_projekt and geloescht_am is null;
    if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
    v_art := coalesce(v_art, 'teilzahlung');
    v_inkl := true;
    if v_art = 'schluss' and v_prozent is null then
      -- Schlussrechnung: Vertragswert abzüglich gestellter Rechnungen, dazu bestätigte Nachträge.
      v_pos := jsonb_build_array(jsonb_build_object('text', 'Vertragswert', 'menge', 1, 'einheit', 'pauschal',
                                                    'preis_rappen', coalesce(v_pr.vertragswert_rappen, 0)))
        || coalesce((select jsonb_agg(jsonb_build_object('text', 'Abzüglich Rechnung ' || r.nummer || ' vom ' || to_char(r.datum, 'DD.MM.YYYY'),
                                                        'menge', 1, 'einheit', 'pauschal', 'preis_rappen', -r.total_rappen,
                                                        'bezug', 'rechnung', 'bezug_id', r.id) order by r.datum)
                       from public.rechnungen r where r.projekt_id = v_projekt and r.geloescht_am is null
                        and r.status not in ('entwurf', 'storniert') and r.art in ('anzahlung', 'teilzahlung')), '[]')
        || intern.nachtrag_positionen(v_projekt, null, true, v_satz);
    else
      if v_prozent is null or v_prozent <= 0 or v_prozent > 100 then
        raise exception using errcode = 'P0001', message = 'finanzen.prozent_fehlt';
      end if;
      v_pos := jsonb_build_array(jsonb_build_object(
        'text', trim(to_char(v_prozent, 'FM990.##')) || ' % des Vertragswerts', 'menge', 1, 'einheit', 'pauschal',
        'preis_rappen', public.runde_5_rappen(coalesce(v_pr.vertragswert_rappen, 0) * v_prozent / 100)));
    end if;

  else
    v_art := 'frei';
    if v_kontakt is null then raise exception using errcode = 'P0001', message = 'finanzen.kontakt_fehlt'; end if;
    v_inkl := coalesce((p ->> 'inkl_mwst')::boolean, false);
  end if;

  if v_projekt is not null then
    select * into v_pr from public.projekte where id = v_projekt;
    v_kontakt := coalesce(v_kontakt, v_pr.kontakt_id);
  end if;
  if v_kontakt is null then raise exception using errcode = 'P0001', message = 'finanzen.kontakt_fehlt'; end if;
  select coalesce(nullif(p ->> 'sprache', ''), v_pr.vertrag_sprache, k.sprache, 'de') into v_sprache
    from public.kontakte k where k.id = v_kontakt;
  v_titel := coalesce(nullif(trim(p ->> 'titel'), ''),
    case v_art when 'anzahlung' then case v_sprache when 'fr' then 'Facture d''acompte' else 'Anzahlungsrechnung' end
               when 'teilzahlung' then case v_sprache
                 when 'fr' then coalesce(v_zw_nr || case v_zw_nr when 1 then 're' else 'e' end || ' facture intermédiaire',
                                         'Facture intermédiaire')
                 else coalesce(v_zw_nr || '. ', '') || 'Zwischenrechnung' end
               when 'schluss' then case v_sprache when 'fr' then 'Facture finale' else 'Schlussrechnung' end
               when 'service' then case v_sprache when 'fr' then 'Facture de service' else 'Service-Rechnung' end
               when 'wartung' then case v_sprache when 'fr' then 'Facture d''entretien' else 'Wartungsrechnung' end
               else case v_sprache when 'fr' then 'Facture' else 'Rechnung' end end
    || coalesce(' ' || v_pr.nummer, ''));

  insert into public.rechnungen (art, kontakt_id, projekt_id, zahlungsplan_id, rapport_id, service_fall_id,
                                 wartungsvertrag_id, firma_id, sprache, titel, inkl_mwst, mwst_satz, positionen, notiz)
  values (v_art, v_kontakt, v_projekt, v_zp.id, v_ra.id, v_ra.service_fall_id, coalesce(v_wv.id, v_ra.wartungsvertrag_id),
          coalesce(nullif(p ->> 'firma_id', '')::uuid, intern.firma_fuer(v_projekt, v_sprache)), v_sprache, v_titel,
          v_inkl, v_satz, v_pos, nullif(trim(p ->> 'notiz'), ''))
  returning id into v_id;
  return v_id;
end
$function$
;

select intern.mandatslogik_einrichten();
