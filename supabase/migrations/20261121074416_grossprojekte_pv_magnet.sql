-- Grossprojekte als Magnet für grosse PV-Aufträge (Entscheid 0080, Chris 1.1.2027: «es soll wirklich ein Magnet sein
-- für Grossaufträge und nicht unnütze Sachen, vor allem PV»; «stört den normalen Geschäftsablauf»).
--
-- Was bisher falsch lief:
--  * Die Punkte mischten Heizung und Dach: eine alte Ölheizung brachte so viel wie ein grosses Dach. Schulhäuser,
--    Gemeinden und Kantone kamen weit nach oben, obwohl sie über Ausschreibungen vergeben und nie auf einen Brief hin
--    kaufen. Schon 300 m² Dach (gut 50 kWp) galten als «gross».
--  * Jede Baumeldung mit «Halle» oder «Heizungsersatz» wurde ein Grossprojekt, auch Gemeinde-Bauten.
--  * «Bewilligen» legte sofort einen Lead und einen Kunden an: Firmen, Gemeinden und Architekten standen zwischen den
--    echten Anfragen in den Leads, in der Kundenliste und in den Kennzahlen.
--  * Jeder starke Treffer läutete einzeln die Glocke, die Karte stand zuoberst auf «Mein Tag» aller.
--  * Was der Zeitplan fand, landete ohne angemeldete Person immer im Mandat Dimension Solaire.
--
-- Neu:
--  1. Punkte nur für PV: Grösse in kWp, Eigenverbrauch, wer selbst entscheidet, Anlass (warum jetzt), Nähe.
--     Unter `magnet.min_kwp` (150 kWp) kein Grossprojekt. Öffentliche Bauherren laufen über «Ausschreibungen».
--  2. Baumeldungen nur noch mit grossem Gebäude und nicht öffentlich; reine Heizungs-Meldungen nicht mehr.
--  3. «Übernehmen» (früher «Bewilligen») legt keinen Lead an. Lead und Kunde entstehen erst mit dem Knopf
--     «An Verkauf übergeben» (`grossprojekt_an_verkauf`), also bewusst.
--  4. Glocke gebündelt: eine für neue Treffer, eine für fällige Schritte, je Person und Lauf.
--  5. Treffer des Zeitplans ins Mandat ihres Standorts (`mandat_je_standort`, Muri → Halora).
-- Alle Werte in `einstellungen.grossprojekte.magnet` (Regel 8), ändern nur die Administration.

-- ---------- 1. Bewertung: die bisherige bleibt als Rechner der Schätzung ----------

alter function intern.gp_bewerten(public.grossprojekte) rename to gp_bewerten_alt;

/**
 * Bewertung eines Grossprojekts. Mit `magnet.aktiv` nur PV: Grösse (bis 35), Eigenverbrauch (bis 25), wer entscheidet
 * (bis 20), Anlass (bis 10), Nähe (bis 10). Schätzung (kWp, Ertrag, Investition) wie bisher aus `gp_bewerten_alt`.
 * Ohne `magnet.aktiv` die bisherige Bewertung unverändert.
 */
create or replace function intern.gp_bewerten(g public.grossprojekte,
  out punkte int, out details jsonb, out art text, out ausschluss text, out schaetzung jsonb)
language plpgsql stable set search_path = '' as $$
declare
  c jsonb := intern.gp_cfg();
  m jsonb := c -> 'magnet';
  alt record;
  d jsonb := '[]';
  n numeric;
  kwp numeric;
  min_kwp numeric := coalesce((m ->> 'min_kwp')::numeric, 150);
  voll_kwp numeric := coalesce((m ->> 'voll_kwp')::numeric, 750);
  max_groesse numeric := coalesce((m ->> 'groesse_max')::numeric, 35);
  anlass text;
begin
  select * into alt from intern.gp_bewerten_alt(g);
  if coalesce((m ->> 'aktiv')::boolean, false) is not true then
    punkte := alt.punkte; details := alt.details; art := alt.art; ausschluss := alt.ausschluss;
    schaetzung := alt.schaetzung;
    return;
  end if;
  schaetzung := coalesce(alt.schaetzung, '{}');
  kwp := nullif(schaetzung ->> 'kwp', '')::numeric;
  punkte := 0;

  -- Grösse: ab min_kwp 40 % der Punkte, ab voll_kwp alle; darunter wenig (und Ausschluss, siehe unten).
  if kwp is not null then
    n := case when kwp >= voll_kwp then max_groesse
              when kwp >= min_kwp then round(max_groesse * (0.4 + 0.6 * (kwp - min_kwp) / greatest(voll_kwp - min_kwp, 1)))
              else round(max_groesse * 0.4 * kwp / greatest(min_kwp, 1)) end;
    d := d || jsonb_build_object('was', 'groesse', 'punkte', n, 'wert', kwp);
    punkte := punkte + n;
  end if;
  -- Eigenverbrauch: wer tagsüber viel Strom braucht, rechnet sich schnell und kauft.
  if g.nutzung is not null and g.nutzung <> 'efh' then
    n := coalesce((m -> 'eigenverbrauch' ->> g.nutzung)::numeric, 0);
    d := d || jsonb_build_object('was', 'eigenverbrauch', 'punkte', n, 'wert', g.nutzung);
    punkte := punkte + n;
  end if;
  -- Wer entscheidet: eine Firma auf eigenem Dach entscheidet in Wochen, eine Verwaltung in Jahren.
  n := coalesce((m -> 'entscheid' ->> coalesce(g.bauherr_art, 'unbekannt'))::numeric, 0);
  d := d || jsonb_build_object('was', 'entscheid', 'punkte', n, 'wert', coalesce(g.bauherr_art, 'unbekannt'));
  punkte := punkte + n;
  -- Anlass: warum gerade jetzt (Neubau oder Umbau gemeldet, Heizungsersatz = bald mehr Strom, fossile Heizung).
  anlass := case
    when g.quelle in ('simap', 'amtsblatt') or g.baujahr >= extract(year from current_date)::int - 1 then 'neubau'
    when g.heizungsersatz then 'heizungsersatz'
    when g.heizung in ('oel', 'gas') then 'fossil' end;
  if anlass is not null then
    n := coalesce((m -> 'anlass' ->> anlass)::numeric, 0);
    d := d || jsonb_build_object('was', 'anlass', 'punkte', n, 'wert', anlass);
    punkte := punkte + n;
  end if;
  if g.fahrzeit_min is not null then
    n := coalesce(intern.gp_staffel(m -> 'naehe', g.fahrzeit_min, 'punkte'), 0);
    d := d || jsonb_build_object('was', 'naehe', 'punkte', n, 'wert', g.fahrzeit_min);
    punkte := punkte + n;
  end if;
  punkte := least(100, greatest(0, punkte))::int;

  ausschluss := case
    when g.geschuetzt then 'geschuetzt'
    when g.nutzung = 'efh' then 'efh'
    when g.fahrzeit_min > coalesce((c ->> 'fahrzeit_max')::int, 60) then 'fahrzeit'
    when coalesce(m -> 'oeffentlich', '[]') ? coalesce(g.bauherr_art, '') then 'oeffentlich'
    when kwp is not null and kwp < min_kwp then 'zu_klein'
    when kwp is null and g.dachflaeche_m2 is null and alt.art = 'waerme' then 'nur_waerme' end;
  if ausschluss is not null then punkte := 0; end if;
  art := case when kwp is not null then 'pv' end;
  details := d;
end
$$;

-- ---------- 2. Baumeldungen: nur grosse, nicht öffentliche Gebäude ----------

/**
 * Prüft eine Meldung des Ausschreibungs-Monitors: grosses Gebäude im Text, kein Ausschluss (Einfamilienhaus …). Mit
 * `magnet.aktiv` zählen reine Heizungs-Meldungen nicht mehr und öffentliche Bauherren (Vergabestelle, Gemeinde, Kanton)
 * bleiben im Bereich «Ausschreibungen». Legt dann ein Grossprojekt an (einmal pro Quelle und Meldung).
 */
create or replace function intern.gp_aus_meldung(p jsonb, p_ausschreibung uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c jsonb := intern.gp_cfg();
  magnet boolean := coalesce((c #>> '{magnet,aktiv}')::boolean, false);
  st jsonb := c -> 'stichworte';
  t text := lower(concat_ws(' ', p ->> 'titel', p ->> 'beschreibung'));
  gross boolean;
  waerme boolean;
  v_bauherr_art text;
  v_bauherr text := coalesce(nullif(trim(p ->> 'bauherr'), ''), nullif(trim(p ->> 'vergabestelle'), ''));
  v_wohnungen int := nullif(substring(t from '(\d{1,3})\s*(?:wohnungen|whg|logements|appartements)'), '')::int;
  v_id uuid;
begin
  if nullif(p ->> 'quell_id', '') is null then return null; end if;
  if exists (select 1 from public.grossprojekte where quelle = p ->> 'quelle' and quell_id = p ->> 'quell_id' and geloescht_am is null) then
    return null;
  end if;
  gross := exists (select 1 from jsonb_array_elements_text(st -> 'gross') w where position(w in t) > 0);
  waerme := exists (select 1 from jsonb_array_elements_text(st -> 'waerme') w where position(w in t) > 0);
  if magnet and not gross then return null; end if;
  if not (gross or waerme) then return null; end if;
  if (magnet or not waerme) and exists (select 1 from jsonb_array_elements_text(st -> 'aus') w where position(w in t) > 0) then
    return null;
  end if;
  v_bauherr_art := coalesce(intern.gp_stichwort(st -> 'bauherr', ' ' || lower(coalesce(v_bauherr, '')) || ' '),
    case p ->> 'bauherr_art' when 'gemeinde' then 'gemeinde' when 'landwirtschaft' then 'landwirtschaft'
      when 'privat' then 'privat' when 'firma' then 'gewerbe' end,
    case when nullif(p ->> 'vergabestelle', '') is not null then 'gemeinde' end);
  -- Öffentliche Bauten vergibt eine Ausschreibung, kein Brief: sie bleiben im Bereich «Ausschreibungen».
  if magnet and (nullif(p ->> 'vergabestelle', '') is not null
                 or coalesce(c -> 'magnet' -> 'oeffentlich', '[]') ? coalesce(v_bauherr_art, '')) then
    return null;
  end if;
  perform set_config('gp.ablauf', 'ja', true);
  insert into public.grossprojekte (titel, beschreibung, quelle, quell_id, quell_url, ausschreibung_id, strasse, plz, gemeinde,
    kanton, parzelle, bauherr, bauherr_art, nutzung, heizungsersatz, wohnungen)
  values (left(coalesce(nullif(trim(p ->> 'titel'), ''), '–'), 500), p ->> 'beschreibung', coalesce(p ->> 'quelle', 'hand'),
    p ->> 'quell_id', coalesce(nullif(p ->> 'quell_url', ''), p ->> 'quelle'), p_ausschreibung, nullif(trim(p ->> 'strasse'), ''),
    nullif(p ->> 'plz', ''), nullif(trim(p ->> 'gemeinde'), ''), upper(nullif(trim(p ->> 'kanton'), '')),
    nullif(trim(p ->> 'parzelle'), ''), v_bauherr, v_bauherr_art, intern.gp_stichwort(st -> 'nutzung', t),
    waerme and position('ersatz' in t) + position('sanierung' in t) + position('remplacement' in t) > 0, v_wohnungen)
  returning id into v_id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(v_id, 'Gefunden: ' || coalesce(p ->> 'quelle', 'hand'));
  return v_id;
end
$$;

-- ---------- 3. Mandat: Treffer des Zeitplans ins Mandat ihres Standorts ----------

/** Ohne angemeldete Person (Zeitplan, Dachsuche) gehört ein neues Grossprojekt dem Mandat seines Standorts. */
create or replace function intern.gp_mandat_vorgeben() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.mandant, '') = '' and intern.mandant() is null then
    new.mandant := nullif(intern.gp_cfg() -> 'mandat_je_standort' ->> coalesce(public.standort_fuer_plz(
      nullif(substring(coalesce(new.plz, '') from '\d{4}'), '')), ''), '');
    if new.mandant is not null and not exists (select 1 from public.mandanten x where x.schluessel = new.mandant) then
      new.mandant := null;
    end if;
    new.mandant := coalesce(new.mandant, '');
  end if;
  return new;
end
$$;
drop trigger if exists a0_gp_mandat on public.grossprojekte;
create trigger a0_gp_mandat before insert on public.grossprojekte
  for each row execute function intern.gp_mandat_vorgeben();

-- ---------- 4. Übernehmen ohne Lead; «An Verkauf übergeben» legt ihn bewusst an ----------

create or replace function public.grossprojekt_entscheiden(p_id uuid, p_entscheid text, p_angaben jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
  v_lead uuid;
  v_grund text := nullif(trim(p_angaben ->> 'grund'), '');
  v_datum date := coalesce(nullif(p_angaben ->> 'wiedervorlage_am', '')::date, (current_date + interval '3 months')::date);
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  perform set_config('gp.ablauf', 'ja', true);

  if p_entscheid = 'bewilligen' then
    if not intern.gp_darf_bewilligen() then
      raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
    end if;
    if g.stand = 'bewilligt' then return g.verkaufschance_id; end if;
    if nullif(trim(g.bauherr), '') is null then
      raise exception using errcode = 'P0001', message = 'grossprojekt.bauherr_fehlt';
    end if;
    -- Kein Lead: das Grossprojekt ist der Vorgang. Nur ein schon bestehender (Website-Anfrage derselben Firma,
    -- Lead der Ausschreibung) wird verknüpft.
    select v.id into v_lead from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null;
    if v_lead is null then
      select v.id into v_lead from public.ausschreibungen a join public.verkaufschancen v on v.id = a.verkaufschance_id
       where a.id = g.ausschreibung_id and v.geloescht_am is null;
    end if;
    update public.grossprojekte set stand = 'bewilligt', verkaufschance_id = v_lead, entschieden_von = intern.meine_person_id(),
           entschieden_am = now(), grund = null, wiedervorlage_am = null,
           verantwortlich_id = coalesce(verantwortlich_id, intern.meine_person_id()) where id = g.id;
    perform intern.gp_vermerk(g.id, 'Übernommen: in Arbeit', jsonb_build_object('lead', v_lead));
    return v_lead;
  elsif p_entscheid = 'beobachten' then
    update public.grossprojekte set stand = 'beobachten', wiedervorlage_am = v_datum, grund = v_grund,
           entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Später bis ' || to_char(v_datum, 'DD.MM.YYYY') || coalesce(': ' || v_grund, ''));
  elsif p_entscheid = 'verwerfen' then
    if v_grund is null then raise exception using errcode = 'P0001', message = 'grossprojekt.grund_fehlt'; end if;
    if g.stand = 'bewilligt' then raise exception using errcode = 'P0001', message = 'grossprojekt.schon_lead'; end if;
    update public.grossprojekte set stand = 'verworfen', grund = v_grund, wiedervorlage_am = null,
           entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Nein: ' || v_grund);
  elsif p_entscheid = 'zurueck' then
    if g.stand = 'bewilligt' then raise exception using errcode = 'P0001', message = 'grossprojekt.schon_lead'; end if;
    update public.grossprojekte set stand = 'pruefen', grund = null, wiedervorlage_am = null,
           entschieden_von = null, entschieden_am = null where id = g.id;
    perform intern.gp_vermerk(g.id, 'Wieder zum Prüfen');
  else
    raise exception using errcode = 'P0001', message = 'grossprojekt.entscheid_unbekannt';
  end if;
  return null;
end
$$;

/**
 * Ein übernommenes Grossprojekt bewusst an den Verkauf übergeben: legt Kunde und Lead im Mandat des Grossprojekts an
 * (einmal; ein bestehender Lead wird zurückgegeben). Nur wer übernehmen darf oder verantwortlich ist.
 */
create or replace function public.grossprojekt_an_verkauf(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
  v_lead uuid;
  s jsonb;
  p jsonb;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  if g.stand <> 'bewilligt' then raise exception using errcode = 'P0001', message = 'grossprojekt.nicht_bewilligt'; end if;
  if not (intern.gp_darf_bewilligen() or g.verantwortlich_id = intern.meine_person_id()) then
    raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
  end if;
  select v.id into v_lead from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null;
  if v_lead is not null then return v_lead; end if;
  s := g.schaetzung;
  p := coalesce(g.ansprechperson, '{}');
  perform set_config('app.mandant', g.mandant, true);
  v_lead := public.lead_anlegen(jsonb_build_object(
    'kontakt', jsonb_build_object('art', case when g.bauherr_art = 'privat' then 'person' else 'firma' end,
                                  'firma', case when g.bauherr_art = 'privat' then null else g.bauherr end,
                                  'nachname', case when g.bauherr_art = 'privat' then g.bauherr end,
                                  'email', nullif(p ->> 'email', ''), 'telefon', nullif(p ->> 'telefon', ''),
                                  'sprache', g.sprache),
    'objekt', jsonb_build_object('strasse', g.strasse, 'plz', g.plz, 'ort', g.gemeinde),
    'lead', jsonb_build_object('quelle', 'grossprojekt', 'standort_id', g.standort_id,
      'interesse', '["pv"]'::jsonb,
      'notiz_intern', concat_ws(E'\n', g.nummer || ': ' || g.titel || ' (Grossprojekt, ' || g.punkte || ' Punkte)',
        case when s ? 'kwp' then 'PV ca. ' || (s ->> 'kwp') || ' kWp, ' || (s ->> 'ertrag_kwh') || ' kWh/Jahr' end,
        case when nullif(p ->> 'name', '') is not null then 'Ansprechperson: ' || concat_ws(', ', p ->> 'name', p ->> 'funktion') end,
        'Quelle: ' || g.quell_url))));
  perform set_config('app.mandant', '', true);
  perform set_config('gp.ablauf', 'ja', true);
  update public.grossprojekte set verkaufschance_id = v_lead where id = g.id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(g.id, 'An Verkauf übergeben: Lead angelegt', jsonb_build_object('lead', v_lead));
  return v_lead;
end
$$;
revoke execute on function public.grossprojekt_an_verkauf(uuid) from public, anon;
grant execute on function public.grossprojekt_an_verkauf(uuid) to authenticated;

-- ---------- 5. Glocke gebündelt ----------

/**
 * Stündlich: Wiedervorlagen zurück, neue starke Treffer und fällige Schritte melden. Neu je Person und Lauf nur eine
 * Glocke pro Art («3 neue Grossprojekte», «2 Grossprojekte brauchen dich»), statt einer pro Grossprojekt.
 */
create or replace function public.grossprojekte_melden() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c jsonb := intern.gp_cfg();
  g public.grossprojekte;
  empfaenger uuid[];
  n_wieder int := 0;
  n_gemeldet int := 0;
  n_faellig int := 0;
  r record;
  gl jsonb := '[]';
begin
  perform set_config('gp.ablauf', 'ja', true);
  empfaenger := intern.gp_personen('bewilligen');
  if cardinality(empfaenger) = 0 then
    select coalesce(array_agg(p.id), '{}') into empfaenger from public.personen p
      left join public.rollen ro on ro.schluessel = p.rolle
     where p.aktiv and p.geloescht_am is null and ('admin' = any (p.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')));
  end if;

  for g in select * from public.grossprojekte where stand = 'beobachten' and wiedervorlage_am <= current_date
             and geloescht_am is null loop
    update public.grossprojekte set stand = 'pruefen', wiedervorlage_am = null, gemeldet_am = null where id = g.id;
    perform intern.gp_vermerk(g.id, 'Wiedervorlage: wieder zum Prüfen');
    n_wieder := n_wieder + 1;
  end loop;

  for g in select * from public.grossprojekte where stand = 'pruefen' and gemeldet_am is null and ausschluss is null
             and punkte >= coalesce((c ->> 'melden_ab')::int, 50) and geloescht_am is null order by punkte desc loop
    select gl || coalesce(jsonb_agg(jsonb_build_object('person', x, 'art', 'neu', 'id', g.id, 'text', coalesce(g.bauherr, g.titel))), '[]')
      into gl from (select distinct y from unnest(empfaenger || g.verantwortlich_id) y where y is not null) d(x);
    update public.grossprojekte set gemeldet_am = now() where id = g.id;
    n_gemeldet := n_gemeldet + 1;
  end loop;

  -- In Arbeit: nächster Schritt seit gestern überfällig oder seit einem Tag keiner: einmal pro Datum.
  for g in select * from public.grossprojekte x where x.stand = 'bewilligt' and x.stufe is not null
             and x.stufe not in ('vertrag', 'verloren') and x.geloescht_am is null and intern.gp_automatik(x.mandant)
             and ((x.naechster_schritt_am < current_date and x.schritt_gemeldet_am is distinct from x.naechster_schritt_am)
               or (x.naechster_schritt is null and x.schritt_gemeldet_am is null and x.stufe_seit < now() - interval '1 day')) loop
    select gl || coalesce(jsonb_agg(jsonb_build_object('person', x, 'art', 'faellig', 'id', g.id,
             'text', coalesce(g.bauherr, g.titel) || ': ' || coalesce(g.naechster_schritt, 'ohne nächsten Schritt'))), '[]')
      into gl from (select distinct y from unnest(case when cardinality(intern.gp_empfaenger(g)) > 0 then intern.gp_empfaenger(g) else empfaenger end) y
             where y is not null) d(x);
    update public.grossprojekte set schritt_gemeldet_am = coalesce(g.naechster_schritt_am, current_date) where id = g.id;
    n_faellig := n_faellig + 1;
  end loop;

  for r in select x.person, x.art, count(*)::int as n, min(x.id::text)::uuid as id,
                  string_agg(x.text, ' · ' order by x.text) as texte
             from jsonb_to_recordset(gl) x(person uuid, art text, id uuid, text text) group by x.person, x.art loop
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (r.person, case r.art when 'neu' then 'info' else 'warnung' end,
      case r.art when 'neu' then case when r.n = 1 then 'Neues Grossprojekt' else r.n || ' neue Grossprojekte' end
        else case when r.n = 1 then 'Grossprojekt braucht dich' else r.n || ' Grossprojekte brauchen dich' end end,
      case r.art when 'neu' then case when r.n = 1 then 'Nouveau grand projet' else r.n || ' nouveaux grands projets' end
        else case when r.n = 1 then 'Un grand projet t’attend' else r.n || ' grands projets t’attendent' end end,
      left(r.texte, 300), left(r.texte, 300),
      case when r.n = 1 then '/contracting?projekt=' || r.id
           when r.art = 'neu' then '/contracting' else '/contracting?ansicht=pipeline' end);
  end loop;
  return jsonb_build_object('wieder', n_wieder, 'gemeldet', n_gemeldet, 'faellig', n_faellig);
end
$$;

-- ---------- 5b. Website-Anfrage zu einem Grossprojekt in Arbeit: kein Lead, die Anfrage gehört in den Vorgang ----------

/**
 * Wie bisher (Schritt 1), dazu: Ist das Grossprojekt derselben Firma schon in Arbeit und hat keinen Lead, entsteht
 * auch jetzt keiner. Die Anfrage kommt in den Verlauf, die Person zu den Kontakten, der nächste Schritt heißt
 * «Anfrage beantworten» (heute) und die verantwortliche Person bekommt die Glocke.
 */
create or replace function intern.lead_aus_website_vorgang(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  v_lead uuid;
  v_objekt uuid;
  v_kontakt uuid;
  v_gp public.grossprojekte;
  v_kennung text := nullif(p ->> 'kennung', '');
begin
  if intern.gp_automatik(intern.mandant()) then
    select * into v_gp from public.grossprojekte where id = intern.gp_fuer_anfrage(p);
  end if;
  if v_gp.id is not null and v_kennung is not null then
    select v.id, v.kontakt_id into v_lead, v_kontakt from public.verkaufschancen v
     where v.id = v_gp.verkaufschance_id and v.geloescht_am is null;
    if v_lead is not null or v_gp.stand = 'bewilligt' then
      if exists (select 1 from intern.mail_eingang m where m.kennung = v_kennung) then
        return jsonb_build_object('ergebnis', 'schon', 'verkaufschance_id', v_lead);
      end if;
      if v_lead is not null then
        insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung, details)
        values ('aenderung',
                concat_ws(E'\n', 'Anfrage über ' || coalesce(nullif(p ->> 'quelle_text', ''), 'die Website')
                    || ' (' || to_char(coalesce(nullif(p ->> 'eingang_am', '')::date, current_date), 'DD.MM.YYYY')
                    || '), gehört zum Grossprojekt ' || v_gp.nummer,
                  nullif(trim(p -> 'lead' ->> 'kommentar_kunde'), ''), nullif(trim(p -> 'lead' ->> 'notiz_intern'), '')),
                v_kontakt, v_lead, v_kennung,
                jsonb_build_object('quelle', p ->> 'quelle', 'automatisch', true, 'grossprojekt_id', v_gp.id,
                                   'kontakt', p -> 'kontakt', 'herkunft', p -> 'herkunft'));
      end if;
      insert into intern.mail_eingang (kennung, quelle, ergebnis, verkaufschance_id)
      values (v_kennung, coalesce(p ->> 'quelle', '?'), 'ergaenzt', v_lead);
      perform intern.gp_anfrage_vermerken(v_gp.id, p, 'Anfrage über die Website', true);
      return jsonb_build_object('ergebnis', 'ergaenzt', 'verkaufschance_id', v_lead, 'grossprojekt_id', v_gp.id);
    end if;
  end if;

  r := public.anfrage_uebernehmen(p - 'herkunft' - 'dach' - 'verbrauch_kwh');
  v_lead := (r ->> 'verkaufschance_id')::uuid;
  if v_lead is null or r ->> 'ergebnis' = 'schon' then return r; end if;
  update public.verkaufschancen
     set herkunft = herkunft || coalesce(p -> 'herkunft', '{}')
   where id = v_lead
  returning objekt_id into v_objekt;
  if v_objekt is not null and r ->> 'ergebnis' = 'neu' then
    update public.objekte
       set dach = dach || case when coalesce(p -> 'dach', '{}') = '{}' then '{}'
                               else jsonb_build_object('website', p -> 'dach') end,
           verbrauch_kwh = coalesce(verbrauch_kwh, nullif(p ->> 'verbrauch_kwh', '')::int)
     where id = v_objekt;
  end if;
  -- Grossprojekt noch in Prüfung: Der neue Lead (die Firma hat angefragt) hängt am Grossprojekt.
  if v_gp.id is not null and r ->> 'ergebnis' = 'neu' then
    perform set_config('gp.ablauf', 'ja', true);
    update public.grossprojekte set verkaufschance_id = v_lead where id = v_gp.id and verkaufschance_id is null;
    perform set_config('gp.ablauf', '', true);
    perform intern.gp_anfrage_vermerken(v_gp.id, p, 'Anfrage über die Website, bitte entscheiden', false);
    r := r || jsonb_build_object('grossprojekt_id', v_gp.id);
  end if;
  return r;
end
$$;
revoke execute on function intern.lead_aus_website_vorgang(jsonb) from public, anon, authenticated;

-- ---------- 6. Einstellungen (zuletzt: das Speichern bewertet alle offenen neu) ----------

update public.einstellungen
   set wert = jsonb_set(jsonb_set(jsonb_set(wert || $json${
     "magnet": {
       "aktiv": true,
       "min_kwp": 150,
       "voll_kwp": 750,
       "groesse_max": 35,
       "eigenverbrauch": {"kuehlung": 25, "industrie": 25, "gewerbe": 20, "spital": 18, "landwirtschaft": 15, "heim": 12,
                          "verwaltung": 10, "ueberbauung": 8, "mfh": 6, "sport": 6, "schule": 4, "andere": 6},
       "entscheid": {"gewerbe": 20, "landwirtschaft": 18, "privat": 12, "genossenschaft": 12, "immobilien": 10,
                     "pensionskasse": 8, "unbekannt": 8, "kirche": 3, "gemeinde": 0, "kanton": 0},
       "oeffentlich": ["gemeinde", "kanton"],
       "anlass": {"neubau": 10, "heizungsersatz": 6, "fossil": 4},
       "naehe": [{"bis": 30, "punkte": 10}, {"bis": 45, "punkte": 7}, {"bis": 60, "punkte": 3}]
     },
     "mandat_je_standort": {"muri": "halora", "bulle": "dimension"},
     "melden_ab": 55
   }$json$::jsonb,
   '{suche,min_dach_m2}', '800'), '{suche,ab_punkte}', '45'), '{suche,min_grundflaeche_m2}', '800')
 where schluessel = 'grossprojekte';

-- Dachsuche nach Gebäuden, die Firmen gehören und viel Strom brauchen: Industrie, Lager, Handel, Landwirtschaft, Büro,
-- Spital, Heim. Schulhäuser und Sporthallen (fast immer öffentlich) nicht mehr.
update public.einstellungen set wert = jsonb_set(wert, '{suche,klassen}', '[1251, 1252, 1230, 1271, 1220, 1264, 1130]')
 where schluessel = 'grossprojekte';

-- Der Vorrat der Dachsuche war nach den alten Punkten geordnet: neu bewerten, damit montags die besten PV-Dächer kommen.
update intern.gp_suchvorrat v set punkte = case when b.ausschluss is null then b.punkte else 0 end
  from intern.gp_suchvorrat x
  cross join lateral intern.gp_vorbereitet(jsonb_populate_record(null::public.grossprojekte,
    x.daten - 'id' - 'nummer' - 'stand' - 'punkte' - 'eignung'), true) b
 where x.egid = v.egid and v.freigegeben_am is null;

select intern.mandatslogik_einrichten();
