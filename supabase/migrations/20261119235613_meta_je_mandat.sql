-- Halora postet Facebook und Instagram direkt über Meta, ohne Metricool (Chris 28.12.2026, Karte «Direkt über Meta»).
-- Eine Meta-Anmeldung bringt alle Seiten (Dimension und Halora). Welche Seite zu Halora gehört, steht in
-- konto.zuordnung.<netz>.halora; Dimension-Posts gehen nie an eine Halora-Seite und umgekehrt.
-- Netzwerke aus «von_hand» (Halora: LinkedIn) gehen auch ohne Metricool von Hand, der Rest direkt.

/** Verbunden für ein Netzwerk; ausserhalb von Dimension nur mit zugeordneter Seite des Mandats. */
create or replace function intern.social_verbunden(p_netzwerk text, p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from intern.social_konten
                  where dienst = case when p_netzwerk in ('instagram', 'facebook') then 'meta' else p_netzwerk end
                    and token is not null and fehler is null
                    and (coalesce(p_mandant, 'dimension') = 'dimension'
                         or nullif(konto -> 'zuordnung' -> p_netzwerk ->> p_mandant, '') is not null))
$$;
revoke execute on function intern.social_verbunden(text, text) from public, anon;
grant execute on function intern.social_verbunden(text, text) to authenticated;

/** Zuordnung setzen: Deutsch/Französisch (Dimension) oder die Seite von Halora (p_sprache = 'halora'). */
create or replace function public.social_zuordnung_setzen(p_netzwerk text, p_sprache text, p_konto text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_dienst text := case when p_netzwerk = 'linkedin' then 'linkedin' else 'meta' end;
  v_konto jsonb;
begin
  if not intern.hat_recht('admin') then
    raise exception using errcode = '42501', message = 'social.kein_recht';
  end if;
  if p_netzwerk not in ('facebook', 'instagram', 'linkedin') or p_sprache not in ('de', 'fr', 'halora') then
    raise exception using errcode = 'P0001', message = 'social.konto_unbekannt';
  end if;
  select k.konto into v_konto from intern.social_konten k where k.dienst = v_dienst and k.token is not null for update;
  if v_konto is null then raise exception using errcode = 'P0001', message = 'social.nicht_verbunden'; end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(v_konto -> 'seiten', v_konto -> 'organisationen', '[]')) e
     where e ->> 'id' = p_konto
       and (p_netzwerk <> 'instagram' or nullif(e ->> 'instagram_id', '') is not null)
  ) then
    raise exception using errcode = 'P0001', message = 'social.konto_unbekannt';
  end if;
  update intern.social_konten
     set konto = jsonb_set(
           case when konto ? 'zuordnung' then konto else konto || '{"zuordnung": {}}' end,
           array['zuordnung', p_netzwerk],
           coalesce(konto -> 'zuordnung' -> p_netzwerk, '{}') || jsonb_build_object(p_sprache, p_konto))
   where dienst = v_dienst;
end
$$;
revoke execute on function public.social_zuordnung_setzen(text, text, text) from public, anon;
grant execute on function public.social_zuordnung_setzen(text, text, text) to authenticated;

/** Freigeben (Stand 28.12.2026): von Hand nur die Netzwerke aus «von_hand» oder ohne Verbindung, der Rest direkt. */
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
    if n = any(intern.metricool_von_hand(v.mandant))
       or (not v_metricool and not intern.social_verbunden(n, v.mandant)) then
      v_netze := v_netze || n;
    end if;
  end loop;
  -- Ohne Metricool: Netzwerke aus «von_hand» und solche ohne Verbindung (für das Mandat) gehen von Hand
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

/**
 * Ergebnis vom direkten Posten. Sind alle direkten Netzwerke gepostet und nur noch Netzwerke von Hand offen, bleibt
 * der Post «geplant» und wird zum Von-Hand-Post (Glocke, Knöpfe), sonst «veröffentlicht» bzw. «Fehler».
 */
create or replace function public.social_ergebnis(p_id uuid, p_ergebnis jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.social_posts;
  v_direkt boolean;
  v_alle boolean;
begin
  update public.social_posts set ergebnis = ergebnis || coalesce(p_ergebnis, '{}') where id = p_id returning * into v;
  select coalesce(bool_and(coalesce((v.ergebnis -> n ->> 'ok')::boolean, false)), true) into v_direkt
    from unnest(v.netzwerke) n
   where not n = any(coalesce(array(select jsonb_array_elements_text(coalesce(v.details -> 'hand', '[]'))), '{}'));
  select bool_and(coalesce((v.ergebnis -> n ->> 'ok')::boolean, false)) into v_alle from unnest(v.netzwerke) n;
  update public.social_posts
     set status = case when v_alle then 'veroeffentlicht' when v_direkt then 'geplant' else 'fehler' end,
         details = case when v_direkt and not v_alle then details || '{"von_hand": true}' else details end,
         veroeffentlicht_am = case when v_alle then now() else veroeffentlicht_am end
   where id = p_id;
end
$$;
revoke execute on function public.social_ergebnis(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.social_ergebnis(uuid, jsonb) to service_role;

select intern.mandatslogik_einrichten();
