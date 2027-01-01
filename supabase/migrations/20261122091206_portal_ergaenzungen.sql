-- Kundenportal, Ergänzungen 1, 4 und 5 (Chris, 1.1.2027: «Alle sechs bauen»):
--   1. Eigene Uploads ansehen und zurückziehen (zurückgezogen = Papierkorb in Halora Work, nichts wird hart gelöscht).
--   4. Foto zur Störungs- oder Mangelmeldung: Die Datei hängt danach am Service-Fall, wo die Technik sie braucht.
--   5. Rückfrage auf eine Antwort: bleibt beim selben Thema, geht an die Person, die geantwortet hat.
-- Alles wiederholbar mit der Kennung vom Gerät; Grenzen (Fotos je Meldung) sind Daten in `einstellungen.portal`.

alter table public.portal_anliegen add column if not exists zu_id uuid references public.portal_anliegen (id);
alter table public.portal_uploads add column if not exists anliegen_id uuid references public.portal_anliegen (id);
comment on column public.portal_anliegen.zu_id is 'Rückfrage: die erste Meldung des Themas (immer die Wurzel, nie eine Rückfrage).';
comment on column public.portal_uploads.anliegen_id is 'Foto zu einer Störungs- oder Mangelmeldung aus dem Portal.';
-- Eine Rückfrage zu einer Störung braucht beides: die Aufgabe (damit sie jemand beantwortet) und den Service-Fall
-- (damit die Antwort dort im Verlauf steht). Für erste Meldungen bleibt es bei «Aufgabe oder Fall».
alter table public.portal_anliegen drop constraint if exists portal_anliegen_check;
alter table public.portal_anliegen add constraint portal_anliegen_check
  check (zu_id is not null or num_nonnulls(aufgabe_id, service_fall_id) <= 1);
create index if not exists portal_anliegen_zu on public.portal_anliegen (zu_id) where zu_id is not null;
create index if not exists portal_uploads_anliegen on public.portal_uploads (anliegen_id) where anliegen_id is not null;

update public.einstellungen
   set wert = jsonb_set(wert, '{upload,pro_anliegen}', '3'::jsonb)
 where schluessel = 'portal' and jsonb_typeof(wert -> 'upload') = 'object' and not (wert -> 'upload') ? 'pro_anliegen';

-- 1. Eigene Uploads -------------------------------------------------------------------------------------------

/** Ablageort eines eigenen Uploads, damit der Portal-Server einen kurzlebigen Link ausstellen kann. */
create or replace function public.portal_upload_datei(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  u public.portal_uploads;
begin
  select * into u from public.portal_uploads
   where id = p_id and zugang_id = z_id and stand = 'da' and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt'; end if;
  perform intern.portal_vermerk(z_id, 'kunde', 'upload_geoeffnet', jsonb_build_object('id', p_id));
  return jsonb_build_object('pfad', u.pfad, 'titel', u.name);
end
$$;

/**
 * Zieht einen eigenen Upload zurück: Er verschwindet im Portal, das Dokument kommt in Halora Work in den Papierkorb
 * (wiederherstellbar), und im Verlauf steht, dass die Kundin es zurückgezogen hat.
 */
create or replace function public.portal_upload_zurueckziehen(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  u public.portal_uploads;
  v_kunde uuid;
  v_fall uuid;
begin
  select * into u from public.portal_uploads where id = p_id and zugang_id = z_id for update;
  if not found or u.stand <> 'da' then raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt'; end if;
  if u.geloescht_am is not null then return jsonb_build_object('ok', true, 'doppelt', true); end if;
  update public.portal_uploads set geloescht_am = now() where id = p_id;
  update public.dokumente set geloescht_am = now() where id = u.dokument_id and geloescht_am is null;
  v_kunde := coalesce((select o.kontakt_id from public.objekte o where o.id = u.objekt_id), u.kontakt_id);
  perform intern.vermerke(v_kunde, null, null, 'Im Kundenportal zurückgezogen: ' || u.name || ' (liegt im Papierkorb)',
    jsonb_build_object('portal', true, 'dokument_id', u.dokument_id));
  select a.service_fall_id into v_fall from public.portal_anliegen a where a.id = u.anliegen_id;
  if v_fall is not null then
    update public.service_faelle
       set verlauf = verlauf || jsonb_build_array(jsonb_build_object('am', now(), 'person_id', null, 'art', 'system',
             'text', 'Foto im Kundenportal zurückgezogen: ' || u.name))
     where id = v_fall and geloescht_am is null;
  end if;
  perform intern.portal_vermerk(z_id, 'kunde', 'upload_zurueckgezogen', jsonb_build_object('id', p_id));
  return jsonb_build_object('ok', true, 'doppelt', false);
end
$$;

-- 4. Foto zur Störungs- oder Mangelmeldung --------------------------------------------------------------------

/**
 * Hängt einen eigenen, fertig hochgeladenen Upload an die eigene Störungs- oder Mangelmeldung. Das Dokument wandert
 * von der Kundenakte an den Service-Fall. Höchstens `upload.pro_anliegen` Dateien je Meldung.
 */
create or replace function public.portal_anliegen_anhang(p_token text, p_anliegen uuid, p_upload uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  a public.portal_anliegen;
  u public.portal_uploads;
  v_max int := coalesce((select (wert -> 'upload' ->> 'pro_anliegen')::int from public.einstellungen where schluessel = 'portal'), 3);
begin
  select * into a from public.portal_anliegen where id = p_anliegen and zugang_id = z_id and geloescht_am is null for update;
  if not found or a.art not in ('stoerung', 'mangel') then
    raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt';
  end if;
  select * into u from public.portal_uploads
   where id = p_upload and zugang_id = z_id and stand = 'da' and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt'; end if;
  if u.anliegen_id = a.id then return jsonb_build_object('ok', true, 'doppelt', true); end if;
  if u.anliegen_id is not null then raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt'; end if;
  if (select count(*) from public.portal_uploads x where x.anliegen_id = a.id and x.geloescht_am is null) >= v_max then
    raise exception using errcode = 'P0001', message = 'portal.anhang_viele';
  end if;
  update public.portal_uploads set anliegen_id = a.id where id = u.id;
  if a.service_fall_id is not null then
    update public.dokumente set bezug_tabelle = 'service_faelle', bezug_id = a.service_fall_id
     where id = u.dokument_id and geloescht_am is null;
    update public.service_faelle
       set verlauf = verlauf || jsonb_build_array(jsonb_build_object('am', now(), 'person_id', null, 'art', 'system',
             'text', 'Foto aus dem Kundenportal: ' || u.name))
     where id = a.service_fall_id and geloescht_am is null;
  end if;
  perform intern.portal_vermerk(z_id, 'kunde', 'anliegen_anhang', jsonb_build_object('id', a.id, 'upload', u.id));
  return jsonb_build_object('ok', true, 'doppelt', false);
end
$$;

-- 5. Rückfrage auf eine Antwort -------------------------------------------------------------------------------

/**
 * Rückfrage zu einer eigenen, schon beantworteten Meldung. Sie bleibt beim Thema (`zu_id` = erste Meldung), gibt
 * genau eine Aufgabe bei der Person, die geantwortet hat (sonst bei der zuständigen), und hat dieselbe Zusage.
 * Solange eine Rückfrage offen ist, gibt es keine zweite: So wartet bei uns nie ein Stapel zum selben Thema.
 */
create or replace function public.portal_anliegen_rueckfrage(p_token text, p_id uuid, p_zu uuid, p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  k public.kontakte;
  cfg jsonb := coalesce((select wert -> 'anliegen' from public.einstellungen where schluessel = 'portal'), '{}');
  a public.portal_anliegen;
  e public.portal_anliegen;
  v_wurzel uuid;
  v_text text := trim(coalesce(p_text, ''));
  v_person uuid;
  v_aufgabe uuid;
  v_bis date := intern.arbeitstage_plus(intern.heute_zuerich(), coalesce((cfg ->> 'antwort_arbeitstage')::int, 2));
  v_name text;
  v_titel text;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  select * into z from public.portal_zugaenge where id = z_id;
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 96));
  select * into a from public.portal_anliegen where id = p_id;
  if found then
    if a.zugang_id <> z_id then raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt'; end if;
    return jsonb_build_object('ok', true, 'id', a.id, 'doppelt', true, 'rueckmeldung_bis', a.rueckmeldung_bis);
  end if;
  if char_length(v_text) < 2 or char_length(v_text) > 4000 then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_text';
  end if;
  select * into e from public.portal_anliegen where id = p_zu and zugang_id = z_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt'; end if;
  v_wurzel := coalesce(e.zu_id, e.id);
  perform pg_advisory_xact_lock(hashtextextended(v_wurzel::text, 97));
  -- Eine Rückfrage gibt es nur auf eine Antwort, und immer nur eine aufs Mal.
  if e.antwort is null or exists (select 1 from public.portal_anliegen x
                                   where x.zu_id = v_wurzel and x.antwort is null and x.geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'portal.rueckfrage_offen';
  end if;
  if (select count(*) from public.portal_anliegen x
       where x.zugang_id = z_id and x.erstellt_am > now() - interval '1 day')
     >= coalesce((cfg ->> 'pro_tag')::int, 10) then
    perform intern.portal_vermerk(z_id, 'system', 'anliegen_gebremst');
    return jsonb_build_object('ok', false, 'grund', 'gebremst');
  end if;

  select * into k from public.kontakte where id = z.kontakt_id;
  v_name := intern.kontaktname(k);
  select x.id into v_person from public.personen x where x.id = e.beantwortet_von and x.aktiv and x.geloescht_am is null;
  v_person := coalesce(v_person, intern.portal_zustaendig(z.kontakt_id, e.objekt_id));
  v_titel := left('Rückfrage aus dem Kundenportal: ' || v_name, 200);
  insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, erstellt_von)
  values (v_titel,
    v_text || E'\n\nBezieht sich auf die Antwort vom ' || to_char(e.beantwortet_am at time zone 'Europe/Zurich', 'DD.MM.YYYY')
      || ': ' || left(e.antwort, 400),
    v_bis, v_person,
    case when e.service_fall_id is not null then 'service_faelle' else 'kontakte' end,
    coalesce(e.service_fall_id, z.kontakt_id), 'portal', null)
  returning id into v_aufgabe;
  insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
  select x.id, 'info', v_titel, 'Question complémentaire du portail client : ' || v_name,
         left(v_text, 300), left(v_text, 300), '/tasks?aufgabe=' || v_aufgabe
    from public.personen x
    left join public.rollen ro on ro.schluessel = x.rolle
   where x.aktiv and x.geloescht_am is null
     and (x.id = v_person or (v_person is null and ('admin' = any (x.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')))));
  perform intern.vermerke(z.kontakt_id, null, null, 'Rückfrage aus dem Kundenportal: ' || left(v_text, 500),
    jsonb_build_object('portal', true, 'anliegen_id', p_id));
  if e.service_fall_id is not null then
    update public.service_faelle
       set verlauf = verlauf || jsonb_build_array(jsonb_build_object('am', now(), 'person_id', null, 'art', 'system',
             'text', 'Rückfrage im Kundenportal von ' || v_name || ': ' || left(v_text, 1000)))
     where id = e.service_fall_id and geloescht_am is null;
  end if;

  insert into public.portal_anliegen (id, zugang_id, kontakt_id, objekt_id, art, fassung_id, text, aufgabe_id,
    service_fall_id, rueckmeldung_bis, zu_id)
  values (p_id, z_id, z.kontakt_id, e.objekt_id, 'frage', e.fassung_id, v_text, v_aufgabe, e.service_fall_id, v_bis, v_wurzel);
  perform intern.portal_vermerk(z_id, 'kunde', 'anliegen', jsonb_build_object('id', p_id, 'art', 'rueckfrage', 'zu', v_wurzel));
  return jsonb_build_object('ok', true, 'id', p_id, 'doppelt', false, 'rueckmeldung_bis', v_bis);
end
$$;

-- Was das Portal dazu zeigt -----------------------------------------------------------------------------------

create or replace function intern.portal_anliegen_zeile(a public.portal_anliegen, p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'art', a.art, 'zweck', a.zweck, 'text', a.text, 'am', a.erstellt_am, 'fassung_id', a.fassung_id, 'objekt_id', a.objekt_id,
    'zu_id', a.zu_id,
    'ich', a.zugang_id is not distinct from p_zugang,
    'von', (select intern.kontaktname(k) from public.portal_zugaenge z join public.kontakte k on k.id = z.kontakt_id
             where z.id = a.zugang_id),
    -- Eine Rückfrage hat ihren eigenen Stand (offen oder beantwortet), auch wenn sie zu einem Service-Fall gehört.
    'stand', case
      when a.zu_id is not null then case when a.antwort is not null then 'beantwortet' else 'offen' end
      when f.id is not null and f.status = 'erledigt' then 'erledigt'
      when f.id is not null and f.status <> 'neu' then 'in_arbeit'
      when a.antwort is not null then 'beantwortet'
      else 'offen' end,
    'nummer', case when a.zu_id is null then f.nummer end, 'termin_am', case when a.zu_id is null then f.termin_am end,
    'rueckmeldung_bis', a.rueckmeldung_bis,
    'ueberfaellig', a.antwort is null and (f.id is null or f.status = 'neu' or a.zu_id is not null)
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
$$;

create or replace function intern.portal_uploads_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'uploads', coalesce((
      select jsonb_agg(jsonb_build_object('id', u.id, 'art', u.art, 'name', u.name, 'am', u.fertig_am, 'bytes', u.bytes,
                 'anliegen_id', u.anliegen_id)
               order by u.fertig_am desc)
        from (select * from public.portal_uploads x
               where x.zugang_id = p_zugang and x.stand = 'da' and x.geloescht_am is null
               order by x.fertig_am desc limit 30) u), '[]'::jsonb),
    'upload', (select jsonb_build_object('max_mb', coalesce((wert -> 'upload' ->> 'max_mb')::int, 15),
                        'typen', coalesce(wert -> 'upload' -> 'typen', '[]'::jsonb),
                        'pro_anliegen', coalesce((wert -> 'upload' ->> 'pro_anliegen')::int, 3))
                 from public.einstellungen where schluessel = 'portal'))
$$;

revoke all on function public.portal_upload_datei(text, uuid), public.portal_upload_zurueckziehen(text, uuid),
  public.portal_anliegen_anhang(text, uuid, uuid), public.portal_anliegen_rueckfrage(text, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.portal_upload_datei(text, uuid), public.portal_upload_zurueckziehen(text, uuid),
  public.portal_anliegen_anhang(text, uuid, uuid), public.portal_anliegen_rueckfrage(text, uuid, uuid, text)
  to service_role;

select intern.mandatslogik_einrichten();
