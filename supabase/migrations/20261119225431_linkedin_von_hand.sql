-- LinkedIn bei Halora von Hand (Chris 28.12.2026): LinkedIn läuft nicht über Metricool. Loris gibt den Beitrag im CRM
-- frei, das CRM zeigt Text und Bild zum Kopieren und «Auf LinkedIn öffnen», Loris postet und klickt «Gepostet».
-- Facebook (und später Instagram) bleiben bei Metricool. Später postet das CRM selbst über die LinkedIn-API.

-- Netzwerke, die trotz Metricool von Hand gehen, und die Seite zum Öffnen je Absender (Konfiguration, keine
-- Geheimnisse; Firmenseite öffentlich). Bestehende Werte (user_id, blogId) bleiben.
update public.einstellungen
   set wert = jsonb_set(wert, '{mandate,halora}', coalesce(wert -> 'mandate' -> 'halora', '{}') || jsonb_build_object(
         'von_hand', jsonb_build_array('linkedin'),
         'seiten', jsonb_build_object('linkedin', jsonb_build_object(
           'halora', 'https://www.linkedin.com/company/halora-energie/',
           'andreas', 'https://www.linkedin.com/feed/'))))
 where schluessel = 'metricool';

/** Netzwerke, die in diesem Mandat trotz Metricool von Hand gepostet werden. */
create or replace function intern.metricool_von_hand(p_mandant text) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array(select jsonb_array_elements_text(intern.metricool(p_mandant) -> 'von_hand')), '{}')
$$;

/** Netzwerke eines Posts, die noch von Hand zu posten sind (aus der Freigabe, ohne schon Gepostete). */
create or replace function intern.social_hand_offen(p public.social_posts) returns text[]
language sql stable set search_path = '' as $$
  select coalesce(array(select x from jsonb_array_elements_text(coalesce(p.details -> 'hand', '[]')) x
                         where not coalesce((p.ergebnis -> x ->> 'ok')::boolean, false)), '{}')
$$;

/**
 * Freigeben: wie bisher, dazu (Chris 27.12.) nur Administration, wo das Mandat es verlangt (Halora: Chris, Loris),
 * und nie mit Platzhaltern in eckigen Klammern im Text. Über Metricool gehen nur die Netzwerke aus «von_hand»
 * (Halora: LinkedIn) von Hand, gemerkt in details.hand.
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
  v_netze text[] := '{}';
  v_offen text[] := '{}';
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
    v_offen := v_offen || n;
    if v_metricool and n = any(intern.metricool_von_hand(v.mandant)) then v_netze := v_netze || n; end if;
    if not v_metricool and not intern.social_verbunden(n) then v_hand := true; end if;
  end loop;
  -- Ohne Metricool wie bisher: fehlt eine Verbindung, geht der ganze Post von Hand
  if v_hand then v_netze := v_offen; end if;
  v_hand := cardinality(v_netze) > 0 and v_offen <@ v_netze;
  update public.social_posts
     set status = 'geplant', geplant_am = coalesce(p_zeitpunkt, now()), freigegeben_von = intern.meine_person_id(),
         freigegeben_am = now(),
         datum = (coalesce(p_zeitpunkt, now()) at time zone 'Europe/Zurich')::date,
         zeit = (coalesce(p_zeitpunkt, now()) at time zone 'Europe/Zurich')::time,
         details = (details - 'gemeldet_am') || jsonb_build_object('von_hand', v_hand, 'hand', to_jsonb(v_netze))
   where id = p_id;
end
$$;

/** Ergebnis der Übergabe an Metricool: alle Netzwerke ausser denen von Hand angenommen → «bei_metricool». */
create or replace function public.social_metricool_ergebnis(p_id uuid, p_ergebnis jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.social_posts;
  v_alle boolean;
begin
  update public.social_posts set ergebnis = ergebnis || coalesce(p_ergebnis, '{}') where id = p_id returning * into v;
  select coalesce(bool_and(coalesce((v.ergebnis -> n ->> 'ok')::boolean, false)), true) into v_alle
    from unnest(v.netzwerke) n
   where not n = any(coalesce(array(select jsonb_array_elements_text(coalesce(v.details -> 'hand', '[]'))), '{}'));
  update public.social_posts set status = case when v_alle then 'bei_metricool' else 'fehler' end where id = p_id;
end
$$;
revoke execute on function public.social_metricool_ergebnis(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.social_metricool_ergebnis(uuid, jsonb) to service_role;

/**
 * Von Hand gepostet, mit Link je Netzwerk. p_netz = nur dieses Netzwerk (z. B. LinkedIn neben Metricool); der Post
 * gilt als veröffentlicht, wenn alles gepostet ist. Liegt der Rest bei Metricool, bleibt er «bei_metricool».
 */
drop function if exists public.social_gepostet(uuid, jsonb);
create or replace function public.social_gepostet(p_id uuid, p_links jsonb default '{}', p_netz text default null)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v public.social_posts;
  v_erg jsonb := '{}';
  n text;
  v_alle boolean;
begin
  select * into v from public.social_posts where id = p_id and geloescht_am is null for update;
  if not found or v.status not in ('geplant', 'fehler', 'bei_metricool')
     or (v.status = 'bei_metricool' and not coalesce(p_netz = any(intern.social_hand_offen(v)), false)) then
    raise exception using errcode = 'P0001', message = 'social.nicht_geplant';
  end if;
  foreach n in array v.netzwerke loop
    continue when p_netz is not null and n <> p_netz;
    v_erg := v_erg || jsonb_build_object(n, jsonb_strip_nulls(jsonb_build_object('ok', true, 'von_hand', true,
               'url', nullif(trim(coalesce(p_links ->> n, '')), ''))));
  end loop;
  v.ergebnis := v.ergebnis || v_erg;
  select bool_and(coalesce((v.ergebnis -> x ->> 'ok')::boolean, false)) into v_alle from unnest(v.netzwerke) x;
  update public.social_posts
     set ergebnis = v.ergebnis,
         status = case when v.status = 'bei_metricool' then 'bei_metricool'
                       when v_alle then 'veroeffentlicht' else v.status end,
         veroeffentlicht_am = case when v_alle and v.status <> 'bei_metricool' then now() else veroeffentlicht_am end
   where id = p_id;
end
$$;
revoke execute on function public.social_gepostet(uuid, jsonb, text) from public, anon;
grant execute on function public.social_gepostet(uuid, jsonb, text) to authenticated;

/**
 * Zeitplan: fällige Posts von Hand melden (Glocke «Jetzt posten»), einmal je Post. Neu auch, wenn neben Metricool
 * noch ein Netzwerk von Hand offen ist (Halora: LinkedIn).
 */
create or replace function public.social_von_hand_melden()
returns int
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
begin
  for r in
    select s.id, s.thema, s.freigegeben_von from public.social_posts s
     where s.geloescht_am is null and s.geplant_am <= now() and s.details ->> 'gemeldet_am' is null
       and ((s.status = 'geplant' and coalesce((s.details ->> 'von_hand')::boolean, false))
            or (s.status = 'bei_metricool' and cardinality(intern.social_hand_offen(s)) > 0))
     for update skip locked
  loop
    if r.freigegeben_von is not null then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
      values (r.freigegeben_von, 'warnung', 'Jetzt posten', 'Publier maintenant', coalesce(r.thema, '–'),
              coalesce(r.thema, '–'), '/marketing?ansicht=social&post=' || r.id);
    else
      perform intern.benachrichtige_admins(null, 'warnung', 'Jetzt posten', 'Publier maintenant', coalesce(r.thema, '–'),
        '/marketing?ansicht=social&post=' || r.id);
    end if;
    update public.social_posts set details = details || jsonb_build_object('gemeldet_am', now()) where id = r.id;
    n := n + 1;
  end loop;
  return n;
end
$$;
revoke execute on function public.social_von_hand_melden() from public, anon, authenticated;
grant execute on function public.social_von_hand_melden() to service_role;

select intern.mandatslogik_einrichten();
