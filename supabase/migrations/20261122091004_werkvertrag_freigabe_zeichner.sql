-- Werkverträge: wer freigibt und wer für die Firma unterschreibt (Chris, 1.1.2027).
--   «Immer mit Freigabe»: Jeden Werkvertrag gibt Chris oder Andy frei, per E-Mail genauso wie im Kundenportal.
--   «werkverträge unterschreiben nur andy und ich», «wir haben einzelunterschrift»: eine Unterschrift genügt.
-- Die Regel gilt je Mandat, sobald `einstellungen.werkvertrag.mandate.<m>.zeichner` Personen nennt (Kürzel). Sie
-- ist für Halora gesetzt; Mandate ohne diese Liste (Dimension Solaire) arbeiten wie bisher.
--   * Nur diese Personen geben einen Werkvertrag fürs Portal frei, schalten «Vertrag aus der Auswahl» frei, senden
--     ihn per E-Mail (Ausgangskorb), setzen ihn auf «versendet» und stehen als Unterzeichner zur Wahl.
--   * Alle anderen fragen die Freigabe an (`werkvertrag_freigabe_anfragen`): Glocke an die Zeichnenden, Stand am
--     Vertrag (`werkvertraege.freigabe`). Zurückgeben mit Grund über `werkvertrag_freigabe_zurueck`.
--   * Gesperrt ist es in der Datenbank (Trigger), nicht nur in der Oberfläche.

-- ---------- Einstellung ----------
update public.einstellungen e
   set wert = e.wert || jsonb_build_object('mandate', coalesce(e.wert -> 'mandate', '{}'::jsonb) || jsonb_build_object(
         'halora', coalesce(e.wert -> 'mandate' -> 'halora', '{}'::jsonb) || '{"zeichner": ["chris", "andreas"]}'::jsonb))
 where e.schluessel = 'werkvertrag' and e.wert -> 'mandate' -> 'halora' -> 'zeichner' is null;

alter table public.werkvertraege add column if not exists freigabe jsonb;
comment on column public.werkvertraege.freigabe is
  'Freigabe durch die Zeichnenden: stand angefragt|zurueck|freigegeben, wer, wann, Notiz, Grund, Weg (mail|portal|hand).';

-- ---------- Wer zeichnet ----------
/** Kürzel der Personen, die für ein Mandat Werkverträge freigeben und unterschreiben. Leer = keine eigene Regel. */
create or replace function intern.vertrag_zeichner(p_mandant text) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select array_agg(x) from public.einstellungen e,
           jsonb_array_elements_text(case when jsonb_typeof(e.wert -> 'mandate' -> p_mandant -> 'zeichner') = 'array'
                                          then e.wert -> 'mandate' -> p_mandant -> 'zeichner' else '[]'::jsonb end) x
     where e.schluessel = 'werkvertrag'), '{}'::text[])
$$;

/** Gilt im Mandat «nur die Zeichnenden geben frei und unterschreiben»? */
create or replace function intern.vertrag_regel_an(p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select cardinality(intern.vertrag_zeichner(p_mandant)) > 0
$$;

/** Die Zeichnenden eines Mandats als Personen (aktiv, im Mandat). */
create or replace function intern.vertrag_zeichner_ids(p_mandant text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.id order by p.name), '{}'::uuid[]) from public.personen p
   where p.aktiv and p.geloescht_am is null and p_mandant = any (p.mandate)
     and p.kuerzel = any (intern.vertrag_zeichner(p_mandant))
$$;

/**
 * Darf die angemeldete Person Werkverträge dieses Mandats freigeben (Portal) und senden (E-Mail)?
 * Mit Regel: nur die Zeichnenden, auch die Administration nicht. Ohne Regel wie bisher: Administration oder
 * `einstellungen.portal.vertrag_freigabe`.
 */
create or replace function intern.darf_vertrag_freigeben(p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when intern.vertrag_regel_an(p_mandant)
      then coalesce(intern.meine_person_id() = any (intern.vertrag_zeichner_ids(p_mandant)), false)
    else intern.hat_recht('admin') or coalesce((
           select e.wert -> 'vertrag_freigabe' ? p.kuerzel from public.einstellungen e, public.personen p
            where e.schluessel = 'portal' and p.id = intern.meine_person_id()), false)
  end
$$;

/** Namen derer, die freigeben dürfen: für «Freigeben können: …». */
create or replace function intern.vertrag_freigeber(p_mandant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_agg(p.name order by p.name) from public.personen p
     where p.aktiv and p.geloescht_am is null and p_mandant = any (p.mandate)
       and case when intern.vertrag_regel_an(p_mandant) then p.kuerzel = any (intern.vertrag_zeichner(p_mandant))
                else 'admin' = any (p.rechte) or coalesce((select e.wert -> 'vertrag_freigabe' ? p.kuerzel
                                                            from public.einstellungen e where e.schluessel = 'portal'), false)
           end), '[]'::jsonb)
$$;

/** Darf diese Person für das Mandat Verträge unterschreiben? Mit Regel die Zeichnenden, sonst die Liste des Portals. */
create or replace function intern.portal_darf_zeichnen(p_person uuid, p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.personen p
     where p.id = p_person and p.geloescht_am is null and p.aktiv and p_mandant = any (p.mandate)
       and case when intern.vertrag_regel_an(p_mandant) then p.kuerzel = any (intern.vertrag_zeichner(p_mandant))
                else coalesce((select e.wert -> 'vertrag' -> 'unterzeichner' ? p.kuerzel
                                 from public.einstellungen e where e.schluessel = 'portal'), false) end)
$$;

-- ---------- Dieselbe Regel in den bestehenden Funktionen des Portals ----------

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
    'darf', intern.darf_vertrag_freigeben(b.mandant),
    'freigeber', intern.vertrag_freigeber(b.mandant),
    -- Gilt die Regel «nur die Zeichnenden», fragen alle anderen die Freigabe an.
    'anfragen', intern.vertrag_regel_an(b.mandant),
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'ich', p.id = ich,
               'hinterlegt', intern.unterschrift_hinterlegt(p.id), 'bereit', intern.portal_unterschrift_bereit(p.id)) order by p.name)
        from public.personen p where intern.portal_darf_zeichnen(p.id, b.mandant)), '[]'::jsonb));
end
$function$;

CREATE OR REPLACE FUNCTION intern.portal_vertrag_regel(o offerten, p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  uz uuid := nullif(p ->> 'unterzeichner_id', '')::uuid;
begin
  if not coalesce((p ->> 'aktiv')::boolean, false) then
    -- Aus: was gewählt war, bleibt als Vorschlag stehen.
    return coalesce(o.portal_wahl -> 'vertrag', '{}'::jsonb) || '{"aktiv": false}'::jsonb;
  end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.darf_vertrag_freigeben(o.mandant) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  if not intern.portal_vertrag_an(o.mandant) then
    raise exception using errcode = 'P0001', message = 'wahl.unterschrift_aus';
  end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  -- Prüft die Bedingung am Preis ohne Zusätze: das ist der kleinste Vertrag, der entstehen kann.
  perform 1 from public.zahlungsplan_vorschlag(intern.portal_inkl(o.betrag_rappen), zahlung, 'de', current_date, null);
  if zahlung ? 'anzahlung_rappen' and (zahlung ->> 'anzahlung_rappen')::bigint >= intern.portal_inkl(o.betrag_rappen) then
    raise exception using errcode = 'P0001', message = 'auftrag.anzahlung_fehlt';
  end if;
  if uz is null or not intern.portal_darf_zeichnen(uz, o.mandant) then
    raise exception using errcode = 'P0001', message = 'wahl.unterzeichner_fehlt';
  end if;
  if not intern.portal_unterschrift_bereit(uz) then
    raise exception using errcode = 'P0001', message = 'wahl.unterschrift_fehlt';
  end if;
  return zahlung || jsonb_build_object('aktiv', true, 'unterzeichner_id', uz);
end
$function$;

CREATE OR REPLACE FUNCTION intern.portal_vertrag_fuer_berater(o offerten, p_fassung uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  v jsonb := coalesce(o.portal_wahl -> 'vertrag', '{}'::jsonb);
  ich public.personen;
  w public.werkvertraege := intern.portal_vertrag_zu(o.id);
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  return jsonb_build_object(
    'aktiv', p_fassung is not null and coalesce(o.portal_wahl ->> 'fassung_id' = p_fassung::text, false)
             and coalesce((v ->> 'aktiv')::boolean, false),
    'kondition', v -> 'kondition', 'anzahlung_rappen', v -> 'anzahlung_rappen', 'raten', v -> 'raten',
    -- Vorschlag wie beim Auftrag im CRM: Batterie ohne Solaranlage → «kondition_batterie», sonst «kondition_pv».
    'vorschlag', (select case when nullif(o.batterie, '') is not null and coalesce(o.leistung_kwp, 0) = 0
                                   and coalesce(o.anzahl_module, 0) = 0
                              then coalesce(e.wert ->> 'kondition_batterie', '70_30')
                              else coalesce(e.wert ->> 'kondition_pv', '40_30_30') end
                    from (select 1) eins left join public.einstellungen e on e.schluessel = 'werkvertrag'),
    -- Dieselbe Auswahl wie beim Auftrag im CRM (Chris, 1.1.2027: 50/30/20, 70/30 oder eigene Raten, höchstens 4).
    -- Fehlen die Schlüssel, zeigt die App die ganze Liste.
    'konditionen', (select e.wert -> 'konditionen' from public.einstellungen e where e.schluessel = 'werkvertrag'),
    'max_raten', (select e.wert -> 'max_raten' from public.einstellungen e where e.schluessel = 'werkvertrag'),
    'unterzeichner_id', v -> 'unterzeichner_id',
    'darf', ich.id is not null and intern.darf_vertrag_freigeben(o.mandant),
    'freigeber', intern.vertrag_freigeber(o.mandant),
    'unterschrift_an', intern.portal_vertrag_an(o.mandant),
    'unterzeichner', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'ich', p.id = ich.id,
               'hinterlegt', intern.unterschrift_hinterlegt(p.id), 'bereit', intern.portal_unterschrift_bereit(p.id)) order by p.name)
        from public.personen p where intern.portal_darf_zeichnen(p.id, o.mandant)), '[]'::jsonb),
    'werkvertrag', case when w.id is null then null else jsonb_build_object('id', w.id, 'nummer', w.nummer, 'status', w.status,
      'aus_portal', w.portal is not null, 'betrag_rappen', w.betrag_rappen) end);
end
$function$;

CREATE OR REPLACE FUNCTION public.portal_fassung_freigeben(p_art text, p_bezug uuid, p_pfad text, p_sha256 text, p_bytes bigint, p_titel text DEFAULT NULL::text, p_annahme_bis timestamp with time zone DEFAULT NULL::timestamp with time zone, p_unterzeichner uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  n integer;
  v_id uuid;
  bis timestamptz;
  richt boolean := false;
begin
  if p_art not in ('offerte', 'werkvertrag') then raise exception using errcode = 'P0001', message = 'fassung.art_unbekannt'; end if;
  select * into b from intern.portal_bezug(p_art, p_bezug);
  if b.kontakt_id is null then raise exception using errcode = 'P0002', message = 'fassung.bezug_unbekannt'; end if;
  if not intern.portal_an(b.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  -- Den Werkvertrag gibt nur frei, wer dafür bestimmt ist (leer = nur Administration).
  if p_art = 'werkvertrag' and not intern.darf_vertrag_freigeben(b.mandant) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  -- Kann der Kunde den Werkvertrag im Portal unterschreiben, steht fest, wer für uns unterschreibt: eine dafür
  -- eingetragene Person mit selbst hinterlegter und fürs Portal erlaubter Unterschrift. Sonst wäre der Vertrag nach
  -- der Unterschrift des Kunden «abgeschlossen», ohne dass unsere Unterschrift darin steht.
  if p_art = 'werkvertrag' and (p_unterzeichner is not null or intern.portal_vertrag_an(b.mandant)) then
    if p_unterzeichner is null or not intern.portal_darf_zeichnen(p_unterzeichner, b.mandant) then
      raise exception using errcode = 'P0001', message = 'wahl.unterzeichner_fehlt';
    end if;
    if not intern.portal_unterschrift_bereit(p_unterzeichner) then
      raise exception using errcode = 'P0001', message = 'wahl.unterschrift_fehlt';
    end if;
  end if;
  if coalesce(p_sha256, '') !~ '^[0-9a-f]{64}$' or coalesce(p_bytes, 0) <= 0 then
    raise exception using errcode = 'P0001', message = 'fassung.datei_fehlt';
  end if;
  if split_part(coalesce(p_pfad, ''), '/', 1) <> b.mandant
     or not exists (select 1 from storage.objects where bucket_id = 'portal' and name = p_pfad) then
    raise exception using errcode = 'P0001', message = 'fassung.datei_fehlt';
  end if;
  if exists (select 1 from public.dokument_fassungen where speicher_pfad = p_pfad) then
    raise exception using errcode = 'P0001', message = 'fassung.datei_vergeben';
  end if;

  -- Annahmefrist: gewählt, sonst Gültigkeit der Offerte, sonst die Tage aus den Einstellungen; immer bis Tagesende.
  -- Eine Richtofferte ist ein Richtpreis: Sie lässt sich nicht annehmen, also hat sie auch keine Annahmefrist.
  if p_art = 'offerte' then select o.richtofferte into richt from public.offerten o where o.id = p_bezug; end if;
  if coalesce(richt, false) then
    bis := null;
  else
    bis := coalesce(p_annahme_bis,
      ((coalesce(b.gueltig_bis, (now() at time zone 'Europe/Zurich')::date + coalesce((cfg ->> 'annahme_tage')::int, 30)) + 1)::timestamp
        at time zone 'Europe/Zurich') - interval '1 minute');
  end if;
  if bis <= now() then raise exception using errcode = 'P0001', message = 'fassung.frist_vorbei'; end if;

  perform pg_advisory_xact_lock(hashtext('fassung:' || p_bezug::text || ':' || p_art));
  select coalesce(max(fassung), 0) + 1 into n from public.dokument_fassungen
   where bezug_tabelle = case p_art when 'offerte' then 'offerten' else 'werkvertraege' end and bezug_id = p_bezug and art = p_art;
  update public.dokument_fassungen
     set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Ersetzt durch Fassung ' || n
   where bezug_id = p_bezug and art = p_art and freigegeben_am is not null and zurueckgezogen_am is null and geloescht_am is null;
  insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, bytes,
    freigegeben_am, freigegeben_von, annahme_bis, mandant, unterzeichner_id)
  values (p_art, case p_art when 'offerte' then 'offerten' else 'werkvertraege' end, p_bezug, n,
    coalesce(nullif(trim(p_titel), ''),
      case when coalesce(richt, false) then 'Richtofferte ' when p_art = 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer),
    p_pfad, p_sha256, p_bytes, now(), ich.id, bis, b.mandant, case when p_art = 'werkvertrag' then p_unterzeichner end)
  returning id into v_id;
  perform intern.vermerke(b.kontakt_id, null, null,
    case p_art when 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer || ', Fassung ' || n || ' fürs Kundenportal freigegeben',
    jsonb_build_object('portal', true, 'fassung_id', v_id));
  -- Wer unterschreiben soll, erfährt es (ausser die Person gibt selbst frei).
  if p_art = 'werkvertrag' and p_unterzeichner is distinct from ich.id then
    perform intern.glocke(array[p_unterzeichner], 'info',
      'Werkvertrag im Portal mit Ihrer Unterschrift', 'Contrat dans le portail avec votre signature',
      'Werkvertrag ' || b.nummer || ': Der Kunde kann ihn im Kundenportal unterschreiben. Ihre hinterlegte Unterschrift steht dann im Vertrag.',
      'Contrat ' || b.nummer || ' : le client peut le signer dans le portail. Votre signature enregistrée y figurera.',
      '/workcontracts?vertrag=' || p_bezug);
  end if;
  return jsonb_build_object('id', v_id, 'fassung', n, 'annahme_bis', bis);
end
$function$;

CREATE OR REPLACE FUNCTION public.portal_fassung_hinweis(p_fassung uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  f public.dokument_fassungen;
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  x record;
  art text;
  vorlage jsonb;
  absender text;
  n integer := 0;
  schon integer := 0;
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into f from public.dokument_fassungen
   where id = p_fassung and geloescht_am is null and freigegeben_am is not null and zurueckgezogen_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'fassung.unbekannt'; end if;
  select * into b from intern.portal_bezug(f.art, f.bezug_id);
  if f.art = 'werkvertrag' and not intern.darf_vertrag_freigeben(b.mandant) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  if not intern.portal_an(b.mandant) or coalesce(cfg -> 'url' ->> b.mandant, '') = '' then
    raise exception using errcode = 'P0001', message = 'portal.aus';
  end if;
  art := case when f.art = 'offerte' and exists (select 1 from public.offerten o where o.id = f.bezug_id and o.richtofferte)
              then 'richtofferte' else f.art end;
  absender := coalesce(cfg -> 'absender' ->> b.mandant, 'Halora Energie');
  for x in
    select distinct z.id, z.email, z.sprache, z.kontakt_id, intern.kontaktname(k) as name
      from public.portal_zugaenge z
      join public.kontakte k on k.id = z.kontakt_id
     where z.mandant = b.mandant and z.geloescht_am is null and z.status in ('aktiv', 'eingeladen')
       and (z.kontakt_id = b.kontakt_id or exists (
             select 1 from public.portal_unterschriften u
              where u.fassung_id = f.id and u.zugang_id = z.id and u.geloescht_am is null and u.status = 'offen'))
       -- nur wer das Dokument im Portal auch sieht
       and exists (select 1 from intern.portal_dokumente_fuer(z.id) d where d.id = f.id)
  loop
    if exists (select 1 from public.ausgangskorb a
                where a.schluessel = 'portal_hinweis:' || f.id || ':' || x.id and a.status <> 'verworfen' and a.geloescht_am is null) then
      schon := schon + 1;
      continue;
    end if;
    vorlage := cfg -> 'hinweis_mail' -> art -> (case when x.sprache = 'fr' then 'fr' else 'de' end);
    if vorlage is null then continue; end if;
    perform public.ausgang_anlegen(jsonb_build_object('kanal', 'mail', 'art', 'portal_hinweis', 'an', x.email,
      'betreff', replace(vorlage ->> 'betreff', '{absender}', absender),
      'text', replace(replace(replace(replace(vorlage ->> 'text', '{name}', x.name),
                '{link}', cfg -> 'url' ->> b.mandant), '{person}', ich.name), '{absender}', absender),
      'sprache', x.sprache, 'kontakt_id', x.kontakt_id, 'bezug_tabelle', 'dokument_fassungen', 'bezug_id', f.id,
      'schluessel', 'portal_hinweis:' || f.id || ':' || x.id, 'freigeben', true));
    n := n + 1;
  end loop;
  if n > 0 then
    perform intern.vermerke(b.kontakt_id, null, null,
      case art when 'werkvertrag' then 'Werkvertrag ' when 'richtofferte' then 'Richtofferte ' else 'Offerte ' end || b.nummer
        || ': Hinweis-Mail «liegt im Kundenportal bereit» gesendet',
      jsonb_build_object('portal', true, 'fassung_id', f.id));
  end if;
  return jsonb_build_object('gesendet', n, 'schon', schon);
end
$function$;

CREATE OR REPLACE FUNCTION public.portal_unterzeichner_entfernen(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if f.art = 'werkvertrag' and not intern.darf_vertrag_freigeben(f.mandant) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  update public.portal_unterschriften set status = 'entfallen' where id = p_id;
  perform intern.vermerke(u.kontakt_id, null, null,
    coalesce(f.titel, 'Dokument') || ', Fassung ' || f.fassung || ': ' || u.name || ' muss nicht mehr unterschreiben',
    jsonb_build_object('portal', true, 'fassung_id', f.id));
  -- Haben damit alle Übrigen unterschrieben, ist der Vertrag jetzt abgeschlossen.
  perform intern.portal_abschluss_pruefen(f.id);
end
$function$;

-- ---------- Sperren in der Datenbank ----------
/**
 * Eine Fassung des Werkvertrags gibt nur frei, wer es darf; als Unterzeichner für uns steht nur, wer zeichnen darf.
 * Der Weg «Kunde wählt, Portal erstellt den Vertrag» läuft ohne angemeldete Person (Portal-Server): Dort hat die
 * zeichnende Person die Freigabe vorher erteilt, als sie die Auswahl freigeschaltet hat (`intern.portal_vertrag_regel`).
 */
create or replace function intern.vertrag_fassung_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.art <> 'werkvertrag' or not intern.vertrag_regel_an(new.mandant) then return new; end if;
  if new.unterzeichner_id is not null and (tg_op = 'INSERT' or new.unterzeichner_id is distinct from old.unterzeichner_id)
     and not intern.portal_darf_zeichnen(new.unterzeichner_id, new.mandant) then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  if new.freigegeben_am is not null and (tg_op = 'INSERT' or old.freigegeben_am is null)
     and intern.meine_person_id() is not null and not intern.darf_vertrag_freigeben(new.mandant) then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  return new;
end
$$;
drop trigger if exists vertrag_freigabe on public.dokument_fassungen;
create trigger vertrag_freigabe before insert or update of freigegeben_am, unterzeichner_id on public.dokument_fassungen
  for each row execute function intern.vertrag_fassung_pruefen();

/** Gehört dieser Eintrag im Ausgangskorb zu einem Werkvertrag (oder einer Auftragsbestätigung)? */
create or replace function intern.ausgang_ist_vertrag(a public.ausgangskorb) returns boolean
language sql immutable set search_path = '' as $$
  select a.art = 'werkvertrag' or a.bezug_tabelle = 'werkvertraege'
$$;

/**
 * E-Mail mit dem Werkvertrag: Freigeben (= senden) kann nur, wer zeichnen darf. Andere können sie nicht einmal
 * als «freigegeben» anlegen. Läufe ohne angemeldete Person (Zeitplan) sind nicht betroffen: Sie geben nichts frei.
 */
create or replace function intern.vertrag_mail_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'freigegeben' and (tg_op = 'INSERT' or old.status is distinct from 'freigegeben')
     and intern.ausgang_ist_vertrag(new) and intern.vertrag_regel_an(new.mandant)
     and intern.meine_person_id() is not null and not intern.darf_vertrag_freigeben(new.mandant) then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  return new;
end
$$;
-- Name: nach «aa_mandant» (setzt das Mandat), vor «freigabe_pruefen» (damit die Meldung sagt, worum es geht).
drop trigger if exists ab_vertrag_freigabe on public.ausgangskorb;
create trigger ab_vertrag_freigabe before insert or update of status on public.ausgangskorb
  for each row execute function intern.vertrag_mail_pruefen();

/**
 * «Versendet» setzt in einem Mandat mit Regel nur, wer zeichnen darf (auch von Hand, zum Beispiel nach der Post).
 * «Unterschrieben» kann jede Person eintragen, aber nur bei einem Vertrag, der freigegeben oder schon versendet ist:
 * Sonst gälte ein Vertrag als geschlossen, den niemand von den Zeichnenden gesehen hat.
 */
create or replace function intern.vertrag_status_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status or not intern.vertrag_regel_an(new.mandant)
     or intern.meine_person_id() is null or intern.darf_vertrag_freigeben(new.mandant) then
    return new;
  end if;
  if new.status = 'versendet' then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  if new.status = 'unterschrieben' and old.status <> 'versendet'
     and coalesce(new.freigabe ->> 'stand', '') <> 'freigegeben' then
    raise exception using errcode = '42501', message = 'werkvertrag.freigabe_fehlt';
  end if;
  return new;
end
$$;
drop trigger if exists vertrag_freigabe on public.werkvertraege;
create trigger vertrag_freigabe before update of status on public.werkvertraege
  for each row execute function intern.vertrag_status_pruefen();

/** Ausgangskorb «darf freigeben»: beim Werkvertrag in einem Mandat mit Regel nur die Zeichnenden. */
create or replace function intern.ausgang_darf(a public.ausgangskorb) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_recht text;
  v_ich uuid := intern.meine_person_id();
begin
  if intern.ausgang_ist_vertrag(a) and intern.vertrag_regel_an(a.mandant) then
    return intern.darf_vertrag_freigeben(a.mandant);
  end if;
  if intern.hat_recht('admin') then return true; end if;
  select e.wert ->> a.art into v_recht from public.einstellungen e where e.schluessel = 'ausgang_freigabe';
  if v_recht is not null then return intern.hat_recht(v_recht); end if;
  return a.absender_person_id is null or a.absender_person_id = v_ich
      or intern.pe_vertretung(a.absender_person_id,
                              (select e.wert from public.einstellungen e where e.schluessel = 'posteingang')) = v_ich;
end
$$;

/**
 * Prüfung «wer darf im Ausgangskorb freigeben» (unverändert), mit einem Zusatz: Die Mail mit dem Werkvertrag
 * geben in einem Mandat mit Regel die Zeichnenden frei, auch wenn jemand anders sie vorbereitet hat.
 */
create or replace function intern.ausgang_freigabe_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_recht text;
  v_ich uuid;
begin
  if new.status <> 'freigegeben' or (tg_op = 'UPDATE' and old.status = 'freigegeben')
     or auth.uid() is null or coalesce(auth.role(), '') = 'service_role'
     or coalesce(current_setting('intern.automation', true), '') = 'an'
     or intern.hat_recht('admin') then
    return new;
  end if;
  if intern.ausgang_ist_vertrag(new) and intern.vertrag_regel_an(new.mandant)
     and intern.darf_vertrag_freigeben(new.mandant) then
    return new;
  end if;
  select e.wert ->> new.art into v_recht from public.einstellungen e where e.schluessel = 'ausgang_freigabe';
  if v_recht is not null then
    if intern.hat_recht(v_recht) then return new; end if;
  elsif tg_op = 'INSERT' then
    -- Beim Anlegen prüft schon «absender_pruefen», dass niemand im Namen anderer sendet.
    return new;
  else
    v_ich := intern.meine_person_id();
    if new.absender_person_id is null or new.absender_person_id = v_ich
       or intern.pe_vertretung(new.absender_person_id,
                               (select e.wert from public.einstellungen e where e.schluessel = 'posteingang')) = v_ich then
      return new;
    end if;
  end if;
  raise exception using errcode = '42501', message = 'ausgang.freigabe_kein_recht';
end
$$;

-- ---------- Freigabe anfragen, zurückgeben, erledigen ----------
/** Vermerkt am Vertrag, dass er freigegeben ist, und sagt es der Person, die gefragt hat. */
create or replace function intern.vertrag_freigabe_erledigt(p_werkvertrag uuid, p_weg text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.werkvertraege;
  ich public.personen;
  wer uuid;
begin
  select * into w from public.werkvertraege where id = p_werkvertrag and geloescht_am is null for update;
  if not found or not intern.vertrag_regel_an(w.mandant) then return; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null then return; end if;
  wer := case when w.freigabe ->> 'stand' = 'angefragt' then nullif(w.freigabe ->> 'angefragt_von', '')::uuid end;
  update public.werkvertraege
     set freigabe = coalesce(freigabe, '{}'::jsonb) - array['grund', 'zurueck_am', 'zurueck_von']
                    || jsonb_build_object('stand', 'freigegeben', 'freigegeben_am', now(), 'freigegeben_von', ich.id, 'weg', p_weg)
   where id = w.id;
  if wer is not null and wer <> ich.id then
    perform intern.glocke(array[wer], 'ok',
      'Werkvertrag ' || w.nummer || ' ist freigegeben', 'Le contrat ' || w.nummer || ' est validé',
      ich.name || case p_weg when 'portal' then ' hat ihn fürs Kundenportal freigegeben.' when 'mail' then ' hat ihn per E-Mail gesendet.'
                             else ' hat ihn als versendet eingetragen.' end,
      ich.name || case p_weg when 'portal' then ' l’a validé pour le portail client.' when 'mail' then ' l’a envoyé par e-mail.'
                             else ' l’a enregistré comme envoyé.' end,
      '/workcontracts?vertrag=' || w.id);
  end if;
end
$$;

create or replace function intern.vertrag_freigabe_nach_fassung() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.art = 'werkvertrag' and new.freigegeben_am is not null then
    perform intern.vertrag_freigabe_erledigt(new.bezug_id, 'portal');
  end if;
  return null;
end
$$;
drop trigger if exists zz_vertrag_freigabe on public.dokument_fassungen;
create trigger zz_vertrag_freigabe after insert on public.dokument_fassungen
  for each row execute function intern.vertrag_freigabe_nach_fassung();

create or replace function intern.vertrag_freigabe_nach_mail() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'freigegeben' and (tg_op = 'INSERT' or old.status is distinct from 'freigegeben')
     and new.bezug_tabelle = 'werkvertraege' and new.bezug_id is not null then
    perform intern.vertrag_freigabe_erledigt(new.bezug_id, 'mail');
  end if;
  return null;
end
$$;
drop trigger if exists zz_vertrag_freigabe on public.ausgangskorb;
create trigger zz_vertrag_freigabe after insert or update of status on public.ausgangskorb
  for each row execute function intern.vertrag_freigabe_nach_mail();

create or replace function intern.vertrag_freigabe_nach_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'versendet' and old.status is distinct from 'versendet'
     and coalesce(new.freigabe ->> 'stand', '') <> 'freigegeben' then
    perform intern.vertrag_freigabe_erledigt(new.id, 'hand');
  end if;
  return null;
end
$$;
drop trigger if exists zz_vertrag_freigabe on public.werkvertraege;
create trigger zz_vertrag_freigabe after update of status on public.werkvertraege
  for each row execute function intern.vertrag_freigabe_nach_status();

/**
 * Stand der Freigabe eines Werkvertrags für die Akte: gilt die Regel, darf ich, wer darf, und was läuft
 * (angefragt von wem, zurückgegeben mit welchem Grund, freigegeben von wem auf welchem Weg).
 */
create or replace function public.werkvertrag_freigabe(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  w public.werkvertraege;
  f jsonb;
begin
  if intern.meine_person_id() is null or not intern.hat_recht('basis') then
    raise exception using errcode = '42501', message = 'recht.fehlt';
  end if;
  select * into w from public.werkvertraege where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  f := coalesce(w.freigabe, '{}'::jsonb);
  return jsonb_build_object(
    'regel', intern.vertrag_regel_an(w.mandant),
    'darf', intern.darf_vertrag_freigeben(w.mandant),
    'freigeber', intern.vertrag_freigeber(w.mandant),
    'stand', f ->> 'stand',
    'am', coalesce(f ->> 'freigegeben_am', f ->> 'zurueck_am', f ->> 'angefragt_am'),
    'angefragt_von', (select p.name from public.personen p where p.id = nullif(f ->> 'angefragt_von', '')::uuid),
    'von_mir', nullif(f ->> 'angefragt_von', '')::uuid = intern.meine_person_id(),
    'notiz', f ->> 'notiz',
    'grund', f ->> 'grund',
    'von', (select p.name from public.personen p
             where p.id = nullif(coalesce(f ->> 'freigegeben_von', f ->> 'zurueck_von'), '')::uuid),
    'weg', f ->> 'weg');
end
$$;

/**
 * «Freigabe anfragen»: Wer nicht zeichnen darf, bittet die Zeichnenden, den Werkvertrag zu prüfen und zu senden
 * oder fürs Portal freizugeben. Glocke an alle Zeichnenden; eine laufende Anfrage wird nicht verdoppelt.
 */
create or replace function public.werkvertrag_freigabe_anfragen(p_id uuid, p_notiz text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.werkvertraege;
  ich public.personen;
  v_notiz text := nullif(trim(coalesce(p_notiz, '')), '');
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into w from public.werkvertraege where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if not intern.vertrag_regel_an(w.mandant) or intern.darf_vertrag_freigeben(w.mandant) then
    raise exception using errcode = 'P0001', message = 'werkvertrag.freigabe_unnoetig';
  end if;
  if w.status in ('storniert', 'unterschrieben') then
    raise exception using errcode = 'P0001', message = 'werkvertrag.freigabe_zu_spaet';
  end if;
  if w.freigabe ->> 'stand' = 'angefragt' then return jsonb_build_object('ok', true, 'schon', true); end if;
  update public.werkvertraege
     set freigabe = jsonb_strip_nulls(jsonb_build_object('stand', 'angefragt', 'angefragt_am', now(),
                                                         'angefragt_von', ich.id, 'notiz', left(v_notiz, 500)))
   where id = w.id;
  perform intern.glocke(intern.vertrag_zeichner_ids(w.mandant), 'info',
    'Werkvertrag ' || w.nummer || ' wartet auf deine Freigabe', 'Le contrat ' || w.nummer || ' attend ta validation',
    concat_ws(' ', ich.name || ' bittet um Freigabe.', v_notiz),
    concat_ws(' ', ich.name || ' demande la validation.', v_notiz),
    '/workcontracts?vertrag=' || w.id);
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    'Werkvertrag ' || w.nummer || ': Freigabe angefragt', jsonb_build_object('werkvertrag_id', w.id));
  return jsonb_build_object('ok', true, 'schon', false);
end
$$;

/** «Zurück an …»: Die zeichnende Person gibt den Vertrag mit Grund zurück; wer gefragt hat, bekommt die Glocke. */
create or replace function public.werkvertrag_freigabe_zurueck(p_id uuid, p_grund text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.werkvertraege;
  ich public.personen;
  v_grund text := intern.pflicht(nullif(trim(coalesce(p_grund, '')), ''), 'stand.grund_fehlt');
  wer uuid;
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  select * into w from public.werkvertraege where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if ich.id is null or not intern.vertrag_regel_an(w.mandant) or not intern.darf_vertrag_freigeben(w.mandant) then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  if coalesce(w.freigabe ->> 'stand', '') <> 'angefragt' then
    raise exception using errcode = 'P0001', message = 'werkvertrag.freigabe_keine';
  end if;
  wer := nullif(w.freigabe ->> 'angefragt_von', '')::uuid;
  update public.werkvertraege
     set freigabe = freigabe || jsonb_build_object('stand', 'zurueck', 'zurueck_am', now(), 'zurueck_von', ich.id,
                                                   'grund', left(v_grund, 500))
   where id = w.id;
  if wer is not null then
    perform intern.glocke(array[wer], 'warnung',
      'Werkvertrag ' || w.nummer || ': bitte anpassen', 'Contrat ' || w.nummer || ' : à corriger',
      ich.name || ': ' || v_grund, ich.name || ' : ' || v_grund, '/workcontracts?vertrag=' || w.id);
  end if;
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    'Werkvertrag ' || w.nummer || ': Freigabe zurückgegeben · ' || v_grund, jsonb_build_object('werkvertrag_id', w.id));
  return jsonb_build_object('ok', true);
end
$$;

revoke all on function public.werkvertrag_freigabe(uuid), public.werkvertrag_freigabe_anfragen(uuid, text),
  public.werkvertrag_freigabe_zurueck(uuid, text) from public, anon;
grant execute on function public.werkvertrag_freigabe(uuid), public.werkvertrag_freigabe_anfragen(uuid, text),
  public.werkvertrag_freigabe_zurueck(uuid, text) to authenticated;

select intern.mandatslogik_einrichten();
