-- Kundenportal: offene Punkte im Bereich «Projekt» (Chris, 1.1.2027 «Alle sechs bauen»).
-- Der Kunde sieht, was nach der Abnahme noch offen ist: die Vorbehalte aus dem Abnahme-Rapport (die er selbst
-- unterschrieben hat) und die Mängel, die er gemeldet hat. Von Hand im Projekt erfasste Punkte sind interne
-- Arbeitsnotizen und bleiben draussen; bei Reklamationen, die wir am Telefon aufgenommen haben, steht nur, dass
-- es sie gibt, nicht unser Wortlaut. Jeder Punkt erscheint einmal: hat das Gebäude schon eine Anlage, steht der
-- verbundene Service-Fall dort unter «Service» und hier nicht nochmals.

/** Offene und kürzlich erledigte Punkte der Projekte auf den Gebäuden, die der Zugang sieht. */
create or replace function intern.portal_maengel_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('maengel', coalesce((
    select jsonb_agg(x.zeile order by x.offen desc, x.am desc, x.id)
      from (select m.id, m.erstellt_am as am, (m.status = 'offen') as offen,
                   jsonb_strip_nulls(jsonb_build_object(
                     'id', m.id, 'projekt_id', m.projekt_id, 'art', m.art, 'quelle', m.quelle,
                     -- Nur Wortlaut, den der Kunde kennt: seinen eigenen oder den aus dem unterschriebenen Rapport.
                     'text', case when m.quelle in ('abnahme', 'portal') then left(m.text, 300) end,
                     'seit', (m.erstellt_am at time zone 'Europe/Zurich')::date,
                     'stand', m.status,
                     'erledigt_am', case when m.status = 'erledigt'
                                         then (m.erledigt_am at time zone 'Europe/Zurich')::date end,
                     'fall', (select nullif(f.nummer, '') from public.service_faelle f
                               where f.id = m.service_fall_id and f.geloescht_am is null))) as zeile
              from public.portal_zugaenge z
              join public.projekte p on p.mandant = z.mandant and p.geloescht_am is null
                   and p.objekt_id in (select h from intern.portal_haeuser(z.id) h)
              join public.projekt_maengel m on m.projekt_id = p.id and m.geloescht_am is null
             where z.id = p_zugang
               and m.quelle in ('abnahme', 'portal', 'service')
               and (m.status = 'offen' or m.erledigt_am >= now() - interval '30 days')
               and not exists (
                 select 1 from public.service_faelle f
                   join public.anlagen a on a.objekt_id = f.objekt_id and a.geloescht_am is null
                        and a.mandant = z.mandant
                  where f.id = m.service_fall_id and f.geloescht_am is null and f.mandant = z.mandant
                    and f.objekt_id in (select h from intern.portal_haeuser(z.id) h))
             order by (m.status = 'offen') desc, m.erstellt_am desc, m.id
             limit 20) x), '[]'::jsonb))
$$;
revoke all on function intern.portal_maengel_fuer(uuid) from public, anon, authenticated;

create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', v.liste,
              'projekte', intern.portal_projekte_aus(p_zugang, v.liste))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
         || intern.portal_wahl_fuer(p_zugang)
         || intern.portal_rechnungen_fuer(p_zugang)
         || coalesce(intern.portal_anlagen_fuer(p_zugang), '{}'::jsonb)
         || intern.portal_protokolle_fuer(p_zugang)
         || intern.portal_maengel_fuer(p_zugang)
         || jsonb_build_object(
              'kontakt', coalesce(
                (select intern.portal_kontakt(z.mandant, z.sprache) from public.portal_zugaenge z where z.id = p_zugang),
                '{}'::jsonb),
              'ansprechperson', (
                select jsonb_build_object('name', x.name, 'email', x.email)
                  from public.portal_zugaenge z
                  join public.personen x on x.id = intern.portal_zustaendig(z.kontakt_id, null)
                 where z.id = p_zugang))
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

select intern.mandatslogik_einrichten();
