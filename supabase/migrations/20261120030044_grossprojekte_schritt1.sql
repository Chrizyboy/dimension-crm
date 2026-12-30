-- Grossprojekte Schritt 1 (Entscheid 0073, Chris 29.12.2026): Kein Fall bleibt mehr liegen.
--
-- Was vorher fehlte (Versuche in der Test-Datenbank): Nach «bewilligt» geschah nichts von selbst, ein überfälliger
-- nächster Schritt meldete sich nie, eine Anfrage der Firma über die Website ergab einen zweiten Lead, und der Lead
-- eines eigenen Fundes bekam die 24-Stunden-Uhr, obwohl noch niemand angefragt hat.
--
-- Alles hier gilt nur für Mandate in `einstellungen.grossprojekte.pipeline.automatik.mandate` (Start: Halora).
-- Für alle anderen bleibt der Ablauf wie bisher.

-- ---------- 1. Einstellungen: Vorgaben als Daten (Regel 8) ----------

update public.einstellungen
   set wert = jsonb_set(wert, '{pipeline}', coalesce(wert -> 'pipeline', '{}') || $json${
     "automatik": {"mandate": ["halora"]},
     "schritte": {
       "qualifizieren": {"de": "Eigentümer und Ansprechperson klären", "fr": "Clarifier le propriétaire et l’interlocuteur", "tage": 3},
       "erstkontakt": {"de": "Potenzialanalyse senden und das Gespräch suchen", "fr": "Envoyer l’analyse de potentiel et chercher le contact", "tage": 5},
       "besichtigung": {"de": "Besichtigung vereinbaren", "fr": "Fixer la visite", "tage": 7},
       "daten": {"de": "Stromrechnungen und Lastgang einholen", "fr": "Demander les factures d’électricité et la courbe de charge", "tage": 10},
       "angebot": {"de": "Dossier an Youdera senden", "fr": "Envoyer le dossier à Youdera", "tage": 3},
       "partner": {"de": "Bei Youdera nachfragen, falls noch keine Antwort da ist", "fr": "Relancer Youdera s’il n’y a pas encore de réponse", "tage": 10},
       "angebot_da": {"de": "Angebot von Youdera mit dem Kunden besprechen", "fr": "Discuter l’offre de Youdera avec le client", "tage": 3},
       "website": {"de": "Anfrage über die Website beantworten", "fr": "Répondre à la demande du site web", "tage": 0}
     }}$json$::jsonb)
 where schluessel = 'grossprojekte' and not (coalesce(wert -> 'pipeline', '{}') ? 'schritte');

-- Für welches Fälligkeits-Datum die Glocke «überfällig» schon ging (einmal pro Datum).
alter table public.grossprojekte add column if not exists schritt_gemeldet_am date;

-- ---------- 2. Helfer ----------

/** Gilt die Automatik von Schritt 1 für dieses Mandat? */
create or replace function intern.gp_automatik(p_mandant text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(intern.gp_cfg() -> 'pipeline' -> 'automatik' -> 'mandate', '[]') ? coalesce(p_mandant, '')
$$;

/** Datum in p_tage Tagen; fällt es auf ein Wochenende, der Montag danach. */
create or replace function intern.gp_frist(p_tage int, p_ab date default current_date) returns date
language sql stable set search_path = '' as $$
  select d + case extract(isodow from d)::int when 6 then 2 when 7 then 1 else 0 end
    from (select coalesce(p_ab, current_date) + greatest(coalesce(p_tage, 0), 0) as d) x
$$;

/** Vorgabe für den nächsten Schritt einer Stufe oder eines Anlasses («partner», «angebot_da», «website»). */
create or replace function intern.gp_schritt_vorgabe(p_art text, p_sprache text, p_ab date default current_date,
                                                    out schritt text, out am date)
language sql stable set search_path = '' as $$
  select coalesce(nullif(s ->> coalesce(p_sprache, 'de'), ''), s ->> 'de'), intern.gp_frist((s ->> 'tage')::int, p_ab)
    from (select intern.gp_cfg() -> 'pipeline' -> 'schritte' -> p_art as s) x
   where nullif(s ->> 'de', '') is not null
$$;

/** Firmenname zum Vergleichen: klein, ohne Rechtsform und Satzzeichen («Muster AG» = «muster»). */
create or replace function intern.gp_norm_name(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(
           regexp_replace(lower(coalesce(p, '')), '\m(ag|gmbh|sa|sàrl|sarl|kg|co|cie|genossenschaft)\M', '', 'g'),
           '[^a-z0-9äöüéèàâêîôûç]', '', 'g'), '')
$$;

/** Strasse zum Vergleichen: «Industriestr. 12» = «Industriestrasse 12». */
create or replace function intern.gp_norm_strasse(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(replace(lower(coalesce(p, '')), 'strasse', 'str'), '[^a-z0-9äöüéèàâêîôûç]', '', 'g'), '')
$$;

/** Wer die Glocke zu einem Grossprojekt bekommt: verantwortliche Person, sonst wer bewilligt. */
create or replace function intern.gp_empfaenger(g public.grossprojekte) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when g.verantwortlich_id is not null then array[g.verantwortlich_id] else intern.gp_personen('bewilligen') end
$$;

-- ---------- 3. Bewilligt: Stufe und gleich der erste nächste Schritt ----------

create or replace function intern.grossprojekt_stufe() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.stand = 'bewilligt' and old.stand is distinct from 'bewilligt' and new.stufe is null then
    new.stufe := 'qualifizieren';
    new.stufe_seit := now();
    if new.naechster_schritt is null and intern.gp_automatik(new.mandant) then
      select v.schritt, v.am into new.naechster_schritt, new.naechster_schritt_am
        from intern.gp_schritt_vorgabe('qualifizieren', new.sprache) v;
    end if;
    return new;
  end if;
  if auth.uid() is not null and coalesce(current_setting('gp.ablauf', true), '') <> 'ja'
     and (new.stufe, new.stufe_seit, new.vertrag_am, new.vertrag_kwp)
         is distinct from
         (case when tg_op = 'INSERT' then null else old.stufe end,
          case when tg_op = 'INSERT' then null else old.stufe_seit end,
          case when tg_op = 'INSERT' then null else old.vertrag_am end,
          case when tg_op = 'INSERT' then null else old.vertrag_kwp end) then
    raise exception using errcode = '42501', message = 'grossprojekt.nur_ablauf';
  end if;
  return new;
end
$$;

-- ---------- 4. Stufe setzen: nächster Schritt mit Datum, Abschluss räumt auf ----------

create or replace function public.grossprojekt_stufe_setzen(p_id uuid, p_stufe text, p_angaben jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
  v_grund text := nullif(trim(p_angaben ->> 'grund'), '');
  v_kwp numeric;
  v_auto boolean;
  v_schritt text := nullif(trim(p_angaben ->> 'schritt'), '');
  v_am date := nullif(p_angaben ->> 'schritt_am', '')::date;
  v_zu boolean := p_stufe in ('vertrag', 'verloren');
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  if g.stand <> 'bewilligt' then raise exception using errcode = 'P0001', message = 'grossprojekt.nicht_bewilligt'; end if;
  if p_stufe is null or p_stufe not in ('qualifizieren', 'erstkontakt', 'besichtigung', 'daten', 'angebot', 'vertrag', 'verloren') then
    raise exception using errcode = 'P0001', message = 'grossprojekt.stufe_unbekannt';
  end if;
  if p_stufe = g.stufe then return; end if;
  if p_stufe = 'verloren' and v_grund is null then raise exception using errcode = 'P0001', message = 'grossprojekt.grund_fehlt'; end if;
  v_kwp := coalesce(nullif(p_angaben ->> 'kwp', '')::numeric, nullif(g.rechnung ->> 'kwp', '')::numeric,
                    nullif(g.schaetzung ->> 'kwp', '')::numeric);
  v_auto := intern.gp_automatik(g.mandant);
  -- Mit der neuen Stufe ist der alte Schritt überholt: der mitgegebene, sonst die Vorgabe der Stufe.
  if v_auto and not v_zu and v_schritt is null then
    select v.schritt, v.am into v_schritt, v_am from intern.gp_schritt_vorgabe(p_stufe, g.sprache) v;
  end if;
  if v_schritt is not null and v_am is null then v_am := intern.gp_frist(3); end if;
  perform set_config('gp.ablauf', 'ja', true);
  update public.grossprojekte set
    stufe = p_stufe,
    stufe_seit = now(),
    grund = case when p_stufe = 'verloren' then v_grund else null end,
    vertrag_am = case when p_stufe = 'vertrag' then coalesce(nullif(p_angaben ->> 'datum', '')::date, current_date) else null end,
    vertrag_kwp = case when p_stufe = 'vertrag' then v_kwp else null end,
    naechster_schritt = case when v_auto and v_zu then null when v_schritt is not null then v_schritt else naechster_schritt end,
    naechster_schritt_am = case when v_auto and v_zu then null when v_schritt is not null then v_am else naechster_schritt_am end,
    schritt_gemeldet_am = case when (v_auto and v_zu) or v_schritt is not null then null else schritt_gemeldet_am end
  where id = g.id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(g.id, 'Stufe: ' || p_stufe || coalesce(': ' || v_grund, '')
      || coalesce(E'\nNächster Schritt: ' || v_schritt || ' (bis ' || to_char(v_am, 'DD.MM.YYYY') || ')', ''),
    jsonb_build_object('art', 'stufe', 'von', g.stufe, 'nach', p_stufe));
  -- Verloren oder unterschrieben: offene Aufgaben zu diesem Grossprojekt sind überholt.
  if v_auto and v_zu then
    update public.aufgaben a
       set erledigt_am = now(), erledigt_von = intern.meine_person_id(),
           erledigt_notiz = case when p_stufe = 'verloren' then 'Grossprojekt verloren: ' || v_grund else 'Vertrag unterschrieben' end
     where a.bezug_tabelle = 'grossprojekte' and a.bezug_id = g.id and a.erledigt_am is null and a.geloescht_am is null;
  end if;
end
$$;

-- ---------- 5. Bewilligen: vorhandenen Lead nehmen, eigener Fund ohne 24-Stunden-Uhr ----------

create or replace function public.grossprojekt_entscheiden(p_id uuid, p_entscheid text, p_angaben jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  g public.grossprojekte;
  v_lead uuid;
  v_grund text := nullif(trim(p_angaben ->> 'grund'), '');
  v_datum date := coalesce(nullif(p_angaben ->> 'wiedervorlage_am', '')::date, (current_date + interval '3 months')::date);
  s jsonb;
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
    -- Hat die Firma schon über die Website angefragt, hängt ihr Lead bereits am Grossprojekt: kein zweiter.
    select v.id into v_lead from public.verkaufschancen v where v.id = g.verkaufschance_id and v.geloescht_am is null;
    -- Hat der Ausschreibungs-Monitor schon einen Lead, diesen nehmen statt einen zweiten anzulegen.
    if v_lead is null then
      select a.verkaufschance_id into v_lead from public.ausschreibungen a where a.id = g.ausschreibung_id;
    end if;
    if v_lead is null then
      s := g.schaetzung;
      v_lead := public.lead_anlegen(jsonb_build_object(
        'kontakt', jsonb_build_object('art', case when g.bauherr_art = 'privat' then 'person' else 'firma' end,
                                      'firma', case when g.bauherr_art = 'privat' then null else g.bauherr end,
                                      'nachname', case when g.bauherr_art = 'privat' then g.bauherr end,
                                      'sprache', g.sprache),
        'objekt', jsonb_build_object('strasse', g.strasse, 'plz', g.plz, 'ort', g.gemeinde),
        'lead', jsonb_build_object('quelle', 'grossprojekt', 'standort_id', g.standort_id,
          'interesse', case g.art when 'pv' then '["pv"]' when 'waerme' then '["waermepumpe"]' else '["pv", "waermepumpe"]' end::jsonb,
          'notiz_intern', concat_ws(E'\n', g.nummer || ': ' || g.titel || ' (Contracting, ' || g.punkte || ' Punkte)',
            case when s ? 'kwp' then 'PV ca. ' || (s ->> 'kwp') || ' kWp, ' || (s ->> 'ertrag_kwh') || ' kWh/Jahr' end,
            case when s ? 'waerme_kw' then 'Wärme ca. ' || (s ->> 'waerme_kw') || ' kW' end,
            'Quelle: ' || g.quell_url))));
    end if;
    update public.grossprojekte set stand = 'bewilligt', verkaufschance_id = v_lead, entschieden_von = intern.meine_person_id(),
           entschieden_am = now(), grund = null, wiedervorlage_am = null where id = g.id;
    perform intern.gp_vermerk(g.id, 'Bewilligt: Lead angelegt', jsonb_build_object('lead', v_lead));
    return v_lead;
  elsif p_entscheid = 'beobachten' then
    update public.grossprojekte set stand = 'beobachten', wiedervorlage_am = v_datum, grund = v_grund,
           entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Beobachten bis ' || to_char(v_datum, 'DD.MM.YYYY') || coalesce(': ' || v_grund, ''));
  elsif p_entscheid = 'verwerfen' then
    if v_grund is null then raise exception using errcode = 'P0001', message = 'grossprojekt.grund_fehlt'; end if;
    if g.stand = 'bewilligt' then raise exception using errcode = 'P0001', message = 'grossprojekt.schon_lead'; end if;
    update public.grossprojekte set stand = 'verworfen', grund = v_grund, wiedervorlage_am = null,
           entschieden_von = intern.meine_person_id(), entschieden_am = now() where id = g.id;
    perform intern.gp_vermerk(g.id, 'Verworfen: ' || v_grund);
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

-- Der Lead eines eigenen Fundes ist kein Anruf-Auftrag: Die Firma hat nicht angefragt, die Arbeit läuft im
-- Grossprojekt mit seinem nächsten Schritt. Darum keine Automation «Neuer Lead» (Aufgabe «Erstkontakt innert 24 h»).
create or replace function intern.signal_verkaufschance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.geloescht_am is not null or intern.automation_import(new.alt_id) then return new; end if;
  if tg_op = 'INSERT' and not (new.quelle = 'grossprojekt' and intern.gp_automatik(new.mandant)) then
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
       and not (v.quelle = 'grossprojekt' and intern.gp_automatik(v.mandant))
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

-- ---------- 6. Anfrage über die Website gehört zum Grossprojekt derselben Firma ----------

/**
 * Sucht das offene Grossprojekt zu einer Website-Anfrage: gleiche Adresse, gleiche Mail oder Telefonnummer einer
 * Person aus der Akte, oder gleicher Firmenname. Nur eindeutige Merkmale, damit nichts falsch zugeordnet wird.
 */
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

/** Glocke und Verlauf im Grossprojekt zu einer Website-Anfrage; die anfragende Person kommt zu den Kontakten. */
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
    from (select distinct y from unnest(intern.gp_empfaenger(g) || case when g.stand = 'bewilligt' then '{}'::uuid[]
                                                                         else intern.gp_personen('bewilligen') end) y
           where y is not null) d(x);
end
$$;

create or replace function intern.lead_aus_website_kern(p jsonb) returns jsonb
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
  -- Bewilligtes Grossprojekt mit Lead: Die Anfrage gehört in diesen Vorgang, es entsteht kein zweiter Lead.
  if v_gp.id is not null and v_kennung is not null then
    select v.id, v.kontakt_id into v_lead, v_kontakt from public.verkaufschancen v
     where v.id = v_gp.verkaufschance_id and v.geloescht_am is null;
    if v_lead is not null then
      if exists (select 1 from intern.mail_eingang m where m.kennung = v_kennung) then
        return jsonb_build_object('ergebnis', 'schon', 'verkaufschance_id', v_lead);
      end if;
      insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung, details)
      values ('aenderung',
              concat_ws(E'\n', 'Anfrage über ' || coalesce(nullif(p ->> 'quelle_text', ''), 'die Website')
                  || ' (' || to_char(coalesce(nullif(p ->> 'eingang_am', '')::date, current_date), 'DD.MM.YYYY')
                  || '), gehört zum Grossprojekt ' || v_gp.nummer,
                nullif(trim(p -> 'lead' ->> 'kommentar_kunde'), ''), nullif(trim(p -> 'lead' ->> 'notiz_intern'), '')),
              v_kontakt, v_lead, v_kennung,
              jsonb_build_object('quelle', p ->> 'quelle', 'automatisch', true, 'grossprojekt_id', v_gp.id,
                                 'kontakt', p -> 'kontakt', 'herkunft', p -> 'herkunft'));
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
  -- Grossprojekt noch in Prüfung: Der neue Lead (die Firma hat angefragt, also mit Uhr) hängt am Grossprojekt.
  -- Beim Bewilligen wird er übernommen statt ein zweiter angelegt.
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

-- ---------- 7. Akte: Frist beim Partner und Folgeschritt nach Dossier und Angebot ----------

create or replace function public.grossprojekt_akte_setzen(p_id uuid, p jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  g public.grossprojekte;
  v_schritt text := nullif(trim(p ->> 'naechster_schritt'), '');
  v_am date := nullif(p ->> 'naechster_schritt_am', '')::date;
  v_setzt_schritt boolean := p ? 'naechster_schritt';
  v_setzt_am boolean := p ? 'naechster_schritt_am';
  v_y jsonb := case when p ? 'youdera' then jsonb_strip_nulls(p -> 'youdera') end;
  v_dossier boolean;
  v_angebot boolean;
  v_probleme int;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'grossprojekt.kein_recht'; end if;
  select * into g from public.grossprojekte where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'grossprojekt.weg'; end if;
  if p ? 'kontakte' and jsonb_typeof(p -> 'kontakte') <> 'array' then
    raise exception using errcode = 'P0001', message = 'grossprojekt.ungueltig';
  end if;
  if (p ? 'unterlagen' and jsonb_typeof(p -> 'unterlagen') <> 'object') or (p ? 'rechnung' and jsonb_typeof(p -> 'rechnung') <> 'object')
     or (p ? 'youdera' and jsonb_typeof(p -> 'youdera') <> 'object')
     or (p ? 'besichtigung' and jsonb_typeof(p -> 'besichtigung') <> 'object')
     or (p ? 'besichtigung' and p -> 'besichtigung' ? 'punkte' and jsonb_typeof(p -> 'besichtigung' -> 'punkte') <> 'object') then
    raise exception using errcode = 'P0001', message = 'grossprojekt.ungueltig';
  end if;
  v_dossier := (v_y ->> 'dossier_am') is distinct from (g.youdera ->> 'dossier_am') and nullif(v_y ->> 'dossier_am', '') is not null;
  v_angebot := (v_y ->> 'angebot_am') is distinct from (g.youdera ->> 'angebot_am') and nullif(v_y ->> 'angebot_am', '') is not null;
  -- Dossier draussen: Bis wann wir die Antwort erwarten, und als nächster Schritt nachfragen. Angebot da: mit dem
  -- Kunden besprechen. Gibt die Person selbst einen Schritt mit, gilt ihrer.
  if intern.gp_automatik(g.mandant) and (v_dossier or v_angebot) then
    if v_angebot then
      v_y := v_y - 'antwort_bis';
      if not v_setzt_schritt then
        select v.schritt, v.am into v_schritt, v_am from intern.gp_schritt_vorgabe('angebot_da', g.sprache) v;
      end if;
    else
      if not v_setzt_schritt then
        select v.schritt, v.am into v_schritt, v_am
          from intern.gp_schritt_vorgabe('partner', g.sprache, (v_y ->> 'dossier_am')::date) v;
      end if;
      if nullif(v_y ->> 'antwort_bis', '') is null then
        v_y := v_y || jsonb_build_object('antwort_bis', coalesce(
          (select v.am from intern.gp_schritt_vorgabe('partner', g.sprache, (v_y ->> 'dossier_am')::date) v),
          intern.gp_frist(10, (v_y ->> 'dossier_am')::date)));
      end if;
    end if;
    if not v_setzt_schritt and v_schritt is not null then
      v_setzt_schritt := true;
      v_setzt_am := true;
    end if;
  end if;
  update public.grossprojekte x set
    naechster_schritt = case when v_setzt_schritt then v_schritt else x.naechster_schritt end,
    naechster_schritt_am = case when v_setzt_am then v_am else x.naechster_schritt_am end,
    schritt_gemeldet_am = case when v_setzt_schritt or v_setzt_am then null else x.schritt_gemeldet_am end,
    kontakte = case when p ? 'kontakte' then p -> 'kontakte' else x.kontakte end,
    unterlagen = case when p ? 'unterlagen' then jsonb_strip_nulls(p -> 'unterlagen') else x.unterlagen end,
    rechnung = case when p ? 'rechnung' then jsonb_strip_nulls(p -> 'rechnung') else x.rechnung end,
    youdera = case when p ? 'youdera' then v_y else x.youdera end,
    besichtigung = case when p ? 'besichtigung' then jsonb_strip_nulls(p -> 'besichtigung') else x.besichtigung end
  where id = p_id;
  if v_setzt_schritt and v_schritt is distinct from g.naechster_schritt and v_schritt is not null then
    perform intern.gp_vermerk(p_id, 'Nächster Schritt: ' || v_schritt
      || coalesce(' (bis ' || to_char(v_am, 'DD.MM.YYYY') || ')', ''),
      jsonb_build_object('art', 'schritt'));
  end if;
  if v_dossier then
    perform intern.gp_vermerk(p_id, 'Dossier an Youdera'
      || coalesce(', Antwort erwartet bis ' || to_char((v_y ->> 'antwort_bis')::date, 'DD.MM.YYYY'), ''),
      jsonb_build_object('art', 'youdera'));
  end if;
  if v_angebot then
    perform intern.gp_vermerk(p_id, 'Angebot von Youdera' || coalesce(': ' || (v_y ->> 'preis_rp') || ' Rp./kWh', ''),
      jsonb_build_object('art', 'youdera'));
  end if;
  -- Abgeschlossen heisst: Datum gesetzt. Probleme nennt der Verlauf, damit man sie ohne Öffnen sieht.
  if (p -> 'besichtigung' ->> 'am') is distinct from (g.besichtigung ->> 'am') and nullif(p -> 'besichtigung' ->> 'am', '') is not null then
    select count(*) into v_probleme from jsonb_each(coalesce(p -> 'besichtigung' -> 'punkte', '{}')) e
     where e.value ->> 'stand' = 'problem';
    perform intern.gp_vermerk(p_id, 'Besichtigung abgeschlossen'
      || case when v_probleme > 0 then ': ' || v_probleme || ' Punkt(e) mit Problem' else ': alles in Ordnung' end,
      jsonb_build_object('art', 'besichtigung', 'probleme', v_probleme));
  end if;
end
$$;

-- ---------- 8. Zeitplan: Wiedervorlage mit Grund, überfälliger Schritt, Fall ohne Schritt ----------

create or replace function public.grossprojekte_melden() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c jsonb := intern.gp_cfg();
  g public.grossprojekte;
  empfaenger uuid[];
  n_wieder int := 0;
  n_gemeldet int := 0;
  n_faellig int := 0;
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
    update public.grossprojekte set stand = 'pruefen', wiedervorlage_am = null where id = g.id;
    perform intern.gp_vermerk(g.id, 'Wiedervorlage: wieder zum Prüfen');
    -- Bisher kam das Grossprojekt still zurück (die Glocke «Grossprojekt» ging schon beim ersten Mal).
    if intern.gp_automatik(g.mandant) then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
      select x, 'info', 'Wiedervorlage: ' || coalesce(g.bauherr, g.titel), 'Rappel : ' || coalesce(g.bauherr, g.titel),
             coalesce('Grund: ' || g.grund, 'Heute wieder prüfen'), coalesce('Motif : ' || g.grund, 'À revoir aujourd’hui'),
             '/contracting?projekt=' || g.id
        from (select distinct y from unnest(empfaenger || g.verantwortlich_id) y where y is not null) d(x);
    end if;
    n_wieder := n_wieder + 1;
  end loop;

  for g in select * from public.grossprojekte where stand = 'pruefen' and gemeldet_am is null and ausschluss is null
             and punkte >= coalesce((c ->> 'melden_ab')::int, 50) and geloescht_am is null order by punkte desc loop
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    select x, 'info', 'Grossprojekt: ' || g.titel, 'Grand projet : ' || g.titel,
           g.punkte || ' Punkte' || coalesce(' · ' || g.gemeinde, ''), g.punkte || ' points' || coalesce(' · ' || g.gemeinde, ''),
           '/contracting?projekt=' || g.id
      from (select distinct y from unnest(empfaenger || g.verantwortlich_id) y where y is not null) d(x);
    update public.grossprojekte set gemeldet_am = now() where id = g.id;
    n_gemeldet := n_gemeldet + 1;
  end loop;

  -- Bewilligte in Arbeit: Ist der nächste Schritt seit gestern überfällig oder fehlt er seit einem Tag, geht einmal
  -- pro Datum die Glocke an die verantwortliche Person.
  for g in select * from public.grossprojekte x where x.stand = 'bewilligt' and x.stufe is not null
             and x.stufe not in ('vertrag', 'verloren') and x.geloescht_am is null and intern.gp_automatik(x.mandant)
             and ((x.naechster_schritt_am < current_date and x.schritt_gemeldet_am is distinct from x.naechster_schritt_am)
               or (x.naechster_schritt is null and x.schritt_gemeldet_am is null and x.stufe_seit < now() - interval '1 day')) loop
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    select x, 'warnung',
           case when g.naechster_schritt is null then 'Ohne nächsten Schritt: ' else 'Überfällig: ' end || coalesce(g.bauherr, g.titel),
           case when g.naechster_schritt is null then 'Sans prochaine étape : ' else 'En retard : ' end || coalesce(g.bauherr, g.titel),
           coalesce(g.naechster_schritt || ' · fällig ' || to_char(g.naechster_schritt_am, 'DD.MM.YYYY'), 'Bitte den nächsten Schritt mit Datum eintragen'),
           coalesce(g.naechster_schritt || ' · échu le ' || to_char(g.naechster_schritt_am, 'DD.MM.YYYY'), 'Merci de noter la prochaine étape avec une date'),
           '/contracting?projekt=' || g.id
      from (select distinct y from unnest(case when cardinality(intern.gp_empfaenger(g)) > 0 then intern.gp_empfaenger(g) else empfaenger end) y
             where y is not null) d(x);
    update public.grossprojekte set schritt_gemeldet_am = coalesce(g.naechster_schritt_am, current_date) where id = g.id;
    n_faellig := n_faellig + 1;
  end loop;
  return jsonb_build_object('wieder', n_wieder, 'gemeldet', n_gemeldet, 'faellig', n_faellig);
end
$$;

-- ---------- 9. Dossier an den Partner nur mit Einverständnis des Kunden ----------

create or replace function intern.gp_dossier_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.art = 'youdera_dossier' and new.bezug_tabelle = 'grossprojekte' and intern.gp_automatik(new.mandant)
     and not exists (select 1 from public.grossprojekte g
                      where g.id = new.bezug_id and nullif(g.unterlagen ->> 'einverstaendnis', '') is not null) then
    raise exception using errcode = 'P0001', message = 'grossprojekt.einverstaendnis_fehlt';
  end if;
  return new;
end
$$;

drop trigger if exists gp_dossier on public.ausgangskorb;
create trigger gp_dossier before insert on public.ausgangskorb
  for each row execute function intern.gp_dossier_pruefen();

select intern.mandatslogik_einrichten();
