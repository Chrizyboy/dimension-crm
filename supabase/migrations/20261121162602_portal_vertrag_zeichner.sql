-- Kundenportal, Prüfrunde 1 (Teil 2): wer für uns den Werkvertrag unterschreibt, und Antwort vor «Erledigt».
--
-- Unabhängige Prüfung Runde 1 (1.1.2027), Befund B2: Ein im Bereich Verträge erstellter und fürs Portal freigegebener
-- Werkvertrag galt nach der Unterschrift des Kunden als «abgeschlossen» und hiess im Portal «mit allen Unterschriften»,
-- obwohl niemand von uns unterschrieben hatte. Der Vertrag aus der Auswahl des Kunden (Entscheid 0079) kennt die
-- unterschreibende Person schon; jetzt gilt dieselbe Regel für beide Wege:
--   * Beim Freigeben eines Werkvertrags wählt man, wer für uns unterschreibt (eingetragen in
--     `einstellungen.portal.vertrag.unterzeichner`, Unterschrift selbst hinterlegt und fürs Portal erlaubt).
--     Ohne das lässt sich nicht freigeben, solange der Kunde im Portal unterschreiben kann.
--   * Die Person steht an der Fassung (`dokument_fassungen.unterzeichner_id`). Ihre Unterschrift kommt wie bisher
--     erst in die Kopie mit den Unterschriften, nachdem der Kunde unterschrieben hat.
--   * Portal und Nachweis sagen nur dann «mit beiden Unterschriften», wenn es stimmt.

alter table public.dokument_fassungen add column if not exists unterzeichner_id uuid references public.personen(id);
comment on column public.dokument_fassungen.unterzeichner_id is
  'Nur Werkvertrag: wer für uns unterschreibt. Gesetzt beim Freigeben, danach fest wie die Fassung.';

/** Wer bei dieser Fassung für uns unterschreibt: an der Fassung gewählt, sonst beim Vertrag aus der Auswahl. */
create or replace function intern.portal_zeichner_von(p_fassung uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(f.unterzeichner_id, nullif(w.portal ->> 'unterzeichner_id', '')::uuid)
    from public.dokument_fassungen f
    left join public.werkvertraege w on w.id = f.bezug_id
   where f.id = p_fassung and f.art = 'werkvertrag'
$$;

/**
 * Für den Dialog «Fürs Portal freigeben»: Braucht es jemanden, der für uns unterschreibt, und wer kommt in Frage?
 * `bereit` heisst: Unterschrift selbst hinterlegt und fürs Portal erlaubt.
 */
create or replace function public.portal_fassung_zeichner(p_art text, p_bezug uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'ich', p.id = ich,
               'hinterlegt', intern.unterschrift_hinterlegt(p.id), 'bereit', intern.portal_unterschrift_bereit(p.id)) order by p.name)
        from public.personen p where intern.portal_darf_zeichnen(p.id, b.mandant)), '[]'::jsonb));
end
$$;
revoke execute on function public.portal_fassung_zeichner(text, uuid) from public, anon;
grant execute on function public.portal_fassung_zeichner(text, uuid) to authenticated;

drop function if exists public.portal_fassung_freigeben(text, uuid, text, text, bigint, text, timestamptz);

/**
 * Gibt eine Fassung fürs Portal frei. Die Datei liegt schon im Speicher «portal» (Pfad beginnt mit dem Mandat), die
 * App schickt Prüfsumme und Grösse mit. Die bisher gültige Fassung wird zurückgezogen (mit Vermerk). Beim Werkvertrag
 * gehört dazu, wer für uns unterschreibt (`p_unterzeichner`), sobald der Kunde im Portal unterschreiben kann.
 */
create or replace function public.portal_fassung_freigeben(p_art text, p_bezug uuid, p_pfad text, p_sha256 text, p_bytes bigint,
  p_titel text default null, p_annahme_bis timestamptz default null, p_unterzeichner uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  n integer;
  v_id uuid;
  bis timestamptz;
begin
  if p_art not in ('offerte', 'werkvertrag') then raise exception using errcode = 'P0001', message = 'fassung.art_unbekannt'; end if;
  select * into b from intern.portal_bezug(p_art, p_bezug);
  if b.kontakt_id is null then raise exception using errcode = 'P0002', message = 'fassung.bezug_unbekannt'; end if;
  if not intern.portal_an(b.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  -- Den Werkvertrag gibt nur frei, wer dafür bestimmt ist (leer = nur Administration).
  if p_art = 'werkvertrag' and not intern.hat_recht('admin')
     and not coalesce(cfg -> 'vertrag_freigabe', '[]') ? ich.kuerzel then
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
  bis := coalesce(p_annahme_bis,
    ((coalesce(b.gueltig_bis, (now() at time zone 'Europe/Zurich')::date + coalesce((cfg ->> 'annahme_tage')::int, 30)) + 1)::timestamp
      at time zone 'Europe/Zurich') - interval '1 minute');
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
    coalesce(nullif(trim(p_titel), ''), case p_art when 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer),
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
$$;
revoke execute on function public.portal_fassung_freigeben(text, uuid, text, text, bigint, text, timestamptz, uuid) from public, anon;
grant execute on function public.portal_fassung_freigeben(text, uuid, text, text, bigint, text, timestamptz, uuid) to authenticated;

/** Kundensicht: sagt dem Portal auch, wer für uns unterschreibt (nur wenn die Unterschrift bereitliegt). */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', d.offen and coalesce(ich.status, 'offen') = 'offen'
                         and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)),
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'zeichnung', coalesce((uc.cfg ->> 'zeichnung')::boolean, false),
                 'fuer_halora', (select p.name from public.personen p
                                  where p.id = intern.portal_zeichner_von(d.id) and intern.portal_unterschrift_bereit(p.id)),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true), '[]'))
$$;

/** Der Beleg nennt auch, wer für uns unterschreibt. */
create or replace function public.portal_beleg(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  d record;
  b record;
  stand text;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  stand := intern.portal_fassung_stand(p_fassung);
  if stand = 'offen' then raise exception using errcode = 'P0002', message = 'portal.beleg_fehlt'; end if;
  select * into b from intern.portal_bezug(d.art, (select bezug_id from public.dokument_fassungen where id = p_fassung));
  perform intern.portal_vermerk(z_id, 'kunde', 'beleg_geoeffnet', jsonb_build_object('fassung_id', d.id, 'fassung', d.fassung));
  return jsonb_build_object('ok', true, 'beleg', jsonb_build_object(
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'sprache', z.sprache,
    'art', d.art, 'titel', d.titel, 'nummer', b.nummer, 'fassung', d.fassung,
    'freigegeben_am', d.freigegeben_am, 'sha256', d.sha256,
    'stand', stand,
    'halora', (select p.name from public.personen p where p.id = intern.portal_zeichner_von(p_fassung)),
    -- Abgeschlossen ist erst, wenn alle bestätigt haben: dann zählt die letzte Bestätigung.
    'abgeschlossen_am', case when stand = 'unterzeichnet' then (
      select max(u.unterzeichnet_am) from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet') end,
    'unterzeichner', (
      select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'funktion', u.funktion, 'am', u.unterzeichnet_am,
               'weg', u.weg, 'kanal', u.kanal, 'ich', u.zugang_id is not distinct from z_id,
               'zeichnung', case when u.status = 'unterzeichnet' then u.zeichnung end)
               order by u.erstellt_am, u.name), '[]')
        from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'),
    -- Der Wortlaut, dem zugestimmt wurde: der eigene, sonst der der ersten Person (er ist für alle derselbe).
    'erklaerungen', (
      select u.erklaerungen -> 'texte' from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet'
         and u.weg = 'portal' and u.erklaerungen is not null
       order by (u.zugang_id is not distinct from z_id) desc, u.unterzeichnet_am limit 1)));
end
$$;
revoke execute on function public.portal_beleg(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_beleg(text, uuid) to service_role;

/** Das unterschriebene PDF: unsere Unterschrift kommt von der Person, die an der Fassung oder an der Auswahl steht. */
create or replace function public.portal_vertrag_unterschrieben(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  d record;
  w public.werkvertraege;
  uz uuid;
  fertig text;
begin
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung and x.art = 'werkvertrag';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if intern.portal_fassung_stand(p_fassung) <> 'unterzeichnet' then
    raise exception using errcode = 'P0002', message = 'portal.beleg_fehlt';
  end if;
  select x.* into w from public.werkvertraege x join public.dokument_fassungen f on f.bezug_id = x.id where f.id = p_fassung;
  uz := intern.portal_zeichner_von(p_fassung);
  fertig := w.mandant || '/unterschrieben/' || p_fassung || '.pdf';
  perform intern.portal_vermerk(z_id, 'kunde', 'dokument_geoeffnet',
    jsonb_build_object('fassung_id', p_fassung, 'art', 'werkvertrag_unterschrieben', 'fassung', d.fassung));
  return jsonb_build_object('ok', true, 'nummer', w.nummer, 'sprache', w.sprache, 'titel', d.titel,
    'ort', (select l.firma_ort from public.werkvertraege_liste l where l.id = w.id),
    'pfad_fassung', d.speicher_pfad, 'pfad_fertig', fertig,
    'vorhanden', exists (select 1 from storage.objects where bucket_id = 'portal' and name = fertig),
    'unterschriften', coalesce((
      select jsonb_agg(jsonb_build_object('name', u.name, 'am', u.unterzeichnet_am, 'weg', u.weg, 'kanal', u.kanal,
               'zeichnung', u.zeichnung) order by u.unterzeichnet_am)
        from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.status = 'unterzeichnet' and u.geloescht_am is null), '[]'::jsonb),
    'halora', case when uz is not null then jsonb_build_object(
      'name', (select p.name from public.personen p where p.id = uz),
      'am', w.unterschrift -> 'am',
      'pfad_bild', case when intern.portal_unterschrift_bereit(uz) then uz::text || '/unterschrift.png' end) end);
end
$$;
revoke execute on function public.portal_vertrag_unterschrieben(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_vertrag_unterschrieben(text, uuid) to service_role;

-- Eine Frage oder Nachricht aus dem Portal ist erst erledigt, wenn die Kundin eine Antwort hat (Befund S4):
-- «Erledigt» an der Aufgabe allein liess ihre Meldung für immer «offen» stehen. Die Antwort erledigt die Aufgabe
-- von selbst (`portal_anliegen_beantworten`), darum braucht es hier nur die Sperre. Wünsche aus der Auswahl und
-- Störungen (Service-Fall) sind nicht betroffen.
create or replace function intern.portal_aufgabe_braucht_antwort() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.erledigt_am is not null and old.erledigt_am is null and new.quelle = 'portal'
     and exists (select 1 from public.portal_anliegen a
                  where a.aufgabe_id = new.id and a.antwort is null and a.geloescht_am is null
                    and a.art in ('frage', 'nachricht') and a.wunsch is null) then
    raise exception using errcode = 'P0001', message = 'portal.antwort_fehlt';
  end if;
  return new;
end
$$;
drop trigger if exists portal_antwort on public.aufgaben;
create trigger portal_antwort before update of erledigt_am on public.aufgaben
  for each row execute function intern.portal_aufgabe_braucht_antwort();

select intern.mandatslogik_einrichten();
