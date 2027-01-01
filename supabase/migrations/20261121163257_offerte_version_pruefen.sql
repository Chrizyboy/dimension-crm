-- «Neue Version» einer Offerte (V67) prüft die Werte und stellt die Offerte nicht mehr auf «Gesendet».
--
-- Warum: Die unabhängige Prüfung (1.1.2027, VERKAUF-03) speicherte «-5 kWp» und einen leeren Betrag, und eine
-- Offerte, die noch in «Neue Offerten» lag, sprang auf «Offeriert · Gesendet heute» mit laufender
-- Nachfass-Automatik, obwohl nichts an den Kunden ging. Dazu lag der Lead weiter in «Neue Offerten», so dass
-- «Versendet» ein zweites Mal möglich war und das Nachfass-Datum verlor (Kopf «in 14 T.», Plan «Tag 3»).
--
-- Neu:
-- - Betrag und kWp müssen, wenn angegeben, grösser als 0 sein (Fehler `offerte.wert_ungueltig`).
-- - «Als aktuelle Offerte übernehmen» übernimmt immer die Werte. Stand, Datum und Nachfassen beginnen nur
--   neu, wenn die Offerte schon versendet ist. Gesendet wird eine Offerte weiter nur über «Versendet».
-- - Bei einer angenommenen oder abgelehnten Offerte geht «übernehmen» nicht (`offerte.entschieden`).
-- - «V1 Erste Offerte» entsteht nur, wenn die bisherige Offerte schon Werte hatte.
-- - Beginnt das Nachfassen neu, rechnet die Funktion das erste Nachfass-Datum selbst aus dem Plan
--   (auch wenn das Datum gleich bleibt, wo der Trigger `offerte_vor_senden` nicht greift).

create or replace function public.offerte_version_erfassen(p_offerte uuid, p jsonb) returns int
language plpgsql security invoker set search_path = '' as $$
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
$$;
revoke execute on function public.offerte_version_erfassen(uuid, jsonb) from public, anon;
grant execute on function public.offerte_version_erfassen(uuid, jsonb) to authenticated;
