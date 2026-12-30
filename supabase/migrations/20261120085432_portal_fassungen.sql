-- Kundenportal «Mein Halora», Stufe 1 Teil 2 (Entscheid 0074): Offerte und Werkvertrag als feste Fassung fürs Portal.
--
-- Der Kunde sieht im Portal nie «die aktuelle Datei», sondern genau die Fassung, die jemand bei Halora freigegeben
-- hat: eine Kopie im privaten Speicher «portal» mit Prüfsumme. So ist später belegbar, was er gesehen und angenommen
-- hat. Eine neue Fassung ersetzt die alte nie still: die alte wird mit Vermerk zurückgezogen.
--
--   * Freigeben nur über `portal_fassung_freigeben` (Offerte: alle mit Kundenkontakt; Werkvertrag: Administration
--     oder die Personen aus `einstellungen.portal.vertrag_freigabe`), zurückziehen über `portal_fassung_zurueckziehen`.
--   * Der Kunde bekommt die Datei nur über einen kurzlebigen Link (`portal_dokument`, Edge Function «portal»),
--     jedes Öffnen steht im Protokoll.
--   * Offerten und Verträge sieht nur, wer am Gebäude eine Rolle mit «preise» hat.

update public.einstellungen
   set wert = '{"vertrag_freigabe": [], "annahme_tage": 30}'::jsonb || wert
 where schluessel = 'portal';

insert into storage.buckets (id, name, public) values ('portal', 'portal', false)
on conflict (id) do nothing;
-- Ablegen und lesen nur im eigenen Mandat (erster Ordner = Mandat). Kein Ändern, kein Löschen: Fassungen bleiben.
create policy "portal lesen" on storage.objects for select to authenticated
  using (bucket_id = 'portal' and intern.hat_recht('basis') and (storage.foldername(name))[1] = intern.mandant());
create policy "portal ablegen" on storage.objects for insert to authenticated
  with check (bucket_id = 'portal' and intern.hat_recht('basis') and (storage.foldername(name))[1] = intern.mandant());

-- Schreiben nur noch über die Funktionen unten, sonst liesse sich die Regel «wer darf freigeben» umgehen.
drop policy if exists anlegen on public.dokument_fassungen;
drop policy if exists aendern on public.dokument_fassungen;

/** Ist das Kundenportal im aktiven Mandat eingeschaltet? Die Akten zeigen ihre Portal-Knöpfe nur dann. */
create or replace function public.portal_aktiv() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(intern.portal_an(intern.mandant()), false)
$$;
revoke execute on function public.portal_aktiv() from public, anon;
grant execute on function public.portal_aktiv() to authenticated;

/** Kunde, Gebäude und Mandat zu einer Offerte oder einem Werkvertrag; leer, wenn es den Bezug nicht gibt. */
create or replace function intern.portal_bezug(p_art text, p_bezug uuid, out kontakt_id uuid, out objekt_id uuid, out mandant text,
  out gueltig_bis date, out nummer text)
language sql stable security definer set search_path = '' as $$
  select o.kontakt_id, o.objekt_id, o.mandant, o.gueltig_bis, o.nummer
    from public.offerten o where p_art = 'offerte' and o.id = p_bezug and o.geloescht_am is null
  union all
  select w.kontakt_id, p.objekt_id, w.mandant, null::date, w.nummer
    from public.werkvertraege w left join public.projekte p on p.id = w.projekt_id
   where p_art = 'werkvertrag' and w.id = p_bezug and w.geloescht_am is null
$$;

/**
 * Gibt eine Fassung fürs Portal frei. Die Datei liegt schon im Speicher «portal» (Pfad beginnt mit dem Mandat), die
 * App schickt Prüfsumme und Grösse mit. Die bisher gültige Fassung wird zurückgezogen (mit Vermerk).
 */
create or replace function public.portal_fassung_freigeben(p_art text, p_bezug uuid, p_pfad text, p_sha256 text, p_bytes bigint,
  p_titel text default null, p_annahme_bis timestamptz default null)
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
    freigegeben_am, freigegeben_von, annahme_bis, mandant)
  values (p_art, case p_art when 'offerte' then 'offerten' else 'werkvertraege' end, p_bezug, n,
    coalesce(nullif(trim(p_titel), ''), case p_art when 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer),
    p_pfad, p_sha256, p_bytes, now(), ich.id, bis, b.mandant)
  returning id into v_id;
  perform intern.vermerke(b.kontakt_id, null, null,
    case p_art when 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer || ', Fassung ' || n || ' fürs Kundenportal freigegeben',
    jsonb_build_object('portal', true, 'fassung_id', v_id));
  return jsonb_build_object('id', v_id, 'fassung', n, 'annahme_bis', bis);
end
$$;
revoke execute on function public.portal_fassung_freigeben(text, uuid, text, text, bigint, text, timestamptz) from public, anon;
grant execute on function public.portal_fassung_freigeben(text, uuid, text, text, bigint, text, timestamptz) to authenticated;

/** Zieht eine freigegebene Fassung zurück. Der Kunde sieht sie danach nicht mehr; sie bleibt als Beleg erhalten. */
create or replace function public.portal_fassung_zurueckziehen(p_id uuid, p_grund text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.dokument_fassungen;
  b record;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if nullif(trim(p_grund), '') is null then raise exception using errcode = 'P0001', message = 'fassung.grund_fehlt'; end if;
  select * into f from public.dokument_fassungen where id = p_id and geloescht_am is null and freigegeben_am is not null;
  if not found then raise exception using errcode = 'P0002', message = 'fassung.unbekannt'; end if;
  if f.zurueckgezogen_am is not null then return; end if;
  update public.dokument_fassungen set zurueckgezogen_am = now(), zurueckgezogen_grund = trim(p_grund) where id = p_id;
  select * into b from intern.portal_bezug(f.art, f.bezug_id);
  if b.kontakt_id is not null then
    perform intern.vermerke(b.kontakt_id, null, null,
      coalesce(f.titel, 'Dokument') || ', Fassung ' || f.fassung || ' im Kundenportal zurückgezogen: ' || trim(p_grund),
      jsonb_build_object('portal', true, 'fassung_id', f.id));
  end if;
end
$$;
revoke execute on function public.portal_fassung_zurueckziehen(uuid, text) from public, anon;
grant execute on function public.portal_fassung_zurueckziehen(uuid, text) to authenticated;

/**
 * Die Dokumente, die eine Person im Portal sieht: freigegebene, nicht zurückgezogene Fassungen ihrer Offerten und
 * Werkverträge, sofern ihre Rolle am Gebäude Preise sehen darf. `offen` = die Annahmefrist läuft noch.
 */
create or replace function intern.portal_dokumente_fuer(p_zugang uuid)
returns table (id uuid, art text, titel text, fassung integer, freigegeben_am timestamptz, annahme_bis timestamptz,
  offen boolean, objekt_id uuid, speicher_pfad text, sha256 text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.art, f.titel, f.fassung, f.freigegeben_am, f.annahme_bis,
         f.annahme_bis is null or f.annahme_bis > now(), b.objekt_id, f.speicher_pfad, f.sha256
    from public.portal_zugaenge z
    join public.dokument_fassungen f on f.mandant = z.mandant and f.art in ('offerte', 'werkvertrag')
     and f.freigegeben_am is not null and f.zurueckgezogen_am is null and f.geloescht_am is null
    cross join lateral intern.portal_bezug(f.art, f.bezug_id) b
   where z.id = p_zugang and z.geloescht_am is null and b.kontakt_id = z.kontakt_id
     and (b.objekt_id is null or exists (
           select 1 from public.portal_rollen r
             join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
            where r.zugang_id = z.id and r.objekt_id = b.objekt_id and r.geloescht_am is null
              and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
              and coalesce((a.eigenschaften ->> 'preise')::boolean, false)))
     -- Ohne Gebäude am Dokument braucht es irgendeine Rolle mit Preisen, sonst sähe ein Mitbewohner die Offerte.
     and (b.objekt_id is not null or exists (
           select 1 from public.portal_rollen r
             join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
            where r.zugang_id = z.id and r.geloescht_am is null
              and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
              and coalesce((a.eigenschaften ->> 'preise')::boolean, false)))
$$;

/** Kundensicht wie bisher, ergänzt um die Dokumente (ohne Pfad und Prüfsumme: die Datei gibt es nur über den Link). */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d), '[]'))
$$;

create or replace function public.portal_sicht(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return intern.portal_sicht_mit_dokumenten(intern.portal_sitzung(p_token));
end
$$;
revoke execute on function public.portal_sicht(text) from public, anon, authenticated;
grant execute on function public.portal_sicht(text) to service_role;

create or replace function public.portal_vorschau(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if not exists (select 1 from public.portal_zugaenge where id = p_zugang and geloescht_am is null) then
    raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt';
  end if;
  return intern.portal_sicht_mit_dokumenten(p_zugang);
end
$$;
revoke execute on function public.portal_vorschau(uuid) from public, anon;
grant execute on function public.portal_vorschau(uuid) to authenticated;

/**
 * Der Kunde öffnet ein Dokument: prüft Sitzung und Berechtigung, vermerkt das Öffnen und gibt den Pfad für einen
 * kurzlebigen Link zurück. Nur für den Server (Edge Function «portal»).
 */
create or replace function public.portal_dokument(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z uuid := intern.portal_sitzung(p_token);
  d record;
begin
  select * into d from intern.portal_dokumente_fuer(z) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  perform intern.portal_vermerk(z, 'kunde', 'dokument_geoeffnet',
    jsonb_build_object('fassung_id', d.id, 'art', d.art, 'fassung', d.fassung));
  return jsonb_build_object('pfad', d.speicher_pfad, 'titel', d.titel, 'sha256', d.sha256);
end
$$;
revoke execute on function public.portal_dokument(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_dokument(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
