-- Zahlungsbedingungen (Chris 1.1.2027): «automatisch 50/30/20, 70/30 als Auswahl und dann noch selber entscheiden
-- als Möglichkeit bis zu 4 Raten». Standard für alle Verträge 50/30/20; zur Auswahl stehen nur noch 50/30/20, 70/30
-- und eigene Raten (höchstens vier). Die übrigen Vorlagen bleiben als Daten für bestehende Verträge.

update public.einstellungen
   set wert = wert || jsonb_build_object(
     'kondition_pv', 'normal',
     'kondition_batterie', 'normal',
     'konditionen', jsonb_build_array('normal', '70_30', 'eigene'),
     'max_raten', 4)
 where schluessel = 'werkvertrag';

update public.auswahlwerte set text_de = '50 / 30 / 20', text_fr = '50 / 30 / 20', reihenfolge = -10
 where liste = 'zahlungskondition' and schluessel = 'normal';
update public.auswahlwerte set reihenfolge = -9 where liste = 'zahlungskondition' and schluessel = '70_30';
update public.auswahlwerte set reihenfolge = -8 where liste = 'zahlungskondition' and schluessel = 'eigene';

-- Eigene Raten: höchstens so viele wie in der Einstellung (Standard 4).
CREATE OR REPLACE FUNCTION intern.eigene_tranchen(p_raten jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  t jsonb := '[]';
  summe numeric := 0;
  r jsonb;
  i int := 0;
begin
  if jsonb_typeof(p_raten) is distinct from 'array' or jsonb_array_length(p_raten) = 0
     or jsonb_array_length(p_raten) > coalesce((select (wert ->> 'max_raten')::int from public.einstellungen where schluessel = 'werkvertrag'), 4) then
    raise exception using message = 'auftrag.raten_fehlen';
  end if;
  for r in select value from jsonb_array_elements(p_raten) loop
    if nullif(trim(coalesce(r ->> 'text', '')), '') is null then raise exception using message = 'auftrag.raten_text'; end if;
    if coalesce((r ->> 'prozent')::numeric, 0) <= 0 then raise exception using message = 'auftrag.raten_summe'; end if;
    summe := summe + (r ->> 'prozent')::numeric;
    t := t || jsonb_build_array(jsonb_build_object('anteil', (r ->> 'prozent')::numeric / 100,
           'de', trim(r ->> 'text'), 'fr', trim(r ->> 'text')) ||
           case when i = 0 then '{"faellig": "unterschrift", "tage": 10}'::jsonb else '{}'::jsonb end);
    i := i + 1;
  end loop;
  if summe <> 100 then raise exception using message = 'auftrag.raten_summe'; end if;
  return t;
end
$function$

;

select intern.mandatslogik_einrichten();
