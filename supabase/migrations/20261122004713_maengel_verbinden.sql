-- Mängel an einem Ort (Prüfung 1.1.2027, S11): Ein Vorbehalt bei der Abnahme (Rapport), ein Mangel aus dem
-- Kundenportal (Service-Fall «Reklamation») und «Mängel und Restarbeiten» im Projekt standen nebeneinander, ohne
-- Verbindung. Das Projekt meldete «Keine offenen Mängel», während Vorbehalt und Kundenmangel offen waren.
-- Jetzt wird jeder davon auch ein Mangel im Projekt, mit Verweis auf seine Herkunft. Der Ablauf bleibt gleich:
-- Aufgabe «Abnahme mit Vorbehalt» und Service-Fall entstehen wie bisher. Erledigt wird an einem Ort:
-- - Service-Fall erledigt → der verbundene Mangel ist erledigt.
-- - Alle Mängel eines Vorbehalts erledigt → die Aufgabe «Abnahme mit Vorbehalt» ist erledigt.

alter table public.projekt_maengel
  add column if not exists quelle text not null default 'hand',
  add column if not exists rapport_id uuid references public.rapporte (id),
  add column if not exists service_fall_id uuid references public.service_faelle (id);
alter table public.projekt_maengel drop constraint if exists projekt_maengel_quelle_check;
alter table public.projekt_maengel add constraint projekt_maengel_quelle_check
  check (quelle in ('hand', 'abnahme', 'portal', 'service'));
create unique index if not exists projekt_maengel_rapport_text_idx on public.projekt_maengel (rapport_id, text)
  where rapport_id is not null and geloescht_am is null;
create unique index if not exists projekt_maengel_fall_idx on public.projekt_maengel (service_fall_id)
  where service_fall_id is not null and geloescht_am is null;
comment on column public.projekt_maengel.quelle is
  'hand = im Projekt erfasst, abnahme = Vorbehalt im Rapport, portal/service = Reklamation als Service-Fall.';

/** Abgeschlossener Rapport mit Vorbehalten: jeder Vorbehalt wird ein Mangel im Projekt (einmal). */
create or replace function intern.maengel_aus_rapport() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.abgeschlossen_am is null or old.abgeschlossen_am is not null or new.projekt_id is null
     or jsonb_array_length(coalesce(new.vorbehalte, '[]')) = 0 then
    return null;
  end if;
  insert into public.projekt_maengel (projekt_id, art, text, quelle, rapport_id, verantwortlich_id, frist)
  select new.projekt_id, 'mangel', left(trim(v ->> 'text'), 500), 'abnahme', new.id,
         (select p.verantwortlich_id from public.projekte p where p.id = new.projekt_id), current_date + 7
    from jsonb_array_elements(new.vorbehalte) v
   where nullif(trim(v ->> 'text'), '') is not null
  on conflict do nothing;
  return null;
end
$$;
drop trigger if exists zz_maengel on public.rapporte;
create trigger zz_maengel after update of abgeschlossen_am on public.rapporte
  for each row execute function intern.maengel_aus_rapport();

/** Reklamation mit Projekt (auch aus dem Kundenportal): ein Mangel im Projekt, verbunden mit dem Service-Fall. */
create or replace function intern.mangel_aus_fall() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kategorie <> 'reklamation' or new.projekt_id is null or new.geloescht_am is not null
     or (tg_op = 'UPDATE' and old.kategorie = 'reklamation' and old.projekt_id is not distinct from new.projekt_id) then
    return null;
  end if;
  insert into public.projekt_maengel (projekt_id, art, text, quelle, service_fall_id, verantwortlich_id)
  values (new.projekt_id, 'mangel', left(coalesce(nullif(trim(new.beschreibung), ''), new.titel), 500),
          case when new.quelle = 'portal' then 'portal' else 'service' end, new.id,
          (select p.verantwortlich_id from public.projekte p where p.id = new.projekt_id))
  on conflict do nothing;
  return null;
end
$$;
drop trigger if exists zz_mangel on public.service_faelle;
create trigger zz_mangel after insert or update of kategorie, projekt_id on public.service_faelle
  for each row execute function intern.mangel_aus_fall();

/** Service-Fall erledigt → verbundener Mangel erledigt (mit Hinweis), wieder offen → Mangel wieder offen. */
create or replace function intern.mangel_mit_fall() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status then return null; end if;
  if new.status = 'erledigt' then
    update public.projekt_maengel set status = 'erledigt', erledigt_am = coalesce(erledigt_am, now()),
           erledigt_von = coalesce(erledigt_von, intern.meine_person_id()),
           erledigt_notiz = coalesce(erledigt_notiz, 'Im Service-Fall ' || new.nummer || ' erledigt')
     where service_fall_id = new.id and status = 'offen' and geloescht_am is null;
  elsif old.status = 'erledigt' then
    update public.projekt_maengel set status = 'offen', erledigt_am = null, erledigt_von = null, erledigt_notiz = null
     where service_fall_id = new.id and status = 'erledigt' and geloescht_am is null;
  end if;
  return null;
end
$$;
drop trigger if exists zz_mangel_stand on public.service_faelle;
create trigger zz_mangel_stand after update of status on public.service_faelle
  for each row execute function intern.mangel_mit_fall();

/** Alle Mängel eines Vorbehalts erledigt → Aufgabe «Abnahme mit Vorbehalt» des Rapports erledigt. */
create or replace function intern.vorbehalt_erledigt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.rapport_id is null or new.status <> 'erledigt' or old.status = 'erledigt' then return null; end if;
  if exists (select 1 from public.projekt_maengel m where m.rapport_id = new.rapport_id and m.status = 'offen'
                and m.geloescht_am is null) then
    return null;
  end if;
  update public.aufgaben set erledigt_am = now(), erledigt_von = coalesce(new.erledigt_von, intern.meine_person_id())
   where bezug_tabelle = 'rapporte' and bezug_id = new.rapport_id and erledigt_am is null and geloescht_am is null
     and titel like 'Abnahme mit Vorbehalt%';
  return null;
end
$$;
drop trigger if exists zz_vorbehalt on public.projekt_maengel;
create trigger zz_vorbehalt after update of status on public.projekt_maengel
  for each row execute function intern.vorbehalt_erledigt();

revoke execute on function intern.maengel_aus_rapport() from public, anon, authenticated;
revoke execute on function intern.mangel_aus_fall() from public, anon, authenticated;
revoke execute on function intern.mangel_mit_fall() from public, anon, authenticated;
revoke execute on function intern.vorbehalt_erledigt() from public, anon, authenticated;

/** Offene Mängel eines Projekts (für den Hinweis beim Stellen der Schlussrechnung). */
create or replace function public.projekt_maengel_offen(p_projekt uuid) returns integer
language sql stable security invoker set search_path = '' as $$
  select count(*)::int from public.projekt_maengel m
   where m.projekt_id = p_projekt and m.status = 'offen' and m.geloescht_am is null
$$;
grant execute on function public.projekt_maengel_offen(uuid) to authenticated;

-- Bestehende offene Vorbehalte und Reklamationen einmal nachziehen (nur offene, damit Erledigtes nicht auftaucht).
insert into public.projekt_maengel (projekt_id, art, text, quelle, rapport_id, verantwortlich_id)
select r.projekt_id, 'mangel', left(trim(v ->> 'text'), 500), 'abnahme', r.id, p.verantwortlich_id
  from public.rapporte r
  join public.projekte p on p.id = r.projekt_id
  cross join lateral jsonb_array_elements(coalesce(r.vorbehalte, '[]')) v
 where r.abgeschlossen_am is not null and r.geloescht_am is null and nullif(trim(v ->> 'text'), '') is not null
   and exists (select 1 from public.aufgaben a where a.bezug_tabelle = 'rapporte' and a.bezug_id = r.id
                and a.erledigt_am is null and a.geloescht_am is null and a.titel like 'Abnahme mit Vorbehalt%')
on conflict do nothing;
insert into public.projekt_maengel (projekt_id, art, text, quelle, service_fall_id, verantwortlich_id)
select f.projekt_id, 'mangel', left(coalesce(nullif(trim(f.beschreibung), ''), f.titel), 500),
       case when f.quelle = 'portal' then 'portal' else 'service' end, f.id, p.verantwortlich_id
  from public.service_faelle f
  join public.projekte p on p.id = f.projekt_id
 where f.kategorie = 'reklamation' and f.status <> 'erledigt' and f.geloescht_am is null
on conflict do nothing;

-- Akte des Projekts: Herkunft je Mangel (Abnahme R0002, Portal S006), damit er überall als derselbe erkennbar ist.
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
                                  'quelle', m.quelle,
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
$function$
;

select intern.mandatslogik_einrichten();
