-- Kundenportal: Befunde der zweiten unabhängigen Prüfrunde (01.01.2027), Teil Datenbank.
--   1. Preise inkl. MWST auf 5 Rappen, wie im Werkvertrag (Portal zeigte 24'426.28, der Vertrag 24'426.30).
--   2. Fällt eine weitere unterschreibende Person weg, schliesst der Vertrag ab, wenn sonst alle unterschrieben haben.
--      Entfernen darf nur, wer den Werkvertrag auch freigeben darf.
--   3. «Ihre Offerte ist bereit», sobald eine Fassung im Portal liegt, auch wenn der Stand im Verkauf noch «in Arbeit» ist.
--   4. Eine verlorene Offerte verschwindet im Portal (Fassungen werden zurückgezogen).
--   5. Der Wunsch des Kunden steht in der Offert-Akte; die Glocke geht auch an die Person, die den Verkauf führt.
--   6. Der Freigabe-Dialog weiss von Anfang an, ob die Person freigeben darf.

-- 1 --------------------------------------------------------------------------------------------------------------
create or replace function intern.portal_inkl(p_rappen bigint) returns bigint
language sql stable security definer set search_path = '' as $$
  select (round(p_rappen * (1 + public.mwst_satz() / 100) / 5) * 5)::bigint
$$;

-- 2 --------------------------------------------------------------------------------------------------------------
create or replace function public.portal_unterzeichner_entfernen(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u public.portal_unterschriften;
  f public.dokument_fassungen;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into u from public.portal_unterschriften where id = p_id and geloescht_am is null;
  if not found or u.status <> 'offen' then raise exception using errcode = 'P0001', message = 'unterschrift.fest'; end if;
  select * into f from public.dokument_fassungen where id = u.fassung_id;
  -- Wer unterschreiben muss, entscheidet über die Gültigkeit des Vertrags: nur wer ihn auch freigeben darf.
  if f.art = 'werkvertrag' and not intern.hat_recht('admin')
     and not coalesce(cfg -> 'vertrag_freigabe', '[]') ? (select p.kuerzel from public.personen p where p.id = intern.meine_person_id()) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  update public.portal_unterschriften set status = 'entfallen' where id = p_id;
  perform intern.vermerke(u.kontakt_id, null, null,
    coalesce(f.titel, 'Dokument') || ', Fassung ' || f.fassung || ': ' || u.name || ' muss nicht mehr unterschreiben',
    jsonb_build_object('portal', true, 'fassung_id', f.id));
  -- Haben damit alle Übrigen unterschrieben, ist der Vertrag jetzt abgeschlossen.
  perform intern.portal_abschluss_pruefen(f.id);
end
$$;
revoke all on function public.portal_unterzeichner_entfernen(uuid) from public, anon;
grant execute on function public.portal_unterzeichner_entfernen(uuid) to authenticated;

-- 3 --------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION intern.portal_vorgaenge_fuer(p_zugang uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  z public.portal_zugaenge;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ziel integer := coalesce((select (wert ->> 'ziel_arbeitstage')::integer from public.einstellungen where schluessel = 'offerten'), 5);
  heute date := (now() at time zone 'Europe/Zurich')::date;
  r record;
  erg jsonb := '[]'::jsonb;
  phase text;
  station integer;
  rueck jsonb;
  objekt uuid;
  bis date;
  betreuer uuid;
begin
  select * into z from public.portal_zugaenge where id = p_zugang and geloescht_am is null;
  if not found then return erg; end if;
  select k.betreuer_id into betreuer from public.kontakte k where k.id = z.kontakt_id;
  for r in
    select v.id as v_id, v.objekt_id as v_objekt, v.stufe, v.termin_am, v.zur_offerte_am, v.interesse, v.zustaendig,
           v.erstellt_am as v_am,
           o.id as o_id, o.status as o_status, o.titel as o_titel, o.nachfassen_am, o.verantwortlich_id as o_person,
           p.id as p_id, p.titel as p_titel, p.bau_status, p.baubeginn, p.unterzeichnet_am, p.objekt_id as p_objekt,
           p.verantwortlich_id as p_person, p.erstellt_am as p_am,
           w.id as w_id, w.status as w_status, a.ibn_am
      from (
        select v.id as v_id, null::uuid as p_id from public.verkaufschancen v
         where v.kontakt_id = z.kontakt_id and v.mandant = z.mandant and v.geloescht_am is null
        union all
        -- Projekte ohne Anfrage (zum Beispiel übernommene Aufträge).
        select null::uuid, p.id from public.projekte p
         where p.kontakt_id = z.kontakt_id and p.mandant = z.mandant and p.geloescht_am is null and p.verkaufschance_id is null
           and not exists (select 1 from public.offerten o2 where o2.id = p.offerte_id and o2.verkaufschance_id is not null)
      ) q
      left join public.verkaufschancen v on v.id = q.v_id
      left join lateral (
        select o.* from public.offerten o
         where v.id is not null and o.verkaufschance_id = v.id and o.geloescht_am is null and o.status <> 'archiviert'
         order by (o.status = 'angenommen') desc, (o.status = 'offeriert') desc, o.erstellt_am desc limit 1) o on true
      left join lateral (
        select p.* from public.projekte p
         where p.geloescht_am is null and (p.id = q.p_id or p.verkaufschance_id = v.id or p.offerte_id = o.id)
         order by p.erstellt_am desc limit 1) p on true
      left join lateral (
        select w.* from public.werkvertraege w
         where w.geloescht_am is null and w.status <> 'storniert' and (w.projekt_id = p.id or w.offerte_id = o.id)
         order by w.erstellt_am desc limit 1) w on true
      left join lateral (
        select a.ibn_am from public.anlagen a
         where a.projekt_id = p.id and a.geloescht_am is null order by a.ibn_am desc nulls last limit 1) a on true
     order by coalesce(p.erstellt_am, v.erstellt_am) desc
  loop
    objekt := coalesce(r.p_objekt, r.v_objekt);
    -- Nur Vorhaben an Gebäuden, für die der Zugang eine gültige Rolle hat.
    continue when objekt is not null and not exists (
      select 1 from public.portal_rollen x
       where x.zugang_id = z.id and x.objekt_id = objekt and x.geloescht_am is null
         and (x.gueltig_bis is null or x.gueltig_bis >= current_date));
    -- Was nicht zustande kam, zeigt das Portal nicht.
    continue when r.p_id is null and (r.o_status = 'verloren' or r.stufe = 'kein_interesse'
                                      or (r.stufe = 'abgeschlossen' and r.o_id is null));
    rueck := null;
    if r.ibn_am is not null or r.bau_status = 'fertig' then
      phase := 'in_betrieb'; station := 6;
    elsif r.bau_status = 'ibn' then
      phase := 'abnahme'; station := 5;
    elsif r.bau_status = 'terminiert' and r.baubeginn is not null and r.baubeginn <= heute then
      phase := 'montage'; station := 4;
    elsif r.bau_status = 'terminiert' and r.baubeginn is not null then
      phase := 'montage_geplant'; station := 3;
      rueck := jsonb_build_object('art', 'montage', 'am', r.baubeginn);
    -- Gibt es einen Werkvertrag, zählt nur sein Stand: `projekte.unterzeichnet_am` setzt das CRM schon beim Anlegen
    -- des Auftrags, das wäre für den Kunden zu früh. Ohne Werkvertrag (übernommene Aufträge) gilt das Datum.
    elsif r.w_status = 'unterschrieben' or (r.w_id is null and r.unterzeichnet_am is not null) then
      phase := 'vorbereitung'; station := 3;
    elsif r.w_id is not null or r.o_status = 'angenommen' or r.p_id is not null then
      station := 2;
      phase := case when exists (
                 select 1 from public.dokument_fassungen f
                  where f.art = 'werkvertrag' and f.bezug_id = r.w_id and f.freigegeben_am is not null
                    and f.zurueckgezogen_am is null and f.geloescht_am is null)
               then 'vertrag_bereit' else 'vertrag_in_arbeit' end;
    elsif r.o_status = 'offeriert' then
      station := 1;
      phase := case when exists (
                 select 1 from public.dokument_fassungen f
                  where f.art = 'offerte' and f.bezug_id = r.o_id and f.freigegeben_am is not null
                    and f.zurueckgezogen_am is null and f.geloescht_am is null)
               then 'offerte_bereit' else 'offerte_gesendet' end;
      if r.nachfassen_am is not null and r.nachfassen_am >= heute then
        rueck := jsonb_build_object('art', 'melden', 'am', r.nachfassen_am);
      end if;
    elsif r.o_id is not null and exists (
            select 1 from public.dokument_fassungen f
             where f.art = 'offerte' and f.bezug_id = r.o_id and f.freigegeben_am is not null
               and f.zurueckgezogen_am is null and f.geloescht_am is null) then
      -- Die Offerte liegt schon im Portal, auch wenn der Stand im Verkauf noch «in Arbeit» ist.
      phase := 'offerte_bereit'; station := 1;
    elsif r.o_id is not null or r.stufe = 'zur_offerte' or (r.termin_am is not null and r.termin_am < now()) then
      phase := 'offerte_in_arbeit'; station := 1;
      if coalesce((cfg -> 'rueckmeldung' ->> 'offerte')::boolean, false) then
        bis := intern.arbeitstage_plus(
          coalesce(r.zur_offerte_am, (r.termin_am at time zone 'Europe/Zurich')::date, (r.v_am at time zone 'Europe/Zurich')::date), ziel);
        rueck := jsonb_build_object('art', 'melden', 'am', bis, 'spaetestens', true, 'ueberfaellig', bis < heute);
      end if;
    elsif r.termin_am is not null then
      phase := 'termin_vereinbart'; station := 0;
      rueck := jsonb_build_object('art', 'treffen', 'am', r.termin_am);
    else
      phase := 'anfrage'; station := 0;
    end if;
    erg := erg || jsonb_build_object(
      'id', coalesce(r.p_id, r.v_id), 'objekt_id', objekt, 'station', station, 'phase', phase,
      'titel', coalesce(nullif(trim(r.p_titel), ''), nullif(trim(r.o_titel), ''), (
        select string_agg(case when z.sprache = 'fr' then coalesce(a.text_fr, a.text_de) else a.text_de end, ', ' order by a.reihenfolge)
          from public.auswahlwerte a where a.liste = 'interesse' and a.schluessel = any (r.interesse))),
      'satz', coalesce(cfg -> 'phasen' -> phase ->> z.sprache, cfg -> 'phasen' -> phase ->> 'de'),
      'rueckmeldung', rueck,
      -- Im Auftrag die Projektleitung, davor die Betreuung des Kunden oder wer die Anfrage führt (nie der Innendienst,
      -- der die Offerte ausarbeitet: den kennt der Kunde nicht).
      'zustaendig', (
        select jsonb_build_object('name', x.name) from public.personen x
         where x.aktiv and x.geloescht_am is null
           and (x.id = r.p_person or x.id = betreuer or x.kuerzel = r.zustaendig or x.id = r.o_person)
         order by (x.id = r.p_person) desc, (x.id = betreuer) desc, (x.kuerzel = r.zustaendig) desc limit 1),
      'offerte_id', r.o_id, 'werkvertrag_id', r.w_id);
  end loop;
  return erg;
end
$function$;

-- 4 --------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION intern.portal_aus_offerte()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  jetzt boolean := new.status = 'offeriert' and new.geloescht_am is null;
  vorher boolean := tg_op = 'UPDATE' and old.status = 'offeriert' and old.geloescht_am is null;
begin
  if tg_op = 'INSERT' and new.alt_id is not null then return null; end if;
  -- Angenommen oder verloren nimmt den Satz nicht zurück: die Offerte lag ja bereit. Nur «zurück in Arbeit».
  if jetzt and not vorher then
    perform intern.portal_melde(new.mandant, true, 'offerte_bereit', new.kontakt_id, 'offerte:' || new.id,
      new.objekt_id, new.verkaufschance_id, null);
  elsif vorher and (new.status = 'in_arbeit' or new.geloescht_am is not null) then
    perform intern.portal_melde(new.mandant, false, 'offerte_bereit', new.kontakt_id, 'offerte:' || new.id);
  end if;
  -- Was nicht zustande kam, soll der Kunde nicht weiter als gültige Offerte sehen.
  if tg_op = 'UPDATE' and new.status = 'verloren' and old.status is distinct from 'verloren' then
    update public.dokument_fassungen
       set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Offerte nicht zustande gekommen'
     where art = 'offerte' and bezug_id = new.id and freigegeben_am is not null and zurueckgezogen_am is null
       and geloescht_am is null;
  end if;
  return null;
end
$function$;

-- 5 --------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.portal_offerte_wunsch(p_token text, p_id uuid, p_fassung uuid, p_auswahl text[], p_bemerkung text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  o public.offerten;
  f public.dokument_fassungen;
  alt public.portal_anliegen;
  wahl jsonb;
  auswahl text[] := coalesce(p_auswahl, '{}');
  bem text := nullif(trim(coalesce(p_bemerkung, '')), '');
  grund text;
  teile text;
  summe bigint;
  satz text;
  w jsonb;
  r jsonb;
  v_name text;
  v_aufgabe uuid;
  v_person uuid;
  v_vorher uuid;
  fr boolean;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 96));
  -- Dieselbe Sendung nochmals (Doppelklick, Funkloch): nichts Neues.
  select * into alt from public.portal_anliegen a
   where a.zugang_id = z_id and (a.id = p_id or a.wunsch ->> 'letzte_id' = p_id::text) limit 1;
  if found then
    return jsonb_build_object('ok', true, 'id', alt.id, 'doppelt', true, 'rueckmeldung_bis', alt.rueckmeldung_bis,
      'summe_inkl_rappen', alt.wunsch -> 'summe_inkl_rappen');
  end if;
  if exists (select 1 from public.portal_anliegen a where a.id = p_id) then
    raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt';
  end if;

  select * into z from public.portal_zugaenge where id = z_id;
  select x.* into f from intern.portal_dokumente_fuer(z_id) d join public.dokument_fassungen x on x.id = d.id
   where d.id = p_fassung and d.art = 'offerte';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if f.annahme_bis is not null and f.annahme_bis <= now() then
    raise exception using errcode = 'P0001', message = 'portal.offerte_abgelaufen';
  end if;
  select * into o from public.offerten where id = f.bezug_id and geloescht_am is null;
  if not found or o.portal_wahl ->> 'fassung_id' is distinct from f.id::text then
    raise exception using errcode = 'P0001', message = 'portal.wahl_aus';
  end if;
  -- Angenommen (auch im Portal bestellt) oder verloren: an der Auswahl gibt es nichts mehr zu wünschen.
  if o.status in ('angenommen', 'verloren') then raise exception using errcode = 'P0001', message = 'portal.offerte_zu'; end if;
  wahl := o.portal_wahl;
  if char_length(coalesce(bem, '')) > 500 then raise exception using errcode = 'P0001', message = 'portal.anliegen_text'; end if;
  grund := intern.portal_wahl_pruefen(wahl, auswahl);
  if grund <> '' then raise exception using errcode = 'P0001', message = 'portal.wahl_ungueltig'; end if;

  -- Ein Wunsch je Fassung ist offen: der zweite (auch von einer anderen Person am selben Haus) ändert den ersten.
  perform pg_advisory_xact_lock(hashtextextended('portal_wunsch:' || f.id, 0));
  select * into alt from public.portal_anliegen a
   where a.fassung_id = f.id and a.wunsch is not null and a.antwort is null and a.geloescht_am is null
   order by a.erstellt_am desc limit 1 for update;
  if alt.id is null and cardinality(auswahl) = 0 then
    raise exception using errcode = 'P0001', message = 'portal.wahl_leer';
  end if;

  fr := z.sprache = 'fr';
  select coalesce(string_agg(x ->> 'name' || ' (+ ' || intern.portal_chf((x ->> 'preis_inkl_rappen')::bigint) || ')', ', ' order by ord), ''),
         intern.portal_inkl((wahl ->> 'grund_rappen')::bigint) + coalesce(sum((x ->> 'preis_inkl_rappen')::bigint), 0)
    into teile, summe
    from jsonb_array_elements(wahl -> 'optionen') with ordinality as t(x, ord)
   where x ->> 'k' = any (auswahl);
  if summe is null then summe := intern.portal_inkl((wahl ->> 'grund_rappen')::bigint); end if;
  satz := case
    when cardinality(auswahl) = 0 and fr then 'Offre ' || o.nummer || ' : finalement sans option, telle que proposée.'
    when cardinality(auswahl) = 0 then 'Offerte ' || o.nummer || ': doch ohne Zusätze, so wie offeriert.'
    when fr then 'Souhait pour l''offre ' || o.nummer || ' (version ' || f.fassung || ') : avec ' || teile
                 || '. Nouveau prix selon le portail : ' || intern.portal_chf(summe) || ', TVA incluse.'
    else 'Wunsch zur Offerte ' || o.nummer || ' (Fassung ' || f.fassung || '): bitte mit ' || teile
         || '. Neuer Preis laut Portal: ' || intern.portal_chf(summe) || ', inkl. MWST.' end
    || case when bem is null then '' when fr then ' Remarque : ' || bem else ' Bemerkung: ' || bem end;
  w := jsonb_build_object('offerte_id', o.id, 'auswahl', to_jsonb(auswahl),
    'optionen', (select coalesce(jsonb_agg(x order by ord), '[]'::jsonb)
                   from jsonb_array_elements(wahl -> 'optionen') with ordinality as t(x, ord) where x ->> 'k' = any (auswahl)),
    'grund_inkl_rappen', intern.portal_inkl((wahl ->> 'grund_rappen')::bigint), 'summe_inkl_rappen', summe,
    'bemerkung', bem, 'letzte_id', p_id);
  select intern.kontaktname(k) into v_name from public.kontakte k where k.id = z.kontakt_id;

  if alt.id is not null then
    update public.portal_anliegen set text = satz, wunsch = w where id = alt.id;
    update public.aufgaben set text = satz where id = alt.aufgabe_id and erledigt_am is null;
    perform intern.vermerke(z.kontakt_id, o.verkaufschance_id, null, 'Wunsch im Kundenportal geändert: ' || left(satz, 500),
      jsonb_build_object('portal', true, 'anliegen_id', alt.id, 'offerte_id', o.id));
    perform intern.portal_vermerk(z_id, 'kunde', 'wunsch_geaendert', jsonb_build_object('id', alt.id));
    v_aufgabe := alt.aufgabe_id;
    r := jsonb_build_object('ok', true, 'id', alt.id, 'doppelt', false, 'geaendert', true, 'rueckmeldung_bis', alt.rueckmeldung_bis);
  else
    r := public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', satz, null, f.id);
    if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
    update public.portal_anliegen set wunsch = w where id = p_id;
    select a.aufgabe_id into v_aufgabe from public.portal_anliegen a where a.id = p_id;
  end if;

  -- Die Aufgabe gehört zur Offerte und zu der Person, die sie betreut. Wer die Glocke zur Nachricht schon hat,
  -- bekommt keine zweite; bei einem geänderten Wunsch läutet sie nochmals.
  select t.person_id into v_vorher from public.aufgaben t where t.id = v_aufgabe;
  update public.aufgaben
     set titel = left('Wunsch zur Offerte ' || o.nummer || ' (Kundenportal): ' || v_name, 200),
         person_id = coalesce(o.verantwortlich_id, person_id), bezug_tabelle = 'offerten', bezug_id = o.id
   where id = v_aufgabe
  returning person_id into v_person;
  if v_person is not null and (alt.id is not null or v_person is distinct from v_vorher) then
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (v_person, 'info', 'Wunsch zur Offerte ' || o.nummer || ': ' || v_name,
      'Souhait pour l''offre ' || o.nummer || ' : ' || v_name, left(satz, 300), left(satz, 300), '/tasks?aufgabe=' || v_aufgabe);
  end if;
  -- Auch wer den Verkauf führt, erfährt vom Wunsch (die Aufgabe bleibt bei der Person, die die Offerte betreut).
  perform intern.glocke(
    array(select p.id from public.personen p join public.verkaufschancen v on v.zustaendig = p.kuerzel
           where v.id = o.verkaufschance_id and p.aktiv and p.geloescht_am is null and p.id is distinct from v_person),
    'info', 'Wunsch zur Offerte ' || o.nummer || ': ' || v_name, 'Souhait pour l''offre ' || o.nummer || ' : ' || v_name,
    left(satz, 300), left(satz, 300), '/quotes?offerte=' || o.id);
  return r || jsonb_build_object('summe_inkl_rappen', summe);
end
$function$;

CREATE OR REPLACE FUNCTION public.offerte_portal_wahl(p_offerte uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  f uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  return jsonb_build_object(
    'optionen', intern.portal_optionen(p_offerte),
    'braucht', coalesce(o.portal_wahl -> 'braucht', '{}'::jsonb),
    'nicht_mit', coalesce(o.portal_wahl -> 'nicht_mit', '[]'::jsonb),
    'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb),
    -- Varianten derselben Art gehen nie zusammen, ausser der Berater hat das Paar ausdrücklich erlaubt.
    'gleiche_art', intern.portal_gleiche_art(intern.portal_optionen(p_offerte)),
    'zusammen', coalesce(o.portal_wahl -> 'zusammen', '[]'::jsonb),
    'fassung_id', f,
    -- Gilt nur für genau die Fassung, für die sie freigeschaltet wurde.
    'aktiv', f is not null and coalesce(o.portal_wahl ->> 'fassung_id' = f::text, false),
    'geprueft_am', o.portal_wahl -> 'geprueft_am',
    'grund_inkl_rappen', intern.portal_inkl(o.betrag_rappen),
    'vertrag', intern.portal_vertrag_fuer_berater(o, f),
    -- Der letzte Wunsch des Kunden aus dem Portal, solange ihn niemand beantwortet hat.
    'wunsch', (select jsonb_build_object('am', a.erstellt_am, 'text', a.text, 'auswahl', a.wunsch -> 'auswahl',
                      'aufgabe_id', a.aufgabe_id, 'offen', a.beantwortet_am is null)
                 from public.portal_anliegen a
                where a.wunsch ->> 'offerte_id' = o.id::text and a.geloescht_am is null
                order by a.erstellt_am desc limit 1));
end
$function$;

-- 6 --------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.portal_fassung_zeichner(p_art text, p_bezug uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  b record;
  ich uuid := intern.meine_person_id();
begin
  if ich is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into b from intern.portal_bezug(p_art, p_bezug);
  if b.kontakt_id is null or p_art <> 'werkvertrag' then
    return jsonb_build_object('noetig', false, 'personen', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'noetig', intern.portal_vertrag_an(b.mandant),
    -- Darf die Person überhaupt freigeben? Sonst sagt es der Dialog gleich und nennt, wer es darf.
    'darf', intern.hat_recht('admin') or coalesce((select wert -> 'vertrag_freigabe' from public.einstellungen
                                                   where schluessel = 'portal'), '[]') ? (select p.kuerzel from public.personen p where p.id = ich),
    'freigeber', coalesce((select jsonb_agg(p.name order by p.name) from public.personen p
                            where p.aktiv and p.geloescht_am is null and p.mandate @> array[b.mandant]
                              and (coalesce((select wert -> 'vertrag_freigabe' from public.einstellungen where schluessel = 'portal'), '[]') ? p.kuerzel
                                   or 'admin' = any (p.rechte))), '[]'::jsonb),
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'ich', p.id = ich,
               'hinterlegt', intern.unterschrift_hinterlegt(p.id), 'bereit', intern.portal_unterschrift_bereit(p.id)) order by p.name)
        from public.personen p where intern.portal_darf_zeichnen(p.id, b.mandant)), '[]'::jsonb));
end
$function$;

-- 7 --------------------------------------------------------------------------------------------------------------
-- Empfangsbeleg per E-Mail für Frage, Nachricht, Störung und Mangel: genau einmal je Meldung. Die Mail nennt, was
-- eingegangen ist, bis wann wir uns melden und die Telefonnummer für Dringendes. Ohne Link und ohne den Text des
-- Kunden. Gedeckt durch Chris' Auswahl vom 29.12.2026 («Nur Anmelde-Codes und Empfangsbelege» gehen von selbst).
create or replace function public.portal_anliegen_empfang(p_token text, p_anliegen uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  a public.portal_anliegen;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  select * into a from public.portal_anliegen x where x.id = p_anliegen and x.zugang_id = z_id and x.geloescht_am is null;
  if not found or z.status <> 'aktiv' or a.art not in ('frage', 'nachricht', 'stoerung', 'mangel') then
    return jsonb_build_object('senden', false);
  end if;
  perform pg_advisory_xact_lock(hashtext('empfang:' || z_id::text || ':' || p_anliegen::text));
  if exists (select 1 from intern.portal_protokoll p
              where p.zugang_id = z_id and p.was = 'empfang_mail' and p.details ->> 'anliegen_id' = p_anliegen::text) then
    return jsonb_build_object('senden', false);
  end if;
  perform intern.portal_vermerk(z_id, 'system', 'empfang_mail', jsonb_build_object('anliegen_id', p_anliegen));
  return jsonb_build_object(
    'senden', true, 'an', z.email, 'sprache', z.sprache,
    'name', (select intern.kontaktname(k) from public.kontakte k where k.id = z.kontakt_id),
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'art', a.art, 'am', a.erstellt_am, 'bis', a.rueckmeldung_bis,
    'nummer', (select nullif(s.nummer, '') from public.service_faelle s where s.id = a.service_fall_id),
    'telefon', intern.portal_kontakt(z.mandant, z.sprache) ->> 'telefon');
end
$$;
revoke execute on function public.portal_anliegen_empfang(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_anliegen_empfang(text, uuid) to service_role;

-- ---------- 8. Langer Dateiname: die Endung bleibt ----------
-- Befund: Ein Name über 120 Zeichen wurde hart abgeschnitten, «.pdf» ging verloren.
/** Dateiname ohne Pfad und Steuerzeichen, höchstens 120 Zeichen; die Endung bleibt erhalten. Leer wird «Datei». */
create or replace function intern.portal_dateiname(p_name text) returns text
language sql immutable set search_path = '' as $$
  with n as (
    select trim(regexp_replace(regexp_replace(coalesce(p_name, ''), '^.*[/\\]', ''),
             '[[:cntrl:]<>:"|?*]', '', 'g')) as name
  ), t as (
    select name, coalesce(substring(name from '(\.[A-Za-z0-9]{1,8})$'), '') as endung from n
  )
  select coalesce(nullif(case when length(name) <= 120 then name
           else rtrim(left(name, 120 - length(endung))) || endung end, ''), 'Datei')
    from t
$$;

-- ---------- 9. Dieselben Wörter überall: «unterschrieben», «E-Mail» ----------
-- Nur wo noch der alte Wortlaut steht; was die Firma selbst angepasst hat, bleibt.
update public.einstellungen
   set wert = jsonb_set(wert, '{ereignisse,vertrag_unterzeichnet}',
         '{"de": "Ihr Werkvertrag ist unterschrieben.", "fr": "Votre contrat d’entreprise est signé."}'::jsonb)
 where schluessel = 'portal'
   and wert #>> '{ereignisse,vertrag_unterzeichnet,de}' = 'Ihr Werkvertrag ist unterzeichnet.';

update public.einstellungen
   set wert = jsonb_set(wert, '{einladung,de,text}', to_jsonb(replace(wert #>> '{einladung,de,text}',
         'Sie melden sich mit dieser Mail-Adresse an und erhalten jedes Mal einen Code per Mail.',
         'Sie melden sich mit dieser E-Mail-Adresse an und erhalten jedes Mal einen Code per E-Mail.')))
 where schluessel = 'portal'
   and wert #>> '{einladung,de,text}' like '%dieser Mail-Adresse an und erhalten jedes Mal einen Code per Mail.%';

select intern.mandatslogik_einrichten();
