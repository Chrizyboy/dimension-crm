-- Kundenportal «Mein Halora»: das Inbetriebnahme-Protokoll unter «Unterlagen» (Chris, 1.1.2027, Entscheid 0086).
-- Das Protokoll ist das PDF des abgeschlossenen IBN-Rapports, dasselbe, das wir dem Kunden per Mail senden. Im Portal
-- steht es erst, wenn jemand von Halora es freigibt (der Klick ist die Freigabe). Wird der Rapport wieder geöffnet,
-- verschwindet es von selbst: Der Kunde soll kein Protokoll sehen, an dem noch gearbeitet wird.

-- Eine eigene Tabelle statt Spalten am Rapport: Ein abgeschlossener Rapport ist fest (Trigger rapport_vorbereiten),
-- und die Freigabe fürs Portal ändert am Rapport selbst nichts.
create table if not exists intern.portal_protokolle (
  rapport_id  uuid primary key references public.rapporte (id),
  dokument_id uuid not null references public.dokumente (id),
  am          timestamptz not null default now(),
  von         uuid references public.personen (id)
);
comment on table intern.portal_protokolle is
  'Inbetriebnahme-Protokolle, die der Kunde im Portal unter «Unterlagen» öffnen kann: je Rapport das freigegebene PDF. Nur über rapport_portal_freigeben / rapport_portal_zurueckziehen.';

-- Wem das Protokoll gehört: Kunde und Gebäude des Projekts.
create or replace function intern.rapport_portal_bezug(p_rapport uuid)
  returns table (rapport public.rapporte, kontakt_id uuid, objekt_id uuid, projekt_nummer text)
  language sql stable security definer set search_path = '' as $$
  select r, p.kontakt_id, p.objekt_id, p.nummer
    from public.rapporte r join public.projekte p on p.id = r.projekt_id and p.geloescht_am is null
   where r.id = p_rapport and r.geloescht_am is null
$$;

-- Stand für die Rapport-Akte: freigegeben seit wann und von wem, und ob es hier überhaupt geht.
create or replace function public.rapport_portal_stand(p_rapport uuid) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  b record;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into b from intern.rapport_portal_bezug(p_rapport);
  if not found or (b.rapport).art <> 'ibn' or not intern.portal_an((b.rapport).mandant) then
    return jsonb_build_object('moeglich', false);
  end if;
  return jsonb_build_object(
    'moeglich', (b.rapport).abgeschlossen_am is not null and b.objekt_id is not null,
    'freigegeben_am', (select f.am from intern.portal_protokolle f where f.rapport_id = p_rapport),
    'freigegeben_von', (select x.name from intern.portal_protokolle f join public.personen x on x.id = f.von
                         where f.rapport_id = p_rapport));
end
$$;

-- Freigeben: das abgelegte PDF dieses Rapports. Wiederholt freigegeben ersetzt das frühere PDF.
create or replace function public.rapport_portal_freigeben(p_rapport uuid, p_dokument uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  b record;
  ich uuid := intern.meine_person_id();
begin
  if ich is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into b from intern.rapport_portal_bezug(p_rapport);
  if not found then raise exception using errcode = 'P0002', message = 'baustelle.rapport_nicht_gefunden'; end if;
  if not intern.portal_an((b.rapport).mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  if (b.rapport).art <> 'ibn' or (b.rapport).abgeschlossen_am is null or b.objekt_id is null then
    raise exception using errcode = 'P0001', message = 'protokoll.nicht_bereit';
  end if;
  if not exists (select 1 from public.dokumente d
                  where d.id = p_dokument and d.geloescht_am is null and d.bezug_tabelle = 'rapporte' and d.bezug_id = p_rapport
                    and d.speicher = 'intern' and d.speicher_pfad is not null and d.mime_typ = 'application/pdf') then
    raise exception using errcode = 'P0001', message = 'fassung.datei_fehlt';
  end if;
  insert into intern.portal_protokolle (rapport_id, dokument_id, am, von) values (p_rapport, p_dokument, now(), ich)
  on conflict (rapport_id) do update set dokument_id = excluded.dokument_id, am = excluded.am, von = excluded.von;
  perform intern.vermerke(b.kontakt_id, null, (b.rapport).projekt_id,
    'Inbetriebnahme-Protokoll ' || coalesce(nullif((b.rapport).nummer, ''), b.projekt_nummer) || ' fürs Kundenportal freigegeben',
    jsonb_build_object('portal', true, 'rapport_id', p_rapport));
  return jsonb_build_object('ok', true);
end
$$;

-- Zurückziehen: Das Protokoll steht nicht mehr im Portal. Das PDF bleibt in der Akte.
create or replace function public.rapport_portal_zurueckziehen(p_rapport uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  b record;
begin
  if intern.meine_person_id() is null or not intern.hat_recht('basis') then
    raise exception using errcode = '42501', message = 'recht.fehlt';
  end if;
  select * into b from intern.rapport_portal_bezug(p_rapport);
  if not found then raise exception using errcode = 'P0002', message = 'baustelle.rapport_nicht_gefunden'; end if;
  delete from intern.portal_protokolle where rapport_id = p_rapport;
  if not found then return jsonb_build_object('ok', true, 'doppelt', true); end if;
  perform intern.vermerke(b.kontakt_id, null, (b.rapport).projekt_id,
    'Inbetriebnahme-Protokoll ' || coalesce(nullif((b.rapport).nummer, ''), b.projekt_nummer) || ' im Kundenportal zurückgezogen',
    jsonb_build_object('portal', true, 'rapport_id', p_rapport));
  return jsonb_build_object('ok', true, 'doppelt', false);
end
$$;

-- Wird ein Rapport wieder geöffnet oder gelöscht, steht sein Protokoll nicht mehr im Portal.
create or replace function intern.rapport_portal_aufraeumen() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.abgeschlossen_am is null or new.geloescht_am is not null then
    delete from intern.portal_protokolle where rapport_id = new.id;
  end if;
  return null;
end
$$;
drop trigger if exists portal_aufraeumen on public.rapporte;
create trigger portal_aufraeumen after update of abgeschlossen_am, geloescht_am on public.rapporte
  for each row execute function intern.rapport_portal_aufraeumen();

-- Fürs Portal: die freigegebenen Protokolle der Gebäude, die diese Person sieht. Ohne Internes.
create or replace function intern.portal_protokolle_fuer(p_zugang uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('protokolle', coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'id', r.id, 'objekt_id', p.objekt_id, 'datum', r.datum,
             'nummer', nullif(r.nummer, ''), 'projekt', nullif(p.nummer, ''),
             'freigegeben_am', f.am)) order by r.datum desc, r.id)
      from public.portal_zugaenge z
      join public.rapporte r on r.mandant = z.mandant
      join intern.portal_protokolle f on f.rapport_id = r.id
      join public.projekte p on p.id = r.projekt_id and p.geloescht_am is null
      join public.dokumente d on d.id = f.dokument_id and d.geloescht_am is null
     where z.id = p_zugang and z.geloescht_am is null
       and r.geloescht_am is null and r.art = 'ibn' and r.abgeschlossen_am is not null
       and p.objekt_id in (select h from intern.portal_haeuser(z.id) h)), '[]'::jsonb))
$$;

create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', v.liste,
              'projekte', intern.portal_projekte_aus(p_zugang, v.liste))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
         || intern.portal_wahl_fuer(p_zugang)
         || intern.portal_rechnungen_fuer(p_zugang)
         || coalesce(intern.portal_anlagen_fuer(p_zugang), '{}'::jsonb)
         || intern.portal_protokolle_fuer(p_zugang)
         || jsonb_build_object(
              'kontakt', coalesce(
                (select intern.portal_kontakt(z.mandant, z.sprache) from public.portal_zugaenge z where z.id = p_zugang),
                '{}'::jsonb),
              'ansprechperson', (
                select jsonb_build_object('name', x.name, 'email', x.email)
                  from public.portal_zugaenge z
                  join public.personen x on x.id = intern.portal_zustaendig(z.kontakt_id, null)
                 where z.id = p_zugang))
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

-- Die Datei: nur ein eigenes, freigegebenes Protokoll. Jedes Öffnen steht im Protokoll des Zugangs.
create or replace function public.portal_protokoll_datei(p_token text, p_id uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  z uuid := intern.portal_sitzung(p_token);
  r public.rapporte;
  d public.dokumente;
begin
  select x.* into r
    from public.rapporte x
    join public.portal_zugaenge zg on zg.id = z and zg.mandant = x.mandant
    join public.projekte p on p.id = x.projekt_id and p.geloescht_am is null
   where x.id = p_id and x.geloescht_am is null and x.art = 'ibn' and x.abgeschlossen_am is not null
     and p.objekt_id in (select h from intern.portal_haeuser(z) h);
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select x.* into d from public.dokumente x join intern.portal_protokolle f on f.dokument_id = x.id
   where f.rapport_id = r.id and x.geloescht_am is null and x.speicher = 'intern' and x.speicher_pfad is not null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  perform intern.portal_vermerk(z, 'kunde', 'protokoll_geoeffnet', jsonb_build_object('rapport_id', r.id));
  return jsonb_build_object('pfad', d.speicher_pfad, 'titel', 'Inbetriebnahme-Protokoll ' || coalesce(nullif(r.nummer, ''), ''));
end
$$;

revoke all on function public.portal_protokoll_datei(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_protokoll_datei(text, uuid) to service_role;
revoke all on function public.rapport_portal_stand(uuid), public.rapport_portal_freigeben(uuid, uuid),
  public.rapport_portal_zurueckziehen(uuid) from public, anon;
grant execute on function public.rapport_portal_stand(uuid), public.rapport_portal_freigeben(uuid, uuid),
  public.rapport_portal_zurueckziehen(uuid) to authenticated;

select intern.mandatslogik_einrichten();
