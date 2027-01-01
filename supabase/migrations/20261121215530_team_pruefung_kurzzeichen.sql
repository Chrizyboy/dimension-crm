-- Kurzzeichen überall gleich (Prüfung 1.1.2027, TEAM-19): Kopfzeile und «Team & Ausweise» rechneten das Kurzzeichen
-- aus dem Namen («MM» für Milo Monteur), obwohl in den Personen «MMO» eingestellt ist (Mario Montage hat «MM»). Die
-- Anmeldung und die Team-Übersicht liefern jetzt das eingestellte Kurzzeichen mit. Sonst unverändert.

CREATE OR REPLACE FUNCTION public.meine_anmeldung()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_person public.personen;
  v_rolle public.rollen;
begin
  select * into v_person from public.personen
  where auth_user_id = auth.uid() and aktiv and geloescht_am is null;
  if not found then
    return null;
  end if;
  select * into v_rolle from public.rollen where schluessel = v_person.rolle;

  -- Höchstens alle 15 Minuten, damit das Protokoll nicht mit Anmeldungen vollläuft.
  if v_person.zuletzt_aktiv is null or v_person.zuletzt_aktiv < now() - interval '15 minutes' then
    update public.personen set zuletzt_aktiv = now() where id = v_person.id;
  end if;

  return jsonb_build_object(
    'id', v_person.id,
    'kuerzel', v_person.kuerzel,
    'kurzzeichen', v_person.kurzzeichen,
    'name', v_person.name,
    'email', v_person.email,
    'rolle', v_person.rolle,
    'rolle_name', jsonb_build_object('de', v_rolle.name_de, 'fr', v_rolle.name_fr),
    'rechte', to_jsonb(intern.wirksame_rechte(v_person.id)),
    'bereiche', to_jsonb(case when cardinality(v_person.bereiche) > 0 then v_person.bereiche
                              else coalesce(v_rolle.bereiche, '{}') end),
    'ansicht', coalesce(v_rolle.ansicht, 'voll'),
    'sprache', v_person.sprache,
    'darstellung', v_person.darstellung,
    'standort_id', v_person.standort_id,
    'profil', v_person.profil
  );
end;
$function$;

create or replace function public.team_uebersicht(p_tag date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  tag date := coalesce(p_tag, (now() at time zone 'Europe/Zurich')::date);
  ich uuid := intern.meine_person_id();
  alle_gruende boolean := intern.hat_recht('personal') or intern.hat_recht('finanzen');
begin
  if ich is null then raise exception using errcode = '42501', message = 'team.kein_recht'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'kuerzel', p.kuerzel, 'kurzzeichen', p.kurzzeichen, 'rolle', p.rolle, 'rolle_de', r.name_de, 'rolle_fr', r.name_fr,
      'standort_id', p.standort_id, 'standort', s.name, 'sprache', p.sprache, 'email', p.email,
      'telefon', nullif(p.profil ->> 'mobil', ''), 'funktion', coalesce(a.funktion, nullif(p.profil ->> 'position', '')),
      'eintritt', a.eintritt, 'vorgesetzt_id', a.vorgesetzt_id,
      'vorgesetzt_name', (select v.name from public.personen v where v.id = a.vorgesetzt_id),
      'heute', coalesce(
        (select jsonb_build_object('art', case when ab.kurs_id is not null then 'kurs' else 'abwesend' end, 'bis', ab.bis,
                                   'halbtag', ab.halbtag,
                                   'grund', case when ab.kurs_id is not null or alle_gruende or p.id = ich
                                                      or intern.ist_vorgesetzt(p.id) then ab.art end,
                                   'titel', (select k.titel from public.kurse k where k.id = ab.kurs_id))
           from public.abwesenheiten ab
          where ab.person_id = p.id and ab.geloescht_am is null and tag between ab.von and ab.bis
          order by ab.kurs_id nulls last limit 1),
        (select jsonb_build_object('art', 'einsatz', 'nummer', pr.nummer, 'ort', o.ort, 'projekt_id', pr.id)
           from public.einsaetze e
           join public.projekte pr on pr.id = e.projekt_id and pr.geloescht_am is null
           left join public.objekte o on o.id = pr.objekt_id
          where p.id = any (e.personen) and e.geloescht_am is null and tag between e.von and e.bis
          order by e.von limit 1),
        (select jsonb_build_object('art', 'service', 'nummer', f.nummer, 'zeit',
                                   to_char(f.termin_am at time zone 'Europe/Zurich', 'HH24:MI'))
           from public.service_faelle f
          where f.person_id = p.id and f.geloescht_am is null and f.termin_am is not null
            and (f.termin_am at time zone 'Europe/Zurich')::date = tag
          order by f.termin_am limit 1))
    ) order by s.name nulls last, p.name)
      from public.personen p
      left join public.rollen r on r.schluessel = p.rolle
      left join public.standorte s on s.id = p.standort_id
      left join public.personal_akten a on a.person_id = p.id and a.geloescht_am is null
     where p.aktiv and p.geloescht_am is null), '[]');
end
$$;

select intern.mandatslogik_einrichten();
