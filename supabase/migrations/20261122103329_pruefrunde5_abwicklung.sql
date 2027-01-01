-- Prüfrunde 5, Abwicklung (1.1.2027): Befunde der unabhängigen Prüfung. Bericht in der Projektablage
-- kundenportal/pruefrunde-5/bericht-abwicklung.md.
--  B1  Keine Kundenmail mit «{{…}}» im Ausgangskorb: Freigabe gesperrt, solange ein Platzhalter übrig ist.
--  B3/S1  Freigebende ohne Einstellung und ohne die Personen Chris/Andy/Erich: Rückfall auf die Geschäftsleitung,
--      statt dass niemand freigeben kann. Namen der Freigebenden für die App, «Zur Freigabe geben» mit Glocke.
--  S4  Halora: gestellte Rechnung stornieren nur die Freigebenden (wie beim Stellen).
--  S2  Nach der IBN «in Betrieb», abgeschlossen erst ohne offene Pflichtschritte, Mängel und Raten.
--  S8  «Automatisch geplant» zeigt den Meilenstein (Daten des Signals wie beim Senden).
--  S9  Fahrplan-Schritte in Klartext statt französischer Kürzel, «Material bestellt / bereit» (kein eigenes Lager).

-- 1. Platzhalter ----------------------------------------------------------------------------------------------------

/** Steht in Betreff oder Text noch ein Platzhalter «{{…}}», der nicht aufgelöst wurde? */
create or replace function intern.hat_platzhalter(p_text text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_text ~ '\{\{\s*[A-Za-z_]+\s*\}\}', false)
$$;

create or replace function intern.ausgang_platzhalter_pruefen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'freigegeben' and (tg_op = 'INSERT' or old.status is distinct from 'freigegeben')
     and (intern.hat_platzhalter(new.betreff) or intern.hat_platzhalter(new.text)) then
    raise exception using errcode = 'P0001', message = 'ausgang.platzhalter';
  end if;
  return new;
end
$$;
drop trigger if exists zz_platzhalter on public.ausgangskorb;
create trigger zz_platzhalter before insert or update of status on public.ausgangskorb
  for each row execute function intern.ausgang_platzhalter_pruefen();
revoke execute on function intern.ausgang_platzhalter_pruefen() from public, anon, authenticated;

-- 2. Freigebende mit Rückfall ---------------------------------------------------------------------------------------

/** Personen mit dem Zusatz «gl» (Geschäftsleitung): Rückfall, wenn weder Einstellung noch die genannten Kürzel passen. */
create or replace function intern.gl_personen() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.id order by p.name), '{}') from public.personen p
   where p.aktiv and p.geloescht_am is null and 'gl' = any (intern.wirksame_rechte(p.id))
$$;

create or replace function intern.personen_aus(p_ids jsonb, p_kuerzel text[]) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null
        and p.id::text in (select jsonb_array_elements_text(case when jsonb_typeof(p_ids) = 'array' then p_ids else '[]' end))),
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null and p.kuerzel = any (p_kuerzel)),
    nullif(intern.gl_personen(), '{}'),
    '{}')
$$;

create or replace function intern.visum_gl_personen() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null
        and p.id::text in (select jsonb_array_elements_text(intern.fin_cfg() #> '{eingang,gl_person_ids}'))),
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null
        and p.kuerzel in ('chris', 'andreas', 'erich')),
    nullif(intern.gl_personen(), '{}'),
    '{}')
$$;

/** Namen aus einer Liste von Personen, sortiert, für Texte wie «wartet auf Anna Admin oder Mario Montage». */
create or replace function intern.freigebende_namen(p_ids uuid[]) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.name order by p.name), '{}') from public.personen p where p.id = any (p_ids)
$$;

/**
 * Wer im aktiven Mandat freigibt, mit Namen: Kundenrechnungen (nur Halora), hochgeladene Lieferantenrechnungen,
 * Zweitvisum der Geschäftsleitung und Mahnlauf. Die App zeigt die Namen statt fester Texte («Chris oder Andy»).
 */
create or replace function public.freigabe_namen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  m text := intern.mandant();
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  return jsonb_build_object(
    'rechnung', to_jsonb(intern.freigebende_namen(intern.rechnung_freigeber(m))),
    'eingang', to_jsonb(intern.freigebende_namen(intern.eingang_pruefer(m))),
    'visum_gl', to_jsonb(intern.freigebende_namen(intern.visum_gl_personen())),
    'mahnung', to_jsonb(intern.freigebende_namen(intern.mahnung_freigeber())));
end
$$;
revoke execute on function public.freigabe_namen() from public, anon;
grant execute on function public.freigabe_namen() to authenticated;

/**
 * Halora: Wer eine Kundenrechnung vorbereitet, aber nicht freigeben darf (z. B. Buchhaltung), gibt sie zur
 * Freigabe: Glocke an die Freigebenden, Eintrag im Verlauf. Gestellt wird erst durch sie (Prüfrunde 5, S1).
 */
create or replace function public.rechnung_freigabe_anfragen(p_id uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r public.rechnungen;
  an uuid[];
  ich uuid := intern.meine_person_id();
  wer text;
begin
  if not intern.hat_recht('finanzen') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into r from public.rechnungen where id = p_id and geloescht_am is null;
  if not found or r.status <> 'entwurf' then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  an := array(select x from unnest(intern.rechnung_freigeber(r.mandant)) x where x is distinct from ich);
  if cardinality(an) = 0 then raise exception using errcode = 'P0001', message = 'finanzen.keine_freigebenden'; end if;
  select name into wer from public.personen where id = ich;
  perform intern.glocke(an, 'info', 'Rechnung zur Freigabe', 'Facture à valider',
                        coalesce(r.titel, '') || ' · ' || coalesce(wer, ''), coalesce(r.titel, '') || ' · ' || coalesce(wer, ''),
                        '/invoices?rechnung=' || r.id);
  return cardinality(an);
end
$$;
revoke execute on function public.rechnung_freigabe_anfragen(uuid) from public, anon;
grant execute on function public.rechnung_freigabe_anfragen(uuid) to authenticated;

-- 3. Storno nur durch Freigebende (Halora) ---------------------------------------------------------------------------

create or replace function intern.rechnung_freigabe_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
begin
  if new.mandant <> 'halora' or coalesce(new.quelle, 'crm') <> 'crm' or ich is null then
    return new;
  end if;
  -- Storno einer gestellten Rechnung: gleiche Personen wie beim Stellen (Prüfrunde 5, S4).
  if new.status = 'storniert' and old.status not in ('entwurf', 'storniert') then
    if not (ich = any (intern.rechnung_freigeber('halora'))) then
      raise exception using errcode = 'P0001', message = 'finanzen.storno_freigabe';
    end if;
    return new;
  end if;
  if old.status <> 'entwurf' or new.status in ('entwurf', 'storniert') then
    return new;
  end if;
  if not (ich = any (intern.rechnung_freigeber('halora'))) then
    raise exception using errcode = 'P0001', message = 'finanzen.rechnung_freigabe';
  end if;
  new.freigegeben_von := ich;
  new.freigegeben_am := now();
  return new;
end
$$;

-- 4. Projekt abgeschlossen erst, wenn alles erledigt ist ------------------------------------------------------------

/**
 * Setzt ein Projekt auf «abgeschlossen», sobald der Bau fertig ist (IBN) und nichts mehr offen ist: keine offenen
 * Pflichtschritte im Fahrplan, keine offenen Mängel, alle Raten bezahlt. Vorher steht es «in Betrieb».
 */
create or replace function intern.projekt_abschluss_pruefen(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.projekte p set status = 'abgeschlossen'
   where p.id = p_id and p.geloescht_am is null and p.status <> 'abgeschlossen' and p.bau_status = 'fertig'
     and not exists (select 1 from public.projekt_fahrplan f
                      where f.projekt_id = p.id and f.pflicht and f.stand not in ('erledigt', 'nicht_noetig'))
     and not exists (select 1 from public.projekt_maengel m
                      where m.projekt_id = p.id and m.status = 'offen' and m.geloescht_am is null)
     and not exists (select 1 from public.zahlungsplan z
                      where z.projekt_id = p.id and z.geloescht_am is null and z.bezahlt_am is null);
end
$$;

create or replace function intern.projekt_abschluss_ausloesen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Getrennt, weil plpgsql das Feld auch im nicht gewählten Zweig auflöst (projekte hat kein projekt_id).
  if tg_table_name = 'projekte' then
    perform intern.projekt_abschluss_pruefen(new.id);
  else
    perform intern.projekt_abschluss_pruefen(new.projekt_id);
  end if;
  return null;
end
$$;
revoke execute on function intern.projekt_abschluss_ausloesen() from public, anon, authenticated;

drop trigger if exists zz_abschluss on public.projekt_schritte;
create trigger zz_abschluss after insert or update on public.projekt_schritte
  for each row execute function intern.projekt_abschluss_ausloesen();
drop trigger if exists zz_abschluss on public.projekt_maengel;
create trigger zz_abschluss after insert or update on public.projekt_maengel
  for each row execute function intern.projekt_abschluss_ausloesen();
drop trigger if exists zz_abschluss on public.zahlungsplan;
create trigger zz_abschluss after update of bezahlt_am on public.zahlungsplan
  for each row execute function intern.projekt_abschluss_ausloesen();
drop trigger if exists zz_abschluss on public.projekte;
create trigger zz_abschluss after update of bau_status, checkliste, material_status on public.projekte
  for each row when (new.status <> 'abgeschlossen') execute function intern.projekt_abschluss_ausloesen();

-- 5. Fahrplan in Klartext (gemeinsame Vorlage beider Mandate) -------------------------------------------------------

update public.ablauf_schritte set name_de = 'Installationsanzeige (IA)' where name_de = 'Installationsanzeige (IA / AI)';
update public.ablauf_schritte set name_de = 'Technisches Anschlussgesuch (TAG)'
 where name_de = 'Technisches Anschlussgesuch (TAG / DRT)';
update public.ablauf_schritte set name_de = 'Sicherheitsnachweis & Messprotokoll Installateur'
 where name_de = 'Sicherheitsnachweis & Messprotokoll (RS/PM F.)';
update public.ablauf_schritte set name_de = 'Abnahmekontrolle durch das Kontrollorgan'
 where name_de = 'Abnahmekontrolle Kontrollorgan (RS/PM R.)';
update public.ablauf_schritte set name_de = 'Pronovo: Beglaubigung / Herkunftsnachweise (HKN)'
 where name_de = 'Pronovo: Beglaubigung / HKN';
update public.ablauf_schritte set name_de = 'Material bestellt / bereit', name_fr = 'Matériel commandé / prêt'
 where name_de = 'Material bestellt / an Lager';
CREATE OR REPLACE FUNCTION public.rapport_abschliessen(p_id uuid, p jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  r public.rapporte;
  v_unterschrift jsonb;
  v_fehlt text;
  v_beantwortet int;
  v_falsch text;
  v_ablauf text;
  v_bau text;
  v_stopp timestamptz := coalesce(nullif(p ->> 'stopp', '')::timestamptz, now());
  v_text text;
  v_fertig boolean;
  v_pflicht boolean;
  v_pl uuid;
begin
  select * into r from public.rapporte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'baustelle.rapport_nicht_gefunden'; end if;
  if r.abgeschlossen_am is not null then return; end if;  -- Wiederholung nach Funkloch
  v_fertig := coalesce((p ->> 'montage_fertig')::boolean, r.montage_fertig);
  v_pflicht := r.art <> 'montage' or v_fertig
               or exists (select 1 from public.nachtraege n where n.rapport_id = p_id and n.status = 'offen' and n.geloescht_am is null);
  if nullif(trim(coalesce(p -> 'unterschrift' ->> 'name', '')), '') is not null and nullif(p -> 'unterschrift' ->> 'dokument_id', '') is not null then
    v_unterschrift := jsonb_build_object('name', trim(p -> 'unterschrift' ->> 'name'), 'dokument_id', p -> 'unterschrift' ->> 'dokument_id',
                                         'am', coalesce(p -> 'unterschrift' ->> 'am', now()::text));
  elsif nullif(trim(coalesce(p ->> 'ohne_unterschrift', '')), '') is not null then
    v_unterschrift := jsonb_build_object('ohne', trim(p ->> 'ohne_unterschrift'), 'am', now());
  elsif v_pflicht then
    raise exception using errcode = 'P0001', message = 'baustelle.unterschrift_fehlt';
  end if;
  if nullif(trim(coalesce(r.arbeiten, '')), '') is null and r.projekt_id is not null then
    r.arbeiten := intern.baustelle_schritt_text(r.projekt_id, r.schritte);
  end if;
  if nullif(trim(coalesce(r.arbeiten, '')), '') is null then
    raise exception using errcode = 'P0001', message = 'baustelle.arbeiten_fehlen';
  end if;
  if r.art in ('service', 'wartung') and coalesce(nullif(p ->> 'verrechnung', ''), r.verrechnung) is null then
    raise exception using errcode = 'P0001', message = 'baustelle.verrechnung_fehlt';
  end if;
  -- IBN-Protokoll (Prüfung 1.1.2027, zwei Runden): ohne einen einzigen Prüfpunkt galt die Anlage als in Betrieb;
  -- danach liess ein Häkchen «treffen nicht zu» auch Erdung und Isolation weg, und «−5» galt als Messwert.
  -- Nicht jeder Punkt passt zu jeder Anlage (Wärmepumpe, ohne Batterie): Pflicht ist ein Punkt nur für die
  -- Abläufe in seinem Feld «pflicht» (Einstellung ibn_pruefpunkte), die übrigen bestätigt die Person in der App.
  if r.art = 'ibn' then
    select coalesce(av.schluessel, 'pv'), p.bau_status into v_ablauf, v_bau
      from public.projekte p left join public.ablauf_vorlagen av on av.id = p.ablauf_vorlage_id
     where p.id = r.projekt_id;
    -- Inbetriebnahme erst nach der Montage: «Montage fertig» im Montage-Rapport setzt das Projekt auf «ibn».
    if r.projekt_id is not null and v_bau in ('ausstehend', 'terminiert') then
      raise exception using errcode = 'P0001', message = 'baustelle.montage_offen';
    end if;
    select string_agg(x ->> 'de', ', ') filter (where not intern.pruefpunkt_gueltig(x, r.pruefpunkte -> (x ->> 'schluessel'))
                                                 and coalesce(x -> 'pflicht', '[]') ? v_ablauf),
           string_agg(x ->> 'de', ', ') filter (where x ->> 'art' = 'wert'
                                                 and nullif(trim(coalesce(r.pruefpunkte ->> (x ->> 'schluessel'), '')), '') is not null
                                                 and not intern.pruefpunkt_gueltig(x, r.pruefpunkte -> (x ->> 'schluessel'))),
           count(*) filter (where intern.pruefpunkt_gueltig(x, r.pruefpunkte -> (x ->> 'schluessel')))
      into v_fehlt, v_falsch, v_beantwortet
      from jsonb_array_elements(coalesce((select e.wert from public.einstellungen e where e.schluessel = 'ibn_pruefpunkte'), '[]')) x;
    if v_falsch is not null then
      raise exception using errcode = 'P0001', message = 'baustelle.messwert_ungueltig', detail = v_falsch;
    end if;
    if v_fehlt is not null or v_beantwortet = 0 then
      raise exception using errcode = 'P0001', message = 'baustelle.pruefpunkte_fehlen', detail = coalesce(v_fehlt, '');
    end if;
  end if;

  update public.zeiten set stopp = greatest(v_stopp, start + interval '1 minute')
   where rapport_id = p_id and stopp is null and geloescht_am is null;
  update public.rapporte set unterschrift_kunde = v_unterschrift, abgeschlossen_am = now(), arbeiten = r.arbeiten,
         montage_fertig = v_fertig,
         verrechnung = coalesce(nullif(p ->> 'verrechnung', ''), verrechnung),
         vorbehalte = case when p ? 'vorbehalte' then coalesce(p -> 'vorbehalte', '[]') else vorbehalte end,
         fotos_werbung = coalesce((p ->> 'fotos_werbung')::boolean, fotos_werbung)
   where id = p_id
  returning * into r;

  if v_unterschrift ? 'dokument_id' then
    update public.nachtraege set status = 'vom_kunden_bestaetigt', bestaetigt_am = now(), unterschrift_kunde = v_unterschrift
     where rapport_id = p_id and status = 'offen' and geloescht_am is null;
  end if;

  v_text := r.nummer || ': ' || left(coalesce(r.arbeiten, ''), 300);
  if r.art = 'montage' and r.montage_fertig and r.projekt_id is not null then
    update public.projekte set bau_vorher = intern.bau_merken(id), bau_status = 'ibn'
     where id = r.projekt_id and coalesce(bau_status, 'ausstehend') in ('ausstehend', 'terminiert');
  elsif r.art = 'ibn' and r.projekt_id is not null then
    -- Prüfrunde 5 (S2): Die IBN setzt «in Betrieb» (Bau fertig), abgeschlossen ist das Projekt erst ohne offene
    -- Pflichtschritte, Mängel und Raten (intern.projekt_abschluss_pruefen).
    update public.projekte set bau_vorher = intern.bau_merken(id),
           status = case when status = 'auftrag' then 'im_bau' else status end, bau_status = 'fertig'
     where id = r.projekt_id and coalesce(bau_status, '') <> 'fertig';
    perform intern.projekt_abschluss_pruefen(r.projekt_id);
    perform intern.anlage_zum_projekt(r.projekt_id, r.datum);
    perform intern.referenz_post_entwurf(r.projekt_id);  -- Marketing (20261111001300): Referenz-Post als Entwurf
  elsif r.art = 'service' and r.service_fall_id is not null then
    update public.service_faelle
       set verlauf = verlauf || jsonb_build_array(jsonb_build_object('am', now(), 'person_id', intern.meine_person_id(),
                                                                    'text', v_text, 'rapport_id', r.id)),
           status = case when coalesce((p ->> 'fall_erledigt')::boolean, false) then 'erledigt' else status end
     where id = r.service_fall_id;
  elsif r.art = 'wartung' and r.wartungsvertrag_id is not null then
    perform public.wartung_erledigt(r.wartungsvertrag_id, r.datum, v_text);
  end if;
  if r.projekt_id is not null and (r.art = 'ibn' or jsonb_array_length(r.seriennummern) > 0) then
    perform intern.seriennummern_in_anlage(r.projekt_id);
  end if;
  if jsonb_array_length(r.vorbehalte) > 0 and r.projekt_id is not null then
    select verantwortlich_id into v_pl from public.projekte where id = r.projekt_id;
    perform intern.aufgabe_einmal(v_pl, 'Abnahme mit Vorbehalt ' || r.nummer, current_date + 7, 'rapporte', r.id,
      (select string_agg('• ' || (v ->> 'text'), E'\n') from jsonb_array_elements(r.vorbehalte) v));
  end if;
end
$function$;

CREATE OR REPLACE FUNCTION public.automation_geplant(p_tabelle text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(lauf_id uuid, automation_id uuid, name_de text, name_fr text, titel text, tabelle text, bezug_id uuid, stand text, weiter_am timestamp with time zone, schritt integer, schritte integer, art text, text_de text, text_fr text, nach_aussen boolean, modus text, grund text, darf boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if p_id is null and not (intern.hat_recht('admin') or intern.hat_recht('gl')) then
    raise exception using errcode = '42501', message = 'recht.fehlt';
  end if;
  return query
  select l.id, a.id, a.name_de, a.name_fr, l.titel, l.tabelle, l.bezug_id, l.stand, l.weiter_am,
         intern.automation_naechster(l, a), jsonb_array_length(a.aktionen),
         a.aktionen -> (intern.automation_naechster(l, a) - 1) ->> 'art',
         intern.automation_schritt_text(a.aktionen -> (intern.automation_naechster(l, a) - 1), ctx.k, 'de'),
         intern.automation_schritt_text(a.aktionen -> (intern.automation_naechster(l, a) - 1), ctx.k, 'fr'),
         a.aktionen -> (intern.automation_naechster(l, a) - 1) ->> 'art' in ('mail', 'sms', 'zahlungserinnerung'),
         a.modus, l.gestoppt_grund, intern.automation_darf_lauf(l)
    from public.automation_laeufe l
    join public.automationen a on a.id = l.automation_id
    left join intern.automation_signale s on s.id = l.signal_id
    -- Mit den Daten des Signals wie beim Senden: sonst fehlte hier der Meilenstein (Prüfrunde 5, S8).
    cross join lateral (select intern.automation_kontext(l.tabelle, l.bezug_id, s.daten) as k) ctx
   where l.stand in ('wartet', 'gestoppt', 'laeuft', 'server')
     and (p_id is null or l.bezug_id = p_id or (p_tabelle = 'kontakte' and l.kontakt_id = p_id))
   order by l.weiter_am
   limit 300;
end
$function$;

select intern.mandatslogik_einrichten();
