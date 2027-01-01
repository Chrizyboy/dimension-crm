-- Prüfrunde 5 (S4, K5-02): «Neue Version» mit dem Eturnity-PDF macht aus einer Richtofferte die verbindliche Offerte.

create or replace function public.offerte_version_erfassen(p_offerte uuid, p jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  ich text := intern.mein_vorname();
  d date := coalesce(nullif(p ->> 'datum', '')::date, current_date);
  txt text := intern.pflicht(p ->> 'text', 'offerte.text_fehlt');
  betrag bigint := nullif(p ->> 'betrag_rappen', '')::bigint;
  kwp numeric := nullif(p ->> 'kwp', '')::numeric;
  liste jsonb;
  n int;
begin
  if coalesce(betrag, 1) <= 0 or coalesce(kwp, 1) <= 0 then
    raise exception using message = 'offerte.wert_ungueltig';
  end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if coalesce((p ->> 'uebernehmen')::boolean, false) and (o.status in ('angenommen', 'verloren', 'archiviert') or o.entscheid = 'angenommen') then
    -- Eine entschiedene Offerte bleibt, wie sie war; die Version lässt sich trotzdem ohne Übernehmen ablegen.
    raise exception using message = 'offerte.entschieden';
  end if;
  liste := o.versionen;
  -- V1 nur, wenn es von der bisherigen Offerte etwas festzuhalten gibt (Betrag, Leistung oder Sendedatum).
  if jsonb_array_length(liste) = 0 and (o.betrag_rappen is not null or o.leistung_kwp is not null or o.angebot_am is not null) then
    liste := jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'v', 1, 'am', coalesce(o.angebot_am, o.erstellt_am::date), 'by', ich, 'at', now(),
      'betrag_rappen', o.betrag_rappen, 'kwp', o.leistung_kwp, 'batterie', o.batterie, 'text', 'Erste Offerte')));
  end if;
  n := coalesce((select max((x ->> 'v')::int) from jsonb_array_elements(liste) x), 0) + 1;
  liste := liste || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
    'v', n, 'am', d, 'by', ich, 'at', now(), 'text', txt,
    'betrag_rappen', betrag, 'kwp', kwp,
    'batterie', nullif(trim(coalesce(p ->> 'batterie', '')), ''), 'dokument', p -> 'dokument')));
  update public.offerten set versionen = liste where id = o.id;
  -- Prüfrunde 5 (S4, K5-02): Von der Richtofferte zur verbindlichen Offerte. Mit dem Eturnity-PDF und dem Betrag
  -- der Planung wird dieselbe Offerte verbindlich (kein zweiter Datensatz, Lead und Kette bleiben); erst dann lässt
  -- sie sich annehmen.
  if coalesce((p ->> 'verbindlich')::boolean, false) and o.richtofferte then
    if not coalesce((p ->> 'uebernehmen')::boolean, false) or betrag is null then
      raise exception using message = 'offerte.verbindlich_betrag';
    end if;
    if jsonb_typeof(p -> 'dokument') is distinct from 'object' then
      raise exception using message = 'offerte.verbindlich_pdf';
    end if;
    update public.offerten set richtofferte = false where id = o.id;
    perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
      format('Offerte %s: aus der Richtofferte wird die verbindliche Offerte', o.nummer),
      jsonb_build_object('offerte_id', o.id, 'verbindlich', true));
  end if;
  if coalesce((p ->> 'uebernehmen')::boolean, false) then
    update public.offerten
       set betrag_rappen = coalesce(betrag, betrag_rappen),
           leistung_kwp = coalesce(kwp, leistung_kwp),
           batterie = coalesce(nullif(trim(coalesce(p ->> 'batterie', '')), ''), batterie)
     where id = o.id;
    if o.status = 'offeriert' then
      update public.offerten
         set angebot_am = d, entscheid = null, nachfass_schritt = 0, nachfass_ergebnis = 'gesendet',
             nachfassen_am = greatest(d + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage()), current_date)
       where id = o.id;
    end if;
  end if;
  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null, format('Offerte %s · Version %s: %s', o.nummer, n, txt),
    jsonb_build_object('offerte_id', o.id, 'version', n, 'meilenstein', true));
  return n;
end
$function$;

select intern.mandatslogik_einrichten();
