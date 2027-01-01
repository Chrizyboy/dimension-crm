-- Kundenportal «Mein Halora»: Anlage, Garantie und Service.
--
-- Chris 29.12.2026 (Auswahl: 27 «Ertrag und Anlagenüberwachung», 30 «Service-Einsätze und Reparaturen»,
-- 31 «Garantie, Mängel, Fristen», 32 «Wartungsverträge»: Ja; Überwachung: «Anzeigen: Links und verfügbare Messdaten»),
-- 31.12.2026: «nein alles gleich machen».
--
--   * Der Kunde sieht je Anlage an seinem Gebäude: Leistung, Inbetriebnahme, Komponenten mit Hersteller, Modell und
--     Seriennummer, die Garantie-Fristen aus dem CRM (gesamt und je Komponente), den Link zum Monitoring des Herstellers,
--     seinen Wartungsvertrag mit dem nächsten Termin und alle Service-Fälle mit Stand.
--   * Quelle sind `anlagen`, `wartungsvertraege` und `service_faelle`, dieselben Daten wie in «Service & Garantie».
--   * Nie zum Kunden: Notizen, Verlauf, Checklisten, Zuständige, Fehlercodes, Priorität, Fristen für uns, Preise.
--     Ein Service-Fall erscheint mit Nummer, Art, Stand, Termin und «Garantiefall», nicht mit dem internen Titel.
--   * Sehen darf das, wer am Gebäude eine gültige Rolle hat (auch «Technik», es stehen keine Beträge darin).
--   * Das Portal sagt nichts zur Garantie, was nicht im CRM steht. Ohne Datum steht keine Frist da.

/** Die Gebäude, an denen ein Zugang heute eine gültige Rolle hat. */
create or replace function intern.portal_haeuser(p_zugang uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct r.objekt_id
    from public.portal_rollen r
   where r.zugang_id = p_zugang and r.objekt_id is not null and r.geloescht_am is null
     and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
$$;

/** Text eines Auswahlwerts in der Sprache des Zugangs, sonst der Schlüssel. */
create or replace function intern.portal_auswahltext(p_liste text, p_schluessel text, p_sprache text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select case when p_sprache = 'fr' then coalesce(nullif(a.text_fr, ''), a.text_de) else a.text_de end
                     from public.auswahlwerte a where a.liste = p_liste and a.schluessel = p_schluessel limit 1),
                  p_schluessel)
$$;

/** Die Komponenten einer Anlage, wie sie der Kunde sieht: mit Frist nur, wenn eine eingetragen ist. */
create or replace function intern.portal_komponenten(p_komponenten jsonb, p_sprache text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'art', k.wert ->> 'art',
           'art_text', intern.portal_auswahltext('komponente', k.wert ->> 'art', p_sprache),
           'hersteller', nullif(trim(k.wert ->> 'hersteller'), ''),
           'modell', nullif(trim(k.wert ->> 'modell'), ''),
           'anzahl', case when (k.wert ->> 'anzahl') ~ '^\d+$' and (k.wert ->> 'anzahl')::int > 1
                          then (k.wert ->> 'anzahl')::int end,
           'seriennummer', nullif(trim(k.wert ->> 'seriennummer'), ''),
           'garantie_bis', g.bis,
           'garantie_laeuft', g.bis >= intern.heute_zuerich())) order by k.nr), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p_komponenten) = 'array' then p_komponenten else '[]'::jsonb end)
           with ordinality as k(wert, nr)
    cross join lateral (select case when (k.wert ->> 'garantie_bis') ~ '^\d{4}-\d{2}-\d{2}$'
                                    then (k.wert ->> 'garantie_bis')::date end as bis) g
   where nullif(trim(k.wert ->> 'art'), '') is not null
$$;

/**
 * Anlagen und Service eines Zugangs: `anlagen[]` je Anlage an einem seiner Gebäude, `service[]` mit den Fällen
 * dieser Gebäude (neueste zuerst, höchstens 30). Stand eines Falls für Kunden: gemeldet, in_arbeit, termin, erledigt.
 */
create or replace function intern.portal_anlagen_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with z as (select id, mandant, coalesce(sprache, 'de') as sprache
               from public.portal_zugaenge where id = p_zugang and geloescht_am is null),
  haus as (select h as objekt_id from intern.portal_haeuser(p_zugang) h),
  pakete as (select p.wert ->> 'id' as id, p.wert ->> 'name' as name
               from public.einstellungen e,
                    jsonb_array_elements(case when jsonb_typeof(e.wert -> 'pakete') = 'array' then e.wert -> 'pakete'
                                              else '[]'::jsonb end) as p(wert)
              where e.schluessel = 'wartung_pakete')
  select jsonb_build_object(
    'anlagen', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', a.id, 'objekt_id', a.objekt_id,
               'leistung_kwp', a.leistung_kwp,
               'ibn_am', a.ibn_am,
               'garantie_bis', a.garantie_bis,
               'garantie_laeuft', a.garantie_bis >= intern.heute_zuerich(),
               'naechste_kontrolle', case when a.naechste_kontrolle >= intern.heute_zuerich() then a.naechste_kontrolle end,
               'komponenten', intern.portal_komponenten(a.komponenten, z.sprache),
               -- Nur ein sicherer Link geht hinaus; die Kennung (Anlagen-ID beim Hersteller) bleibt bei uns.
               'monitoring', case when a.monitoring ->> 'link' ~ '^https://[^\s]+$' then jsonb_build_object(
                  'name', intern.portal_auswahltext('monitoring', a.monitoring ->> 'hersteller', z.sprache),
                  'link', a.monitoring ->> 'link') end,
               'wartung', (select jsonb_strip_nulls(jsonb_build_object(
                             'paket', coalesce((select p.name from pakete p where p.id = w.paket), w.paket),
                             'naechste', case when w.naechste_wartung >= intern.heute_zuerich() then w.naechste_wartung end,
                             'termin_von', case when w.termin_von >= now() then w.termin_von end,
                             'termin_bis', case when w.termin_von >= now() then w.termin_bis end,
                             'gekuendigt_per', w.gekuendigt_per))
                             from public.wartungsvertraege w
                            where w.anlage_id = a.id and w.geloescht_am is null and w.status = 'aktiv'
                              and w.mandant = z.mandant
                            order by w.start_am desc nulls last limit 1)))
               order by a.ibn_am desc nulls last, a.id)
        from public.anlagen a join haus h on h.objekt_id = a.objekt_id
       where a.geloescht_am is null and a.mandant = z.mandant), '[]'::jsonb),
    'service', coalesce((
      select jsonb_agg(x.zeile order by x.am desc, x.id)
        from (select f.id, f.erstellt_am as am, jsonb_strip_nulls(jsonb_build_object(
                 'id', f.id, 'nummer', nullif(f.nummer, ''), 'objekt_id', f.objekt_id, 'anlage_id', f.anlage_id,
                 'art', f.kategorie,
                 'art_text', intern.portal_auswahltext('servicekategorie', f.kategorie, z.sprache),
                 'stand', case f.status when 'erledigt' then 'erledigt' when 'termin' then 'termin'
                                        when 'neu' then 'gemeldet' else 'in_arbeit' end,
                 'gemeldet_am', (f.erstellt_am at time zone 'Europe/Zurich')::date,
                 'termin_am', case when f.status <> 'erledigt' and f.termin_am >= now() then f.termin_am end,
                 'erledigt_am', case when f.status = 'erledigt' then f.erledigt_am end,
                 'garantie', case when f.garantie then true end)) as zeile
                from public.service_faelle f join haus h on h.objekt_id = f.objekt_id
               where f.geloescht_am is null and f.mandant = z.mandant
               order by f.erstellt_am desc limit 30) x), '[]'::jsonb))
    from z
$$;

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
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

revoke execute on function intern.portal_haeuser(uuid) from public, anon, authenticated;
revoke execute on function intern.portal_auswahltext(text, text, text) from public, anon, authenticated;
revoke execute on function intern.portal_komponenten(jsonb, text) from public, anon, authenticated;
revoke execute on function intern.portal_anlagen_fuer(uuid) from public, anon, authenticated;

select intern.mandatslogik_einrichten();
