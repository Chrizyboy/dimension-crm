-- Automationen: Aufgaben und Glocken «an eine Rolle» gehen nur an Personen, die das Mandat des Datensatzes haben.
--
-- Anlass (Chris, 1.1.2027: nach der Unterschrift im Kundenportal «Aufgabe mit Entwurf» für die Anzahlung): Genau das
-- macht die Automation «Offerte angenommen: Auftrag vorbereiten» schon für jeden neuen Auftrag, auch für den aus dem
-- Portal (Entwurf der Anzahlungsrechnung, Aufgabe «Anzahlungsrechnung prüfen und stellen»). Sie fragte aber nur nach
-- der Rolle: Die Aufgabe zu einem Halora-Auftrag ging an die Buchhaltung, auch wenn diese Person Halora gar nicht
-- sieht. Die Aufgabe trägt das Mandat des Auftrags und blieb so für alle unsichtbar.
-- Neu: «rolle:…» und «standort:…» zählen nur Personen mit dem Mandat des Datensatzes; gibt es dort niemanden, gilt
-- wie bisher der nächste Eintrag der Liste (z. B. «rolle:admin»). Ausdrücklich genannte Personen bleiben.

create or replace function intern.automation_empfaenger(p_an jsonb, p_kontext jsonb) returns uuid[]
language plpgsql stable security definer set search_path = '' as $$
declare
  a text;
  ids uuid[];
  -- Mandat des Datensatzes, um den es geht (null bei gemeinsamen Tabellen: dann zählt wie bisher jede Person).
  v_mandant text := intern.mandant_von(p_kontext ->> 'tabelle', nullif(p_kontext ->> 'id', '')::uuid);
begin
  for a in select jsonb_array_elements_text(case when jsonb_typeof(p_an) = 'array' then p_an
                                                 else jsonb_build_array(coalesce(p_an, '"zustaendig"')) end) loop
    if a = 'zustaendig' then
      ids := array_remove(array[nullif(p_kontext #>> '{zustaendig,id}', '')::uuid], null);
    elsif a like 'rolle:%' then
      select array_agg(id order by name) into ids from public.personen
       where rolle = substr(a, 7) and aktiv and geloescht_am is null
         and (v_mandant is null or v_mandant = any (mandate));
    elsif a like 'standort:%' then
      select array_agg(id order by name) into ids from public.personen
       where rolle = substr(a, 10) and aktiv and geloescht_am is null
         and standort_id = nullif(p_kontext #>> '{standort,id}', '')::uuid
         and (v_mandant is null or v_mandant = any (mandate));
    elsif a like 'person:%' then
      select array_agg(id) into ids from public.personen
       where id = substr(a, 8)::uuid and aktiv and geloescht_am is null;
    end if;
    if coalesce(cardinality(ids), 0) > 0 then return ids; end if;
  end loop;
  return '{}';
end
$$;

select intern.mandatslogik_einrichten();
