-- Prüfrunde 6 (Verkauf N3/N4, Kundin N1): «Verbindliche Offerte erstellen» räumt die Richtofferte auf.

create or replace function intern.offerte_titel_aus_leistung(p_kwp numeric, p_batterie text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(p_kwp, 0) > 0
      then 'Photovoltaik ' || rtrim(rtrim(to_char(p_kwp, 'FM999990.00'), '0'), '.') || ' kWp'
           || case when nullif(trim(coalesce(p_batterie, '')), '') is not null then ' mit Batterie' else '' end
    else 'Offerte'
  end
$$;

comment on function intern.offerte_titel_aus_leistung(numeric, text) is
  'Titel einer Offerte nach der Leistung, z. B. «Photovoltaik 10.8 kWp mit Batterie» (statt «Richtofferte»).';

-- Verkauf darf Fassungen nicht selbst ändern (RLS); das Zurückziehen der alten Portal-Fassung läuft darum hier.
create or replace function intern.richtofferte_fassungen_zurueckziehen(p_offerte uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.dokument_fassungen
     set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Richtofferte wurde zur verbindlichen Offerte'
   where art = 'offerte' and bezug_id = p_offerte
     and freigegeben_am is not null and zurueckgezogen_am is null and geloescht_am is null;
$$;

revoke all on function intern.richtofferte_fassungen_zurueckziehen(uuid) from public;
grant execute on function intern.richtofferte_fassungen_zurueckziehen(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.offerte_version_erfassen(p_offerte uuid, p jsonb)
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
    -- Prüfrunde 6 (Verkauf N3/N4, Kundin N1): Mit der verbindlichen Fassung gelten nur noch ihre Werte. Die aus der
    -- Richtofferte gerechneten Varianten, die Vorauswahl und die Auswahl im Portal fallen weg, die fürs Portal
    -- freigegebene Richtofferte wird zurückgezogen (das Portal zeigt erst wieder eine Offerte, wenn die neue Fassung
    -- freigegeben ist), und der Titel «Richtofferte» weicht einem Titel nach der Leistung.
    update public.offerten
       set richtofferte = false,
           varianten = coalesce((select jsonb_agg(v) from jsonb_array_elements(coalesce(varianten, '[]'::jsonb)) v
                                  where v ->> 'quelle' is distinct from 'richtofferte'), '[]'::jsonb),
           variante = case when exists (select 1 from jsonb_array_elements(coalesce(varianten, '[]'::jsonb)) v
                                         where v ->> 'k' = variante and v ->> 'quelle' is distinct from 'richtofferte')
                           then variante end,
           portal_wahl = '{}'::jsonb,
           titel = case when coalesce(titel, '') ~* '^\s*(richtofferte|offre indicative)'
                        then intern.offerte_titel_aus_leistung(coalesce(kwp, leistung_kwp),
                               coalesce(nullif(trim(coalesce(p ->> 'batterie', '')), ''), batterie))
                        else titel end
     where id = o.id;
    perform intern.richtofferte_fassungen_zurueckziehen(o.id);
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
