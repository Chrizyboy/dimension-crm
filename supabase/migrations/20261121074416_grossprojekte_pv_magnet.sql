-- Grossprojekte als Magnet für grosse PV-Aufträge (Entscheid 0082, Chris 1.1.2027: «es soll wirklich ein Magnet sein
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
--     Unter `magnet.min_kwp` (75 kWp, Chris 1.1.2027) oder unter `magnet.min_verbrauch_kwh` (viel Verbrauch ist Pflicht)
--     kein Grossprojekt. Öffentliche Bauherren laufen über «Ausschreibungen».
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
 * (bis 20), Anlass (bis 10), Nähe (bis 10). Die Grösse zählt das ganze geeignete Dach in kWp: Eine Firma kann kaufen
 * und den Rest einspeisen; wie viel sie selbst braucht, zählt der Eigenverbrauch (die Anlage für Youdera legt
 * `intern.gp_eignung` separat auf den Verbrauch aus).
 * Schätzung (kWp, Ertrag, Investition) wie bisher aus `gp_bewerten_alt`. Ohne `magnet.aktiv` die bisherige Bewertung.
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
  min_kwp numeric := coalesce((m ->> 'min_kwp')::numeric, 75);
  voll_kwp numeric := coalesce((m ->> 'voll_kwp')::numeric, 750);
  max_groesse numeric := coalesce((m ->> 'groesse_max')::numeric, 35);
  fahrzeit_max int;
  -- Von Hand erfasst oder von der Website: jemand hat bewusst hingeschaut, darum nie ausschliessen (nur weniger Punkte).
  bewusst boolean := g.quelle in ('hand', 'website');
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
  -- Ein Hof gehört fast immer dem Bauern, der ihn bewirtschaftet (die Dachsuche kennt die Bauherrschaft nicht).
  if coalesce(g.bauherr_art, 'unbekannt') = 'unbekannt' and g.nutzung = 'landwirtschaft' then
    g.bauherr_art := 'landwirtschaft';
  end if;
  n := coalesce((m -> 'entscheid' ->> coalesce(g.bauherr_art, 'unbekannt'))::numeric, 0);
  d := d || jsonb_build_object('was', 'entscheid', 'punkte', n, 'wert', coalesce(g.bauherr_art, 'unbekannt'));
  punkte := punkte + n;
  -- Anlass: warum gerade jetzt (Bau gemeldet, Heizungsersatz = bald mehr Strom, fossile Heizung). Das Baujahr aus
  -- dem Gebäuderegister ist kein Anlass: es ist bei fast jedem Dach alt.
  anlass := case
    when g.quelle in ('simap', 'amtsblatt') then 'neubau'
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
  -- Ohne Dach kennt niemand die Grösse: nie melden, bis sie bekannt ist (die Dachsuche ergänzt sie).
  if kwp is null then punkte := least(punkte, coalesce((c ->> 'melden_ab')::int, 55) - 1); end if;

  -- Sehr grosse Anlagen lohnen auch eine längere Fahrt.
  fahrzeit_max := case when kwp >= coalesce((m ->> 'weit_ab_kwp')::numeric, 500)
                       then coalesce((m ->> 'fahrzeit_max_weit')::int, 90)
                       else coalesce((c ->> 'fahrzeit_max')::int, 60) end;
  ausschluss := case
    when g.geschuetzt then 'geschuetzt'
    when g.nutzung = 'efh' then 'efh'
    when g.fahrzeit_min > fahrzeit_max then 'fahrzeit'
    when coalesce(m -> 'oeffentlich', '[]') ? coalesce(g.bauherr_art, '') then 'oeffentlich'
    when kwp is not null and kwp < min_kwp then 'zu_klein'
    when kwp is null and g.dachflaeche_m2 is null and alt.art = 'waerme' then 'nur_waerme' end;
  -- Bewusst erfasst oder schon übernommen: nur Einfamilienhaus und Denkmalschutz schliessen aus, alles andere
  -- senkt nur die Punkte (sonst verschwände es aus der Liste oder zeigte in «In Arbeit» «0 Punkte»).
  if (bewusst or g.stand = 'bewilligt') and ausschluss not in ('efh', 'geschuetzt') then ausschluss := null; end if;
  if ausschluss is not null then punkte := 0; end if;
  art := case when kwp is not null then 'pv' end;
  details := d;
end
$$;

/**
 * Wie bisher (Youdera-Prüfung nach der Bewertung), aber ein belegtes Dach oder «kein Weg» schliesst bewusst Erfasstes
 * (von Hand, Website) und schon Übernommenes nicht aus: es zeigt die Ampel, verschwindet aber nicht.
 */
create or replace function intern.gp_vorbereitet(g public.grossprojekte, p_lage boolean) returns public.grossprojekte
language plpgsql stable security definer set search_path = '' as $$
declare
  b record;
  n int;
begin
  g.plz := nullif(substring(coalesce(g.plz, '') from '\d{4}'), '');
  if g.plz is not null and p_lage then
    g.kanton := coalesce((select v.kanton from public.plz_verzeichnis v where v.plz = g.plz limit 1), g.kanton);
    g.standort_id := (select s.id from public.standorte s where s.kuerzel = public.standort_fuer_plz(g.plz));
    g.sprache := coalesce((select s.sprache from public.standorte s where s.id = g.standort_id), g.sprache, 'de');
    select min(intern.fahrzeit_min(s.plz, g.plz)) into g.fahrzeit_min from public.standorte s where s.geloescht_am is null;
  end if;
  select * into b from intern.gp_bewerten(g);
  g.punkte := b.punkte;
  g.punkte_details := b.details;
  g.art := b.art;
  g.ausschluss := b.ausschluss;
  g.schaetzung := b.schaetzung;
  g.eignung := coalesce(intern.gp_eignung(g), '{}');
  -- Wärme-Contracting bleibt möglich, auch wenn PV nicht passt: dann kein Ausschluss, nur weniger Punkte.
  if g.ausschluss is null and g.eignung ->> 'ausschluss' is not null and g.art = 'pv'
     and coalesce(g.quelle, '') not in ('hand', 'website') and g.stand is distinct from 'bewilligt' then
    g.ausschluss := g.eignung ->> 'ausschluss';
    g.punkte := 0;
  elsif g.ausschluss is null and g.eignung ? 'ampel' then
    n := coalesce((g.eignung ->> 'punkte')::int, 0);
    g.punkte_details := g.punkte_details || jsonb_build_object('was', 'youdera', 'punkte', n, 'wert', g.eignung ->> 'ampel');
    g.punkte := least(100, greatest(0, g.punkte + n));
  end if;
  -- Chris 1.1.2027: «PV-Dächer ab 75 kWp, die aber auch viel Verbrauch haben». Viel Strom im Haus ist Pflicht, nicht
  -- nur ein Pluspunkt. Der Verbrauch kommt aus der Rechnung (Website-Rechner) oder ist geschätzt; das steht am Fund.
  if g.ausschluss is null and g.art = 'pv' and g.eignung ? 'verbrauch_kwh'
     and (g.eignung ->> 'verbrauch_kwh')::numeric < coalesce((intern.gp_cfg() #>> '{magnet,min_verbrauch_kwh}')::numeric, 100000)
     and coalesce(g.quelle, '') not in ('hand', 'website') and g.stand is distinct from 'bewilligt' then
    g.ausschluss := 'wenig_verbrauch';
    g.punkte := 0;
  end if;
  return g;
end
$$;

-- ---------- 2. Baumeldungen: nur grosse, nicht öffentliche Gebäude ----------


/**
 * Stichwort am Wortanfang: «stall» trifft «Stall» und «Stallbau», aber nicht «Installation» (Prüfung Runde 5).
 * Zusammengesetzte Wörter wie «Lagerhalle» stehen darum selbst in der Liste.
 */
create or replace function intern.gp_wortanfang(p_wort text, p_text text) returns boolean
language sql immutable set search_path = '' as $$
  select p_text ~ ('\m' || regexp_replace(lower(p_wort), '([.*+?^${}()|\[\]\\])', '\\\1', 'g'))
$$;

/** Ganzes Wort (Anfang und Ende), für die Ausschluss-Wörter. */
create or replace function intern.gp_ganzes_wort(p_wort text, p_text text) returns boolean
language sql immutable set search_path = '' as $$
  select p_text ~ ('\m' || regexp_replace(lower(p_wort), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '\M')
$$;

/** Wie `intern.gp_stichwort`, aber nur am Wortanfang (für die Nutzung aus Baugesuch-Titeln). */
create or replace function intern.gp_stichwort_wort(p_listen jsonb, p_text text) returns text
language sql stable set search_path = '' as $$
  select l.key from jsonb_each(coalesce(p_listen, '{}')) l, jsonb_array_elements_text(l.value) w
   where intern.gp_wortanfang(w, p_text)
   order by length(w) desc, l.key
   limit 1
$$;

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
  -- Mit dem Magnet zählen nur Bauten von Betrieben (Halle, Lager, Produktion …), nicht Wohnungen, Schulen, Werkhöfe.
  gross := exists (select 1 from jsonb_array_elements_text(case when magnet then coalesce(c #> '{magnet,stichworte_gross}', st -> 'gross')
                                                          else st -> 'gross' end) w where intern.gp_wortanfang(w, t));
  waerme := exists (select 1 from jsonb_array_elements_text(st -> 'waerme') w where position(w in t) > 0);
  if magnet and not gross then return null; end if;
  if not (gross or waerme) then return null; end if;
  -- Mit dem Magnet nur als ganzes Wort («villa» nicht in «Villars-sur-Glâne»), und Nebenbauten wie Garage oder Pool
  -- werfen eine Halle nicht hinaus.
  if magnet and exists (select 1 from jsonb_array_elements_text(st -> 'aus') w
                         where w not in ('garage', 'carport', 'pool', 'piscine') and intern.gp_ganzes_wort(w, t)) then
    return null;
  end if;
  if not magnet and not waerme and exists (select 1 from jsonb_array_elements_text(st -> 'aus') w where position(w in t) > 0) then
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
    nullif(trim(p ->> 'parzelle'), ''), v_bauherr, v_bauherr_art, intern.gp_stichwort_wort(st -> 'nutzung', t),
    waerme and position('ersatz' in t) + position('sanierung' in t) + position('remplacement' in t) > 0, v_wohnungen)
  returning id into v_id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(v_id, 'Gefunden: ' || coalesce(p ->> 'quelle', 'hand'));
  return v_id;
end
$$;

-- ---------- 3. Mandat: Treffer des Zeitplans ins Mandat ihres Standorts ----------

/**
 * Ohne angemeldete Person (Zeitplan, Dachsuche, Amtsblatt) gehört ein neues Grossprojekt dem Mandat seines Standorts.
 * Das Mandat einer Ausschreibung hilft nicht: der Zeitplan legt sie ohne Person an, also immer bei Dimension.
 */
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

/**
 * Ein übernommenes Grossprojekt zurücknehmen (Nein, Später, wieder prüfen) darf nur, wer übernehmen darf, oder die
 * verantwortliche Person, und nur solange kein Lead daraus entstanden ist. Offene Aufgaben dazu sind dann überholt.
 */
create or replace function intern.gp_uebernommen_pruefen(g public.grossprojekte) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Nein und Später entscheidet wie «Übernehmen» Andy, seine Vertretung oder die verantwortliche Person
  -- (Zeitplan ohne Login bleibt frei).
  if auth.uid() is not null and not (intern.gp_darf_bewilligen() or g.verantwortlich_id = intern.meine_person_id()) then
    raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
  end if;
  if g.stand <> 'bewilligt' then return; end if;
  if exists (select 1 from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'grossprojekt.schon_lead';
  end if;
  update public.aufgaben a
     set erledigt_am = now(), erledigt_von = intern.meine_person_id(), erledigt_notiz = 'Grossprojekt zurückgenommen'
   where a.bezug_tabelle = 'grossprojekte' and a.bezug_id = g.id and a.erledigt_am is null and a.geloescht_am is null;
end
$$;
revoke execute on function intern.gp_uebernommen_pruefen(public.grossprojekte) from public, anon, authenticated;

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
      raise exception using errcode = '42501', message = 'grossprojekt.nur_andy';
    end if;
    if g.stand = 'bewilligt' then return g.verkaufschance_id; end if;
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
    perform intern.gp_uebernommen_pruefen(g);
    update public.grossprojekte set stand = 'beobachten', wiedervorlage_am = v_datum, grund = v_grund,
           stufe = null, naechster_schritt = null, naechster_schritt_am = null, entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Später bis ' || to_char(v_datum, 'DD.MM.YYYY') || coalesce(': ' || v_grund, ''));
  elsif p_entscheid = 'verwerfen' then
    if v_grund is null then raise exception using errcode = 'P0001', message = 'grossprojekt.grund_fehlt'; end if;
    perform intern.gp_uebernommen_pruefen(g);
    update public.grossprojekte set stand = 'verworfen', grund = v_grund, wiedervorlage_am = null,
           stufe = null, naechster_schritt = null, naechster_schritt_am = null, entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Nein: ' || v_grund);
  elsif p_entscheid = 'zurueck' then
    perform intern.gp_uebernommen_pruefen(g);
    update public.grossprojekte set stand = 'pruefen', grund = null, wiedervorlage_am = null,
           stufe = null, naechster_schritt = null, naechster_schritt_am = null, entschieden_von = null, entschieden_am = null where id = g.id;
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
  v_kontakt uuid;
  s jsonb;
  p jsonb;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  if g.stand <> 'bewilligt' or g.stufe = 'verloren' then
    raise exception using errcode = 'P0001', message = 'grossprojekt.nicht_bewilligt';
  end if;
  if not (intern.gp_darf_bewilligen() or g.verantwortlich_id = intern.meine_person_id()) then
    raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
  end if;
  select v.id into v_lead from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null;
  if v_lead is not null then return v_lead; end if;
  -- Ohne Firma gibt es keinen Kunden: erst den Eigentümer eintragen.
  if nullif(trim(g.bauherr), '') is null then
    raise exception using errcode = 'P0001', message = 'grossprojekt.bauherr_fehlt';
  end if;
  s := g.schaetzung;
  p := coalesce(g.ansprechperson, '{}');
  -- Ist die Firma schon Kontakt (frühere Anfrage, Adressbuch), kein Doppel in der Kundenliste.
  select k.id into v_kontakt from public.kontakte k
   where k.mandant = g.mandant and k.geloescht_am is null
     and (intern.gp_norm_name(k.firma) = intern.gp_norm_name(g.bauherr)
          or (nullif(p ->> 'email', '') is not null and lower(k.email) = lower(p ->> 'email')))
   order by (intern.gp_norm_name(k.firma) = intern.gp_norm_name(g.bauherr)) desc nulls last, k.erstellt_am
   limit 1;
  -- Hat die Firma schon einen offenen Lead (frühere Anfrage), ist das derselbe Vorgang: verknüpfen statt ein zweiter.
  select v.id into v_lead from public.verkaufschancen v
   join public.objekte o on o.id = v.objekt_id
   where v.kontakt_id = v_kontakt and v.geloescht_am is null and v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart', 'zur_offerte')
     -- Nur für dasselbe Gebäude: ein Lead der Firma für ein anderes Gebäude ist ein anderes Geschäft. Ohne Strasse
     -- (Amtsblatt nennt oft nur die Gemeinde) genügt die PLZ.
     and o.plz = g.plz and (g.strasse is null or intern.gp_norm_strasse(o.strasse) = intern.gp_norm_strasse(g.strasse))
     and not exists (select 1 from public.grossprojekte x where x.verkaufschance_id = v.id and x.id <> g.id and x.geloescht_am is null)
   order by v.erstellt_am desc limit 1;
  if v_lead is not null then
    perform set_config('gp.ablauf', 'ja', true);
    update public.grossprojekte set verkaufschance_id = v_lead where id = g.id;
    perform set_config('gp.ablauf', '', true);
    perform intern.gp_vermerk(g.id, 'An Verkauf übergeben: bestehender Lead verknüpft', jsonb_build_object('lead', v_lead));
    return v_lead;
  end if;
  perform set_config('app.mandant', g.mandant, true);
  v_lead := public.lead_anlegen(jsonb_build_object(
    'kontakt_id', v_kontakt,
    'objekt_id', (select o.id from public.objekte o where o.kontakt_id = v_kontakt and o.geloescht_am is null
                   and o.plz = g.plz and intern.gp_norm_strasse(o.strasse) = intern.gp_norm_strasse(g.strasse) limit 1),
    'kontakt', jsonb_build_object('art', case when g.bauherr_art = 'privat' then 'person' else 'firma' end,
                                  'firma', case when g.bauherr_art = 'privat' then null else g.bauherr end,
                                  'nachname', case when g.bauherr_art = 'privat' then g.bauherr end,
                                  'email', nullif(p ->> 'email', ''), 'telefon', nullif(p ->> 'telefon', ''),
                                  'sprache', g.sprache),
    'objekt', jsonb_build_object('strasse', g.strasse, 'plz', g.plz, 'ort', g.gemeinde),
    -- Der Lead geht an die verantwortliche Person, nicht an den Verkauf der PLZ (`intern.lead_zuteilen`).
    'lead', jsonb_build_object('quelle', 'grossprojekt', 'standort_id', g.standort_id,
      'tour_person_id', coalesce(g.verantwortlich_id, intern.meine_person_id()), 'interesse', '["pv"]'::jsonb,
      'notiz_intern', concat_ws(E'\n', g.nummer || ': ' || g.titel || ' (Grossprojekt, ' || g.punkte || ' Punkte)',
        case when s ? 'kwp' then concat_ws(', ', 'PV ca. ' || (s ->> 'kwp') || ' kWp', (s ->> 'ertrag_kwh') || ' kWh/Jahr') end,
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

/**
 * Verantwortliche Person wechseln: nur wer übernehmen darf oder wer bisher verantwortlich ist (sonst könnte sich jede
 * Person eintragen und damit zurücknehmen oder übergeben). Der Lead wandert mit (Trigger `gp_eine_person`).
 */
create or replace function public.grossprojekt_verantwortlich_setzen(p_id uuid, p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  if not (intern.gp_darf_bewilligen() or g.verantwortlich_id is null or g.verantwortlich_id = intern.meine_person_id()) then
    raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
  end if;
  -- Ohne Recht zum Bewilligen: ein freies Grossprojekt nur sich selbst nehmen; das eigene an jemanden weitergeben.
  if not intern.gp_darf_bewilligen() and g.verantwortlich_id is null and p_person is distinct from intern.meine_person_id() then
    raise exception using errcode = '42501', message = 'grossprojekt.nicht_bewilligen';
  end if;
  if p_person is null or not exists (select 1 from public.personen where id = p_person and aktiv and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'grossprojekt.person_fehlt';
  end if;
  perform set_config('gp.ablauf', 'ja', true);
  update public.grossprojekte set verantwortlich_id = p_person where id = p_id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(p_id, 'Verantwortlich: ' || coalesce((select name from public.personen where id = p_person), '–'));
end
$$;
revoke execute on function public.grossprojekt_verantwortlich_setzen(uuid, uuid) from public, anon;
grant execute on function public.grossprojekt_verantwortlich_setzen(uuid, uuid) to authenticated;

-- ---------- 4b. Ein Geschäft, eine Person ----------
-- Chris 1.1.2027: «ein Lead kann nicht bei mehreren Leuten sein, es muss einfach alles Sinn machen». Grossprojekt und
-- verknüpfter Lead haben immer dieselbe Person. Beim Verknüpfen gewinnt die verantwortliche Person des Grossprojekts,
-- solange der Lead noch «neu» ist; arbeitet schon jemand am Lead, übernimmt das Grossprojekt diese Person. Danach
-- folgt jede Änderung auf der einen Seite der anderen.

/** Grossprojekt → Lead (und beim Verknüpfen eines weiter bearbeiteten Leads: Lead → Grossprojekt). */
create or replace function intern.gp_eine_person() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  verknuepft boolean;
begin
  if new.verkaufschance_id is null or coalesce(current_setting('gp.eine_person', true), '') = 'ja' then return new; end if;
  select x.id, x.stufe, x.tour_person_id into v from public.verkaufschancen x
   where x.id = new.verkaufschance_id and x.geloescht_am is null;
  if v.id is null then return new; end if;
  verknuepft := tg_op = 'INSERT' or old.verkaufschance_id is distinct from new.verkaufschance_id;
  -- Neu verknüpft: arbeitet schon jemand am Lead, oder ist das Grossprojekt noch nicht übernommen (Anfrage zu einem
  -- Fund, den niemand angeschaut hat), bleibt der Lead bei seiner Person und das Grossprojekt folgt ihr.
  if verknuepft and v.tour_person_id is not null and (v.stufe <> 'neu' or new.stand <> 'bewilligt' or new.verantwortlich_id is null) then
    new.verantwortlich_id := v.tour_person_id;
  elsif (verknuepft or old.verantwortlich_id is distinct from new.verantwortlich_id)
     and new.verantwortlich_id is not null and v.tour_person_id is distinct from new.verantwortlich_id
     -- Gewonnene oder verlorene Leads behalten ihre Person (sonst wandern Aufträge in den Kennzahlen).
     and v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart', 'zur_offerte') then
    perform set_config('gp.eine_person', 'ja', true);
    update public.verkaufschancen set tour_person_id = new.verantwortlich_id where id = v.id;
    perform set_config('gp.eine_person', '', true);
  end if;
  return new;
end
$$;
drop trigger if exists gp_eine_person on public.grossprojekte;
-- «zz_»: läuft nach `verantwortlich_vorgeben` und `vorbereiten` (Trigger laufen alphabetisch).
drop trigger if exists zz_gp_eine_person on public.grossprojekte;
create trigger zz_gp_eine_person before insert or update of verkaufschance_id, verantwortlich_id on public.grossprojekte
  for each row execute function intern.gp_eine_person();

/**
 * Lead → Grossprojekt: wer den Lead neu zuteilt, übernimmt auch das Grossprojekt. Kommt der Lead in den Papierkorb,
 * hängt er nicht mehr am Grossprojekt (sonst sperrte er «Nein», «Später» und «An Verkauf übergeben»).
 */
create or replace function intern.gp_lead_folgen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  if coalesce(current_setting('gp.eine_person', true), '') = 'ja' then return null; end if;
  perform set_config('gp.eine_person', 'ja', true);
  perform set_config('gp.ablauf', 'ja', true);
  if new.geloescht_am is not null and old.geloescht_am is null then
    for r in update public.grossprojekte set verkaufschance_id = null where verkaufschance_id = new.id returning id loop
      perform intern.gp_vermerk(r.id, 'Lead im Papierkorb', jsonb_build_object('lead', new.id));
    end loop;
  elsif new.geloescht_am is null and old.geloescht_am is not null then
    -- Wiederhergestellt: wieder an das Grossprojekt hängen, wenn es inzwischen keinen anderen Lead hat.
    -- Der Lead gewinnt die Person, wie beim Verknüpfen eines schon bearbeiteten Leads.
    for r in update public.grossprojekte g set verkaufschance_id = new.id,
                    verantwortlich_id = coalesce(new.tour_person_id, g.verantwortlich_id)
              where g.verkaufschance_id is null and g.geloescht_am is null
                and g.id = (select a.grossprojekt_id from public.aktivitaeten a
                             where a.text = 'Lead im Papierkorb' and a.details ->> 'lead' = new.id::text
                             order by a.zeitpunkt desc limit 1)
             returning g.id loop
      perform intern.gp_vermerk(r.id, 'Lead wiederhergestellt', jsonb_build_object('lead', new.id));
    end loop;
  elsif new.tour_person_id is not null and new.tour_person_id is distinct from old.tour_person_id then
    update public.grossprojekte set verantwortlich_id = new.tour_person_id
     where verkaufschance_id = new.id and verantwortlich_id is distinct from new.tour_person_id and geloescht_am is null;
  end if;
  perform set_config('gp.ablauf', '', true);
  perform set_config('gp.eine_person', '', true);
  return null;
end
$$;
drop trigger if exists gp_lead_folgen on public.verkaufschancen;
create trigger gp_lead_folgen after update of tour_person_id, geloescht_am on public.verkaufschancen
  for each row execute function intern.gp_lead_folgen();

-- Nur über `grossprojekt_verantwortlich_setzen` (Recht geprüft) oder die Abläufe: sonst setzte sich jemand per
-- direktem Update selbst ein und nähme den Lead mit.
create or replace function intern.gp_verantwortlich_schuetzen() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Nur direkte Updates über die API sperren; Server-Abläufe (Austritt mit Nachfolge, Zeitplan …) laufen als
  -- Besitzer der Funktion und bleiben frei.
  if current_user in ('authenticated', 'anon') and coalesce(current_setting('gp.ablauf', true), '') <> 'ja'
     and new.verantwortlich_id is distinct from old.verantwortlich_id then
    raise exception using errcode = '42501', message = 'grossprojekt.nur_ablauf';
  end if;
  return new;
end
$$;
drop trigger if exists schuetzen_verantwortlich on public.grossprojekte;
create trigger schuetzen_verantwortlich before update of verantwortlich_id on public.grossprojekte
  for each row execute function intern.gp_verantwortlich_schuetzen();

-- Leads, die schon im Papierkorb liegen, hängen nicht mehr am Grossprojekt (nichts wird gelöscht).
update public.grossprojekte g set verkaufschance_id = null
  from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is not null;

-- Bestehende Paare angleichen, nach derselben Regel wie der Trigger (einmalig, nur offene Leads).
select set_config('gp.eine_person', 'ja', true);
update public.grossprojekte g set verantwortlich_id = v.tour_person_id
  from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null and g.geloescht_am is null
   and v.tour_person_id is not null and g.verantwortlich_id is distinct from v.tour_person_id
   and (v.stufe in ('offen', 'warten', 'termin_vereinbart', 'zur_offerte') or (v.stufe = 'neu' and g.stand <> 'bewilligt'));
update public.verkaufschancen v set tour_person_id = g.verantwortlich_id
  from public.grossprojekte g where v.id = g.verkaufschance_id and v.geloescht_am is null and g.geloescht_am is null
   and g.verantwortlich_id is not null and v.tour_person_id is distinct from g.verantwortlich_id and v.stufe = 'neu'
   and g.stand = 'bewilligt';
select set_config('gp.eine_person', '', true);


/** Website-Anfrage zu einem Grossprojekt vermerken (wie bisher), Glocke vor dem Übernehmen nur an wer entscheidet. */
create or replace function intern.gp_anfrage_vermerken(p_id uuid, p jsonb, p_text text, p_schritt boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
  kd jsonb := coalesce(p -> 'kontakt', '{}');
  v_name text := coalesce(nullif(trim(concat_ws(' ', kd ->> 'vorname', kd ->> 'nachname')), ''), kd ->> 'email', kd ->> 'telefon', '?');
  v_neu boolean;
  v_schritt text;
  v_am date;
begin
  select * into g from public.grossprojekte where id = p_id;
  v_neu := not exists (select 1 from jsonb_array_elements(g.kontakte) k
                        where (nullif(kd ->> 'email', '') is not null and lower(k ->> 'email') = lower(kd ->> 'email'))
                           or (length(intern.telefon_ziffern(kd ->> 'telefon')) >= 9
                               and intern.telefon_ziffern(k ->> 'telefon') = intern.telefon_ziffern(kd ->> 'telefon')));
  if p_schritt then
    select v.schritt, v.am into v_schritt, v_am from intern.gp_schritt_vorgabe('website', g.sprache) v;
  end if;
  perform set_config('gp.ablauf', 'ja', true);
  update public.grossprojekte x set
    kontakte = case when v_neu then x.kontakte || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
                 'name', v_name, 'rolle', 'andere', 'funktion', 'Anfrage über die Website',
                 'email', nullif(trim(kd ->> 'email'), ''), 'telefon', nullif(trim(kd ->> 'telefon'), ''))))
                    else x.kontakte end,
    naechster_schritt = coalesce(v_schritt || ': ' || v_name, x.naechster_schritt),
    naechster_schritt_am = case when v_schritt is not null then v_am else x.naechster_schritt_am end,
    schritt_gemeldet_am = case when v_schritt is not null then null else x.schritt_gemeldet_am end
  where x.id = p_id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(p_id, concat_ws(E'\n', p_text || ': ' || v_name,
      nullif(trim(p -> 'lead' ->> 'kommentar_kunde'), ''),
      case when v_schritt is not null and g.naechster_schritt is not null
           then 'Bisher geplant: ' || g.naechster_schritt || coalesce(' (bis ' || to_char(g.naechster_schritt_am, 'DD.MM.YYYY') || ')', '') end),
    jsonb_build_object('art', 'website', 'kennung', p ->> 'kennung'));
  insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel, popup)
  select x, 'warnung', p_text || ': ' || coalesce(g.bauherr, g.titel), 'Demande du site web : ' || coalesce(g.bauherr, g.titel),
         concat_ws(' · ', v_name, nullif(trim(kd ->> 'telefon'), ''), g.nummer),
         concat_ws(' · ', v_name, nullif(trim(kd ->> 'telefon'), ''), g.nummer),
         '/contracting?projekt=' || g.id, true
    -- Noch nicht übernommen: nur an wer entscheidet. Die Person im Verkauf hat ihren Lead und braucht keine zweite
    -- Glocke mit «bitte entscheiden», die sie gar nicht darf.
    from (select distinct y from unnest(case when g.stand = 'bewilligt' then intern.gp_empfaenger(g)
                                             when cardinality(intern.gp_personen('bewilligen')) > 0 then intern.gp_personen('bewilligen')
                                             -- Niemand eingetragen: an die Administration, wie `grossprojekte_melden`.
                                             else (select coalesce(array_agg(p.id), '{}') from public.personen p
                                                     left join public.rollen ro on ro.schluessel = p.rolle
                                                    where p.aktiv and p.geloescht_am is null
                                                      and ('admin' = any (p.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')))) end) y
           where y is not null) d(x);
end
$$;

-- ---------- 5. Glocke gebündelt ----------

/**
 * Stündlich: Wiedervorlagen zurück, neue starke Treffer und fällige Schritte melden. Neu je Person, Mandat und Lauf
 * nur eine Glocke pro Art («3 neue Grossprojekte», «2 Grossprojekte brauchen dich», «Grossprojekt wieder da»), statt
 * einer pro Grossprojekt.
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
  v_aus text;
  gl jsonb := '[]';
begin
  perform set_config('gp.ablauf', 'ja', true);
  empfaenger := intern.gp_personen('bewilligen');
  if cardinality(empfaenger) = 0 then
    select coalesce(array_agg(p.id), '{}') into empfaenger from public.personen p
      left join public.rollen ro on ro.schluessel = p.rolle
     where p.aktiv and p.geloescht_am is null and ('admin' = any (p.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')));
  end if;

  -- Wiedervorlage: zurück zum Prüfen und der Person melden, die «Später» gewählt hat (mit ihrem Grund).
  for g in select * from public.grossprojekte where stand = 'beobachten' and wiedervorlage_am <= current_date
             and geloescht_am is null loop
    update public.grossprojekte set stand = 'pruefen', wiedervorlage_am = null, gemeldet_am = now() where id = g.id
    returning ausschluss into v_aus;
    perform intern.gp_vermerk(g.id, 'Wiedervorlage: wieder zum Prüfen');
    n_wieder := n_wieder + 1;
    -- Inzwischen ausgeschlossen (zu klein, Gemeinde …): still zurück, ohne Glocke.
    continue when v_aus is not null;
    select gl || coalesce(jsonb_agg(jsonb_build_object('person', x, 'art', 'wieder', 'mandant', g.mandant, 'id', g.id,
             'de', coalesce(g.bauherr, g.titel) || coalesce(' (' || g.grund || ')', ''),
             'fr', coalesce(g.bauherr, g.titel) || coalesce(' (' || g.grund || ')', ''))), '[]')
      into gl from (select distinct y from unnest(case when coalesce(g.entschieden_von, g.verantwortlich_id) is not null
                      then array[coalesce(g.entschieden_von, g.verantwortlich_id)] else empfaenger end) y where y is not null) d(x);
  end loop;

  -- Eine Website-Anfrage hat schon ihre eigene Glocke («Anfrage über die Website»): nicht nochmals melden.
  update public.grossprojekte set gemeldet_am = now()
   where stand = 'pruefen' and gemeldet_am is null and quelle = 'website' and geloescht_am is null;
  for g in select * from public.grossprojekte where stand = 'pruefen' and gemeldet_am is null and ausschluss is null
             and punkte >= coalesce((c ->> 'melden_ab')::int, 55) and geloescht_am is null order by punkte desc loop
    select gl || coalesce(jsonb_agg(jsonb_build_object('person', x, 'art', 'neu', 'mandant', g.mandant, 'id', g.id,
             'de', coalesce(g.bauherr, g.titel), 'fr', coalesce(g.bauherr, g.titel))), '[]')
      into gl from (select distinct y from unnest(empfaenger || g.verantwortlich_id) y where y is not null) d(x);
    update public.grossprojekte set gemeldet_am = now() where id = g.id;
    n_gemeldet := n_gemeldet + 1;
  end loop;

  -- In Arbeit: nächster Schritt seit gestern überfällig oder seit einem Tag keiner: einmal pro Datum.
  for g in select * from public.grossprojekte x where x.stand = 'bewilligt' and x.stufe is not null
             and x.stufe not in ('vertrag', 'verloren') and x.geloescht_am is null and intern.gp_automatik(x.mandant)
             and ((x.naechster_schritt_am < current_date and x.schritt_gemeldet_am is distinct from x.naechster_schritt_am)
               or (x.naechster_schritt is null and x.schritt_gemeldet_am is null and x.stufe_seit < now() - interval '1 day')) loop
    select gl || coalesce(jsonb_agg(jsonb_build_object('person', x, 'art', 'faellig', 'mandant', g.mandant, 'id', g.id,
             'de', coalesce(g.bauherr, g.titel) || ': ' || coalesce(g.naechster_schritt, 'ohne nächsten Schritt'),
             'fr', coalesce(g.bauherr, g.titel) || ' : ' || coalesce(g.naechster_schritt, 'sans prochaine étape'))), '[]')
      into gl from (select distinct y from unnest(case when cardinality(intern.gp_empfaenger(g)) > 0 then intern.gp_empfaenger(g) else empfaenger end) y
             where y is not null) d(x);
    update public.grossprojekte set schritt_gemeldet_am = coalesce(g.naechster_schritt_am, current_date) where id = g.id;
    n_faellig := n_faellig + 1;
  end loop;

  -- Wer in zwei Mandaten arbeitet, muss sehen, wohin er umschalten muss: Name des Mandats im Titel.
  for r in select x.person, x.art, count(*)::int as n, min(x.id::text)::uuid as id,
                  string_agg(x.de, ' · ' order by x.de) as de, string_agg(x.fr, ' · ' order by x.fr) as fr,
                  coalesce((select ' · ' || md.name from public.mandanten md where md.schluessel = x.mandant), '') as wo
             from jsonb_to_recordset(gl) x(person uuid, art text, mandant text, id uuid, de text, fr text)
            group by x.person, x.art, x.mandant loop
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (r.person, case r.art when 'faellig' then 'warnung' else 'info' end,
      case r.art
        when 'neu' then case when r.n = 1 then 'Neues Grossprojekt' else r.n || ' neue Grossprojekte' end
        when 'wieder' then case when r.n = 1 then 'Grossprojekt wieder da' else r.n || ' Grossprojekte wieder da' end
        else case when r.n = 1 then 'Grossprojekt braucht dich' else r.n || ' Grossprojekte brauchen dich' end end || r.wo,
      case r.art
        when 'neu' then case when r.n = 1 then 'Nouveau grand projet' else r.n || ' nouveaux grands projets' end
        when 'wieder' then case when r.n = 1 then 'Grand projet de retour' else r.n || ' grands projets de retour' end
        else case when r.n = 1 then 'Un grand projet t’attend' else r.n || ' grands projets t’attendent' end end || r.wo,
      left(r.de, 300), left(r.fr, 300),
      case when r.n = 1 then '/contracting?projekt=' || r.id
           when r.art = 'faellig' then '/contracting?ansicht=pipeline' else '/contracting' end);
  end loop;
  return jsonb_build_object('wieder', n_wieder, 'gemeldet', n_gemeldet, 'faellig', n_faellig);
end
$$;

-- ---------- 5b. Website-Anfrage zu einem Grossprojekt in Arbeit: kein Lead, die Anfrage gehört in den Vorgang ----------

/** Wie bisher, aber nie ein ausgeschlossenes Grossprojekt (Gemeinde, zu klein …): dort gehört keine Anfrage hin. */
create or replace function intern.gp_fuer_anfrage(p jsonb) returns uuid
language sql stable security definer set search_path = '' as $$
  with a as (
    select lower(nullif(trim(p -> 'kontakt' ->> 'email'), '')) as email,
           intern.telefon_ziffern(p -> 'kontakt' ->> 'telefon') as tel,
           intern.gp_norm_name(p -> 'kontakt' ->> 'firma') as firma,
           intern.gp_norm_strasse(p -> 'objekt' ->> 'strasse') as strasse,
           nullif(trim(p -> 'objekt' ->> 'plz'), '') as plz)
  select g.id
    from public.grossprojekte g, a
   where g.geloescht_am is null and g.stand in ('pruefen', 'beobachten', 'bewilligt')
     and (g.ausschluss is null or g.stand = 'bewilligt')
     and coalesce(g.stufe, '') not in ('vertrag', 'verloren')
     and g.mandant = intern.mandant()
     and ((a.plz is not null and a.strasse is not null and g.plz = a.plz and intern.gp_norm_strasse(g.strasse) = a.strasse)
       or (a.firma is not null and length(a.firma) >= 4 and intern.gp_norm_name(g.bauherr) = a.firma)
       or exists (select 1
                    from jsonb_array_elements(g.kontakte || case when g.ansprechperson is null then '[]'::jsonb
                                                                 else jsonb_build_array(g.ansprechperson) end) k
                   where (a.email is not null and lower(k ->> 'email') = a.email)
                      or (length(a.tel) >= 9 and intern.telefon_ziffern(k ->> 'telefon') = a.tel)))
   order by (g.stand = 'bewilligt') desc, g.punkte desc
   limit 1
$$;

/**
 * Wie bisher (Schritt 1), für alle Mandate. Neu: Hat das Grossprojekt derselben Firma (noch) keinen Lead, entsteht
 * ein normaler Lead aus der Anfrage und hängt am Grossprojekt; ist es schon übernommen, geht er an die
 * verantwortliche Person. So geht keine Anfrage verloren, und es bleibt ein Vorgang.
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
  -- Für alle Mandate: ein übernommenes Grossprojekt hat keinen Lead mehr, eine Anfrage derselben Firma darf keinen
  -- zweiten Vorgang öffnen.
  select * into v_gp from public.grossprojekte where id = intern.gp_fuer_anfrage(p);
  if v_gp.id is not null and v_kennung is not null then
    select v.id, v.kontakt_id into v_lead, v_kontakt from public.verkaufschancen v
     where v.id = v_gp.verkaufschance_id and v.geloescht_am is null;
    if v_lead is not null then
      if exists (select 1 from intern.mail_eingang m where m.kennung = v_kennung) then
        return jsonb_build_object('ergebnis', 'schon', 'verkaufschance_id', v_lead);
      end if;
      begin
        insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung, details)
        values ('aenderung',
                concat_ws(E'\n', 'Anfrage über ' || coalesce(nullif(p ->> 'quelle_text', ''), 'die Website')
                    || ' (' || to_char(coalesce(nullif(p ->> 'eingang_am', '')::date, current_date), 'DD.MM.YYYY')
                    || '), gehört zum Grossprojekt ' || v_gp.nummer,
                  nullif(trim(p -> 'lead' ->> 'kommentar_kunde'), ''), nullif(trim(p -> 'lead' ->> 'notiz_intern'), '')),
                v_kontakt, v_lead, v_kennung,
                jsonb_build_object('quelle', p ->> 'quelle', 'automatisch', true, 'grossprojekt_id', v_gp.id,
                                   'kontakt', p -> 'kontakt', 'herkunft', p -> 'herkunft'));
      end;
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
  -- Der Lead der Anfrage (neu oder ein offener bestehender) hängt am Grossprojekt und bei derselben Person
  -- (Trigger `gp_eine_person`).
  if v_gp.id is not null and r ->> 'ergebnis' in ('neu', 'ergaenzt')
     and exists (select 1 from public.verkaufschancen v where v.id = v_lead and v.geloescht_am is null
                  and v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart', 'zur_offerte'))
     and not exists (select 1 from public.grossprojekte x where x.verkaufschance_id = v_lead and x.geloescht_am is null) then
    perform set_config('gp.ablauf', 'ja', true);
    update public.grossprojekte set verkaufschance_id = v_lead where id = v_gp.id and verkaufschance_id is null;
    perform set_config('gp.ablauf', '', true);
    perform intern.gp_anfrage_vermerken(v_gp.id, p,
      case when v_gp.stand = 'bewilligt' then 'Anfrage über die Website'
           else 'Anfrage über die Website, bitte entscheiden' end, v_gp.stand = 'bewilligt');
    r := r || jsonb_build_object('grossprojekt_id', v_gp.id);
  end if;
  return r;
end
$$;
revoke execute on function intern.lead_aus_website_vorgang(jsonb) from public, anon, authenticated;

-- ---------- 5c. Lead aus einem Grossprojekt: keine 24-h-Uhr, in allen Mandaten ----------
-- Den Lead legt «An Verkauf übergeben» bewusst an, die verantwortliche Person arbeitet ihn mit dem nächsten Schritt im
-- Grossprojekt. Bisher galt das nur für Halora; jetzt hat kein Mandat mehr einen Lead ohne Übergabe.
create or replace function intern.signal_verkaufschance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.geloescht_am is not null or intern.automation_import(new.alt_id) then return new; end if;
  if tg_op = 'INSERT' and new.quelle is distinct from 'grossprojekt' then
    perform intern.automation_signal('lead.neu', 'verkaufschancen', new.id, new.id::text);
  end if;
  if new.stufe = 'termin_vereinbart' and new.termin_am > now()
     and (tg_op = 'INSERT' or old.termin_am is distinct from new.termin_am or old.stufe is distinct from new.stufe) then
    perform intern.automation_signal('lead.termin_vereinbart', 'verkaufschancen', new.id,
                                     new.id || ':' || to_char(new.termin_am at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI'),
                                     jsonb_build_object('termin_am', new.termin_am));
  end if;
  return new;
end
$$;

-- Auch die Glocken «Jetzt anrufen» (15 Min.) und «Lead ohne Anruf» (2 Std.) gelten für eigene Funde nicht.
create or replace function public.leads_erstkontakt_melden() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'verkauf'), '{}');
  ab timestamptz := coalesce((cfg ->> 'aktiv_seit')::timestamptz, now());
  m_erinnern int := coalesce((cfg ->> 'erstkontakt_minuten')::int, 15);
  m_eskalieren int := coalesce((cfg ->> 'eskalation_minuten')::int, 120);
  r record;
  min int;
  n int := 0;
  chefs uuid[];
begin
  select coalesce(array_agg(distinct x), '{}') into chefs
    from (select intern.pe_person(k) as x from jsonb_array_elements_text(coalesce(cfg -> 'eskalation_an', '[]')) k) e
   where x is not null;

  for r in
    select v.id, v.nummer, v.tour_person_id, v.erstellt_am, v.erinnert_am, v.eskaliert_am, intern.kontaktname(k) as name,
           coalesce(o.ort, '') as ort
      from public.verkaufschancen v
      join public.kontakte k on k.id = v.kontakt_id
      left join public.objekte o on o.id = v.objekt_id
     where v.geloescht_am is null and v.stufe = 'neu' and v.erstkontakt_am is null
       and v.erstellt_am >= ab and (v.alt_id is null or v.alt_id like 'messe:%')
       and (v.erinnert_am is null or v.eskaliert_am is null)
       and v.quelle is distinct from 'grossprojekt'
  loop
    min := intern.pe_arbeitsminuten(r.erstellt_am, now(), cfg);
    if min >= m_erinnern and r.erinnert_am is null then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel, popup)
      select p, 'warnung', 'Jetzt anrufen: ' || r.name, 'Appeler maintenant : ' || r.name,
             concat_ws(' · ', nullif(r.ort, ''), 'seit ' || min || ' Min. ohne Kontakt'),
             concat_ws(' · ', nullif(r.ort, ''), 'sans contact depuis ' || min || ' min'),
             '/sales?lead=' || r.id, true
        from unnest(case when r.tour_person_id is not null then array[r.tour_person_id] else chefs end) p;
      update public.verkaufschancen set erinnert_am = now() where id = r.id;
      n := n + 1;
    end if;
    if min >= m_eskalieren and r.eskaliert_am is null then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel, popup)
      select p, 'kritisch', 'Lead ohne Anruf: ' || r.name, 'Lead sans appel : ' || r.name,
             concat_ws(' · ', r.nummer, nullif(r.ort, ''), 'seit ' || min || ' Min. in der Arbeitszeit'),
             concat_ws(' · ', r.nummer, nullif(r.ort, ''), 'depuis ' || min || ' min (heures ouvrables)'),
             '/sales?lead=' || r.id, true
        from unnest(chefs) p;
      update public.verkaufschancen set eskaliert_am = now() where id = r.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end
$$;

-- ---------- 5d. Wochenliste: nur Funde der Dachsuche zählen gegen «pro_woche» ----------

/** Wie bisher; Baumeldungen, Website und Handeinträge verdrängen keine PV-Dächer mehr aus der Wochenliste. */
create or replace function public.grossprojekt_vorrat_freigeben() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_woche timestamptz := date_trunc('week', now() at time zone 'Europe/Zurich') at time zone 'Europe/Zurich';
  v_platz int;
  v_id uuid;
  v_n int := 0;
  v record;
begin
  v_platz := coalesce((intern.gp_cfg() #>> '{suche,pro_woche}')::int, 10)
           - (select count(*) from public.grossprojekte where erstellt_am >= v_woche and quelle = 'suche');
  for v in select * from intern.gp_suchvorrat where freigegeben_am is null
            order by punkte desc, gefunden_am limit greatest(v_platz, 0) * 3 loop
    exit when v_n >= v_platz;
    v_id := public.grossprojekt_aus_suche(v.daten, v.meldung);
    update intern.gp_suchvorrat set freigegeben_am = now(), grossprojekt_id = v_id where egid = v.egid;
    if v_id is not null then v_n := v_n + 1; end if;
  end loop;
  return v_n;
end
$$;
revoke execute on function public.grossprojekt_vorrat_freigeben() from public, anon, authenticated;
grant execute on function public.grossprojekt_vorrat_freigeben() to service_role;

-- ---------- 6. Einstellungen (zuletzt: das Speichern bewertet alle offenen neu) ----------
-- Überschreibt bewusst `suche.min_dach_m2`, `ab_punkte`, `min_grundflaeche_m2`, `klassen` und `melden_ab` (Entscheid 0082).

update public.einstellungen
   set wert = jsonb_set(jsonb_set(jsonb_set(wert || $json${
     "magnet": {
       "aktiv": true,
       "min_kwp": 75,
       "min_verbrauch_kwh": 100000,
       "voll_kwp": 750,
       "groesse_max": 35,
       "eigenverbrauch": {"kuehlung": 25, "industrie": 25, "gewerbe": 20, "spital": 18, "landwirtschaft": 15, "heim": 12,
                          "verwaltung": 10, "ueberbauung": 8, "mfh": 6, "sport": 6, "schule": 4, "andere": 6},
       "entscheid": {"gewerbe": 20, "landwirtschaft": 18, "privat": 12, "genossenschaft": 12, "immobilien": 10,
                     "pensionskasse": 8, "unbekannt": 8, "kirche": 3, "gemeinde": 0, "kanton": 0},
       "oeffentlich": ["gemeinde", "kanton"],
       "anlass": {"neubau": 10, "heizungsersatz": 6, "fossil": 4},
       "naehe": [{"bis": 30, "punkte": 10}, {"bis": 45, "punkte": 7}, {"bis": 60, "punkte": 3}],
       "weit_ab_kwp": 500,
       "stichworte_gross": ["industrie", "gewerbe", "lager", "logistik", "kühlhaus", "kühlraum", "produktion",
                            "fabrik", "werkhalle", "gewerbehalle", "industriehalle", "lagerhalle", "stall", "stallbau", "stallung", "laufstall", "rinderstall", "milchviehstall", "schweinestall", "geflügelstall", "einkaufszentrum",
                            "verteilzentrum", "supermarkt", "usine", "entrepôt", "halle industrielle", "halle artisanale",
                            "artisanal", "logistique", "frigorifique", "stabulation", "centre commercial"],
       "fahrzeit_max_weit": 90
     },
     "mandat_je_standort": {"muri": "halora", "bulle": "dimension"},
     "melden_ab": 55
   }$json$::jsonb,
   '{suche,min_dach_m2}', '450'), '{suche,ab_punkte}', '45'), '{suche,min_grundflaeche_m2}', '500')
 where schluessel = 'grossprojekte';

-- Dachsuche nach Gebäuden, die Firmen gehören und viel Strom brauchen: Industrie, Lager, Handel, Landwirtschaft, Büro,
-- Spital, Heim. Schulhäuser und Sporthallen (fast immer öffentlich) nicht mehr.
update public.einstellungen set wert = jsonb_set(wert, '{suche,klassen}', '[1251, 1252, 1230, 1271, 1220, 1264, 1130]')
 where schluessel = 'grossprojekte';

-- Der Vorrat der Dachsuche war nach den alten Punkten geordnet: neu bewerten, damit montags die besten PV-Dächer kommen.
-- Ausgeschlossene (zu klein, öffentlich …) kommen nie mehr in die Liste: als erledigt markieren.
update intern.gp_suchvorrat v set punkte = case when b.ausschluss is null then b.punkte else 0 end,
       freigegeben_am = case when b.ausschluss is not null then now() end
  from intern.gp_suchvorrat x
  cross join lateral intern.gp_vorbereitet(jsonb_populate_record(null::public.grossprojekte,
    x.daten - 'id' - 'nummer' - 'stand' - 'punkte' - 'eignung'), true) b
 where x.egid = v.egid and v.freigegeben_am is null;

select intern.mandatslogik_einrichten();
