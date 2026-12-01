-- Chris 1.12.2026: im Abwesenheitskalender waren die Feiertage nicht zu sehen (Januar 2027 leer), weil der Kalender
-- nur Feiertage und Abwesenheiten des oben gewählten Jahres und nur vom eigenen Standort bekam. Der Kalender lädt
-- darum je Monat selbst: Feiertage jedes Standorts (Muri AG, Bulle FR aus einstellungen.zeiterfassung.feiertage)
-- und die sichtbaren Abwesenheiten im Zeitraum, egal welches Jahr oben gewählt ist.

/** Kalender eines Zeitraums (höchstens 62 Tage): Feiertage je Standort und sichtbare Abwesenheiten. */
create or replace function public.zeit_kalender(p_von date, p_bis date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if intern.meine_person_id() is null then raise exception using errcode = '42501', message = 'zeit.kein_recht'; end if;
  if p_bis < p_von or p_bis - p_von > 62 then raise exception using errcode = 'P0001', message = 'zeit.zeitraum'; end if;
  return jsonb_build_object(
    'feiertage', coalesce((
      select jsonb_agg(jsonb_build_object('tag', f.tag, 'standort', s.kuerzel, 'de', f.name_de, 'fr', f.name_fr)
                       order by f.tag, s.kuerzel)
        from public.standorte s, lateral intern.feiertage(s.kuerzel, p_von, p_bis) f), '[]'),
    'abwesenheiten', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'person_id', a.person_id, 'art', a.art, 'von', a.von, 'bis', a.bis, 'halbtag', a.halbtag,
               'status', a.status, 'bemerkung', a.bemerkung, 'entscheid_grund', a.entscheid_grund,
               'entscheid_am', a.entscheid_am, 'entscheid_von', null, 'kurs', a.kurs_id is not null,
               'erstellt_am', a.erstellt_am)
             order by a.von)
        from public.abwesenheiten a
       where a.geloescht_am is null and a.status <> 'abgelehnt' and a.von <= p_bis and a.bis >= p_von
         and intern.zeit_sichtbar(a.person_id)), '[]')
  );
end
$$;
revoke execute on function public.zeit_kalender(date, date) from public, anon;
grant execute on function public.zeit_kalender(date, date) to authenticated;
