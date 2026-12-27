-- Social Media über Metricool (Chris 27.12.2026): Loris plant und gibt im CRM frei (oder Chris), Metricool postet.
-- Pro Mandat einstellbar, Standard aus: ohne Verbindung läuft alles bis «geplant». Dazu das Startpaket von Halora
-- (8 Wochen ab 5.1.2027) als Entwürfe und Ideen. Schlüssel nur als Secret METRICOOL_SCHLUESSEL (Edge Function).

-- Status «bei_metricool»: an Metricool übergeben, Metricool veröffentlicht zur geplanten Zeit.
alter table public.social_posts drop constraint if exists social_posts_status_check;
alter table public.social_posts add constraint social_posts_status_check
  check (status in ('idee', 'entwurf', 'zur_freigabe', 'geplant', 'wird_veroeffentlicht', 'bei_metricool',
                    'veroeffentlicht', 'fehler', 'erledigt'));

-- Einstellungen je Mandat (nur Administration ändert, Trigger zz_nur_admin). user_id und blog_id sind keine
-- Geheimnisse, trägt Chris in der App ein. marken: Metricool-Marke (blogId) je Absender, «andreas» = sein Profil.
-- freigeber: wer ausser der Administration die Beiträge einer Marke freigibt (Andreas seine eigenen, Person-ID).
insert into public.einstellungen (schluessel, wert) values ('metricool', jsonb_build_object(
  'mandate', jsonb_build_object(
    'halora', jsonb_build_object('aktiv', false, 'user_id', '', 'zeitzone', 'Europe/Zurich',
      'freigabe_nur_admin', true, 'marken', jsonb_build_object('halora', '', 'andreas', ''),
      'freigeber', jsonb_build_object('andreas', '')),
    'dimension', jsonb_build_object('aktiv', false, 'user_id', '', 'zeitzone', 'Europe/Zurich',
      'freigabe_nur_admin', false, 'marken', jsonb_build_object('dimension', ''), 'freigeber', '{}'::jsonb)
  )))
on conflict (schluessel) do nothing;

/** Metricool-Einstellung eines Mandats (leer, wenn keine). */
create or replace function intern.metricool(p_mandant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select wert -> 'mandate' -> p_mandant from public.einstellungen where schluessel = 'metricool'), '{}')
$$;

/** Postet dieses Mandat über Metricool? */
create or replace function intern.metricool_aktiv(p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((intern.metricool(p_mandant) ->> 'aktiv')::boolean, false)
$$;

/**
 * Freigeben: wie bisher, dazu (Chris 27.12.) nur Administration, wo das Mandat es verlangt (Halora: Chris, Loris),
 * und nie mit Platzhaltern in eckigen Klammern im Text. Über Metricool gilt kein Post als «von Hand».
 */
create or replace function public.social_freigeben(p_id uuid, p_zeitpunkt timestamptz default null)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v public.social_posts;
  n text;
  t text;
  v_max int;
  v_hand boolean := false;
  v_metricool boolean;
begin
  select * into v from public.social_posts where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0001', message = 'social.fehlt'; end if;
  if v.status not in ('idee', 'entwurf', 'zur_freigabe', 'fehler') then
    raise exception using errcode = 'P0001', message = 'social.nicht_entwurf';
  end if;
  if coalesce((intern.metricool(v.mandant) ->> 'freigabe_nur_admin')::boolean, false) and not intern.hat_recht('admin')
     and coalesce(intern.metricool(v.mandant) -> 'freigeber' ->> coalesce(v.details ->> 'marke', ''), '')
         is distinct from intern.meine_person_id()::text then
    raise exception using errcode = 'P0001', message = 'social.freigabe_admin';
  end if;
  if cardinality(v.netzwerke) = 0 then raise exception using errcode = 'P0001', message = 'social.netzwerk_fehlt'; end if;
  v_metricool := intern.metricool_aktiv(v.mandant);
  foreach n in array v.netzwerke loop
    continue when coalesce((v.ergebnis -> n ->> 'ok')::boolean, false);
    t := intern.social_text(v, n);
    if t is null then raise exception using errcode = 'P0001', message = 'social.text_fehlt', detail = n; end if;
    if t ~ '\[[^\]]*\]' then raise exception using errcode = 'P0001', message = 'social.platzhalter', detail = n; end if;
    v_max := case n when 'instagram' then 2200 when 'linkedin' then 3000 else 5000 end;
    if char_length(t) > v_max then
      raise exception using errcode = 'P0001', message = 'social.zu_lang', detail = n;
    end if;
    if n = 'instagram' and jsonb_array_length(v.bilder) = 0 then
      raise exception using errcode = 'P0001', message = 'social.bild_fehlt';
    end if;
    if not v_metricool and not intern.social_verbunden(n) then v_hand := true; end if;
  end loop;
  update public.social_posts
     set status = 'geplant', geplant_am = coalesce(p_zeitpunkt, now()), freigegeben_von = intern.meine_person_id(),
         freigegeben_am = now(),
         datum = (coalesce(p_zeitpunkt, now()) at time zone 'Europe/Zurich')::date,
         zeit = (coalesce(p_zeitpunkt, now()) at time zone 'Europe/Zurich')::time,
         details = (details - 'gemeldet_am') || jsonb_build_object('von_hand', v_hand)
   where id = p_id;
end
$$;

/**
 * Posts zum Veröffentlichen holen. Über Metricool sofort nach der Freigabe (Metricool plant selbst zur
 * geplanten Zeit), sonst erst, wenn die Zeit da ist.
 */
create or replace function public.social_beanspruchen(p_id uuid default null, p_limit int default 5)
returns setof public.social_posts
language sql security definer set search_path = '' as $$
  update public.social_posts s set status = 'wird_veroeffentlicht'
   where s.id in (select x.id from public.social_posts x
                   where x.status = 'geplant' and x.geloescht_am is null
                     and not coalesce((x.details ->> 'von_hand')::boolean, false)
                     and (case when p_id is not null then x.id = p_id
                               else x.geplant_am <= now() or intern.metricool_aktiv(x.mandant) end)
                   order by x.geplant_am limit p_limit for update skip locked)
  returning s.*
$$;

/** Ergebnis der Übergabe an Metricool eintragen (nur Server): alle Netzwerke angenommen → «bei_metricool». */
create or replace function public.social_metricool_ergebnis(p_id uuid, p_ergebnis jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.social_posts;
  v_alle boolean;
begin
  update public.social_posts set ergebnis = ergebnis || coalesce(p_ergebnis, '{}') where id = p_id returning * into v;
  select bool_and(coalesce((v.ergebnis -> n ->> 'ok')::boolean, false)) into v_alle from unnest(v.netzwerke) n;
  update public.social_posts set status = case when v_alle then 'bei_metricool' else 'fehler' end where id = p_id;
end
$$;
revoke execute on function public.social_metricool_ergebnis(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.social_metricool_ergebnis(uuid, jsonb) to service_role;

/** An Metricool übergebenen Post zurückholen (nur Server, nachdem er in Metricool gelöscht ist): wieder Entwurf. */
create or replace function public.social_metricool_zurueck(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.social_posts
     set status = 'entwurf', freigegeben_von = null, freigegeben_am = null, ergebnis = '{}'
   where id = p_id and status in ('bei_metricool', 'fehler') and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'social.nicht_geplant'; end if;
end
$$;
revoke execute on function public.social_metricool_zurueck(uuid) from public, anon, authenticated;
grant execute on function public.social_metricool_zurueck(uuid) to service_role;

/** Einstellung Metricool eines Mandats ändern (nur Administration, gleiche Felder wie oben). */
create or replace function public.metricool_einstellen(p_mandant text, p_wert jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not intern.hat_recht('admin') then raise exception using errcode = 'P0001', message = 'social.freigabe_admin'; end if;
  if p_mandant not in ('halora', 'dimension') then raise exception using errcode = 'P0001', message = 'eingabe'; end if;
  update public.einstellungen
     set wert = jsonb_set(wert, array['mandate', p_mandant], coalesce(wert -> 'mandate' -> p_mandant, '{}') || jsonb_build_object(
           'aktiv', coalesce((p_wert ->> 'aktiv')::boolean, false),
           'user_id', coalesce(trim(p_wert ->> 'user_id'), ''),
           'marken', coalesce(p_wert -> 'marken', '{}'),
           'freigeber', coalesce(p_wert -> 'freigeber', '{}')))
   where schluessel = 'metricool';
end
$$;
revoke execute on function public.metricool_einstellen(text, jsonb) from public, anon;
grant execute on function public.metricool_einstellen(text, jsonb) to authenticated;


/** Ablehnen mit Pflichtgrund: zurück in den Entwurf, Grund bleibt am Beitrag sichtbar (Chris 27.12.). */
create or replace function public.social_ablehnen(p_id uuid, p_grund text)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if nullif(trim(coalesce(p_grund, '')), '') is null then
    raise exception using errcode = 'P0001', message = 'social.grund_fehlt';
  end if;
  update public.social_posts
     set status = 'entwurf', freigegeben_von = null, freigegeben_am = null,
         details = details || jsonb_build_object('abgelehnt', jsonb_build_object(
           'grund', left(trim(p_grund), 500), 'von', intern.meine_person_id(), 'am', now()))
   where id = p_id and status in ('idee', 'entwurf', 'zur_freigabe', 'fehler') and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'social.nicht_entwurf'; end if;
end
$$;
revoke execute on function public.social_ablehnen(uuid, text) from public, anon;
grant execute on function public.social_ablehnen(uuid, text) to authenticated;

/**
 * Beiträge und Ideen aus einer Datei einspielen (Format social-media-daten.json: beitraege und ideen). Gleiche id =
 * aktualisieren, solange noch nicht freigegeben; Freigegebenes bleibt unberührt. Mandat = das aktive.
 * Gibt je Beitrag die ID zurück und ob noch ein Bild fehlt (die App lädt es danach hoch).
 */
create or replace function public.social_einspielen(p_posts jsonb)
returns table (schluessel text, id uuid, ohne_bild boolean)
language plpgsql security invoker set search_path = '' as $$
declare
  e jsonb;
  v_alt text;
  v_id uuid;
  v_zeit timestamptz;
  v_netze text[];
  v_texte jsonb;
  v_details jsonb;
  v_status text;
begin
  if jsonb_typeof(p_posts) <> 'array' then raise exception using errcode = 'P0001', message = 'social.datei'; end if;
  for e in select * from jsonb_array_elements(p_posts) loop
    continue when nullif(e ->> 'id', '') is null;
    v_alt := 'json:' || (e ->> 'id');
    v_zeit := nullif(e ->> 'datum', '')::timestamptz;
    v_netze := array(select x from jsonb_array_elements_text(coalesce(e -> 'kanaele', '[]')) x
                      where x in ('facebook', 'instagram', 'linkedin'));
    v_texte := coalesce((select jsonb_object_agg(k, jsonb_build_object('de', t))
                           from jsonb_each_text(coalesce(e -> 'texte', '{}')) as j(k, t)
                          where k in ('facebook', 'instagram', 'linkedin')), '{}');
    v_status := case when v_texte = '{}' then 'idee' else 'entwurf' end;
    v_details := jsonb_strip_nulls(jsonb_build_object('marke', coalesce(nullif(e ->> 'marke', ''), 'halora'),
                   'hinweis', nullif(e ->> 'hinweis', ''), 'bild_datei', nullif(e ->> 'bild', ''), 'quelle', 'eigen'));
    select s.id into v_id from public.social_posts s where s.alt_id = v_alt and s.geloescht_am is null;
    if v_id is null then
      insert into public.social_posts (alt_id, thema, netzwerke, texte, details, status, sprache, format, datum, zeit)
      values (v_alt, e ->> 'thema', v_netze, v_texte, v_details, v_status, 'de',
              case when 'instagram' = any (v_netze) then 'hoch' else 'quadrat' end,
              (v_zeit at time zone 'Europe/Zurich')::date, (v_zeit at time zone 'Europe/Zurich')::time)
      returning social_posts.id into v_id;
    else
      update public.social_posts s
         set thema = e ->> 'thema', netzwerke = v_netze, texte = v_texte, status = v_status,
             details = s.details || v_details,
             datum = (v_zeit at time zone 'Europe/Zurich')::date, zeit = (v_zeit at time zone 'Europe/Zurich')::time
       where s.id = v_id and s.status in ('idee', 'entwurf');
    end if;
    schluessel := e ->> 'id';
    id := v_id;
    ohne_bild := nullif(e ->> 'bild', '') is not null
                 and (select jsonb_array_length(s.bilder) = 0 from public.social_posts s where s.id = v_id);
    return next;
  end loop;
end
$$;
revoke execute on function public.social_einspielen(jsonb) from public, anon;
grant execute on function public.social_einspielen(jsonb) to authenticated;

/** Herkunft: Links aus eigenen Beiträgen (utm_medium=social) zählen als social-facebook/-instagram/-linkedin. */
create or replace function intern.herkunft_code(h jsonb, p_quelle text) returns text
language sql stable set search_path = '' as $$
  select case
    when nullif(h ->> 'code', '') is not null then h ->> 'code'
    when coalesce(h ->> 'gclid', h ->> 'gbraid', h ->> 'wbraid') is not null then 'google-ads'
    when h ->> 'utm_source' ~* 'google' and coalesce(h ->> 'utm_medium', '') ~* 'cpc|ppc|paid' then 'google-ads'
    when coalesce(h ->> 'utm_medium', '') ~* '^social$' and h ->> 'utm_source' ~* '^(facebook|instagram|linkedin)$'
      then 'social-' || lower(h ->> 'utm_source')
    when h ->> 'fbclid' is not null or h ->> 'utm_source' ~* 'facebook|instagram|meta|^fb$|^ig$' then 'meta'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'flyer|print|promopost' then 'flyer'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'zeitung|inserat' then 'zeitung'
    when coalesce(h ->> 'utm_source', '') || ' ' || coalesce(h ->> 'utm_medium', '') ~* 'brief' then 'brief'
    when p_quelle = 'solar_guide' then 'solarguide'
    when p_quelle = 'messe' then 'messe'
    when p_quelle = 'empfehlung' then 'empfehlung'
    when p_quelle = 'direktkontakt' then 'telefon'
    when p_quelle = 'webseite' and (h ? 'rechner' or coalesce(h ->> 'formular', '') ~* 'rechner') then 'rechner'
    when p_quelle = 'webseite' then 'website'
    when nullif(h ->> 'utm_source', '') is not null and coalesce(h ->> 'utm_medium', '') ~* 'cpc|ppc|paid|ads' then 'sonstiges'
  end
$$;

select intern.mandatslogik_einrichten();
