-- Kundenportal: von Hand erfasste Mängel nur mit Häkchen «für Kunde» (Chris, 2.1.2027, Karte «Nur mit Häkchen
-- 'für Kunde'»). Bisher sah der Kunde im Portal nur die Vorbehalte aus dem Abnahme-Rapport und seine eigenen
-- Meldungen; was wir im Projekt von Hand festhielten, blieb intern. Jetzt entscheidet die Person, die den Punkt
-- erfasst: mit Häkchen erscheint er mit seinem Wortlaut unter «Offene Punkte», ohne Häkchen bleibt er intern wie
-- bisher. Das Häkchen ist die menschliche Freigabe (Regel 6); es geht keine Mail hinaus.

alter table public.projekt_maengel add column if not exists fuer_kunde boolean not null default false;
comment on column public.projekt_maengel.fuer_kunde is
  'Von Hand erfasster Punkt, den der Kunde im Kundenportal sehen soll (Häkchen «für Kunde»). Bei Punkten aus Abnahme, Portal oder Service ohne Bedeutung: die sieht der Kunde ohnehin.';

/**
 * Mangel oder Restarbeit anlegen oder ändern. Wiederholbar mit der ID aus der App. `fuer_kunde` wird nur gesetzt,
 * wenn es mitkommt: ein Ändern ohne das Feld lässt das Häkchen stehen.
 */
create or replace function public.projekt_mangel_speichern(p_id uuid, p_projekt uuid, p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_text text := nullif(trim(p ->> 'text'), '');
  v_art text := coalesce(nullif(p ->> 'art', ''), 'mangel');
  v_kunde boolean := coalesce((nullif(p ->> 'fuer_kunde', ''))::boolean, false);
begin
  if v_text is null then raise exception using errcode = 'P0001', message = 'projekte.text_fehlt'; end if;
  if v_art not in ('mangel', 'restarbeit') then raise exception using errcode = 'P0001', message = 'projekte.art_unbekannt'; end if;
  if not exists (select 1 from public.projekte where id = p_projekt and geloescht_am is null) then
    raise exception using errcode = 'P0002', message = 'stand.unbekannt';
  end if;
  insert into public.projekt_maengel (id, projekt_id, art, text, ort, verantwortlich_id, subunternehmer_id, frist, fuer_kunde)
  values (coalesce(p_id, gen_random_uuid()), p_projekt, v_art, v_text, nullif(trim(p ->> 'ort'), ''),
          (nullif(p ->> 'verantwortlich_id', ''))::uuid, (nullif(p ->> 'subunternehmer_id', ''))::uuid,
          (nullif(p ->> 'frist', ''))::date, v_kunde)
  on conflict (id) do update
     set art = excluded.art, text = excluded.text, ort = excluded.ort, verantwortlich_id = excluded.verantwortlich_id,
         subunternehmer_id = excluded.subunternehmer_id, frist = excluded.frist,
         fuer_kunde = case when p ? 'fuer_kunde' then excluded.fuer_kunde else public.projekt_maengel.fuer_kunde end
   where public.projekt_maengel.projekt_id = excluded.projekt_id
  returning id into p_id;
  return p_id;
end
$$;

/**
 * Häkchen «für Kunde» an einem von Hand erfassten Punkt setzen oder wegnehmen. Wiederholbar. Punkte aus Abnahme,
 * Portal oder Service sieht der Kunde ohnehin; dort gibt es nichts zu schalten.
 */
create or replace function public.projekt_mangel_fuer_kunde(p_id uuid, p_an boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.projekt_maengel set fuer_kunde = coalesce(p_an, false)
   where id = p_id and geloescht_am is null and quelle = 'hand';
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
end
$$;
revoke execute on function public.projekt_mangel_fuer_kunde(uuid, boolean) from public, anon;
grant execute on function public.projekt_mangel_fuer_kunde(uuid, boolean) to authenticated;

-- Die Projekt-Akte liefert das Häkchen mit (sonst unverändert).
CREATE OR REPLACE FUNCTION public.projekt_akte(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'verkauf', (select pe.name from public.verkaufschancen v join public.personen pe on pe.id = v.tour_person_id
                 where v.id = p.verkaufschance_id),
    'einsaetze', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'art', e.art, 'von', e.von, 'bis', e.bis, 'notiz', e.notiz,
                                  'personen', (select coalesce(jsonb_agg(coalesce(pe.kurzzeichen, pe.kuerzel) order by pe.kurzzeichen), '[]') from public.personen pe where pe.id = any (e.personen)),
                                  'subunternehmer', (select s.name from public.subunternehmer s where s.id = e.subunternehmer_id))
                                  order by e.von)
                             from public.einsaetze e where e.projekt_id = p.id and e.geloescht_am is null), '[]'),
    'material', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'bezeichnung', m.bezeichnung, 'menge', m.menge, 'einheit', m.einheit,
                                  'vorhanden', m.vorhanden, 'unterwegs', m.unterwegs, 'fehlt', m.fehlt) order by m.reihenfolge, m.bezeichnung)
                            from public.projekt_material_stand m where m.projekt_id = p.id), '[]'),
    'bestellungen', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'nummer', b.nummer, 'status', b.status, 'liefertermin', b.liefertermin,
                                  'lieferant', (select l.name from public.lieferanten l where l.id = b.lieferant_id)) order by b.erstellt_am)
                                from public.bestellungen b where b.projekt_id = p.id and b.geloescht_am is null and b.status <> 'storniert'), '[]'),
    'tranchen', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'bezeichnung', z.bezeichnung, 'betrag_rappen', z.betrag_rappen,
                                  'faellig_am', z.faellig_am, 'bezahlt_am', z.bezahlt_am,
                                  'rechnung', (select jsonb_build_object('id', r.id, 'nummer', r.nummer, 'status', r.status)
                                                 from public.rechnungen r where r.zahlungsplan_id = z.id and r.geloescht_am is null and r.status <> 'storniert'
                                                order by r.erstellt_am desc limit 1),
                                  'rechnung_nr', z.rechnung_nr) order by z.faellig_am nulls last, z.erstellt_am)
                            from public.zahlungsplan z where z.projekt_id = p.id and z.geloescht_am is null), '[]'),
    'rechnungen', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'nummer', r.nummer, 'status', r.status, 'titel', r.titel, 'datum', r.datum,
                                  'faellig_am', r.faellig_am, 'total_rappen', r.total_rappen, 'bezahlt_rappen', r.bezahlt_rappen) order by r.erstellt_am)
                              from public.rechnungen r where r.projekt_id = p.id and r.geloescht_am is null and r.status <> 'storniert'), '[]'),
    'nachtraege', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'nummer', n.nummer, 'beschreibung', n.beschreibung,
                                  'betrag_rappen', n.betrag_rappen, 'status', n.status) order by n.erstellt_am)
                              from public.nachtraege n where n.projekt_id = p.id and n.geloescht_am is null), '[]'),
    'rapporte', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'nummer', r.nummer, 'datum', r.datum, 'art', r.art, 'arbeiten', r.arbeiten,
                                  'abgeschlossen_am', r.abgeschlossen_am,
                                  'person', (select pe.name from public.personen pe where pe.id = r.person_id),
                                  'stunden', (select round(sum(extract(epoch from (coalesce(z.stopp, now()) - z.start)) / 3600 - z.pause_min / 60.0)::numeric, 1)
                                                from public.zeiten z where z.rapport_id = r.id and z.geloescht_am is null)) order by r.datum desc)
                            from public.rapporte r where r.projekt_id = p.id and r.geloescht_am is null), '[]'),
    'stunden', (select round(coalesce(sum(extract(epoch from (coalesce(z.stopp, now()) - z.start)) / 3600 - z.pause_min / 60.0), 0)::numeric, 1)
                  from public.zeiten z where z.projekt_id = p.id and z.geloescht_am is null),
    'maengel', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'art', m.art, 'text', m.text, 'ort', m.ort,
                                  'frist', m.frist, 'status', m.status, 'erledigt_am', m.erledigt_am, 'erledigt_notiz', m.erledigt_notiz,
                                  'verantwortlich_id', m.verantwortlich_id,
                                  'verantwortlich', (select coalesce(pe.kurzzeichen, pe.name) from public.personen pe where pe.id = m.verantwortlich_id),
                                  'subunternehmer_id', m.subunternehmer_id,
                                  'subunternehmer', (select s.name from public.subunternehmer s where s.id = m.subunternehmer_id),
                                  'quelle', m.quelle, 'fuer_kunde', m.fuer_kunde,
                                  'herkunft', coalesce((select r.nummer from public.rapporte r where r.id = m.rapport_id),
                                                       (select f.nummer from public.service_faelle f where f.id = m.service_fall_id)),
                                  'service_fall_id', m.service_fall_id)
                                  order by (m.status = 'erledigt'), m.frist nulls last, m.erstellt_am)
                           from public.projekt_maengel m where m.projekt_id = p.id and m.geloescht_am is null), '[]'),
    'beteiligte', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'rolle', b.rolle, 'notiz', b.notiz, 'kontakt_id', b.kontakt_id,
                                  'name', coalesce(nullif(k.firma, ''), nullif(trim(concat_ws(' ', k.vorname, k.nachname)), '')),
                                  'telefon', k.telefon, 'email', k.email)
                                  order by b.rolle, b.erstellt_am)
                              from public.projekt_beteiligte b join public.kontakte k on k.id = b.kontakt_id
                             where b.projekt_id = p.id and b.geloescht_am is null), '[]'),
    'ausgang', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'art', a.art, 'kanal', a.kanal, 'betreff', a.betreff, 'status', a.status,
                                  'erstellt_am', a.erstellt_am, 'gesendet_am', a.gesendet_am) order by a.erstellt_am desc)
                           from public.ausgangskorb a where a.projekt_id = p.id and a.geloescht_am is null and a.status <> 'verworfen'), '[]'),
    'verlauf', coalesce((select jsonb_agg(x.j order by x.zeit desc) from (
                  select a.zeitpunkt as zeit,
                         jsonb_build_object('quelle', 'aktivitaet', 'id', a.id, 'art', a.art, 'richtung', a.richtung, 'zeit', a.zeitpunkt,
                                            'text', a.text, 'ergebnis', a.ergebnis,
                                            'person', (select pe.name from public.personen pe where pe.id = a.person_id)) as j
                    from public.aktivitaeten a where a.projekt_id = p.id and a.geloescht_am is null
                  union all
                  select m.eingang_am,
                         jsonb_build_object('quelle', 'mail', 'id', m.id, 'art', 'mail', 'richtung', 'ein', 'zeit', m.eingang_am,
                                            'text', coalesce(m.zusammenfassung, m.betreff), 'betreff', m.betreff, 'person', m.von_name)
                    from public.posteingang m where m.projekt_id = p.id and m.geloescht_am is null
                  order by 1 desc limit 60) x), '[]')
  )
  from public.projekte p where p.id = p_id and p.geloescht_am is null
$function$;

-- Das Portal zeigt von Hand erfasste Punkte nur mit Häkchen, dann mit ihrem Wortlaut (sonst unverändert).
CREATE OR REPLACE FUNCTION intern.portal_maengel_fuer(p_zugang uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('maengel', coalesce((
    select jsonb_agg(x.zeile order by x.offen desc, x.am desc, x.id)
      from (select m.id, m.erstellt_am as am, (m.status = 'offen') as offen,
                   jsonb_strip_nulls(jsonb_build_object(
                     'id', m.id, 'projekt_id', m.projekt_id, 'art', m.art, 'quelle', m.quelle,
                     -- Nur Wortlaut, den der Kunde kennt (seinen eigenen, den aus dem unterschriebenen Rapport) oder den wir
                     -- mit dem Häkchen «für Kunde» ausdrücklich für ihn freigegeben haben.
                     'text', case when m.quelle in ('abnahme', 'portal') or (m.quelle = 'hand' and m.fuer_kunde)
                                 then left(m.text, 300) end,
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
               and (m.quelle in ('abnahme', 'portal', 'service') or (m.quelle = 'hand' and m.fuer_kunde))
               and (m.status = 'offen' or m.erledigt_am >= now() - interval '30 days')
               and not exists (
                 select 1 from public.service_faelle f
                   join public.anlagen a on a.objekt_id = f.objekt_id and a.geloescht_am is null
                        and a.mandant = z.mandant
                  where f.id = m.service_fall_id and f.geloescht_am is null and f.mandant = z.mandant
                    and f.objekt_id in (select h from intern.portal_haeuser(z.id) h))
             order by (m.status = 'offen') desc, m.erstellt_am desc, m.id
             limit 20) x), '[]'::jsonb))
$function$;

select intern.mandatslogik_einrichten();
