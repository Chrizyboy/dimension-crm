-- Grossprojekte: Anfrage der Website über «Kauf prüfen» oder «Contracting prüfen» (Nachtrag zu Entscheid 0073).
--
-- Der Solarrechner für Betriebe auf halora.ch hat zwei Einstiege. Die Website schickt dazu `grossprojekt` und
-- `anliegen`; die Edge Function `website-eingang` legt beides in die Herkunft der Anfrage (`herkunft.grossprojekt = 'ja'`,
-- `herkunft.anliegen`). Bisher landete so eine Anfrage als gewöhnlicher Lead im Verkauf und niemand im Bereich
-- Grossprojekte sah sie. Neu entsteht dazu ein Grossprojekt «zu prüfen» mit Glocke, der Lead hängt daran.
-- Gibt es zur Firma schon ein Grossprojekt, greift wie bisher `intern.gp_fuer_anfrage` (kein zweites).
-- Gilt nur für Mandate mit `pipeline.automatik` (Start: Halora). Dimension bleibt unverändert.

/**
 * Legt aus einer Website-Anfrage ein Grossprojekt «zu prüfen» an. Wiederholbar: dieselbe Kennung gibt dasselbe
 * Grossprojekt zurück (auch wenn es im Papierkorb liegt, dann entsteht kein neues).
 * p wie bei lead_aus_website; p_lead ist der Lead, der daran hängen soll (oder null).
 */
create or replace function intern.gp_aus_anfrage(p jsonb, p_lead uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  kd jsonb := coalesce(p -> 'kontakt', '{}');
  od jsonb := coalesce(p -> 'objekt', '{}');
  h jsonb := coalesce(p -> 'herkunft', '{}');
  dach jsonb := coalesce(p -> 'dach', '{}');
  v_kennung text := nullif(p ->> 'kennung', '');
  v_firma text := nullif(trim(kd ->> 'firma'), '');
  v_name text := nullif(trim(concat_ws(' ', kd ->> 'vorname', kd ->> 'nachname')), '');
  v_anliegen text := case h ->> 'anliegen' when 'kauf' then 'Kauf prüfen' when 'contracting' then 'Contracting prüfen' end;
  v_verbrauch numeric := case when (p ->> 'verbrauch_kwh') ~ '^\d{1,9}$' then (p ->> 'verbrauch_kwh')::numeric end;
  v_id uuid;
begin
  if v_kennung is null then return null; end if;
  select g.id into v_id from public.grossprojekte g
   where g.quelle = 'website' and g.quell_id = v_kennung and g.mandant = intern.mandant();
  if v_id is not null then return v_id; end if;

  perform set_config('gp.ablauf', 'ja', true);
  insert into public.grossprojekte (titel, beschreibung, quelle, quell_id, quell_url, strasse, plz, gemeinde, bauherr,
    bauherr_art, nutzung, art, sprache, dachflaeche_m2, stromertrag_kwh, egid, rechnung, verkaufschance_id)
  values (
    left(concat_ws(', ', coalesce(v_firma, v_name, 'Anfrage über die Website'), nullif(trim(od ->> 'ort'), '')), 500),
    nullif(concat_ws(E'\n', 'Anliegen: ' || v_anliegen, nullif(trim(p -> 'lead' ->> 'kommentar_kunde'), ''),
                     nullif(trim(p -> 'lead' ->> 'notiz_intern'), '')), ''),
    'website', v_kennung,
    left(concat_ws(' · ', 'Website ' || coalesce(nullif(h ->> 'website', ''), 'halora.ch'), v_anliegen), 1000),
    nullif(trim(od ->> 'strasse'), ''), nullif(trim(od ->> 'plz'), ''), nullif(trim(od ->> 'ort'), ''),
    v_firma, 'gewerbe', 'gewerbe', 'pv', case when p ->> 'sprache' = 'fr' then 'fr' else 'de' end,
    case when (dach ->> 'flaeche_m2') ~ '^\d{1,7}(\.\d+)?$' then round((dach ->> 'flaeche_m2')::numeric)::int end,
    case when (dach ->> 'ertrag_kwh') ~ '^\d{1,9}(\.\d+)?$' then round((dach ->> 'ertrag_kwh')::numeric)::int end,
    nullif(dach ->> 'egid', ''),
    -- Verbrauch laut Angabe im Rechner: Die Eignung rechnet damit statt mit der Faustregel je Nutzung.
    case when v_verbrauch > 0 then jsonb_build_object('verbrauch_kwh', v_verbrauch) else '{}'::jsonb end,
    p_lead)
  returning id into v_id;
  perform set_config('gp.ablauf', '', true);
  perform intern.gp_vermerk(v_id, 'Gefunden: Anfrage über die Website' || coalesce(' (' || v_anliegen || ')', ''),
    jsonb_build_object('art', 'website', 'kennung', v_kennung, 'anliegen', h ->> 'anliegen'));
  return v_id;
end
$$;

-- Die bisherige Funktion bleibt, wie sie ist (Schritt 1), und bekommt nur einen Schritt danach. So muss ihr Inhalt
-- hier nicht ein zweites Mal stehen.
alter function intern.lead_aus_website_kern(jsonb) rename to lead_aus_website_vorgang;

create or replace function intern.lead_aus_website_kern(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := intern.lead_aus_website_vorgang(p);
  v_lead uuid := (r ->> 'verkaufschance_id')::uuid;
  v_offen boolean;
  v_gp uuid;
begin
  if coalesce(p -> 'herkunft' ->> 'grossprojekt', '') <> 'ja' or r ->> 'ergebnis' not in ('neu', 'ergaenzt')
     or (r ->> 'grossprojekt_id') is not null or not intern.gp_automatik(intern.mandant()) then
    return r;
  end if;
  -- Bekannte Person («ergaenzt»): Der bestehende Lead hängt nur daran, wenn er noch offen ist und zu keinem anderen
  -- Grossprojekt gehört. Sonst entscheidet die Bewilligung über einen neuen Lead (wie bei einem eigenen Fund).
  select v.stufe in ('neu', 'offen', 'warten', 'termin_vereinbart', 'zur_offerte')
         and not exists (select 1 from public.grossprojekte g where g.verkaufschance_id = v.id and g.geloescht_am is null)
    into v_offen
    from public.verkaufschancen v where v.id = v_lead and v.geloescht_am is null;
  if exists (select 1 from public.grossprojekte g
              where g.quelle = 'website' and g.quell_id = p ->> 'kennung' and g.mandant = intern.mandant()) then
    return r;
  end if;
  v_gp := intern.gp_aus_anfrage(p, case when r ->> 'ergebnis' = 'neu' or coalesce(v_offen, false) then v_lead end);
  if v_gp is null then return r; end if;
  perform intern.gp_anfrage_vermerken(v_gp, p, 'Neue Anfrage über die Website, bitte entscheiden', false);
  return r || jsonb_build_object('grossprojekt_id', v_gp);
end
$$;

revoke execute on function intern.gp_aus_anfrage(jsonb, uuid), intern.lead_aus_website_kern(jsonb),
  intern.lead_aus_website_vorgang(jsonb) from public, anon, authenticated;

select intern.mandatslogik_einrichten();
