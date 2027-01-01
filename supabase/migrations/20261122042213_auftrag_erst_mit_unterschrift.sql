-- Chris 1.1.2027 (zwei Karten aus der Prüfung):
-- 1. «Erst mit der Unterschrift»: Ein Werkvertrag wird zuerst nur vorbereitet (auftrag_vorbereiten). Projekt,
--    Datum «Unterschrieben» und Raten entstehen erst, wenn die letzte Unterschrift da ist: im Portal
--    (portal_abschluss_pruefen) oder von Hand eingetragen (werkvertrag_status 'unterschrieben'). Bis dahin zeigt
--    der Vertrag den Zahlungsplan als Vorschau ohne Fälligkeiten.
-- 2. «Nur verbindliche Offerte»: Eine Richtofferte trägt das Merkmal `richtofferte`, hat kein «annehmbar bis»,
--    kann nicht angenommen werden, und aus ihr entsteht weder Auftrag noch Werkvertrag.

alter table public.offerten add column if not exists richtofferte boolean not null default false;
comment on column public.offerten.richtofferte is 'Unverbindliche Richtofferte: nie angenommen, kein Werkvertrag daraus';
-- Bisherige Richtofferten aus dem Fenster «Richtofferte» tragen deren Titel; entschiedene bleiben, wie sie sind.
update public.offerten set richtofferte = true
 where titel in ('Richtofferte', 'Offre indicative') and status in ('in_arbeit', 'offeriert')
   and eturnity_id is null and stueckliste is null;

/** Sperrt «angenommen» für eine Richtofferte, egal über welchen Weg (Akte, Pipeline, Auftrag, Portal). */
create or replace function intern.richtofferte_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.richtofferte and (new.status = 'angenommen' or new.entscheid = 'angenommen')
     and (tg_op = 'INSERT' or old.status is distinct from new.status or old.entscheid is distinct from new.entscheid
          or not old.richtofferte) then
    raise exception using message = 'offerte.richtofferte';
  end if;
  return new;
end
$$;
create trigger richtofferte_pruefen before insert or update of status, entscheid, richtofferte on public.offerten
  for each row execute function intern.richtofferte_pruefen();

/**
 * Kommt die definitive Offerte aus Eturnity in denselben Datensatz (Eturnity-Nummer oder Stückliste), ist sie
 * verbindlich: das Merkmal Richtofferte fällt weg. Läuft vor der Prüfung oben (Name «a_…» sortiert zuerst).
 */
create or replace function intern.richtofferte_verbindlich() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.richtofferte and ((new.eturnity_id is not null and new.eturnity_id is distinct from old.eturnity_id)
       or (new.stueckliste is not null and new.stueckliste is distinct from old.stueckliste)) then
    new.richtofferte := false;
    if new.status = 'offeriert' and new.gueltig_bis is null and new.angebot_am is not null then
      new.gueltig_bis := new.angebot_am + coalesce((intern.offerten_cfg() ->> 'gueltig_tage')::int, 30);
    end if;
  end if;
  return new;
end
$$;
create trigger a_richtofferte_verbindlich before update of eturnity_id, stueckliste on public.offerten
  for each row execute function intern.richtofferte_verbindlich();

/** Ein neues Projekt zu einer Offerte hängt den vorbereiteten Werkvertrag an (auch bei «Auftrag erstellen» nach Portal-Unterschrift). */
create or replace function intern.projekt_vertrag_verbinden() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.werkvertraege set projekt_id = new.id
   where offerte_id = new.offerte_id and projekt_id is null and status <> 'storniert' and geloescht_am is null;
  return null;
end
$$;
create trigger vertrag_verbinden after insert on public.projekte
  for each row when (new.offerte_id is not null) execute function intern.projekt_vertrag_verbinden();

/** Kein Werkvertrag zu einer Richtofferte. */
create or replace function intern.werkvertrag_richtofferte() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.offerten where id = new.offerte_id and richtofferte) then
    raise exception using message = 'offerte.richtofferte';
  end if;
  return new;
end
$$;
create trigger richtofferte_pruefen before insert or update of offerte_id on public.werkvertraege
  for each row when (new.offerte_id is not null) execute function intern.werkvertrag_richtofferte();

/**
 * Zahlungsplan eines vorbereiteten Vertrags (noch ohne Projekt): Raten wie später, aber ohne Fälligkeit, weil sie
 * erst ab der Unterschrift laufen. Eine unvollständige Bedingung ergibt eine leere Liste statt eines Fehlers.
 */
create or replace function intern.vertrag_plan_vorschau(p_wert bigint, p_zahlung jsonb, p_sprache text) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if p_wert is null or p_wert <= 0 or p_zahlung is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('bezeichnung', z.bezeichnung, 'betrag_rappen', z.betrag_rappen,
                                                       'faellig_am', null, 'bezahlt_am', null) order by z.nr)
                     from public.zahlungsplan_vorschlag(p_wert, p_zahlung, coalesce(p_sprache, 'de'), current_date) z),
                  '[]'::jsonb);
exception when others then
  return '[]'::jsonb;
end
$$;
grant execute on function intern.vertrag_plan_vorschau(bigint, jsonb, text) to authenticated;

/**
 * Werkvertrag vorbereiten (ohne Projekt und Raten): prüft wie auftrag_erstellen, speichert Wert, Sprache, Standort,
 * Bedingung und Angaben am Vertrag. Die Offerte bleibt, wie sie ist, bis der Kunde unterschrieben hat.
 * Gibt den Werkvertrag zurück.
 */
create or replace function public.auftrag_vorbereiten(p_offerte uuid, p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  o public.offerten;
  std uuid;
  spr text;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  wert bigint := nullif(p ->> 'vertragswert_rappen', '')::bigint;
  ang jsonb := case when p ? 'angaben' then intern.werkvertrag_angaben(p -> 'angaben') end;
  wv public.werkvertraege;
  firma uuid;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if o.status in ('verloren', 'archiviert') then raise exception using message = 'auftrag.offerte_verloren'; end if;
  if o.richtofferte then raise exception using message = 'offerte.richtofferte'; end if;
  if wert is null or wert <= 0 then raise exception using message = 'auftrag.wert_fehlt'; end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  perform 1 from public.zahlungsplan_vorschlag(wert, zahlung, 'de', current_date);
  std := coalesce(nullif(p ->> 'standort_id', '')::uuid, o.standort_id);
  spr := coalesce(nullif(p ->> 'sprache', ''), (select sprache from public.standorte where id = std), o.sprache);
  select firma_id into firma from public.standorte where id = std;
  firma := intern.firma_im_mandat(firma, o.mandant);

  select * into wv from public.werkvertraege
   where offerte_id = o.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
  if wv.id is null then
    insert into public.werkvertraege (nummer, offerte_id, kontakt_id, firma_id, sprache, betrag_rappen, status,
                                      erstellt_datum, angaben)
    values (case when exists (select 1 from public.werkvertraege where nummer = o.nummer)
                 then o.nummer || '-' || (select count(*) + 1 from public.werkvertraege where nummer like o.nummer || '%')
                 else o.nummer end,
            o.id, o.kontakt_id, firma, spr, wert, 'erstellt', current_date,
            coalesce(ang, '{}') || jsonb_build_object('zahlung', zahlung, 'standort_id', std))
    returning * into wv;
  elsif wv.status in ('entwurf', 'erstellt', 'versendet') then
    ang := coalesce(ang, intern.werkvertrag_angaben(wv.angaben)) || jsonb_build_object('zahlung', zahlung, 'standort_id', std);
    update public.werkvertraege
       set firma_id = firma, sprache = spr, betrag_rappen = wert, angaben = ang,
           version = case when wv.status = 'versendet' or betrag_rappen is distinct from wert
                            or sprache is distinct from spr or angaben is distinct from ang
                          then version + 1 else version end,
           status = 'erstellt', versendet_am = null, erstellt_datum = current_date
     where id = wv.id;
  else
    raise exception using message = 'auftrag.vertrag_unterschrieben';
  end if;

  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
    format('Werkvertrag vorbereitet: %s · CHF %s inkl. MWST (Projekt entsteht mit der Unterschrift)',
           o.nummer, to_char(wert / 100.0, 'FM999G999G990D00')),
    jsonb_build_object('offerte_id', o.id, 'werkvertrag_id', wv.id, 'kondition', kond));
  return wv.id;
end
$$;
revoke execute on function public.auftrag_vorbereiten(uuid, jsonb) from public, anon;
grant execute on function public.auftrag_vorbereiten(uuid, jsonb) to authenticated;

CREATE OR REPLACE FUNCTION intern.offerte_vor_senden()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cfg jsonb := intern.offerten_cfg();
  import boolean := auth.uid() is null and new.alt_id is not null and new.alt_daten is distinct from old.alt_daten;
begin
  if new.rabatt_prozent is distinct from old.rabatt_prozent and old.freigabe is not null then
    new.freigabe := null;
  end if;
  if import then
    return new;
  end if;
  if new.status = 'offeriert' and old.status is distinct from 'offeriert' then
    if auth.uid() is not null and new.freigabe is null and intern.offerte_freigabe_grund(new) is not null then
      raise exception using message = 'offerte.freigabe_fehlt';
    end if;
  end if;
  if new.status = 'offeriert' and new.angebot_am is not null
     and (old.status is distinct from 'offeriert' or new.angebot_am is distinct from old.angebot_am) then
    -- «gesendet» markiert Offerten mit Nachfass-Plan; ein Datum in der Zukunft heisst dann nicht «vertagt».
    new.nachfass_schritt := 0;
    new.nachfass_ergebnis := 'gesendet';
    if new.nachfassen_am is null then
      new.nachfassen_am := new.angebot_am + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage());
    end if;
    -- Eine Richtofferte ist unverbindlich: kein «annehmbar bis» (Chris 1.1.2027).
    if new.richtofferte then
      new.gueltig_bis := null;
    elsif new.gueltig_bis is null or new.angebot_am is distinct from old.angebot_am then
      new.gueltig_bis := new.angebot_am + coalesce((cfg ->> 'gueltig_tage')::int, 30);
    end if;
  end if;
  if new.status = 'offeriert' and new.angebot_am is not null and new.nachfassen_am is null
     and old.nachfassen_am is not null then
    -- Nur wenn diese Änderung das Datum leert («Versendet» nochmals, Stand «Offeriert» aus «Vertagt»): das
    -- Nachfassen steht wieder nach dem Plan-Schritt, frühestens heute. Alte Offerten ohne Datum (Import) und
    -- Änderungen an anderen Feldern bleiben unberührt; Schritt und letztes Ergebnis bleiben stehen.
    new.nachfassen_am := greatest(
      new.angebot_am + coalesce(intern.nachfass_tag(coalesce(new.nachfass_schritt, 0)), intern.nachfassen_tage()),
      current_date);
    -- Ohne Ergebnis hiesse ein Datum in der Zukunft «Vertagt» (intern.stand_offerte); es ist aber gesendet.
    new.nachfass_ergebnis := coalesce(new.nachfass_ergebnis, 'gesendet');
  end if;
  if new.status = 'offeriert' and old.status is distinct from 'offeriert' and new.verkaufschance_id is not null then
    update public.verkaufschancen
       set stufe = 'abgeschlossen', offerte_status = 'offeriert', offerte_seit = now(),
           offerte_von = coalesce(offerte_von, intern.mein_vorname())
     where id = new.verkaufschance_id and stufe = 'zur_offerte' and geloescht_am is null;
  end if;
  return new;
end
$function$;

CREATE OR REPLACE FUNCTION public.werkvertrag_status(p_id uuid, p_ziel text, p jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  w public.werkvertraege;
  d date := nullif(p ->> 'datum', '')::date;
  g text := nullif(trim(coalesce(p ->> 'grund', '')), '');
begin
  select * into w from public.werkvertraege where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  case p_ziel
    when 'erstellt' then
      update public.werkvertraege set status = 'erstellt', versendet_am = null where id = w.id;
    when 'versendet' then
      update public.werkvertraege set status = 'versendet', versendet_am = coalesce(d::timestamptz, now()) where id = w.id;
    when 'unterschrieben' then
      if d is null then raise exception using message = 'stand.datum_fehlt'; end if;
      if d > current_date then raise exception using message = 'werkvertrag.datum_zukunft'; end if;
      update public.werkvertraege set status = 'unterschrieben', unterschrieben_am = d,
             unterschrift = coalesce(unterschrift, '{}'::jsonb) || jsonb_build_object('erfasst_von', intern.mein_vorname(), 'erfasst_am', now())
       where id = w.id;
      if w.projekt_id is not null then
        update public.projekte set unterzeichnet_am = d where id = w.projekt_id;
      elsif w.offerte_id is not null then
        -- Chris 1.1.2027: Projekt, Datum «Unterschrieben» und Raten entstehen erst mit der Unterschrift.
        -- Hat der Kunde unterschrieben, ist die Offerte nicht verloren (inzwischen so gesetzt).
        update public.offerten set status = 'offeriert', entscheid = null
         where id = w.offerte_id and status = 'verloren';
        w.projekt_id := public.auftrag_erstellen(w.offerte_id, coalesce(w.angaben -> 'zahlung', '{}'::jsonb)
          || jsonb_build_object('vertragswert_rappen', w.betrag_rappen, 'unterzeichnet_am', d, 'sprache', w.sprache,
                                'werkvertrag', false, 'standort_id', w.angaben ->> 'standort_id'));
        update public.werkvertraege set projekt_id = w.projekt_id where id = w.id;
      end if;
    when 'storniert' then
      update public.werkvertraege set status = 'storniert',
             notiz = concat_ws(E'\n', notiz, 'Storniert: ' || intern.pflicht(g, 'stand.grund_fehlt'))
       where id = w.id;
    else
      raise exception using message = 'stand.unbekannt';
  end case;
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    concat_ws(' · ', 'Werkvertrag ' || w.nummer || ': ' ||
      (select text_de from public.auswahlwerte where liste = 'werkvertragstatus' and schluessel = p_ziel), g),
    jsonb_build_object('werkvertrag_id', w.id, 'status', p_ziel));
end
$function$;

CREATE OR REPLACE FUNCTION intern.portal_abschluss_pruefen(p_fassung uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  f public.dokument_fassungen;
  w public.werkvertraege;
  o public.offerten;
  heute date := (now() at time zone 'Europe/Zurich')::date;
  v_projekt uuid;
  v_name text;
  v_person uuid;
  v_aufgabe uuid;
  v_text text;
begin
  select * into f from public.dokument_fassungen where id = p_fassung;
  if f.art <> 'werkvertrag' or intern.portal_fassung_stand(f.id) <> 'unterzeichnet' then return; end if;
  select * into w from public.werkvertraege where id = f.bezug_id and geloescht_am is null for update;
  if not found or w.status in ('unterschrieben', 'storniert') then return; end if;

  if w.projekt_id is null and w.offerte_id is not null then
    select * into o from public.offerten where id = w.offerte_id and geloescht_am is null;
    begin
      v_projekt := public.auftrag_erstellen(w.offerte_id, coalesce(w.angaben -> 'zahlung', '{}'::jsonb) || jsonb_build_object(
        'vertragswert_rappen', w.betrag_rappen, 'unterzeichnet_am', heute, 'sprache', w.sprache, 'werkvertrag', false,
        'standort_id', w.angaben ->> 'standort_id'));
      update public.offerten set entscheid_von = coalesce(entscheid_von, 'Kundenportal') where id = w.offerte_id;
      update public.werkvertraege set projekt_id = v_projekt where id = w.id;
      w.projekt_id := v_projekt;
    exception when others then
      -- Die Unterschrift des Kunden gilt. Was im CRM nicht ging, erledigt die betreuende Person von Hand.
      raise warning 'portal_abschluss_pruefen: Auftrag nicht angelegt: %', sqlerrm;
      v_projekt := null;
    end;
  end if;

  update public.werkvertraege
     set status = 'unterschrieben', unterschrieben_am = heute,
         unterschrift = coalesce(unterschrift, '{}'::jsonb)
           || jsonb_build_object('weg', 'portal', 'fassung', f.fassung, 'fassung_id', f.id, 'am', now())
   where id = w.id;
  if w.projekt_id is not null then
    update public.projekte set unterzeichnet_am = heute where id = w.projekt_id;
  end if;
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    'Werkvertrag ' || w.nummer || ': im Kundenportal unterzeichnet (Fassung ' || f.fassung || ')',
    jsonb_build_object('werkvertrag_id', w.id, 'fassung_id', f.id, 'status', 'unterschrieben'));
  perform intern.glocke(
    array[(select k.betreuer_id from public.kontakte k where k.id = w.kontakt_id),
          (select p.verantwortlich_id from public.projekte p where p.id = w.projekt_id), f.freigegeben_von,
          nullif(w.portal ->> 'unterzeichner_id', '')::uuid],
    'ok', 'Werkvertrag im Portal unterzeichnet', 'Contrat signé dans le portail',
    'Werkvertrag ' || w.nummer || ' ist verbindlich abgeschlossen.', 'Le contrat ' || w.nummer || ' est conclu.',
    '/workcontracts?vertrag=' || w.id);

  if w.portal is not null and o.id is not null then
    select intern.kontaktname(k) into v_name from public.kontakte k where k.id = w.kontakt_id;
    v_person := coalesce(o.verantwortlich_id, f.freigegeben_von);
    v_text := 'Der Kunde hat im Kundenportal gewählt und den Werkvertrag ' || w.nummer || ' unterschrieben. Preis '
      || intern.portal_chf(w.betrag_rappen) || ' inkl. MWST'
      || case when jsonb_array_length(coalesce(w.angaben -> 'gewaehlt', '[]'::jsonb)) > 0
              then ', mit ' || (select string_agg(x, ', ') from jsonb_array_elements_text(w.angaben -> 'gewaehlt') x)
              else ', ohne Zusätze' end || '. '
      || case when w.projekt_id is not null then 'Der Auftrag ist angelegt, bitte prüfen.'
              else 'Der Auftrag konnte nicht von selbst angelegt werden: bitte in der Offerte «Auftrag erstellen».' end
      || case when nullif(w.portal ->> 'bemerkung', '') is not null then ' Bemerkung des Kunden: ' || (w.portal ->> 'bemerkung') else '' end;
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, erstellt_von)
    values (left('Werkvertrag ' || w.nummer || ' im Kundenportal unterschrieben: ' || coalesce(v_name, ''), 200), v_text, heute,
            v_person, case when w.projekt_id is not null then 'projekte' else 'offerten' end,
            coalesce(w.projekt_id, o.id), 'portal', null)
    returning id into v_aufgabe;
    if v_person is not null then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
      values (v_person, 'info', 'Auftrag aus dem Kundenportal: ' || coalesce(v_name, w.nummer),
        'Commande du portail client : ' || coalesce(v_name, w.nummer), left(v_text, 300), left(v_text, 300),
        '/tasks?aufgabe=' || v_aufgabe);
    end if;
  end if;
end
$function$;

create or replace view public.werkvertraege_liste with (security_invoker = true) as
SELECT w.id,
    w.nummer,
    w.status,
    w.sprache,
    w.version,
    w.betrag_rappen,
    w.erstellt_datum,
    w.versendet_am,
    w.unterschrieben_am,
    w.notiz,
    w.offerte_id,
    w.projekt_id,
    w.kontakt_id,
    w.firma_id,
    w.geaendert_am,
    intern.kontaktname(k.*) AS name,
    k.kundennummer,
    k.anrede,
    k.vorname,
    k.nachname,
    k.firma AS kontakt_firma,
    k.email,
    k.telefon,
    ko.strasse AS kontakt_strasse,
    ko.plz AS kontakt_plz,
    ko.ort AS kontakt_ort,
    ob.strasse AS objekt_strasse,
    ob.plz AS objekt_plz,
    ob.ort AS objekt_ort,
    f.name AS firma_name,
    f.strasse AS firma_strasse,
    f.plz AS firma_plz,
    f.ort AS firma_ort,
    f.mwst_nr AS firma_mwst_nr,
    o.nummer AS offerte_nummer,
    o.titel,
    o.leistung_kwp,
    o.anzahl_module,
    o.wechselrichter,
    o.batterie,
    o.betrag_rappen AS offerte_rappen,
    o.angebot_am,
    p.nummer AS projekt_nummer,
    p.baubeginn,
    p.zahlungskonditionen,
    st.kuerzel AS standort,
    CASE WHEN w.projekt_id IS NULL THEN intern.vertrag_plan_vorschau(w.betrag_rappen, w.angaben -> 'zahlung', w.sprache)
    ELSE COALESCE(( SELECT jsonb_agg(jsonb_build_object('bezeichnung', z.bezeichnung, 'betrag_rappen', z.betrag_rappen, 'faellig_am', z.faellig_am, 'bezahlt_am', z.bezahlt_am) ORDER BY z.faellig_am, z.erstellt_am) AS jsonb_agg
           FROM public.zahlungsplan z
          WHERE z.projekt_id = w.projekt_id AND z.geloescht_am IS NULL), '[]'::jsonb) END AS zahlungsplan,
    lower(concat_ws(' '::text, w.nummer, intern.kontaktname(k.*), ob.ort, ob.plz, o.nummer)) AS suchtext,
    w.angaben,
    f.telefon AS firma_telefon,
    f.email AS firma_email,
    ( SELECT jsonb_build_object('betrag_rappen', z.betrag_rappen, 'rechnung_nr', COALESCE(r.nummer, z.rechnung_nr), 'rechnung_id', r.id, 'rechnung_status', r.status, 'bezahlt_am', z.bezahlt_am, 'abaninja', z.abaninja_id IS NOT NULL) AS jsonb_build_object
           FROM public.zahlungsplan z
             LEFT JOIN LATERAL ( SELECT x.id,
                    x.nummer,
                    x.status
                   FROM public.rechnungen x
                  WHERE x.zahlungsplan_id = z.id AND x.geloescht_am IS NULL AND x.status <> 'storniert'::text
                  ORDER BY x.erstellt_am DESC
                 LIMIT 1) r ON true
          WHERE z.projekt_id = w.projekt_id AND z.geloescht_am IS NULL
          ORDER BY z.faellig_am, z.betrag_rappen DESC
         LIMIT 1) AS anzahlung
   FROM public.werkvertraege w
     JOIN public.kontakte k ON k.id = w.kontakt_id
     LEFT JOIN public.offerten o ON o.id = w.offerte_id
     LEFT JOIN public.projekte p ON p.id = w.projekt_id
     LEFT JOIN public.objekte ob ON ob.id = COALESCE(p.objekt_id, o.objekt_id)
     LEFT JOIN LATERAL ( SELECT x.strasse,
            x.plz,
            x.ort
           FROM public.objekte x
          WHERE x.kontakt_id = k.id AND x.geloescht_am IS NULL
          ORDER BY x.erstellt_am
         LIMIT 1) ko ON true
     LEFT JOIN public.standorte st ON st.id = COALESCE(p.standort_id, o.standort_id)
     LEFT JOIN LATERAL jsonb_populate_record(NULL::public.firmen, public.firma_fuer_beleg(COALESCE(w.firma_id, st.firma_id))) f(id, kuerzel, name, strasse, plz, ort, sprache, uid_nr, mwst_nr, erstellt_am, erstellt_von, geaendert_am, geloescht_am, alt_id, alt_daten, iban, bank, telefon, email, zahlungsfrist_tage, mandant) ON true
  WHERE w.geloescht_am IS NULL;

-- Richtofferte: kein «annehmbar bis», nie «abgelaufen»; die Akte kennt das Merkmal.
create or replace view public.offerten_liste with (security_invoker = true) as
SELECT o.id,
    o.nummer,
    o.titel,
    o.status,
    o.sprache,
    o.angebot_am,
    o.angebot_am_frueher,
    o.betrag_rappen,
    o.leistung_kwp,
    o.anzahl_module,
    o.wechselrichter,
    o.batterie,
    o.entscheid,
    o.entscheid_am,
    o.vertagt_grund,
    o.verlustgrund,
    o.nachfassen_am,
    o.verantwortlich_id,
    o.eturnity_id,
    o.versionen,
    o.wirtschaftlichkeit,
    o.zurueckgegeben,
    o.verkaufschance_id,
    o.objekt_id,
    o.erstellt_am,
    o.geaendert_am,
    jsonb_array_length(o.versionen) AS anzahl_versionen,
    st.kuerzel AS standort,
    o.standort_id,
    k.id AS kontakt_id,
    k.kundennummer,
    intern.kontaktname(k.*) AS name,
    k.telefon,
    k.email,
    COALESCE(ob.plz, pv.plz) AS plz,
    COALESCE(ob.ort, regexp_replace(pv.ort, '\s+\d+$'::text, ''::text)) AS ort,
    ob.strasse,
    pe.name AS verantwortlich_name,
    intern.stand_offerte(o.*, COALESCE(v.offerte_status = 'pruefung'::text, false)) AS stand,
        CASE
            WHEN o.status = 'offeriert'::text THEN COALESCE(o.nachfassen_am, o.angebot_am + intern.nachfassen_tage())
            ELSE NULL::date
        END AS faellig_am,
    COALESCE(v.stufe = 'zur_offerte'::text, false) AS im_eingang,
    pr.id AS projekt_id,
    pr.nummer AS projekt_nummer,
    wv.id AS werkvertrag_id,
    wv.status AS werkvertrag_status,
    lower(concat_ws(' '::text, o.nummer, intern.kontaktname(k.*), k.email, k.telefon, ob.strasse, ob.plz, ob.ort, pv.ort, o.titel, o.wechselrichter, o.batterie, 'k'::text || lpad(k.kundennummer::text, 4, '0'::text))) AS suchtext,
    CASE WHEN o.richtofferte THEN NULL::date ELSE COALESCE(o.gueltig_bis, o.angebot_am + COALESCE((intern.offerten_cfg() ->> 'gueltig_tage'::text)::integer, 30)) END AS gueltig_bis,
    o.varianten,
    o.variante,
    o.chance_prozent,
    intern.offerte_chance(o.*) AS chance,
    o.entscheid_erwartet,
    o.konkurrenz,
    o.rabatt_prozent,
    o.unterlagen,
    o.nachfass_schritt,
    o.nachfass_ergebnis,
    o.freigabe,
        CASE
            WHEN o.freigabe IS NULL AND o.status = 'in_arbeit'::text THEN intern.offerte_freigabe_grund(o.*)
            ELSE NULL::text
        END AS freigabe_grund,
        CASE
            WHEN o.status = 'angenommen'::text OR o.entscheid = 'angenommen'::text THEN 'gewonnen'::text
            WHEN o.status = ANY (ARRAY['verloren'::text, 'archiviert'::text]) THEN 'verloren'::text
            WHEN o.status = 'offeriert'::text AND (o.nachfass_ergebnis = ANY (ARRAY['interessiert'::text, 'neue_version'::text])) THEN 'verhandlung'::text
            WHEN o.status = 'offeriert'::text THEN 'offeriert'::text
            WHEN v.stufe = 'zur_offerte'::text AND v.offerte_status = 'pruefung'::text THEN 'pruefen'::text
            WHEN o.freigabe IS NULL AND intern.offerte_freigabe_grund(o.*) IS NOT NULL THEN 'pruefen'::text
            WHEN v.stufe = 'zur_offerte'::text AND (COALESCE(v.offerte_status, 'neu'::text) = ANY (ARRAY['neu'::text, 'rueckfrage'::text])) THEN 'zu_offerieren'::text
            ELSE 'planung'::text
        END AS phase,
    v.termin_am,
    v.zur_offerte_am,
    v.tour_person_id AS verkauf_person_id,
    tp.name AS verkauf_person_name,
    v.offerte_status AS eingang_status,
    v.offerte_rueckfrage AS rueckfrage,
    o.status = 'offeriert'::text AND NOT o.richtofferte AND COALESCE(o.gueltig_bis, o.angebot_am + COALESCE((intern.offerten_cfg() ->> 'gueltig_tage'::text)::integer, 30)) < CURRENT_DATE AS abgelaufen,
    o.richtofferte
   FROM public.offerten o
     JOIN public.kontakte k ON k.id = o.kontakt_id AND k.geloescht_am IS NULL
     LEFT JOIN public.objekte ob ON ob.id = o.objekt_id
     LEFT JOIN LATERAL intern.ort_aus_verzeichnis(ob.plz, ob.ort) pv(plz, ort, kanton, breite, laenge, hoehe, ort_name) ON true
     LEFT JOIN public.standorte st ON st.id = o.standort_id
     LEFT JOIN public.verkaufschancen v ON v.id = o.verkaufschance_id AND v.geloescht_am IS NULL
     LEFT JOIN public.personen pe ON pe.id = o.verantwortlich_id
     LEFT JOIN public.personen tp ON tp.id = v.tour_person_id
     LEFT JOIN LATERAL ( SELECT x.id,
            x.nummer
           FROM public.projekte x
          WHERE x.offerte_id = o.id AND x.geloescht_am IS NULL
          ORDER BY x.erstellt_am DESC
         LIMIT 1) pr ON true
     LEFT JOIN LATERAL ( SELECT x.id,
            x.status
           FROM public.werkvertraege x
          WHERE x.offerte_id = o.id AND x.geloescht_am IS NULL AND x.status <> 'storniert'::text
          ORDER BY x.erstellt_am DESC
         LIMIT 1) wv ON true
  WHERE o.geloescht_am IS NULL;

select intern.mandatslogik_einrichten();
