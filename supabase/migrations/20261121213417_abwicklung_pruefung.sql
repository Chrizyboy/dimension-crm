-- Abwicklung nach der unabhängigen Prüfung vom 1.1.2027 (Bericht «Abwicklung» und «Kette»): nur Fehler und
-- fehlende Sperren, keine neuen Abläufe.
--  1. Bautermin in der Vergangenheit schliesst ein Projekt nur noch mit ausdrücklicher Bestätigung ab.
--  2. IBN-Protokoll lässt sich nicht ohne einen einzigen Prüfpunkt abschliessen.
--  3. Zahlungen von Hand: nur positive Beträge, kein Datum in der Zukunft; «Entfernen» geht über den Papierkorb
--     (mit Rückgängig), Entfernen und Wiederherstellen stehen im Verlauf der Rechnung.
--  4. Stellen: keine negative Rechnung, nichts aus einem stornierten Werkvertrag; Storno steht im Verlauf;
--     die Aufgabe «Anzahlungsrechnung prüfen und stellen» erledigt sich beim Stellen.
--  5. Rechnungsentwurf aus dem Zahlungsplan: Art nach der Reihenfolge der Tranchen (Schluss = letzte).
--  6. «Versendet» zählt auch, wenn die Rechnung als Anhang einer gesendeten Mail hinausging.
--  7. Beträge in Texten mit Apostroph (CHF 33'858.65 statt 33,858.65); Glocke «Bezahlt» nennt den Betrag.
--  8. Service-Einsatz: nicht vor dem Eingang des Falls, Namen statt technischer Schlüssel im Verlauf.
--  9. Anzahlungsrechnung zum Werkvertrag wird nur mit IBAN (und MWST-Nummer) der Firma gestellt.
-- 10. Apostroph statt Komma auch in Einkauf, Ausschreibungen, Wartung, Fuhrpark und Spesen.
-- 11. IBN: Pflichtpunkte je Ablauf, gültige Messwerte, erst nach der Montage.
-- 12. Stellen vor dem Meilenstein nur nach ausdrücklicher Bestätigung (App), Meilenstein lesbar.
-- 13. Bautermin und Einsätze kennen die Feiertage des Standorts.
-- 14. Nächste Mahnstufe erst nach Ablauf der Frist.
-- 15. Fahrplan-Schritte ohne Datum in der Zukunft oder lange vor dem Projekt.
-- 16. Wartungsvertrag beginnt höchstens ein Jahr zurück; Zahlung nicht über ein Jahr vor der Rechnung.

-- 1. Bautermin ---------------------------------------------------------------------------------------------
create or replace function public.projekt_bau_planen(p_id uuid, p jsonb default '{}')
returns text
language plpgsql security invoker set search_path = '' as $$
declare
  v_von date := nullif(p ->> 'von', '')::date;
  v_bis date := coalesce(nullif(p ->> 'bis', '')::date, nullif(p ->> 'von', '')::date);
  v_std uuid := nullif(p ->> 'standort_id', '')::uuid;
  v_vorher jsonb;
  v_modus text;
  pr public.projekte;
begin
  select * into pr from public.projekte where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'projekt.nicht_gefunden'; end if;
  if v_bis < v_von then raise exception using errcode = 'P0001', message = 'einsatz.bis_vor_von'; end if;
  -- Ein Termin in der Vergangenheit erfasst die Anlage als gebaut (Altprojekt, V126): Schritte bis zur Montage
  -- erledigt, Anlage mit IBN-Datum, Projekt abgeschlossen. Das geschieht nur noch mit ausdrücklicher Bestätigung
  -- («gebaut»), nicht mehr mit einem vertippten Datum (Prüfung 1.1.2027).
  if v_bis < (now() at time zone 'Europe/Zurich')::date and not coalesce((p ->> 'gebaut')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'projekt.termin_vergangen';
  end if;
  v_vorher := intern.bau_merken(p_id);
  v_modus := case when v_von is null then 'ohne_termin' when v_bis < (now() at time zone 'Europe/Zurich')::date then 'gebaut' else 'geplant' end;

  if v_von is not null then
    insert into public.einsaetze (projekt_id, art, von, bis) values (p_id, 'intern', v_von, v_bis);
  end if;

  update public.projekte set
    status = case v_modus when 'gebaut' then 'abgeschlossen' else 'im_bau' end,
    bau_status = case v_modus when 'gebaut' then 'fertig' when 'geplant' then 'terminiert'
                              else coalesce(pr.bau_status, 'ausstehend') end,
    standort_id = coalesce(v_std, pr.standort_id),
    baubeginn = coalesce(v_von, pr.baubeginn),
    werktage = case when v_von is not null then intern.werktage(v_von, v_bis) else pr.werktage end,
    material_status = case when v_modus = 'gebaut' then 'lager' else pr.material_status end,
    unterzeichnet_am = coalesce(pr.unterzeichnet_am, case when v_modus = 'gebaut' then v_von else current_date end),
    bau_vorher = v_vorher
  where id = p_id;

  if v_modus = 'gebaut' then
    -- Alle offenen Schritte, die man von Hand setzen kann, gelten mit dem Baudatum als erledigt.
    insert into public.projekt_schritte as ps (projekt_id, ablauf_schritt_id, schluessel, stand, erledigt_am)
    select p_id, f.ablauf_schritt_id, f.schluessel, 'erledigt', v_bis
      from public.projekt_fahrplan f
     where f.projekt_id = p_id and not f.automatisch and f.stand not in ('erledigt', 'nicht_noetig')
    on conflict (projekt_id, schluessel) do update set stand = 'erledigt', erledigt_am = v_bis, geloescht_am = null;
    perform intern.anlage_zum_projekt(p_id, v_bis);
  end if;
  return v_modus;
end
$$;

-- «Letzten Bau-Schritt rückgängig» stellt den gemerkten Stand (bau_vorher) nur wieder her, solange seither nichts
-- am Projekt weiterging. Sonst würde es spätere Arbeit überschreiben (Prüfung 1.1.2027: Termin verschoben, Bewilligungen
-- erledigt, danach setzte «rückgängig» alles auf «Auftrag / ohne Bautermin» zurück). Der Schritt steht im Verlauf.
create or replace function public.projekt_bau_rueckgaengig(p_id uuid)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v jsonb;
  s jsonb;
  v_am timestamptz;
  pr public.projekte;
begin
  select * into pr from public.projekte where id = p_id and geloescht_am is null for update;
  v := pr.bau_vorher;
  if v is null then raise exception using errcode = 'P0001', message = 'projekt.nichts_rueckgaengig'; end if;
  -- Der Bau-Schritt ändert Projekt, Schritte und Einsätze in einer Transaktion (Zeitstempel = «am»); was einen
  -- späteren Zeitstempel trägt, kam danach. Dann lieber von Hand korrigieren als Späteres stillschweigend verlieren.
  v_am := (v ->> 'am')::timestamptz;
  if v_am is null
     or exists (select 1 from public.projekt_schritte x where x.projekt_id = p_id and x.geaendert_am > v_am)
     or exists (select 1 from public.einsaetze x where x.projekt_id = p_id and x.geaendert_am > v_am)
     or exists (select 1 from public.anlagen x where x.projekt_id = p_id and x.geaendert_am > v_am) then
    raise exception using errcode = 'P0001', message = 'projekt.rueckgaengig_spaeter';
  end if;

  update public.projekte set status = v ->> 'status', bau_status = v ->> 'bau_status',
         baubeginn = (v ->> 'baubeginn')::date, werktage = (v ->> 'werktage')::numeric,
         standort_id = (v ->> 'standort_id')::uuid, material_status = v ->> 'material_status',
         unterzeichnet_am = (v ->> 'unterzeichnet_am')::date, bau_vorher = null
   where id = p_id;

  -- Schritte: frühere Werte zurück, neu entstandene in den Papierkorb.
  for s in select * from jsonb_array_elements(v -> 'schritte') loop
    update public.projekt_schritte set stand = s ->> 'stand', eingereicht_am = (s ->> 'eingereicht_am')::date,
           erledigt_am = (s ->> 'erledigt_am')::date, geloescht_am = (s ->> 'geloescht_am')::timestamptz
     where id = (s ->> 'id')::uuid;
  end loop;
  update public.projekt_schritte set geloescht_am = now()
   where projekt_id = p_id and geloescht_am is null
     and id not in (select (x ->> 'id')::uuid from jsonb_array_elements(v -> 'schritte') x);
  update public.einsaetze set geloescht_am = now()
   where projekt_id = p_id and geloescht_am is null
     and id not in (select x::text::uuid from jsonb_array_elements_text(v -> 'einsaetze') x);
  update public.anlagen set geloescht_am = now()
   where projekt_id = p_id and geloescht_am is null
     and id not in (select x::text::uuid from jsonb_array_elements_text(v -> 'anlagen') x);

  perform intern.vermerke(pr.kontakt_id, null, pr.id,
    'Bau-Schritt vom ' || to_char(v_am at time zone 'Europe/Zurich', 'DD.MM.YYYY HH24:MI') || ' rückgängig gemacht',
    jsonb_build_object('projekt_id', pr.id));
end
$$;

-- 2. IBN-Protokoll ----------------------------------------------------------------------------------------
/**
 * Ist ein Prüfpunkt des IBN-Protokolls gültig beantwortet? Ja/Nein: eingeschaltet (aus = nicht geprüft). Messwert: mindestens eine
 * Zahl und keine Zahl kleiner oder gleich null («420 / 418» ja, «abc», «−5», «0» nein).
 */
create or replace function intern.pruefpunkt_gueltig(p_punkt jsonb, p_wert jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when p_wert is null or p_wert = 'null'::jsonb then false
    when p_punkt ->> 'art' = 'wert' then
      jsonb_typeof(p_wert) in ('string', 'number')
      and (p_wert #>> '{}') ~ '[0-9]'
      and (p_wert #>> '{}') !~ '[-−–]\s*[0-9]'
      and not exists (select 1 from regexp_matches(p_wert #>> '{}', '[0-9]+(?:[.,][0-9]+)?', 'g') z
                       where replace(z[1], ',', '.')::numeric <= 0)
    when jsonb_typeof(p_wert) = 'boolean' then p_wert = 'true'::jsonb
    else nullif(trim(p_wert #>> '{}'), '') is not null
  end
$$;

-- Pflicht je Ablauf: Sicherheit und Messungen bei PV, Erdung und Wechselrichter auch beim Speicher, Instruktion
-- überall. Batterie und Monitoring bleiben freiwillig. Nur setzen, wo die Administration noch nichts festgelegt hat.
update public.einstellungen e
   set wert = (select jsonb_agg(case when x ? 'pflicht' then x
                                     else x || jsonb_build_object('pflicht', case x ->> 'schluessel'
                                       when 'sichtpruefung' then '["pv"]'::jsonb
                                       when 'leerlaufspannung' then '["pv"]'::jsonb
                                       when 'kurzschlussstrom' then '["pv"]'::jsonb
                                       when 'isolation' then '["pv"]'::jsonb
                                       when 'erdung' then '["pv", "speicher"]'::jsonb
                                       when 'wechselrichter' then '["pv", "speicher"]'::jsonb
                                       when 'instruktion' then '["pv", "speicher", "wallbox", "waermepumpe"]'::jsonb
                                       else '[]'::jsonb end) end order by o)
                 from jsonb_array_elements(e.wert) with ordinality t(x, o))
 where e.schluessel = 'ibn_pruefpunkte' and jsonb_typeof(e.wert) = 'array' and jsonb_array_length(e.wert) > 0;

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
    update public.projekte set bau_vorher = intern.bau_merken(id), status = 'abgeschlossen', bau_status = 'fertig'
     where id = r.projekt_id and coalesce(bau_status, '') <> 'fertig';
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
$function$

;

-- 3. Zahlungen von Hand ------------------------------------------------------------------------------------
/** Prüft eine Zahlung von Hand: Betrag positiv, Datum nicht in der Zukunft und nicht über ein Jahr vor der Rechnung. */
create or replace function intern.zahlung_pruefen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.quelle = 'hand' and new.geloescht_am is null
     and (tg_op = 'INSERT' or new.betrag_rappen is distinct from old.betrag_rappen or new.datum is distinct from old.datum) then
    if new.betrag_rappen <= 0 then raise exception using errcode = 'P0001', message = 'finanzen.zahlung_negativ'; end if;
    if new.datum > (now() at time zone 'Europe/Zurich')::date then
      raise exception using errcode = 'P0001', message = 'finanzen.zahlung_zukunft';
    end if;
    -- Nicht Jahre vor der Rechnung (Prüfung 1.1.2027: «Eingang 01.01.2020» auf einer Rechnung von 2027).
    if new.datum < (select r.datum - 366 from public.rechnungen r where r.id = new.rechnung_id) then
      raise exception using errcode = 'P0001', message = 'finanzen.zahlung_zu_alt';
    end if;
  end if;
  return new;
end
$$;
drop trigger if exists zz_pruefen on public.rechnung_zahlungen;
create trigger zz_pruefen before insert or update on public.rechnung_zahlungen
  for each row execute function intern.zahlung_pruefen();

/** Entfernte oder wiederhergestellte Zahlung als Eintrag im Verlauf der Rechnung (wer, wann, was). */
create or replace function intern.zahlung_vermerken() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.geloescht_am is null and new.geloescht_am is not null then
    insert into public.rechnung_ereignisse (rechnung_id, art, text)
    values (new.rechnung_id, 'system',
            'Zahlung ' || intern.chf_text((new.betrag_rappen)::bigint) || ' vom ' || to_char(new.datum, 'DD.MM.YYYY') || ' entfernt');
  elsif old.geloescht_am is not null and new.geloescht_am is null then
    insert into public.rechnung_ereignisse (rechnung_id, art, text)
    values (new.rechnung_id, 'system',
            'Zahlung ' || intern.chf_text((new.betrag_rappen)::bigint) || ' vom ' || to_char(new.datum, 'DD.MM.YYYY') || ' wiederhergestellt');
  end if;
  return null;
end
$$;
drop trigger if exists zz_vermerken on public.rechnung_zahlungen;
create trigger zz_vermerken after update of geloescht_am on public.rechnung_zahlungen
  for each row execute function intern.zahlung_vermerken();

-- «Zahlung entfernen» über den Papierkorb: bisher sperrte er alle Zahlungen als gebucht.
create or replace function intern.papierkorb_sperre(p_tabelle text, p_id uuid, p_zurueck boolean default false)
returns text
language plpgsql
stable
security definer
set search_path = public, intern
as $$
declare
  v_text text;
  v_zeit timestamptz;
begin
  if p_zurueck then
    -- Zusammengeführte Doppelte bleiben weg, sonst gäbe es den Kunden wieder zweimal.
    if p_tabelle = 'kontakte'
       and exists (select 1 from public.kontakte where id = p_id and zusammengefuehrt_in is not null) then
      return 'papierkorb.zusammengefuehrt';
    end if;
    -- Eine Zahlung kommt nicht auf eine inzwischen stornierte Rechnung zurück.
    if p_tabelle = 'rechnung_zahlungen'
       and exists (select 1 from public.rechnung_zahlungen z join public.rechnungen r on r.id = z.rechnung_id
                    where z.id = p_id and r.status = 'storniert') then
      return 'papierkorb.zahlung_storniert';
    end if;
    return null;
  end if;

  case p_tabelle
    when 'rechnungen' then
      select status into v_text from public.rechnungen where id = p_id;
      if v_text is not null and v_text <> 'entwurf' then return 'papierkorb.rechnung_stornieren'; end if;
    when 'bestellungen' then
      select status into v_text from public.bestellungen where id = p_id;
      if v_text is not null and v_text not in ('entwurf', 'storniert') then return 'papierkorb.bestellung_stornieren'; end if;
    when 'spesen', 'spesen_auszahlungen' then
      return 'papierkorb.spesen_stornieren';
    when 'rechnung_zahlungen' then
      -- Eine von Hand erfasste Zahlung ist ein Eintrag der Person, keine Buchung: sie darf in den Papierkorb
      -- (mit Rückgängig und Vermerk im Verlauf). Zahlungen aus AbaNinja und auf stornierten Rechnungen bleiben.
      if not exists (select 1 from public.rechnung_zahlungen z join public.rechnungen r on r.id = z.rechnung_id
                      where z.id = p_id and z.quelle = 'hand' and r.status <> 'storniert') then
        return 'papierkorb.gebucht';
      end if;
    when 'kreditor_zahlungen', 'firmenkarte_buchungen', 'lagerbewegungen', 'lagerbestand', 'zeiten_wochen' then
      return 'papierkorb.gebucht';
    when 'zeiten' then
      select exportiert_am into v_zeit from public.zeiten where id = p_id;
      if v_zeit is not null then return 'papierkorb.zeit_exportiert'; end if;
    when 'personen' then
      return 'papierkorb.person_deaktivieren';
    when 'ausgangskorb' then
      select status into v_text from public.ausgangskorb where id = p_id;
      if v_text = 'wird_gesendet' then return 'papierkorb.wird_gesendet'; end if;
    when 'werkvertraege' then
      select unterschrieben_am into v_zeit from public.werkvertraege where id = p_id;
      if v_zeit is not null and not intern.hat_recht('admin') then return 'papierkorb.nur_admin'; end if;
    when 'rapporte' then
      select abgeschlossen_am into v_zeit from public.rapporte where id = p_id;
      if v_zeit is not null and not intern.hat_recht('admin') then return 'papierkorb.nur_admin'; end if;
    else
      null;
  end case;
  return null;
end;
$$;
revoke all on function intern.papierkorb_sperre(text, uuid, boolean) from public;
grant execute on function intern.papierkorb_sperre(text, uuid, boolean) to authenticated;

-- 4. Stellen und Storno ------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rechnung_stellen(p_id uuid, p_datum date DEFAULT NULL::date)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  r public.rechnungen;
  v_datum date := coalesce(p_datum, (now() at time zone 'Europe/Zurich')::date);
  v_nr text;
begin
  if not intern.hat_recht('finanzen') then raise exception using errcode = 'P0001', message = 'finanzen.kein_recht'; end if;
  select * into r from public.rechnungen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if r.status <> 'entwurf' then raise exception using errcode = 'P0001', message = 'finanzen.rechnung_gestellt'; end if;
  if jsonb_array_length(r.positionen) = 0 or r.total_rappen = 0 then
    raise exception using errcode = 'P0001', message = 'finanzen.rechnung_leer';
  end if;
  -- Eine Rechnung über einen negativen Betrag ist eine Gutschrift und gehört nicht als Rechnung hinaus.
  if r.total_rappen < 0 then raise exception using errcode = 'P0001', message = 'finanzen.rechnung_negativ'; end if;
  -- Ist der Werkvertrag des Projekts storniert (und kein anderer gültig), wird daraus nichts mehr verrechnet.
  if r.projekt_id is not null and r.zahlungsplan_id is not null
     and exists (select 1 from public.werkvertraege w where w.projekt_id = r.projekt_id and w.geloescht_am is null
                                                    and w.status = 'storniert')
     and not exists (select 1 from public.werkvertraege w where w.projekt_id = r.projekt_id and w.geloescht_am is null
                                                        and w.status <> 'storniert') then
    raise exception using errcode = 'P0001', message = 'finanzen.vertrag_storniert';
  end if;
  v_nr := intern.naechste_rechnungsnummer(extract(year from v_datum)::int);
  update public.rechnungen set
    nummer = v_nr, status = 'gestellt', datum = v_datum,
    faellig_am = coalesce(faellig_am, v_datum + coalesce((select zahlungsfrist_tage from public.firmen where id = r.firma_id), 30))
  where id = p_id;
  if r.zahlungsplan_id is not null then
    -- Die Rechnung bestimmt die Zahlungsfrist: Vertrag, Projekt und Mein Tag zeigten sonst die geplante Fälligkeit
    -- der Rate (z. B. 08.01.), Rechnung, Mail und Portal die Frist der Rechnung (31.01.) (Prüfung 1.1.2027).
    update public.zahlungsplan z set rechnung_nr = v_nr, rechnung_am = v_datum,
           faellig_am = coalesce((select x.faellig_am from public.rechnungen x where x.id = p_id), z.faellig_am)
     where z.id = r.zahlungsplan_id;
  end if;
  update public.nachtraege set status = 'verrechnet'
   where id in (select (x ->> 'bezug_id')::uuid from jsonb_array_elements(r.positionen) x where x ->> 'bezug' = 'nachtrag');
  return v_nr;
end
$function$

;

/**
 * Nach dem Stellen: offene Aufgabe «Anzahlungsrechnung prüfen und stellen» des Projekts erledigen. Nach dem Storno:
 * Eintrag im Verlauf (wer, wann, Grund), damit der Storno nachvollziehbar bleibt.
 */
create or replace function intern.rechnung_stand_vermerken() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status then return null; end if;
  if old.status = 'entwurf' and new.status = 'gestellt' and new.art = 'anzahlung' and new.projekt_id is not null then
    update public.aufgaben set erledigt_am = now(), erledigt_von = intern.meine_person_id(),
           erledigt_notiz = coalesce(erledigt_notiz, 'Rechnung ' || new.nummer || ' gestellt')
     where bezug_tabelle = 'projekte' and bezug_id = new.projekt_id and erledigt_am is null and geloescht_am is null
       and (titel like 'Anzahlungsrechnung prüfen und stellen%' or titel like 'Vérifier et émettre la facture d’acompte%');
  elsif new.status = 'storniert' then
    insert into public.rechnung_ereignisse (rechnung_id, art, text)
    values (new.id, 'system', 'Storniert' || coalesce(': ' || new.storniert_grund, ''));
  end if;
  return null;
end
$$;
drop trigger if exists zz_stand_vermerken on public.rechnungen;
create trigger zz_stand_vermerken after update of status on public.rechnungen
  for each row execute function intern.rechnung_stand_vermerken();

-- 5. Art des Entwurfs nach der Reihenfolge im Zahlungsplan -------------------------------------------------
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
    select case when x.n > 1 and x.nr = x.n then 'schluss' when x.nr = 1 then 'anzahlung' else 'teilzahlung' end
      into v_art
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
               when 'teilzahlung' then case v_sprache when 'fr' then 'Facture partielle' else 'Teilrechnung' end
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

-- 6. Versendet auch als Anhang einer gesendeten Mail (z. B. mit dem Werkvertrag) -----------------------------
/** Wurde eine gestellte Rechnung versendet (AbaNinja, eigene Mail oder als Anhang einer gesendeten Mail)? */
create or replace function intern.rechnung_versendet(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rechnungen r where r.id = p_id and r.abaninja_uuid is not null)
      or exists (select 1 from public.ausgangskorb a where a.bezug_tabelle = 'rechnungen' and a.bezug_id = p_id
                   and a.art = 'rechnung' and a.status = 'gesendet' and a.geloescht_am is null)
      -- Jede abgelegte Fassung der Rechnung zählt, nicht nur die letzte: «Per Mail» legt beim Öffnen ein neues PDF ab.
      or exists (select 1 from public.dokumente d
                   join public.ausgangskorb a on a.status = 'gesendet' and a.geloescht_am is null
                    and a.anhaenge @> jsonb_build_array(jsonb_build_object('dokument_id', d.id))
                  where d.bezug_tabelle = 'rechnungen' and d.bezug_id = p_id)
$$;

-- 7. Beträge mit Apostroph, Glocke «Bezahlt» mit Betrag -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.auftrag_erstellen(p_offerte uuid, p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  std uuid;
  spr text;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  wert bigint := nullif(p ->> 'vertragswert_rappen', '')::bigint;
  unterz date := coalesce(nullif(p ->> 'unterzeichnet_am', '')::date, current_date);
  -- Ohne «angaben» bleiben die gespeicherten Texte (z. B. Aufruf aus einer Online-Annahme).
  ang jsonb := case when p ? 'angaben' then intern.werkvertrag_angaben(p -> 'angaben') end;
  pr public.projekte;
  wv public.werkvertraege;
  firma uuid;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if o.status in ('verloren', 'archiviert') then raise exception using message = 'auftrag.offerte_verloren'; end if;
  if wert is null or wert <= 0 then raise exception using message = 'auftrag.wert_fehlt'; end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  -- Prüft die Bedingung, bevor etwas gespeichert wird (z. B. Anzahlung fehlt).
  perform 1 from public.zahlungsplan_vorschlag(wert, zahlung, 'de', unterz);
  std := coalesce(nullif(p ->> 'standort_id', '')::uuid, o.standort_id);
  spr := coalesce(nullif(p ->> 'sprache', ''), (select sprache from public.standorte where id = std), o.sprache);
  select firma_id into firma from public.standorte where id = std;
  -- Der Standort gehört zu Dimension Solaire; im Mandat Halora ist die Firma des Mandats Vertragspartnerin.
  firma := intern.firma_im_mandat(firma, o.mandant);

  update public.offerten set status = 'angenommen', entscheid = 'angenommen',
         entscheid_am = coalesce(entscheid_am, unterz), entscheid_von = intern.mein_vorname()
   where id = o.id;

  select * into pr from public.projekte where offerte_id = o.id and geloescht_am is null order by erstellt_am desc limit 1;
  if pr.id is null then
    insert into public.projekte (nummer, kontakt_id, objekt_id, offerte_id, verkaufschance_id, titel, status, standort_id,
                                 verantwortlich_id, unterzeichnet_am, vertragswert_rappen, vertrag_sprache, zahlungskonditionen,
                                 ablauf_vorlage_id)
    values (case when exists (select 1 from public.projekte where nummer = o.nummer) then o.nummer || '-A' else o.nummer end,
            o.kontakt_id, o.objekt_id, o.id, o.verkaufschance_id, o.titel, 'auftrag', std,
            o.verantwortlich_id, unterz, wert, spr, kond, intern.ablauf_fuer_offerte(o))
    returning * into pr;
  else
    update public.projekte set standort_id = std, unterzeichnet_am = unterz, vertragswert_rappen = wert,
           vertrag_sprache = spr, zahlungskonditionen = kond,
           ablauf_vorlage_id = coalesce(ablauf_vorlage_id, intern.ablauf_fuer_offerte(o))
     where id = pr.id returning * into pr;
  end if;

  if not exists (select 1 from public.zahlungsplan z where z.projekt_id = pr.id and z.geloescht_am is null
                  and (z.rechnung_nr is not null or z.bezahlt_am is not null or z.abaninja_id is not null
                       or exists (select 1 from public.rechnungen r where r.zahlungsplan_id = z.id
                                     and r.geloescht_am is null and r.status <> 'storniert'))) then
    -- Papierkorb statt Löschen: der alte Plan bleibt nachvollziehbar.
    update public.zahlungsplan set geloescht_am = now() where projekt_id = pr.id and geloescht_am is null;
    insert into public.zahlungsplan (projekt_id, bezeichnung, betrag_rappen, faellig_am)
    select pr.id, z.bezeichnung, z.betrag_rappen, z.faellig_am
      from public.zahlungsplan_vorschlag(wert, zahlung, spr, unterz, pr.baubeginn) z order by z.nr;
  end if;

  if coalesce((p ->> 'werkvertrag')::boolean, true) then
    select * into wv from public.werkvertraege
     where offerte_id = o.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
    if wv.id is null then
      insert into public.werkvertraege (nummer, offerte_id, projekt_id, kontakt_id, firma_id, sprache, betrag_rappen,
                                        status, erstellt_datum, notiz, angaben)
      values (case when exists (select 1 from public.werkvertraege where nummer = o.nummer)
                   then o.nummer || '-' || (select count(*) + 1 from public.werkvertraege where nummer like o.nummer || '%')
                   else o.nummer end,
              -- Die Zahlungsbedingung steht in angaben.zahlung; die Notiz bleibt für Menschen (war «40_30_30»).
              o.id, pr.id, o.kontakt_id, firma, spr, wert, 'erstellt', current_date, null,
              coalesce(ang, '{}') || jsonb_build_object('zahlung', zahlung));
    elsif wv.status in ('entwurf', 'erstellt', 'versendet') then
      ang := coalesce(ang, intern.werkvertrag_angaben(wv.angaben)) || jsonb_build_object('zahlung', zahlung);
      update public.werkvertraege
         set projekt_id = pr.id, firma_id = firma, sprache = spr, betrag_rappen = wert,
             notiz = case when notiz in (select a.schluessel from public.auswahlwerte a where a.liste = 'zahlungskondition')
                          then null else notiz end,
             angaben = ang,
             version = case when wv.status = 'versendet' or betrag_rappen is distinct from wert
                              or sprache is distinct from spr or angaben is distinct from ang
                            then version + 1 else version end,
             status = 'erstellt', versendet_am = null, erstellt_datum = current_date
       where id = wv.id;
    end if;
  end if;

  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, pr.id,
    format('Auftrag erstellt: %s · %s inkl. MWST', o.nummer, intern.chf_text(wert::bigint)),
    jsonb_build_object('offerte_id', o.id, 'projekt_id', pr.id, 'kondition', kond, 'meilenstein', true));
  return pr.id;
end
$function$

;

CREATE OR REPLACE FUNCTION public.rechnung_ausbuchen(p_id uuid, p_betrag bigint, p_art text, p_grund text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  r public.rechnungen;
  v_offen bigint;
begin
  if not intern.hat_recht('finanzen') then raise exception using errcode = 'P0001', message = 'finanzen.kein_recht'; end if;
  select * into r from public.rechnungen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if r.status not in ('gestellt', 'teilbezahlt') then raise exception using errcode = 'P0001', message = 'finanzen.nicht_gestellt'; end if;
  if p_art not in ('rundung', 'skonto', 'kulanz', 'verlust') then
    raise exception using errcode = 'P0001', message = 'finanzen.art_ungueltig';
  end if;
  if nullif(trim(p_grund), '') is null then raise exception using errcode = 'P0001', message = 'finanzen.grund_fehlt'; end if;
  v_offen := r.total_rappen - r.bezahlt_rappen - r.ausgebucht_rappen;
  if p_betrag is null or p_betrag <= 0 or p_betrag > v_offen then
    raise exception using errcode = 'P0001', message = 'finanzen.betrag_ungueltig';
  end if;
  update public.rechnungen set ausgebucht_rappen = r.ausgebucht_rappen + p_betrag, ausgebucht_art = p_art,
         ausgebucht_grund = trim(p_grund)
   where id = p_id;
  perform intern.rechnung_stand_setzen(p_id);
  perform intern.rechnung_ereignis(p_id, 'ausgebucht',
    'Ausgebucht ' || intern.chf_text((p_betrag)::bigint) || ' (' || p_art || '): ' || trim(p_grund));
end
$function$

;

CREATE OR REPLACE FUNCTION intern.mahnlauf_melden()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  n int;
  v_summe bigint;
begin
  select count(*), coalesce(sum(offen_rappen), 0) into n, v_summe from intern.mahnlauf_liste() where aktion = 'senden';
  if n = 0 then return 0; end if;
  perform intern.glocke(intern.mahnung_freigeber(), 'warnung',
    'Mahnlauf: ' || n || ' Rechnungen zur Freigabe', 'Relances : ' || n || ' factures à valider',
    'Offen zusammen ' || intern.chf_text((v_summe)::bigint) || '. Erst nach deiner Freigabe geht etwas hinaus.',
    'Total ouvert ' || intern.chf_text((v_summe)::bigint) || '. Rien ne part sans ta validation.',
    '/invoices?reiter=mahnlauf');
  return n;
end
$function$

;

CREATE OR REPLACE FUNCTION intern.eingang_melden()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_text text := new.lieferant || coalesce(' ' || new.nummer, '') || ' · '
                 || intern.chf_text(new.betrag_rappen)
                 || coalesce(' · ' || (select p.nummer from public.projekte p where p.id = new.projekt_id), '');
  v_ziel text := '/invoices?reiter=eingang&eingang=' || new.id;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status
     and new.visum_pl_person_id is not distinct from old.visum_pl_person_id then
    return null;
  end if;
  if new.status = 'visum_pl' and new.quelle = 'upload' then
    perform intern.glocke(array(select x from unnest(intern.eingang_pruefer()) x where x is distinct from new.hochgeladen_von),
                          'info', 'Rechnung freigeben', 'Facture à valider', v_text, v_text, v_ziel);
  elsif new.status = 'visum_pl' then
    perform intern.glocke(array[new.visum_pl_person_id], 'info', 'Rechnung visieren', 'Facture à viser',
                          v_text, v_text, v_ziel);
  elsif new.status = 'visum_gl' then
    perform intern.glocke(array(select x from unnest(intern.visum_gl_personen()) x where x is distinct from new.visum_pl_von),
                          'info', 'Zweitvisum Geschäftsleitung', 'Second visa direction', v_text, v_text, v_ziel);
  elsif new.status = 'bereit' then
    perform intern.glocke(intern.buchhaltung_personen(), 'ok', 'Zur Zahlung bereit', 'Prête au paiement',
                          v_text, v_text, v_ziel);
  elsif new.status = 'abgelehnt' and new.quelle = 'upload' then
    perform intern.glocke(array[new.hochgeladen_von], 'warnung', 'Rechnung zurückgewiesen', 'Facture refusée',
                          v_text || coalesce(' · ' || new.abgelehnt_grund, ''),
                          v_text || coalesce(' · ' || new.abgelehnt_grund, ''), v_ziel);
  end if;
  return null;
end
$function$

;

CREATE OR REPLACE FUNCTION intern.eingang_an_abaninja()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_an text := nullif(trim(intern.fin_cfg() #>> '{eingang,abaninja_mail}'), '');
  v_name text := intern.eingang_dateiname(new.datum, new.lieferant, new.nummer, new.grund);
  v_id uuid;
begin
  if new.quelle <> 'upload' or new.status <> 'bereit' or old.status = 'bereit' or new.dokument_id is null
     or new.abaninja_ausgang_id is not null or v_an is null then
    return null;
  end if;
  insert into public.ausgangskorb (kanal, art, an, betreff, text, anhaenge, absender_person_id, sprache, bezug_tabelle,
                                   bezug_id, schluessel, status, freigegeben_von, freigegeben_am)
  values ('mail', 'abaninja_beleg', v_an, left(v_name, 200),
          new.lieferant || coalesce(' ' || new.nummer, '') || ' · ' || intern.chf_text((new.betrag_rappen)::bigint),
          jsonb_build_array(jsonb_build_object('dokument_id', new.dokument_id, 'name', v_name)),
          coalesce(new.visum_pl_von, new.hochgeladen_von), 'de', 'eingangsrechnungen', new.id,
          'eingang_abaninja:' || new.id, 'freigegeben', new.visum_pl_von, now())
  on conflict do nothing
  returning id into v_id;
  if v_id is not null then
    update public.eingangsrechnungen set abaninja_ausgang_id = v_id where id = new.id;
  end if;
  return null;
end
$function$

;

CREATE OR REPLACE FUNCTION intern.automation_kontext(p_tabelle text, p_id uuid, p_daten jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
  k jsonb := '{}';
  z jsonb;
  b jsonb := '{}';
  kontakt uuid;
  zustaendig uuid;
  standort uuid;
  sprache text;
  titel text;
  ph jsonb;
  v public.verkaufschancen;
  o public.offerten;
  p public.projekte;
  r public.rechnungen;
  w public.wartungsvertraege;
  sf public.service_faelle;
  ra public.rapporte;
  be public.bestellungen;
  li public.lieferanten;
  ob public.objekte;
  termin timestamp;
begin
  if p_tabelle = 'verkaufschancen' then
    select * into v from public.verkaufschancen where id = p_id;
    select * into ob from public.objekte where id = v.objekt_id;
    kontakt := v.kontakt_id; zustaendig := v.tour_person_id; standort := v.standort_id;
    titel := concat_ws(' · ', v.nummer, (select coalesce(nullif(concat_ws(' ', vorname, nachname), ''), firma)
                                           from public.kontakte where id = v.kontakt_id));
    termin := v.termin_am at time zone 'Europe/Zurich';
    b := jsonb_build_object('lead', jsonb_build_object(
      'nummer', v.nummer, 'quelle', v.quelle, 'stufe', v.stufe, 'stand', intern.stand_verkaufschance(v),
      'eingang_am', v.eingang_am, 'termin_am', termin::date, 'termin_vorbei', v.termin_am < now(),
      'interesse', to_jsonb(v.interesse), 'plz', ob.plz, 'ort', ob.ort, 'kanton', ob.kanton,
      'hat_offerte', exists (select 1 from public.offerten x where x.verkaufschance_id = v.id and x.geloescht_am is null),
      'geloescht', v.geloescht_am is not null));
  elsif p_tabelle = 'offerten' then
    select * into o from public.offerten where id = p_id;
    kontakt := o.kontakt_id; zustaendig := o.verantwortlich_id; standort := o.standort_id;
    titel := concat_ws(' · ', o.nummer, o.titel);
    b := jsonb_build_object('offerte', jsonb_build_object(
      'nummer', o.nummer, 'status', o.status, 'entscheid', o.entscheid, 'angebot_am', o.angebot_am,
      'tage_seit_angebot', v_heute - o.angebot_am, 'betrag_chf', round(o.betrag_rappen / 100.0, 2),
      'leistung_kwp', o.leistung_kwp, 'stand', intern.stand_offerte(o, false), 'nachfassen_am', o.nachfassen_am,
      'geloescht', o.geloescht_am is not null));
  elsif p_tabelle = 'projekte' then
    select * into p from public.projekte where id = p_id;
    kontakt := p.kontakt_id; zustaendig := p.verantwortlich_id; standort := p.standort_id;
    titel := concat_ws(' · ', p.nummer, p.titel);
    b := jsonb_build_object('projekt', jsonb_build_object(
      'nummer', p.nummer, 'titel', p.titel, 'status', p.status, 'bau_status', p.bau_status, 'baubeginn', p.baubeginn,
      'vertragswert_chf', round(p.vertragswert_rappen / 100.0, 2),
      'hat_zahlungsplan', exists (select 1 from public.zahlungsplan x where x.projekt_id = p.id and x.geloescht_am is null),
      'schritte', coalesce((select jsonb_object_agg(f.schluessel, f.stand) from public.projekt_fahrplan f
                             where f.projekt_id = p.id), '{}'),
      'schritt_stand', (select f.stand from public.projekt_fahrplan f
                         where f.projekt_id = p.id and f.schluessel = p_daten ->> 'schritt'),
      'geloescht', p.geloescht_am is not null));
  elsif p_tabelle = 'rechnungen' then
    select * into r from public.rechnungen where id = p_id;
    kontakt := r.kontakt_id;
    select verantwortlich_id, standort_id into zustaendig, standort from public.projekte where id = r.projekt_id;
    titel := concat_ws(' · ', coalesce(r.nummer, 'Entwurf'), r.titel);
    b := jsonb_build_object('rechnung', jsonb_build_object(
      'nummer', r.nummer, 'art', r.art, 'status', r.status, 'total_chf', round(r.total_rappen / 100.0, 2),
      'offen_chf', round((r.total_rappen - coalesce(r.bezahlt_rappen, 0)) / 100.0, 2), 'faellig_am', r.faellig_am,
      'tage_ueberfaellig', greatest(v_heute - r.faellig_am, 0), 'mahnstufe', r.mahnstufe, 'mahnfrist', r.mahnfrist,
      'geloescht', r.geloescht_am is not null));
  elsif p_tabelle = 'wartungsvertraege' then
    select * into w from public.wartungsvertraege where id = p_id;
    kontakt := w.kontakt_id;
    select standort_id into standort from public.projekte where id = w.projekt_id;
    titel := concat_ws(' · ', w.nummer, 'Wartung');
    b := jsonb_build_object('wartung', jsonb_build_object(
      'nummer', w.nummer, 'status', w.status, 'naechste_wartung', w.naechste_wartung,
      'tage_bis', w.naechste_wartung - v_heute, 'letzte_wartung', w.letzte_wartung,
      'geloescht', w.geloescht_am is not null));
  elsif p_tabelle = 'service_faelle' then
    select * into sf from public.service_faelle where id = p_id;
    kontakt := sf.kontakt_id; zustaendig := sf.person_id;
    select pp.standort_id into standort from public.projekte pp where pp.id = sf.projekt_id;
    titel := concat_ws(' · ', sf.nummer, sf.titel);
    b := jsonb_build_object('service', jsonb_build_object(
      'nummer', sf.nummer, 'titel', sf.titel, 'kategorie', sf.kategorie, 'prioritaet', sf.prioritaet,
      'status', sf.status, 'garantie', coalesce(sf.garantie, false), 'erledigt_am', sf.erledigt_am,
      'geloescht', sf.geloescht_am is not null));
  elsif p_tabelle = 'rapporte' then
    select * into ra from public.rapporte where id = p_id;
    select coalesce(f.kontakt_id, pp.kontakt_id, wv.kontakt_id), coalesce(f.person_id, ra.person_id), pp.standort_id
      into kontakt, zustaendig, standort
      from (select 1) x
      left join public.service_faelle f on f.id = ra.service_fall_id
      left join public.projekte pp on pp.id = coalesce(ra.projekt_id, f.projekt_id)
      left join public.wartungsvertraege wv on wv.id = ra.wartungsvertrag_id;
    titel := concat_ws(' · ', nullif(ra.nummer, ''), 'Rapport');
    b := jsonb_build_object('rapport', jsonb_build_object(
      'nummer', ra.nummer, 'art', ra.art, 'verrechnung', ra.verrechnung, 'datum', ra.datum,
      'abgeschlossen', ra.abgeschlossen_am is not null, 'geloescht', ra.geloescht_am is not null));
  elsif p_tabelle = 'bestellungen' then
    select * into be from public.bestellungen where id = p_id;
    select * into li from public.lieferanten where id = be.lieferant_id;
    kontakt := li.kontakt_id; zustaendig := be.freigegeben_von;
    select pp.standort_id into standort from public.projekte pp where pp.id = be.projekt_id;
    titel := concat_ws(' · ', be.nummer, li.name);
    b := jsonb_build_object('bestellung', jsonb_build_object(
      'nummer', be.nummer, 'status', be.status, 'lieferant', li.name, 'bestellt_am', be.bestellt_am,
      'liefertermin', be.liefertermin, 'tage_seit_bestellt', v_heute - be.bestellt_am,
      'tage_ueberfaellig', greatest(v_heute - be.liefertermin, 0), 'geloescht', be.geloescht_am is not null));
  elsif p_tabelle = 'kontakte' then
    kontakt := p_id;
  end if;

  if kontakt is not null then
    k := coalesce(intern.automation_kontakt(kontakt), '{}');
    if titel is null then titel := k ->> 'name'; end if;
  end if;
  if p_tabelle = 'bestellungen' then
    k := k || jsonb_strip_nulls(jsonb_build_object('email', nullif(trim(li.email_bestellung), ''), 'sprache', li.sprache,
                                                   'name', coalesce(k ->> 'name', li.name), 'firma', coalesce(k ->> 'firma', li.name)));
    if titel is null then titel := li.name; end if;
  end if;
  sprache := coalesce(k ->> 'sprache', 'de');
  z := intern.automation_person(zustaendig);

  ph := jsonb_build_object(
    'Anrede', intern.anrede_text(k ->> 'vorname', k ->> 'nachname', sprache),
    'Vorname', coalesce(k ->> 'vorname', ''), 'Nachname', coalesce(k ->> 'nachname', ''),
    'Name', coalesce(k ->> 'name', ''), 'Firma', coalesce(k ->> 'firma', ''), 'Ort', coalesce(k ->> 'ort', ''),
    'Kundennummer', coalesce(k ->> 'kundennummer', ''),
    'Absender', coalesce(z ->> 'name', ''),
    'Standort', coalesce((select s.name from public.standorte s where s.id = standort), ''),
    'Datum', intern.datum_text(v_heute),
    'Termin', coalesce(case when termin is not null then intern.datum_text(termin::date)
                         || case when sprache = 'fr' then ' à ' || to_char(termin, 'HH24"h"MI')
                                 else ' um ' || to_char(termin, 'HH24:MI') || ' Uhr' end end, ''),
    'Offerte', coalesce(o.nummer, ''),
    'Projekt', coalesce(p.nummer, (select pp.nummer from public.projekte pp
                                    where pp.id = coalesce(sf.projekt_id, ra.projekt_id, be.projekt_id)), ''),
    'Fall', coalesce(sf.nummer, ''),
    'Falltitel', coalesce(sf.titel, ''),
    'Rapport', coalesce(nullif(ra.nummer, ''), ''),
    'Bestellung', coalesce(be.nummer, ''),
    'Liefertermin', coalesce(intern.datum_text(be.liefertermin), ''),
    'Rechnung', coalesce(r.nummer, ''),
    -- Offener Betrag; ist nichts mehr offen (z. B. «Rechnung bezahlt»), der Rechnungsbetrag statt CHF 0.00.
    'Betrag', coalesce(intern.chf_text(case when r.total_rappen - coalesce(r.bezahlt_rappen, 0) > 0
                                            then r.total_rappen - coalesce(r.bezahlt_rappen, 0) else r.total_rappen end),
                       intern.chf_text(o.betrag_rappen), ''),
    'Fällig', coalesce(intern.datum_text(r.faellig_am), ''),
    'Wartung', coalesce(intern.datum_text(w.naechste_wartung), ''),
    'Mahnung', case when r.id is null then ''
                    when sprache = 'fr' then case r.mahnstufe when 0 then 'Rappel de paiement' when 1 then '2e rappel'
                                                              else 'Dernier rappel' end
                    else case r.mahnstufe when 0 then 'Zahlungserinnerung' when 1 then '2. Mahnung'
                                          else 'Letzte Mahnung' end end,
    'Bewertungslink', coalesce(intern.bewertung_link(sprache), ''),
    'Meilenstein', coalesce(intern.zweisprachig(jsonb_build_object('de', p_daten ->> 'schritt_de',
                                                                   'fr', p_daten ->> 'schritt_fr'), sprache), ''));

  return b || jsonb_build_object(
    'tabelle', p_tabelle, 'id', p_id, 'titel', titel, 'ziel', intern.automation_ziel(p_tabelle, p_id),
    'kontakt', k, 'zustaendig', coalesce(z, '{}'), 'sprache', sprache,
    'standort', coalesce((select jsonb_build_object('id', s.id, 'kuerzel', s.kuerzel, 'name', s.name)
                            from public.standorte s where s.id = standort), '{}'),
    'ereignis', coalesce(p_daten, '{}'), 'heute', v_heute, 'platzhalter', ph);
end
$function$

;

-- Die Zahlungsbedingung steht in angaben.zahlung; ein technischer Schlüssel («40_30_30») gehört nicht in die Notiz,
-- egal welcher Weg den Vertrag anlegt (Auftrag, Kundenportal).
create or replace function intern.werkvertrag_notiz_pruefen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.notiz in (select a.schluessel from public.auswahlwerte a where a.liste = 'zahlungskondition') then
    new.notiz := null;
  end if;
  return new;
end
$$;
drop trigger if exists zz_notiz on public.werkvertraege;
create trigger zz_notiz before insert or update of notiz on public.werkvertraege
  for each row execute function intern.werkvertrag_notiz_pruefen();

-- Bisherige Verträge: technischer Schlüssel der Zahlungsbedingung aus der Notiz (Akte und Zeitachse zeigten ihn).
update public.werkvertraege set notiz = null
 where notiz in (select a.schluessel from public.auswahlwerte a where a.liste = 'zahlungskondition');

-- 8. Service-Einsatz ---------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.service_einsatz(p_id uuid, p_termin timestamp with time zone, p_dauer integer, p_person uuid, p_team uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_team uuid[] := coalesce((select array_agg(distinct x) from unnest(p_team) x where x is distinct from p_person), '{}');
  v_namen text;
begin
  -- Ein Einsatz vor dem Eingang des Falls ist ein Tippfehler (Prüfung 1.1.2027: 01.01.2020 wurde angenommen).
  -- Übernommene Fälle (alt_id) sind früher eingegangen als erfasst: dort gilt die Sperre nicht.
  if p_termin is not null and (p_termin at time zone 'Europe/Zurich')::date
       < (select (f.erstellt_am at time zone 'Europe/Zurich')::date from public.service_faelle f
           where f.id = p_id and f.alt_id is null) then
    raise exception using errcode = 'P0001', message = 'service.termin_vor_eingang';
  end if;
  -- Namen statt technischer Schlüssel (kuerzel) im Verlauf.
  select string_agg(pe.name, ', ' order by pe.name) into v_namen
    from public.personen pe where pe.id = any (array_prepend(p_person, v_team));
  update public.service_faelle
     set termin_am = p_termin,
         dauer_minuten = case when p_termin is null then null else p_dauer end,
         person_id = p_person,
         team = case when p_termin is null then '{}' else v_team end,
         status = case when p_termin is not null and status in ('neu', 'bearbeitung', 'kunde') then 'termin'
                       when p_termin is null and status = 'termin' then 'bearbeitung'
                       else status end,
         verlauf = verlauf || jsonb_build_array(jsonb_build_object(
           'am', now(), 'person_id', intern.meine_person_id(), 'art', 'system',
           'text', case when p_termin is null then 'Einsatz entfernt'
                        else 'Einsatz ' || to_char(p_termin at time zone 'Europe/Zurich', 'DD.MM.YYYY HH24:MI')
                             || coalesce(' · ' || v_namen, '') end))
   where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'service.nicht_gefunden'; end if;
end
$function$

;

-- 9. Anzahlungsrechnung zum Werkvertrag nur mit Zahlangaben der Firma ---------------------------------------
CREATE OR REPLACE FUNCTION public.werkvertrag_anzahlungsrechnung(p_werkvertrag uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  w public.werkvertraege;
  z public.zahlungsplan;
  r public.rechnungen;
  v_id uuid;
begin
  if not intern.hat_recht('finanzen') then raise exception using errcode = 'P0001', message = 'finanzen.kein_recht'; end if;
  select * into w from public.werkvertraege where id = p_werkvertrag and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if w.status = 'storniert' then raise exception using errcode = 'P0001', message = 'werkvertrag.storniert'; end if;
  select * into z from public.zahlungsplan
   where projekt_id = w.projekt_id and geloescht_am is null
   -- Erste Rate wie in rechnung_entwurf (Reihenfolge im Zahlungsplan): sonst wäre die mitgeschickte «Anzahlung»
   -- ohne Fälligkeit die grösste Rate und hiesse «Teilrechnung».
   order by reihenfolge nulls last, faellig_am nulls last, erstellt_am, id limit 1;
  if not found then raise exception using errcode = 'P0001', message = 'werkvertrag.kein_zahlungsplan'; end if;
  select * into r from public.rechnungen
   where zahlungsplan_id = z.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
  if r.id is null then
    if z.rechnung_nr is not null or z.abaninja_id is not null or z.bezahlt_am is not null then
      raise exception using errcode = 'P0001', message = 'werkvertrag.anzahlung_verrechnet';
    end if;
    v_id := public.rechnung_entwurf(jsonb_build_object('zahlungsplan_id', z.id, 'sprache', w.sprache));
    select * into r from public.rechnungen where id = v_id;
  end if;
  -- Die Rechnung geht als eigenes PDF an den Kunden: ohne IBAN kein QR-Zahlteil, ohne MWST-Nummer keine gültige
  -- MWST-Rechnung. Dann lieber nicht stellen und über AbaNinja verrechnen (Prüfung 1.1.2027).
  if r.status = 'entwurf' and exists (select 1 from public.firmen f where f.id = r.firma_id
                                         and (nullif(trim(coalesce(f.iban, '')), '') is null
                                              or (r.mwst_rappen <> 0 and nullif(trim(coalesce(f.mwst_nr, '')), '') is null))) then
    raise exception using errcode = 'P0001', message = 'werkvertrag.zahlangaben_fehlen';
  end if;
  if r.status = 'entwurf' then perform public.rechnung_stellen(r.id); end if;
  return r.id;
end
$function$

;

-- 10. Beträge und Kilometer mit Apostroph auch in Einkauf, Ausschreibungen, Wartung, Fuhrpark und Spesen -----------
-- to_char mit «G»/«D» hängt an der Spracheinstellung der Datenbank und gab «CHF 33,824.00» (Prüfung 1.1.2027,
-- TEAM-23). Feste Trennzeichen, dann Apostroph wie intern.chf_text. Sonst unverändert übernommen.
CREATE OR REPLACE FUNCTION public.ausschreibung_entscheiden(p_id uuid, p_entscheid text, p_angaben jsonb DEFAULT '{}'::jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c jsonb := intern.as_cfg();
  a public.ausschreibungen;
  v_grund text := nullif(trim(coalesce(p_angaben ->> 'grund', '')), '');
  d date := nullif(p_angaben ->> 'datum', '')::date;
  v_betrag bigint := nullif(p_angaben ->> 'betrag_rappen', '')::bigint;
  v_kontakt uuid;
  v_offerte uuid;
  v_projekt uuid;
  v_status text;
  v_nogo text := nullif(p_angaben ->> 'nogo', '');
  v_ohne text := nullif(trim(coalesce(p_angaben ->> 'ohne_protokoll', '')), '');
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'ausschreibung.kein_recht'; end if;
  if p_entscheid in ('teilnehmen', 'nicht_teilnehmen', 'eingereicht', 'verwerfen') and not intern.as_darf('bewilligen') then
    raise exception using errcode = '42501', message = 'ausschreibung.kein_recht';
  end if;
  select * into a from public.ausschreibungen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'ausschreibung.unbekannt'; end if;

  case p_entscheid
    when 'teilnehmen' then
      if a.spur <> 'angebot' then raise exception using errcode = 'P0001', message = 'ausschreibung.falsche_spur'; end if;
      v_kontakt := a.vergabestelle_kontakt_id;
      if v_kontakt is null then
        v_kontakt := intern.as_kontakt_finden(null, a.vergabestelle);
        if v_kontakt is null then
          insert into public.kontakte (art, kontaktart, firma, sprache, notiz)
          values ('firma', 'firma', coalesce(a.vergabestelle, 'Vergabestelle ' || a.nummer), a.sprache,
                  'Vergabestelle aus ' || a.nummer || '. Fragen nur über das simap-Forum.')
          returning id into v_kontakt;
        end if;
      end if;
      v_offerte := coalesce(a.offerte_id, public.offerte_anlegen(jsonb_build_object(
        'kontakt_id', v_kontakt, 'standort_id', a.standort_id, 'titel', 'Submission: ' || left(a.titel, 200))));
      update public.offerten set art = 'submission',
             leistung_kwp = coalesce(leistung_kwp, a.leistung_kwp)
       where id = v_offerte;
      update public.ausschreibungen set status = 'teilnahme', entscheid_von = intern.meine_person_id(), entscheid_am = now(),
             vergabestelle_kontakt_id = v_kontakt, offerte_id = v_offerte,
             gng_entscheid = 'go', gng_grund = v_grund, gng_von = intern.meine_person_id(), gng_am = now(),
             gng_vorschlag = public.ausschreibung_gng(p_id),
             verantwortlich_id = coalesce(verantwortlich_id, intern.meine_person_id())
       where id = p_id returning * into a;
      perform intern.as_fristen(a);
      v_status := 'teilnahme';
    when 'nicht_teilnehmen', 'verwerfen' then
      if p_entscheid = 'nicht_teilnehmen' then
        if v_nogo is null or not (coalesce(c -> 'nogo_gruende', '[]') ? v_nogo) then
          raise exception using errcode = 'P0001', message = 'ausschreibung.nogo_fehlt';
        end if;
        update public.ausschreibungen set gng_entscheid = 'nogo', gng_grund = v_nogo, gng_von = intern.meine_person_id(),
               gng_am = now(), gng_vorschlag = public.ausschreibung_gng(p_id)
         where id = p_id;
        v_grund := coalesce(v_grund, v_nogo);
      end if;
      update public.ausschreibungen set status = case when p_entscheid = 'verwerfen' then 'verworfen' else 'nicht_teilnehmen' end,
             grund = intern.pflicht(v_grund, 'ausschreibung.grund_fehlt'), entscheid_von = intern.meine_person_id(), entscheid_am = now()
       where id = p_id returning status into v_status;
      update public.anschreiben set status = 'abgelehnt', abgelehnt_grund = v_grund
       where ausschreibung_id = p_id and status in ('entwurf', 'bewilligt');
      if a.offerte_id is not null then
        update public.offerten set status = 'verloren', entscheid = 'verloren', entscheid_am = current_date,
               verlustgrund = 'Nicht eingereicht: ' || v_grund
         where id = a.offerte_id and status not in ('angenommen', 'verloren');
      end if;
    when 'spaeter' then
      if d is null or d <= current_date then raise exception using errcode = 'P0001', message = 'ausschreibung.datum_fehlt'; end if;
      update public.ausschreibungen set status = 'spaeter', wiedervorlage_am = d, grund = v_grund where id = p_id;
      v_status := 'spaeter';
    when 'kalkulation' then
      if a.status not in ('teilnahme', 'kalkulation') then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_teilnehmen'; end if;
      update public.ausschreibungen set status = 'kalkulation' where id = p_id;
      v_status := 'kalkulation';
    when 'eingereicht' then
      if a.offerte_id is null then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_teilnehmen'; end if;
      v_betrag := coalesce(v_betrag, a.angebot_rappen);
      if v_betrag is null or v_betrag <= 0 then raise exception using errcode = 'P0001', message = 'ausschreibung.betrag_fehlt'; end if;
      if v_betrag >= coalesce((c ->> 'pruefen_ab_rappen')::bigint, 10000000) and a.pruefung_am is null then
        raise exception using errcode = 'P0001', message = 'ausschreibung.pruefung_fehlt';
      end if;
      update public.ausschreibungen set status = 'eingereicht', eingereicht_am = coalesce(d, current_date), angebot_rappen = v_betrag,
             eingereicht_form = intern.pflicht(nullif(p_angaben ->> 'form', ''), 'ausschreibung.form_fehlt'),
             checkliste = checkliste || jsonb_build_object('versand', jsonb_build_object('am', now(), 'von', intern.meine_person_id()))
       where id = p_id;
      update public.offerten set status = 'offeriert', angebot_am = coalesce(d, current_date),
             betrag_rappen = coalesce(betrag_rappen, v_betrag)
       where id = a.offerte_id;
      v_status := 'eingereicht';
    when 'zuschlag', 'absage' then
      if a.status <> 'eingereicht' then raise exception using errcode = 'P0001', message = 'ausschreibung.erst_eingeben'; end if;
      if v_ohne is null and not exists (select 1 from public.ausschreibung_angebote
                                          where ausschreibung_id = p_id and wir and geloescht_am is null) then
        raise exception using errcode = 'P0001', message = 'ausschreibung.protokoll_fehlt';
      end if;
      update public.ausschreibungen set status = p_entscheid, entscheid_datum = coalesce(d, current_date), ohne_protokoll = v_ohne,
             zuschlag_rappen = case when p_entscheid = 'zuschlag' then coalesce(v_betrag, angebot_rappen)
                                    else coalesce(v_betrag, (select min(betrag_rappen) from public.ausschreibung_angebote x
                                                               where x.ausschreibung_id = p_id and x.geloescht_am is null and not x.wir)) end,
             gewinner = case when p_entscheid = 'zuschlag' then null
                             else coalesce(nullif(trim(p_angaben ->> 'gewinner'), ''),
                                           (select anbieter from public.ausschreibung_angebote x
                                             where x.ausschreibung_id = p_id and x.geloescht_am is null and not x.wir
                                             order by rang limit 1)) end,
             beschwerde_bis = case when p_entscheid = 'absage'
                                   then coalesce(d, current_date) + coalesce((c ->> 'beschwerde_tage')::int, 20) end
       where id = p_id returning * into a;
      if p_entscheid = 'zuschlag' then
        update public.offerten set betrag_rappen = coalesce(a.zuschlag_rappen, betrag_rappen) where id = a.offerte_id;
        -- Projekt wie bei jedem Auftrag (Vergabestelle ist schon Kunde der Offerte); kein Werkvertrag, es gilt der Vertrag der Vergabestelle.
        v_projekt := public.auftrag_erstellen(a.offerte_id, jsonb_build_object(
          'vertragswert_rappen', round(coalesce(a.zuschlag_rappen, a.angebot_rappen) * (1 + public.mwst_satz() / 100))::bigint,
          'unterzeichnet_am', a.entscheid_datum, 'werkvertrag', false));
        update public.projekte set verantwortlich_id = coalesce(verantwortlich_id, a.verantwortlich_id) where id = v_projekt;
        update public.ausschreibungen set projekt_id = v_projekt where id = p_id;
        update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = p_id and aufgehoben_am is null;
      else
        update public.offerten set status = 'verloren', entscheid = 'verloren', entscheid_am = a.entscheid_datum,
               verlustgrund = coalesce(v_grund, 'Zuschlag an ' || coalesce(a.gewinner, 'andere Firma'))
         where id = a.offerte_id;
        update public.kontaktsperren set aufgehoben_am = now() where ausschreibung_id = p_id and aufgehoben_am is null;
      end if;
      v_status := p_entscheid;
    when 'beobachten' then
      update public.ausschreibungen set spur = 'beobachten', status = 'beobachten', beobachten_seit = current_date,
             ausloeser = coalesce(nullif(p_angaben ->> 'ausloeser', ''), 'datum'), ausloeser_am = d
       where id = p_id;
      if coalesce(nullif(p_angaben ->> 'ausloeser', ''), 'datum') = 'datum' and d is null then
        raise exception using errcode = 'P0001', message = 'ausschreibung.datum_fehlt';
      end if;
      v_status := 'beobachten';
    when 'akquise' then
      update public.ausschreibungen set spur = 'akquise', status = 'kontakt_fehlt', ausloeser = null where id = p_id;
      perform intern.akquise_vorbereiten(p_id);
      select status into v_status from public.ausschreibungen where id = p_id;
    when 'angebot' then
      update public.ausschreibungen set spur = 'angebot', status = 'pruefen', ausloeser = null where id = p_id;
      v_status := 'pruefen';
    when 'wieder_oeffnen' then
      v_status := intern.as_grundstatus(a);
      update public.ausschreibungen set status = v_status, grund = null, wiedervorlage_am = null,
             gng_entscheid = case when v_status = 'pruefen' then null else gng_entscheid end
       where id = p_id;
    else
      raise exception using errcode = 'P0001', message = 'ausschreibung.unbekannt';
  end case;
  perform intern.as_vermerk(p_id, concat_ws(' · ', 'Entscheid: ' || p_entscheid, v_grund, d::text, p_angaben ->> 'form',
    case when v_betrag is not null then 'CHF ' || replace(to_char(v_betrag / 100.0, 'FM999,999,999,990.00'), ',', '''') end),
    jsonb_build_object('entscheid', p_entscheid, 'projekt_id', v_projekt));
  return v_status;
end
$function$;

CREATE OR REPLACE FUNCTION public.fuhrpark_km_erinnern(p_heute date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  heute date := coalesce(p_heute, (now() at time zone 'Europe/Zurich')::date);
  monat date := date_trunc('month', heute)::date;
  r record;
  n int := 0;
  k int;
begin
  if not coalesce((select (wert ->> 'km_monatlich')::boolean from public.einstellungen
                    where schluessel = 'ressourcen'), true) then
    return 0;
  end if;
  for r in
    select f.id, f.bezeichnung, f.kennzeichen, f.person_id, f.km_stand
      from public.fahrzeuge f
      join public.personen p on p.id = f.person_id and p.aktiv and p.geloescht_am is null
     where f.geloescht_am is null and not f.ausser_betrieb and f.art <> 'anhaenger'
       and coalesce(f.km_stand_am, '1900-01-01') < monat
  loop
    insert into intern.fristen_gemeldet (schluessel) values ('km:' || r.id || ':' || to_char(monat, 'YYYY-MM'))
    on conflict do nothing;
    get diagnostics k = row_count;
    continue when k = 0;
    n := n + 1;
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (r.person_id, 'info',
            'Kilometerstand eintragen: ' || r.bezeichnung || ' ' || r.kennzeichen,
            'Saisir le kilométrage : ' || r.bezeichnung || ' ' || r.kennzeichen,
            'Zuletzt ' || coalesce(replace(to_char(r.km_stand, 'FM999,999,999'), ',', '''') || ' km', 'nichts eingetragen'),
            'Dernier relevé ' || coalesce(replace(to_char(r.km_stand, 'FM999,999,999'), ',', '''') || ' km', 'aucun'),
            '/fleet?fahrzeug=' || r.id || '&km=1');
  end loop;
  return n;
end
$function$;

CREATE OR REPLACE FUNCTION public.wartung_angebot_senden(p_anlagen uuid[], p_paket text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_cfg jsonb := (select wert from public.einstellungen where schluessel = 'wartung_pakete');
  r record;
  v_paket jsonb;
  v_preis int;
  v_vorlage jsonb;
  v_werte jsonb;
  v_ausgang uuid;
  v_n int := 0;
  -- Tag in der Schweiz, nicht der Datenbank (UTC): kurz nach Mitternacht wäre «heute» sonst noch gestern.
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  for r in select * from public.wartung_ohne_vertrag where anlage_id = any (p_anlagen) loop
    continue when nullif(trim(r.email), '') is null;
    continue when r.angebot_am is not null and (r.angebot_am at time zone 'Europe/Zurich')::date = v_heute;
    select p into v_paket from jsonb_array_elements(v_cfg -> 'pakete') p where p ->> 'id' = coalesce(p_paket, r.paket);
    if v_paket is null then raise exception using errcode = 'P0001', message = 'wartung.paket_unbekannt'; end if;
    v_preis := public.wartung_tarif(v_paket ->> 'id', r.leistung_kwp);
    continue when v_preis is null; -- über 100 kWp: Preis auf Anfrage, Offerte von Hand
    v_vorlage := v_cfg -> 'angebot' -> r.sprache;
    v_werte := jsonb_build_object(
      'name', r.kunde, 'paket', v_paket ->> 'name',
      'preis', replace(to_char(v_preis / 100.0, 'FM999,999,990.00'), ',', ''''),
      'kwp', trim(to_char(r.leistung_kwp, 'FM9990.0')),
      'ibn', to_char(r.ibn_am, 'MM.YYYY'),
      'leistungen', (select string_agg('– ' || (l ->> r.sprache), E'\n') from jsonb_array_elements(v_paket -> 'leistungen') l));
    v_ausgang := public.ausgang_anlegen(jsonb_build_object(
      'kanal', 'mail', 'art', 'wartung_angebot', 'an', r.email, 'sprache', r.sprache, 'kontakt_id', r.kontakt_id,
      'projekt_id', r.projekt_id, 'bezug_tabelle', 'anlagen', 'bezug_id', r.anlage_id,
      'schluessel', 'wartung-angebot-' || r.anlage_id || '-' || to_char(v_heute, 'YYYYMMDD'),
      'betreff', intern.wartung_fuelle(v_vorlage ->> 'betreff', v_werte),
      'text', intern.wartung_fuelle(v_vorlage ->> 'text', v_werte),
      'freigeben', true));
    insert into public.wartung_angebote (anlage_id, kontakt_id, paket, preis_netto_rappen, ausgang_id)
    values (r.anlage_id, r.kontakt_id, v_paket ->> 'id', v_preis, v_ausgang);
    v_n := v_n + 1;
  end loop;
  return v_n;
end
$function$;

CREATE OR REPLACE FUNCTION public.bestellung_vorlegen(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  b public.bestellungen_liste;
begin
  if not intern.hat_recht('preise') then raise exception using errcode = 'P0001', message = 'einkauf.kein_recht'; end if;
  select * into b from public.bestellungen_liste where id = p_id;
  if not found or b.status <> 'entwurf' then raise exception using errcode = 'P0001', message = 'einkauf.nicht_entwurf'; end if;
  update public.bestellungen set vorgelegt_am = now() where id = p_id;
  insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
  select x, 'info', 'Bestellung freigeben: ' || b.nummer, 'Valider la commande : ' || b.nummer,
         b.lieferant || ' · CHF ' || replace(to_char(coalesce(b.total_rappen, 0) / 100.0, 'FM999,999,999,990.00'), ',', ''''),
         b.lieferant || ' · CHF ' || replace(to_char(coalesce(b.total_rappen, 0) / 100.0, 'FM999,999,999,990.00'), ',', ''''),
         '/purchasing?bestellung=' || b.id
    from unnest(intern.einkauf_freigeber()) x;
end
$function$;

CREATE OR REPLACE FUNCTION intern.spesen_chf(p_rappen bigint)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select 'CHF ' || replace(to_char(p_rappen / 100.0, 'FM999,999,999,990.00'), ',', '''')
$function$;

-- 11. Rapporte mit Ablauf und Bau-Stand, damit das Handy Pflicht-Prüfpunkte und «Montage zuerst» kennt ------
create or replace view public.rapporte_liste with (security_invoker = true) as
 SELECT r.id,
    r.projekt_id,
    r.service_fall_id,
    r.art,
    r.datum,
    r.person_id,
    r.team,
    r.arbeiten,
    r.material,
    r.fotos,
    r.unterschrift_kunde,
    r.abgeschlossen_am,
    r.erstellt_am,
    r.erstellt_von,
    r.geaendert_am,
    r.geloescht_am,
    r.alt_id,
    r.alt_daten,
    r.nummer,
    r.einsatz_id,
    r.wartungsvertrag_id,
    r.montage_fertig,
    r.verrechnung,
    r.pruefpunkte,
    r.notiz_intern,
    r.fotos_werbung,
    r.schritte,
    r.sicherheit,
    r.seriennummern,
    r.vorbehalte,
    r.visiert_am,
    r.visiert_von,
    r.rueckfrage,
    r.rueckfrage_am,
    p.nummer AS projekt_nummer,
    COALESCE(NULLIF(TRIM(BOTH FROM (COALESCE(k.vorname, ''::text) || ' '::text) || COALESCE(k.nachname, ''::text)), ''::text), k.firma) AS kunde,
    o.strasse AS objekt_strasse,
    o.plz AS objekt_plz,
    o.ort AS objekt_ort,
    pe.name AS person,
    f.nummer AS service_nummer,
    COALESCE(( SELECT round(sum(EXTRACT(epoch FROM COALESCE(z.stopp, now()) - z.start) / 3600.0 - z.pause_min::numeric / 60.0), 2) AS round
           FROM zeiten z
          WHERE z.rapport_id = r.id AND z.geloescht_am IS NULL), 0::numeric) AS stunden,
    (( SELECT count(*) AS count
           FROM dokumente d
          WHERE d.bezug_tabelle = 'rapporte'::text AND d.bezug_id = r.id AND d.ordner = 'fotos'::text AND d.geloescht_am IS NULL))::integer AS fotos_anzahl,
    (( SELECT count(*) AS count
           FROM nachtraege n
          WHERE n.rapport_id = r.id AND n.geloescht_am IS NULL))::integer AS nachtraege_anzahl,
    vi.name AS visiert_von_name,
    COALESCE(av.schluessel, 'pv'::text) AS ablauf,
    p.bau_status AS projekt_bau_status
   FROM rapporte r
     LEFT JOIN projekte p ON p.id = r.projekt_id
     LEFT JOIN service_faelle f ON f.id = r.service_fall_id
     LEFT JOIN anlagen a ON a.id = f.anlage_id
     LEFT JOIN wartungsvertraege w ON w.id = r.wartungsvertrag_id
     LEFT JOIN kontakte k ON k.id = COALESCE(p.kontakt_id, f.kontakt_id, w.kontakt_id)
     LEFT JOIN objekte o ON o.id = COALESCE(p.objekt_id, a.objekt_id)
     LEFT JOIN personen pe ON pe.id = r.person_id
     LEFT JOIN personen vi ON vi.id = r.visiert_von
     LEFT JOIN ablauf_vorlagen av ON av.id = p.ablauf_vorlage_id
  WHERE r.geloescht_am IS NULL;

-- 12. Meilenstein einer Tranche für die Rückfrage beim Stellen ---------------------------------------------------
-- Prüfung 1.1.2027: die Schlussrechnung liess sich am Tag der Unterschrift stellen, einziger Hinweis war das Erstvisum.
/** Meilenstein der Tranche ({erreicht, grund}); sieht nur, wer die Tranche sieht (Rechte des Aufrufers). */
create or replace function public.tranche_meilenstein(p_id uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  -- Ohne Bau-Stand liefert intern.tranche_meilenstein «erreicht: null»; für die Rückfrage heisst das «noch nicht».
  select m || jsonb_build_object('erreicht', coalesce((m ->> 'erreicht')::boolean, false))
    from public.zahlungsplan z, lateral intern.tranche_meilenstein(z.id) m
   where z.id = p_id and z.geloescht_am is null
$$;
revoke execute on function public.tranche_meilenstein(uuid) from public, anon;
grant execute on function public.tranche_meilenstein(uuid) to authenticated;

-- 13. Feiertage für Bautermin und Einsätze ------------------------------------------------------------------------
-- Prüfung 1.1.2027: «Nächster Werktag: 01.01.2027» (Neujahr). Gleiche Feiertage wie die Zeiterfassung, nach dem
-- Standort des Projekts (ohne Standort wie die Zeiterfassung: Muri).
/** Feiertage am Standort eines Projekts zwischen zwei Tagen (nur das Datum; sieht, wer das Projekt sieht). */
create or replace function public.projekt_feiertage(p_projekt uuid, p_von date, p_bis date) returns setof date
language sql stable security invoker set search_path = '' as $$
  select f.tag
    from public.projekte p
    left join public.standorte s on s.id = p.standort_id,
    lateral intern.feiertage(lower(s.kuerzel), p_von, least(p_bis, p_von + 800)) f
   where p.id = p_projekt
   order by 1
$$;
revoke execute on function public.projekt_feiertage(uuid, date, date) from public, anon;
grant execute on function public.projekt_feiertage(uuid, date, date) to authenticated;

-- 14. Mahnen von Hand: nächste Stufe erst nach Ablauf der Frist -----------------------------------------------------
-- Prüfung 1.1.2027: Rechnung, Erinnerung und 1. Mahnung liessen sich am selben Tag schicken. Die App prüft dasselbe
-- (lib/rechnung.ts mahnbar) auch für den Weg per Mail.
create or replace function public.rechnung_mahnen(p_id uuid) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  r public.rechnungen;
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
  v_tage int := coalesce((intern.fin_cfg() ->> 'mahnfrist_tage')::int, 10);
  v_frist date;
begin
  if not public.mahnung_darf_freigeben() then
    raise exception using errcode = 'P0001', message = 'finanzen.mahnung_nur_freigeber';
  end if;
  select * into r from public.rechnungen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if r.status not in ('gestellt', 'teilbezahlt') or r.faellig_am >= v_heute then
    raise exception using errcode = 'P0001', message = 'finanzen.nicht_ueberfaellig';
  end if;
  if r.mahnstufe = 0 and r.erinnert_am is null then
    update public.rechnungen set erinnert_am = v_heute where id = p_id;
    perform intern.rechnung_ereignis(p_id, 'system', 'Zahlungserinnerung per Post');
    return 0;
  end if;
  if r.mahnstufe >= 3 then raise exception using errcode = 'P0001', message = 'finanzen.mahnstufe_max'; end if;
  if (r.mahnstufe = 0 and r.erinnert_am + v_tage >= v_heute) or (r.mahnstufe > 0 and r.mahnfrist >= v_heute) then
    raise exception using errcode = 'P0001', message = 'finanzen.mahnfrist_laeuft';
  end if;
  v_frist := v_heute + v_tage;
  update public.rechnungen set mahnstufe = r.mahnstufe + 1, gemahnt_am = v_heute, mahnfrist = v_frist where id = p_id;
  if r.zahlungsplan_id is not null then
    update public.zahlungsplan set mahnstufe = r.mahnstufe + 1, mahnfrist = v_frist where id = r.zahlungsplan_id;
  end if;
  perform intern.rechnung_ereignis(p_id, 'system', (r.mahnstufe + 1)::text || '. Mahnung per Post');
  return r.mahnstufe + 1;
end
$$;

-- 15. Fahrplan: Datum eines Schritts plausibel ---------------------------------------------------------------------
create or replace function public.projekt_schritt_setzen(p_projekt uuid, p_schluessel text, p jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  f public.projekt_fahrplan;
  v_stand text := nullif(p ->> 'stand', '');
  v_datum date := nullif(p ->> 'datum', '')::date;
begin
  select * into f from public.projekt_fahrplan where projekt_id = p_projekt and schluessel = p_schluessel;
  if not found then raise exception using errcode = 'P0001', message = 'projekt.schritt_unbekannt'; end if;
  if v_stand is not null and f.automatisch then
    raise exception using errcode = 'P0001', message = 'projekt.schritt_automatisch';
  end if;
  if v_stand is not null and v_stand not in ('offen', 'teilweise', 'erledigt', 'nicht_noetig') then
    raise exception using errcode = 'P0001', message = 'projekt.stand_ungueltig';
  end if;
  -- Datum nicht in der Zukunft und nicht lange vor dem Projekt (Prüfung 1.1.2027: «erledigt am 01.01.1900» stand so
  -- im Kundenportal). Übernommene Projekte (alt_id) dürfen ältere Daten haben, aber nicht vor 2000.
  if v_datum is not null and (
       v_datum > (now() at time zone 'Europe/Zurich')::date
       or v_datum < date '2000-01-01'
       or v_datum < (select (p.erstellt_am at time zone 'Europe/Zurich')::date - 365 from public.projekte p
                      where p.id = p_projekt and p.alt_id is null)) then
    raise exception using errcode = 'P0001', message = 'projekt.datum_ungueltig';
  end if;
  v_stand := coalesce(v_stand, f.gespeichert, f.stand);

  insert into public.projekt_schritte as ps (projekt_id, ablauf_schritt_id, schluessel, stand, frist, notiz, eingereicht_am, erledigt_am)
  values (p_projekt, f.ablauf_schritt_id, p_schluessel, v_stand,
          case when p ? 'frist' then nullif(p ->> 'frist', '')::date else f.eigene_frist end,
          case when p ? 'notiz' then nullif(trim(p ->> 'notiz'), '') else f.notiz end,
          case when v_stand = 'teilweise' then coalesce(v_datum, current_date) end,
          case when v_stand = 'erledigt' then coalesce(v_datum, current_date) end)
  on conflict (projekt_id, schluessel) do update set
    stand = excluded.stand,
    frist = excluded.frist,
    notiz = excluded.notiz,
    geloescht_am = null,
    eingereicht_am = case when excluded.stand = 'teilweise' then coalesce(v_datum, ps.eingereicht_am, current_date)
                          when excluded.stand = 'offen' then null else ps.eingereicht_am end,
    erledigt_am = case when excluded.stand = 'erledigt' then coalesce(v_datum, case when ps.stand = 'erledigt' then ps.erledigt_am end, current_date) end;

  if p_schluessel = 'material' and p ? 'stand' then
    update public.projekte set material_status = case v_stand when 'erledigt' then 'lager' when 'teilweise' then 'bestellt' end
     where id = p_projekt;
  end if;
end
$$;

-- 16. Wartungsvertrag: Beginn plausibel ----------------------------------------------------------------------------
-- Prüfung 1.1.2027: Beginn 01.01.1990 ergab «Nächste Wartung 1992» und eine Jahresrechnung rückwirkend. Ein neuer
-- Vertrag beginnt höchstens ein Jahr zurück; übernommene (alt_id) dürfen älter sein, aber nicht vor 2000.
/** Prüft den Vertragsbeginn eines Wartungsvertrags (neu: höchstens ein Jahr zurück, zwei Jahre voraus). */
create or replace function intern.wartung_beginn_pruefen() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  if new.start_am is null or (tg_op = 'UPDATE' and new.start_am is not distinct from old.start_am) then return new; end if;
  if new.start_am < date '2000-01-01' or new.start_am > v_heute + 730
     or (new.alt_id is null and new.start_am < v_heute - 365) then
    raise exception using errcode = 'P0001', message = 'wartung.beginn_ungueltig';
  end if;
  return new;
end
$$;
drop trigger if exists zz_beginn on public.wartungsvertraege;
create trigger zz_beginn before insert or update of start_am on public.wartungsvertraege
  for each row execute function intern.wartung_beginn_pruefen();

select intern.mandatslogik_einrichten();
