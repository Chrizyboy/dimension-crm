-- Kundenportal: Befunde der unabhängigen Nachprüfung vom 2.1.2027 (Runde 6).
--
-- 1. Eine Anfrage, deren Offerte ohne Verknüpfung zur Anfrage angelegt und angenommen wurde, blieb im Portal als
--    zweites Vorhaben «Beratung» mit dem alten Termin stehen, auch nach Unterschrift und Inbetriebnahme.
--    `intern.portal_lead_ueberholt` erkennt das; Vorhaben und Termin einer solchen Anfrage erscheinen nicht mehr.
-- 2. Ein Terminwunsch («Der Termin passt nicht») blieb für immer «bei uns eingegangen, wir melden uns bis …».
--    Ist der Termin vorbei, verschoben oder die Anfrage weiter, gilt der Wunsch als erledigt. Die Seite bekommt
--    dazu den Termin (`zum_termin`), damit sie keine Antwort nach dem Termin verspricht.
-- 3. «Störung melden» gab es schon, sobald ein Auftrag bestand, also bevor etwas gebaut war. Neu wie beim Mangel:
--    erst wenn gebaut wird oder wurde, oder wenn eine Anlage steht.
-- 4. Vor der Unterschrift standen die Raten nur im PDF, wenn noch kein Projekt mit Zahlungsplan bestand. Die Sicht
--    gibt zu jedem Werkvertrag die Raten (gerechnet wie beim Auftrag, `zahlungsplan_vorschlag`) und den Gegenstand mit.
-- 5. Richtofferte: Das Portal zeigt je Variante genau die Zahlen des PDF («Ihre Investition», Bandbreite), sobald die
--    Variante sie trägt (`investitionRappen`, `vonRappen`, `bisRappen`); vorher wich der gerechnete Betrag vom PDF ab.

/**
 * Ist diese Anfrage in einem Auftrag aufgegangen, der nicht mit ihr verknüpft ist? Ja, wenn sie selbst weder Offerte
 * noch Projekt hat und derselbe Kunde am selben Gebäude seit der Anfrage eine angenommene Offerte oder ein Projekt
 * ohne Anfrage bekommen hat. Eine neue Anfrage eines Kunden, der schon eine Anlage hat, ist davon nicht betroffen.
 */
create or replace function intern.portal_lead_ueberholt(p_lead uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.verkaufschancen v
     where v.id = p_lead
       and not exists (select 1 from public.offerten o where o.verkaufschance_id = v.id and o.geloescht_am is null)
       and not exists (select 1 from public.projekte p where p.verkaufschance_id = v.id and p.geloescht_am is null)
       and (exists (select 1 from public.offerten o
                     where o.kontakt_id = v.kontakt_id and o.mandant = v.mandant and o.geloescht_am is null
                       and o.verkaufschance_id is null and o.status = 'angenommen' and o.erstellt_am >= v.erstellt_am
                       and (o.objekt_id is null or v.objekt_id is null or o.objekt_id = v.objekt_id))
            or exists (select 1 from public.projekte p
                        where p.kontakt_id = v.kontakt_id and p.mandant = v.mandant and p.geloescht_am is null
                          and p.verkaufschance_id is null and p.erstellt_am >= v.erstellt_am
                          and (p.objekt_id is null or v.objekt_id is null or p.objekt_id = v.objekt_id))))
$$;
revoke all on function intern.portal_lead_ueberholt(uuid) from public, anon, authenticated;

/**
 * Die Raten eines Werkvertrags, wie sie beim Auftrag entstehen (ganze Franken, letzte Rate = Rest). Kann die Regel
 * nicht gerechnet werden (unbekannte Bedingung, fehlende Anzahlung), bleibt die Stelle leer statt die Seite zu stören.
 */
create or replace function intern.portal_vertrag_raten(p_betrag bigint, p_zahlung jsonb, p_sprache text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(p_betrag, 0) <= 0 then return null; end if;
  return (select jsonb_agg(jsonb_build_object('text', t.bezeichnung, 'betrag_rappen', t.betrag_rappen) order by t.nr)
            from public.zahlungsplan_vorschlag(p_betrag, coalesce(p_zahlung, '{}'::jsonb), coalesce(p_sprache, 'de'), null, null) t);
exception when others then
  return null;
end
$$;
revoke all on function intern.portal_vertrag_raten(bigint, jsonb, text) from public, anon, authenticated;


CREATE OR REPLACE FUNCTION intern.portal_termin_lead(p_zugang uuid, p_termin uuid)
 RETURNS verkaufschancen
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select v.* from public.verkaufschancen v
    join public.portal_zugaenge z on z.id = p_zugang and z.geloescht_am is null
   where v.id = p_termin and v.kontakt_id = z.kontakt_id and v.mandant = z.mandant and v.geloescht_am is null
     and v.stufe in ('termin_vereinbart', 'zur_offerte') and v.termin_am > now()
     and not intern.portal_lead_ueberholt(v.id)
     and (v.objekt_id is null or exists (
            select 1 from public.portal_rollen r
             where r.zugang_id = z.id and r.objekt_id = v.objekt_id and r.geloescht_am is null
               and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())))
$function$;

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
    -- Eine Anfrage ohne eigene Offerte, die in einem nicht verknüpften Auftrag aufgegangen ist, steht nicht daneben.
    continue when r.p_id is null and r.o_id is null and intern.portal_lead_ueberholt(r.v_id);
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

CREATE OR REPLACE FUNCTION intern.portal_darf_melden(p_zugang uuid, p_art text, p_objekt uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when p_art in ('frage', 'nachricht') then true
    when p_objekt is null then false
    when not exists (select 1 from public.portal_rollen r
                      where r.zugang_id = p_zugang and r.objekt_id = p_objekt and r.geloescht_am is null
                        and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())) then false
    -- Störung: am Gebäude steht eine Anlage von uns, oder wir bauen dort oder haben gebaut.
    when p_art = 'stoerung' then
      exists (select 1 from public.anlagen a where a.objekt_id = p_objekt and a.geloescht_am is null)
      or exists (select 1 from public.projekte p
                  where p.objekt_id = p_objekt and p.geloescht_am is null and p.status in ('im_bau', 'abgeschlossen'))
    -- Mangel: verbindlich, darum nur wer auch Verträge bestätigen darf, und erst wenn gebaut wird oder wurde.
    when p_art = 'mangel' then
      intern.portal_darf_unterschreiben(p_zugang, p_objekt)
      and exists (select 1 from public.projekte p
                   where p.objekt_id = p_objekt and p.geloescht_am is null and p.status in ('im_bau', 'abgeschlossen'))
    else false end
$function$;

CREATE OR REPLACE FUNCTION intern.portal_anliegen_zeile(a portal_anliegen, p_zugang uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'id', a.id, 'art', a.art, 'zweck', a.zweck, 'text', a.text, 'am', a.erstellt_am, 'fassung_id', a.fassung_id, 'objekt_id', a.objekt_id,
    'zu_id', a.zu_id,
    'ich', a.zugang_id is not distinct from p_zugang,
    'von', (select intern.kontaktname(k) from public.portal_zugaenge z join public.kontakte k on k.id = z.kontakt_id
             where z.id = a.zugang_id),
    -- Eine Rückfrage hat ihren eigenen Stand (offen oder beantwortet), auch wenn sie zu einem Service-Fall gehört.
    'stand', case
      -- Ein Terminwunsch ist erledigt, sobald der Termin vorbei oder verschoben ist.
      when tw.vorbei and a.antwort is null and a.zu_id is null then 'erledigt'
      when a.zu_id is not null then case when a.antwort is not null then 'beantwortet' else 'offen' end
      when f.id is not null and f.status = 'erledigt' then 'erledigt'
      when f.id is not null and f.status <> 'neu' then 'in_arbeit'
      when a.antwort is not null then 'beantwortet'
      else 'offen' end,
    'nummer', case when a.zu_id is null then f.nummer end, 'termin_am', case when a.zu_id is null then f.termin_am end,
    'rueckmeldung_bis', a.rueckmeldung_bis, 'zum_termin', tw.termin_am,
    'ueberfaellig', not coalesce(tw.vorbei, false) and a.antwort is null and (f.id is null or f.status = 'neu' or a.zu_id is not null)
                    and a.rueckmeldung_bis < intern.heute_zuerich(),
    'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
    'beantwortet_von', (select x.name from public.personen x where x.id = a.beantwortet_von),
    -- Fotos zur Meldung: nur wer sie geschickt hat (im Portal) oder das Büro (ohne Zugang) sieht die Namen.
    'anhaenge', coalesce((
      select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name) order by u.fertig_am, u.id)
        from public.portal_uploads u
       where u.anliegen_id = a.id and u.stand = 'da' and u.geloescht_am is null
         and (p_zugang is null or u.zugang_id = p_zugang)), '[]'::jsonb))
    from (select 1) eins
    left join public.service_faelle f on f.id = a.service_fall_id and f.geloescht_am is null
    -- Gehört die Meldung zu einem Termin («passt nicht»)? Dann mit dem Termin und ob er noch ansteht.
    left join lateral (
      select pt.termin_am,
             (pt.termin_am <= now() or lv.id is null or lv.termin_am is distinct from pt.termin_am
              or lv.stufe not in ('termin_vereinbart', 'zur_offerte') or intern.portal_lead_ueberholt(lv.id)) as vorbei
        from public.portal_termine pt
        left join public.verkaufschancen lv on lv.id = pt.verkaufschance_id and lv.geloescht_am is null
       where pt.verschieben_anliegen_id = a.id and pt.geloescht_am is null
       limit 1) tw on true
$function$;

CREATE OR REPLACE FUNCTION intern.portal_sicht_mit_dokumenten(p_zugang uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             -- Richtofferte: ein Richtpreis, nicht bestellbar. Dazu die letzte Terminanfrage, damit die Seite
             -- «angefragt am …» zeigt statt den Knopf ein zweites Mal.
             'offerte_id', ro.id, 'richtpreis', case when ro.richtofferte then true end,
             -- Werkvertrag: der Werklohn inkl. MWST, damit er vor der Unterschrift auf der Seite steht, auch wenn noch
             -- kein Projekt mit Zahlungsplan besteht.
             'werklohn_rappen', wv.betrag_rappen,
             -- Dazu die Raten und der Gegenstand, damit beides vor der Unterschrift auf der Seite steht.
             'raten', case when wv.id is not null
                           then intern.portal_vertrag_raten(wv.betrag_rappen, wv.angaben -> 'zahlung', z.sprache) end,
             'gegenstand', nullif(trim(wv.angaben ->> 'gegenstand'), ''),
             'termin_anfrage', case when ro.richtofferte then (
               select jsonb_build_object('am', a.erstellt_am, 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis)
                 from public.portal_anliegen a
                 join public.dokument_fassungen af on af.id = a.fassung_id
                where a.zweck = 'termin' and af.bezug_id = ro.id and a.geloescht_am is null
                order by a.erstellt_am desc limit 1) end,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', kann.ja,
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'zeichnung', coalesce((uc.cfg ->> 'zeichnung')::boolean, false),
                 'fuer_halora', (select p.name from public.personen p
                                  where p.id = intern.portal_zeichner_von(d.id) and intern.portal_unterschrift_bereit(p.id)),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
                 || case when kann.ja then jsonb_build_object('code', intern.portal_code_stand(p_zugang, d.id)) else '{}'::jsonb end
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      left join public.dokument_fassungen df on df.id = d.id and d.art = 'offerte'
      left join public.offerten ro on ro.id = df.bezug_id
      left join public.dokument_fassungen wf on wf.id = d.id and d.art = 'werkvertrag'
      left join public.werkvertraege wv on wv.id = wf.bezug_id and wv.geloescht_am is null
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true
      cross join lateral (select d.offen and coalesce(ich.status, 'offen') = 'offen'
                                 and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)) as ja) kann),
    '[]'))
$function$;

CREATE OR REPLACE FUNCTION intern.portal_varianten_fuer(p_zugang uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('varianten', coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'fassung_id', d.id, 'richtpreis', case when o.richtofferte then true end,
             'gewaehlt', (select x ->> 'k' from jsonb_array_elements(intern.portal_varianten_kurz(o)) x
                           where x ->> 'k' = o.variante and not o.richtofferte),
             'fest', nullif(intern.portal_variante_fest(o, d.annahme_bis), ''),
             'mwst', public.mwst_satz(),
             'liste', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                'k', x ->> 'k', 'titel', nullif(trim(x ->> 'titel'), ''),
                                'kwp', case when coalesce(x ->> 'kwp', '') ~ '^[0-9]+([.][0-9]+)?$' then (x ->> 'kwp')::numeric end,
                                'batterie', nullif(trim(x ->> 'batterie'), ''),
                                'text', nullif(left(trim(x ->> 'text'), 600), ''),
                                -- Richtofferte: genau die Zahlen des PDF («Ihre Investition» auf ganze Franken, Bandbreite),
                                -- sobald die Variante sie trägt; sonst wie bisher aus dem Betrag exkl. MWST gerechnet.
                                'preis_inkl_rappen', case
                                  when x ->> 'quelle' = 'richtofferte' and coalesce(x ->> 'investitionRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                    then (round((x ->> 'investitionRappen')::numeric / 100) * 100)::bigint
                                  when coalesce(x ->> 'betrag_rappen', '') ~ '^[1-9][0-9]{0,11}$'
                                    then intern.portal_inkl((x ->> 'betrag_rappen')::bigint) end,
                                'wie_pdf', case when x ->> 'quelle' = 'richtofferte'
                                                 and coalesce(x ->> 'investitionRappen', '') ~ '^[1-9][0-9]{0,11}$' then true end,
                                'von_rappen', case when x ->> 'quelle' = 'richtofferte'
                                                    and coalesce(x ->> 'investitionRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                    and coalesce(x ->> 'vonRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                    and coalesce(x ->> 'bisRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                   then (x ->> 'vonRappen')::bigint end,
                                'bis_rappen', case when x ->> 'quelle' = 'richtofferte'
                                                    and coalesce(x ->> 'investitionRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                    and coalesce(x ->> 'vonRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                    and coalesce(x ->> 'bisRappen', '') ~ '^[1-9][0-9]{0,11}$'
                                                   then (x ->> 'bisRappen')::bigint end,
                                'pdf', case when exists (
                                         select 1 from public.dokumente k
                                          where k.id::text = x ->> 'dokument_id' and k.geloescht_am is null
                                            and k.bezug_tabelle = 'offerten' and k.bezug_id = o.id and k.mandant = o.mandant
                                            and k.speicher = 'intern' and k.speicher_pfad is not null
                                            and k.mime_typ = 'application/pdf') then true end)) order by n)
                         from jsonb_array_elements(o.varianten) with ordinality as e(x, n)
                        where nullif(trim(coalesce(x ->> 'k', '')), '') is not null)))
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten o on o.id = f.bezug_id and o.geloescht_am is null
     where d.art = 'offerte' and d.offen and jsonb_array_length(intern.portal_varianten_kurz(o)) > 1), '[]'::jsonb))
$function$;

select intern.mandatslogik_einrichten();
