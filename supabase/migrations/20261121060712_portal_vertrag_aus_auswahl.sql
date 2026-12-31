-- Kundenportal «Mein Halora»: Der Werkvertrag entsteht sofort aus der Auswahl (Entscheid 0079, Chris 31.12.2026).
--
-- Chris: «aber sie sollen den werkvertrag unterschreiben», auf der Karte «Sofort, automatisch», dazu «kann man
-- unsere unterschriften hinterlegen?» und «einer von beiden je nach dem».
--
--   * Die Beraterin schaltet mit der Auswahl auch «Werkvertrag gleich unterschreiben» frei und legt dabei die
--     Zahlungsbedingung und die Person fest, die für Halora unterschreibt (`offerten.portal_wahl.vertrag`).
--   * Wer für Halora unterschreiben darf, steht in `einstellungen.portal.vertrag.unterzeichner` (Kürzel). Die Person
--     hinterlegt ihre Unterschrift selbst (Mein Konto) und erlaubt selbst, dass sie in Verträge aus dem Portal
--     gesetzt wird (`unterschrift_portal_setzen`). Ohne beides lässt sich nicht freischalten.
--   * Der Kunde wählt, das Portal legt den Werkvertrag an (`portal_vertrag_vorbereiten`), der Portal-Server zeichnet
--     das PDF mit demselben Code wie das CRM, legt es in den Speicher «portal», und `portal_vertrag_freigeben` macht
--     daraus die feste Fassung. Unterschrieben wird wie bisher (`portal_unterschrift_code`, `portal_unterschreiben`).
--   * Mit der letzten Unterschrift ist die Offerte angenommen und der Auftrag angelegt (`auftrag_erstellen`); die
--     betreuende Person bekommt eine Aufgabe und die Glocke.
--   * `portal_vertrag_unterschrieben` nennt, was es für den unterschriebenen Werkvertrag als PDF braucht.
--
-- Ohne «Werkvertrag gleich unterschreiben» bleibt alles wie bisher: die Auswahl ist ein Wunsch an Halora.

update public.einstellungen
   set wert = jsonb_build_object('vertrag', jsonb_build_object('unterzeichner', jsonb_build_array('chris', 'andreas'))) || wert
 where schluessel = 'portal';

-- Woher ein Werkvertrag stammt, den das Portal angelegt hat: Fassung der Offerte, Auswahl, wer gewählt hat, wer für
-- Halora unterschreibt und wo das PDF liegen soll. Leer bei allen Verträgen aus dem CRM.
alter table public.werkvertraege add column if not exists portal jsonb;
comment on column public.werkvertraege.portal is
  'Nur bei Verträgen aus dem Kundenportal: {offerte_fassung_id, auswahl, zugang_id, letzte_id, bemerkung, unterzeichner_id, pfad}';

-- Einverständnis der Person: «meine hinterlegte Unterschrift darf in Verträge, die Kunden im Portal abschliessen».
-- In `intern`, damit nur die Funktion unten schreibt (immer für die angemeldete Person, nie für andere).
create table if not exists intern.portal_unterschrift_erlaubt (
  person_id uuid primary key references public.personen (id) on delete cascade,
  erlaubt_am timestamptz not null default now()
);

/** Hat die Person ihre Unterschrift in «Mein Konto» abgelegt? */
create or replace function intern.unterschrift_hinterlegt(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from storage.objects
                  where bucket_id = 'unterschriften' and name = p_person::text || '/unterschrift.png')
$$;

/** Hinterlegt und von der Person selbst fürs Portal erlaubt. */
create or replace function intern.portal_unterschrift_bereit(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select intern.unterschrift_hinterlegt(p_person)
     and exists (select 1 from intern.portal_unterschrift_erlaubt e where e.person_id = p_person)
$$;

/** Darf diese Person für das Mandat Verträge aus dem Portal unterschreiben? (Liste in den Einstellungen.) */
create or replace function intern.portal_darf_zeichnen(p_person uuid, p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.personen p, public.einstellungen e
     where p.id = p_person and p.geloescht_am is null and p.aktiv and p_mandant = any (p.mandate)
       and e.schluessel = 'portal' and coalesce(e.wert -> 'vertrag' -> 'unterzeichner', '[]'::jsonb) ? p.kuerzel)
$$;

/** Eigener Stand für «Mein Konto»: abgelegt, erlaubt, und ob die Person überhaupt für Verträge vorgesehen ist. */
create or replace function public.unterschrift_portal() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'hinterlegt', intern.unterschrift_hinterlegt(intern.meine_person_id()),
    'erlaubt', exists (select 1 from intern.portal_unterschrift_erlaubt e where e.person_id = intern.meine_person_id()),
    'vorgesehen', intern.portal_darf_zeichnen(intern.meine_person_id(), intern.mandant()))
$$;
revoke execute on function public.unterschrift_portal() from public, anon;
grant execute on function public.unterschrift_portal() to authenticated;

/** Erlaubt oder entzieht das Einsetzen der eigenen Unterschrift in Verträge aus dem Portal. Nur für sich selbst. */
create or replace function public.unterschrift_portal_setzen(p_an boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
begin
  if ich is null then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if coalesce(p_an, false) then
    if not intern.unterschrift_hinterlegt(ich) then raise exception using errcode = 'P0001', message = 'unterschrift.fehlt'; end if;
    insert into intern.portal_unterschrift_erlaubt (person_id) values (ich) on conflict do nothing;
  else
    delete from intern.portal_unterschrift_erlaubt where person_id = ich;
  end if;
  return public.unterschrift_portal();
end
$$;
revoke execute on function public.unterschrift_portal_setzen(boolean) from public, anon;
grant execute on function public.unterschrift_portal_setzen(boolean) to authenticated;

-- Ein Vertrag aus dem Portal hat bis zur Unterschrift kein Projekt: das Gebäude kommt dann von der Offerte.
create or replace function intern.portal_bezug(p_art text, p_bezug uuid, out kontakt_id uuid, out objekt_id uuid, out mandant text,
  out gueltig_bis date, out nummer text)
language sql stable security definer set search_path = '' as $$
  select o.kontakt_id, o.objekt_id, o.mandant, o.gueltig_bis, o.nummer
    from public.offerten o where p_art = 'offerte' and o.id = p_bezug and o.geloescht_am is null
  union all
  select w.kontakt_id, coalesce(p.objekt_id, o.objekt_id), w.mandant, null::date, w.nummer
    from public.werkvertraege w
    left join public.projekte p on p.id = w.projekt_id
    left join public.offerten o on o.id = w.offerte_id
   where p_art = 'werkvertrag' and w.id = p_bezug and w.geloescht_am is null
$$;

/** Ist die Unterschrift im Portal für Werkverträge dieses Mandats eingeschaltet? */
create or replace function intern.portal_vertrag_an(p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((intern.portal_unterschrift_cfg(p_mandant) ->> 'aktiv')::boolean, false)
     and coalesce(intern.portal_unterschrift_cfg(p_mandant) -> 'arten', '[]'::jsonb) ? 'werkvertrag'
$$;

/**
 * Prüft, was die Beraterin zu «Werkvertrag gleich unterschreiben» schickt, und gibt es geordnet zurück:
 * {aktiv, kondition, anzahlung_rappen?, raten?, unterzeichner_id}. Einschalten darf, wer auch einen Werkvertrag fürs
 * Portal freigeben darf (Administration oder `einstellungen.portal.vertrag_freigabe`).
 */
create or replace function intern.portal_vertrag_regel(o public.offerten, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  uz uuid := nullif(p ->> 'unterzeichner_id', '')::uuid;
begin
  if not coalesce((p ->> 'aktiv')::boolean, false) then
    -- Aus: was gewählt war, bleibt als Vorschlag stehen.
    return coalesce(o.portal_wahl -> 'vertrag', '{}'::jsonb) || '{"aktiv": false}'::jsonb;
  end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or (not intern.hat_recht('admin') and not coalesce(cfg -> 'vertrag_freigabe', '[]'::jsonb) ? ich.kuerzel) then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  if not intern.portal_vertrag_an(o.mandant) then
    raise exception using errcode = 'P0001', message = 'wahl.unterschrift_aus';
  end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  -- Prüft die Bedingung am Preis ohne Zusätze: das ist der kleinste Vertrag, der entstehen kann.
  perform 1 from public.zahlungsplan_vorschlag(intern.portal_inkl(o.betrag_rappen), zahlung, 'de', current_date, null);
  if zahlung ? 'anzahlung_rappen' and (zahlung ->> 'anzahlung_rappen')::bigint >= intern.portal_inkl(o.betrag_rappen) then
    raise exception using errcode = 'P0001', message = 'auftrag.anzahlung_fehlt';
  end if;
  if uz is null or not intern.portal_darf_zeichnen(uz, o.mandant) then
    raise exception using errcode = 'P0001', message = 'wahl.unterzeichner_fehlt';
  end if;
  if not intern.portal_unterschrift_bereit(uz) then
    raise exception using errcode = 'P0001', message = 'wahl.unterschrift_fehlt';
  end if;
  return zahlung || jsonb_build_object('aktiv', true, 'unterzeichner_id', uz);
end
$$;

/** Der jüngste Werkvertrag zu einer Offerte (ohne stornierte). */
create or replace function intern.portal_vertrag_zu(p_offerte uuid) returns public.werkvertraege
language sql stable security definer set search_path = '' as $$
  select w from public.werkvertraege w
   where w.offerte_id = p_offerte and w.geloescht_am is null and w.status <> 'storniert'
   order by w.erstellt_am desc limit 1
$$;

/** Die gültige (freigegebene, nicht zurückgezogene) Fassung eines Werkvertrags im Portal. */
create or replace function intern.portal_vertrag_fassung(p_werkvertrag uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select f.id from public.dokument_fassungen f
   where f.art = 'werkvertrag' and f.bezug_id = p_werkvertrag and f.freigegeben_am is not null
     and f.zurueckgezogen_am is null and f.geloescht_am is null
   order by f.fassung desc limit 1
$$;

/** Was die Beraterin zu «Werkvertrag gleich unterschreiben» sieht: Stand, wer unterschreiben kann, was schon läuft. */
create or replace function intern.portal_vertrag_fuer_berater(o public.offerten, p_fassung uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  v jsonb := coalesce(o.portal_wahl -> 'vertrag', '{}'::jsonb);
  ich public.personen;
  w public.werkvertraege := intern.portal_vertrag_zu(o.id);
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  return jsonb_build_object(
    'aktiv', p_fassung is not null and coalesce(o.portal_wahl ->> 'fassung_id' = p_fassung::text, false)
             and coalesce((v ->> 'aktiv')::boolean, false),
    'kondition', v -> 'kondition', 'anzahlung_rappen', v -> 'anzahlung_rappen', 'raten', v -> 'raten',
    -- Vorschlag wie beim Auftrag im CRM: Batterie ohne Solaranlage → «kondition_batterie», sonst «kondition_pv».
    'vorschlag', (select case when nullif(o.batterie, '') is not null and coalesce(o.leistung_kwp, 0) = 0
                                   and coalesce(o.anzahl_module, 0) = 0
                              then coalesce(e.wert ->> 'kondition_batterie', '70_30')
                              else coalesce(e.wert ->> 'kondition_pv', '40_30_30') end
                    from (select 1) eins left join public.einstellungen e on e.schluessel = 'werkvertrag'),
    'unterzeichner_id', v -> 'unterzeichner_id',
    'darf', ich.id is not null and (intern.hat_recht('admin') or coalesce(cfg -> 'vertrag_freigabe', '[]'::jsonb) ? ich.kuerzel),
    'unterschrift_an', intern.portal_vertrag_an(o.mandant),
    'unterzeichner', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'ich', p.id = ich.id,
               'hinterlegt', intern.unterschrift_hinterlegt(p.id), 'bereit', intern.portal_unterschrift_bereit(p.id)) order by p.name)
        from public.personen p where intern.portal_darf_zeichnen(p.id, o.mandant)), '[]'::jsonb),
    'werkvertrag', case when w.id is null then null else jsonb_build_object('id', w.id, 'nummer', w.nummer, 'status', w.status,
      'aus_portal', w.portal is not null, 'betrag_rappen', w.betrag_rappen) end);
end
$$;

create or replace function public.offerte_portal_wahl(p_offerte uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  o public.offerten;
  f uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  return jsonb_build_object(
    'optionen', intern.portal_optionen(p_offerte),
    'braucht', coalesce(o.portal_wahl -> 'braucht', '{}'::jsonb),
    'nicht_mit', coalesce(o.portal_wahl -> 'nicht_mit', '[]'::jsonb),
    'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb),
    -- Varianten derselben Art gehen nie zusammen, ausser der Berater hat das Paar ausdrücklich erlaubt.
    'gleiche_art', intern.portal_gleiche_art(intern.portal_optionen(p_offerte)),
    'zusammen', coalesce(o.portal_wahl -> 'zusammen', '[]'::jsonb),
    'fassung_id', f,
    -- Gilt nur für genau die Fassung, für die sie freigeschaltet wurde.
    'aktiv', f is not null and coalesce(o.portal_wahl ->> 'fassung_id' = f::text, false),
    'geprueft_am', o.portal_wahl -> 'geprueft_am',
    'grund_inkl_rappen', intern.portal_inkl(o.betrag_rappen),
    'vertrag', intern.portal_vertrag_fuer_berater(o, f));
end
$$;

create or replace function public.offerte_portal_wahl_setzen(p_offerte uuid, p_regeln jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  o public.offerten;
  opt jsonb;
  ks text[];
  f uuid;
  braucht jsonb := '{}'::jsonb;
  nicht jsonb := '[]'::jsonb;
  empf jsonb := '[]'::jsonb;
  zus jsonb := '[]'::jsonb;
  r record;
  erreichbar text[] := '{}';
  vorher integer := -1;
  neu jsonb;
  ve jsonb;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if not intern.portal_an(o.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;

  if coalesce((p_regeln ->> 'aus')::boolean, false) then
    -- Ausschalten: die Regeln bleiben als Vorschlag stehen, im Portal gilt wieder nur das Dokument.
    update public.offerten set portal_wahl = portal_wahl - array['fassung_id', 'geprueft_am', 'geprueft_von'] where id = p_offerte;
    return public.offerte_portal_wahl(p_offerte);
  end if;

  opt := intern.portal_optionen(p_offerte);
  if jsonb_array_length(opt) = 0 then raise exception using errcode = 'P0001', message = 'wahl.keine_optionen'; end if;
  f := intern.portal_offerte_fassung(p_offerte);
  if f is null then raise exception using errcode = 'P0001', message = 'wahl.keine_fassung'; end if;
  select array_agg(x ->> 'k') into ks from jsonb_array_elements(opt) x;

  -- «Geht nur mit …»: nur bekannte Komponenten, nie sich selbst.
  for r in select e.key as k, e.value as liste from jsonb_each(coalesce(p_regeln -> 'braucht', '{}'::jsonb)) e loop
    if jsonb_typeof(r.liste) <> 'array' or not r.k = any (ks)
       or exists (select 1 from jsonb_array_elements_text(r.liste) b(k) where not b.k = any (ks) or b.k = r.k) then
      raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
    end if;
    if jsonb_array_length(r.liste) > 0 then
      braucht := braucht || jsonb_build_object(r.k, (select jsonb_agg(distinct b.k) from jsonb_array_elements_text(r.liste) b(k)));
    end if;
  end loop;
  -- «Geht nicht zusammen mit …»: Paare, jedes einmal, kleinerer Schlüssel zuerst.
  if jsonb_typeof(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)
                 where jsonb_typeof(n.paar) <> 'array' or jsonb_array_length(n.paar) <> 2
                    or not (n.paar ->> 0) = any (ks) or not (n.paar ->> 1) = any (ks) or n.paar ->> 0 = n.paar ->> 1) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(jsonb_build_array(x.a, x.b) order by x.a, x.b), '[]'::jsonb) into nicht
    from (select distinct least(n.paar ->> 0, n.paar ->> 1) as a, greatest(n.paar ->> 0, n.paar ->> 1) as b
            from jsonb_array_elements(coalesce(p_regeln -> 'nicht_mit', '[]'::jsonb)) n(paar)) x;
  -- Zwei Varianten derselben Art (zwei Speicher, zwei Wechselrichter …) gehen nie zusammen, auch wenn niemand es
  -- ankreuzt. Nur ein Paar, das der Berater ausdrücklich erlaubt (`zusammen`), darf der Kunde beides wählen.
  if jsonb_typeof(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) n(paar)
                 where jsonb_typeof(n.paar) <> 'array' or jsonb_array_length(n.paar) <> 2
                    or not (n.paar ->> 0) = any (ks) or not (n.paar ->> 1) = any (ks) or n.paar ->> 0 = n.paar ->> 1) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(g.paar order by g.paar ->> 0, g.paar ->> 1), '[]'::jsonb) into zus
    from jsonb_array_elements(intern.portal_gleiche_art(opt)) g(paar)
   where not nicht @> jsonb_build_array(g.paar)
     and exists (select 1 from jsonb_array_elements(coalesce(p_regeln -> 'zusammen', '[]'::jsonb)) n(paar)
                  where least(n.paar ->> 0, n.paar ->> 1) = g.paar ->> 0 and greatest(n.paar ->> 0, n.paar ->> 1) = g.paar ->> 1);
  select coalesce(jsonb_agg(x.paar order by x.paar ->> 0, x.paar ->> 1), '[]'::jsonb) into nicht
    from (select n.paar from jsonb_array_elements(nicht) n(paar)
          union
          select g.paar from jsonb_array_elements(intern.portal_gleiche_art(opt)) g(paar)
           where not zus @> jsonb_build_array(g.paar)) x;
  if jsonb_typeof(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements_text(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) e(k) where not e.k = any (ks)) then
    raise exception using errcode = 'P0001', message = 'wahl.regel_ungueltig';
  end if;
  select coalesce(jsonb_agg(distinct e.k), '[]'::jsonb) into empf
    from jsonb_array_elements_text(coalesce(p_regeln -> 'empfohlen', '[]'::jsonb)) e(k);

  -- Lässt sich jede Komponente überhaupt wählen? Erreichbar ist, was nichts braucht oder etwas Erreichbares braucht,
  -- mit dem es zusammengeht. Ein Kreis («A nur mit B, B nur mit A») bliebe sonst im Portal für immer gesperrt.
  while coalesce(array_length(erreichbar, 1), 0) <> vorher loop
    vorher := coalesce(array_length(erreichbar, 1), 0);
    select coalesce(array_agg(k.k), '{}') into erreichbar
      from unnest(ks) k(k)
     where k.k = any (erreichbar)
        or not braucht ? k.k
        or exists (select 1 from jsonb_array_elements_text(braucht -> k.k) b(k)
                    where b.k = any (erreichbar)
                      and not nicht @> jsonb_build_array(jsonb_build_array(least(k.k, b.k), greatest(k.k, b.k))));
  end loop;
  if coalesce(array_length(erreichbar, 1), 0) <> array_length(ks, 1) then
    raise exception using errcode = 'P0001', message = 'wahl.nie_waehlbar';
  end if;

  -- «Werkvertrag gleich unterschreiben»: nur wenn mitgeschickt, sonst bleibt, was galt.
  ve := case when p_regeln ? 'vertrag' then intern.portal_vertrag_regel(o, p_regeln -> 'vertrag') else o.portal_wahl -> 'vertrag' end;
  neu := jsonb_build_object('fassung_id', f, 'geprueft_am', now(), 'geprueft_von', intern.meine_person_id(),
    'grund_rappen', o.betrag_rappen, 'optionen', opt, 'braucht', braucht, 'nicht_mit', nicht, 'empfohlen', empf,
    'zusammen', zus) || case when ve is null then '{}'::jsonb else jsonb_build_object('vertrag', ve) end;
  update public.offerten set portal_wahl = neu where id = p_offerte;
  -- Wer unterschreiben soll, erfährt es (ausser er schaltet selbst frei).
  if coalesce((ve ->> 'aktiv')::boolean, false) and (ve ->> 'unterzeichner_id')::uuid is distinct from intern.meine_person_id()
     and ve is distinct from o.portal_wahl -> 'vertrag' then
    perform intern.glocke(array[(ve ->> 'unterzeichner_id')::uuid], 'info',
      'Werkvertrag im Portal mit Ihrer Unterschrift', 'Contrat dans le portail avec votre signature',
      'Offerte ' || o.nummer || ': Der Kunde kann den Werkvertrag im Kundenportal abschliessen. Ihre hinterlegte Unterschrift steht dann im Vertrag.',
      'Offre ' || o.nummer || ' : le client peut conclure le contrat dans le portail. Votre signature enregistrée y figurera.',
      '/quotes?offerte=' || o.id);
  end if;
  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
    'Offerte ' || o.nummer || ': Auswahl im Kundenportal freigeschaltet (' || jsonb_array_length(opt) || ' Optionen)',
    jsonb_build_object('portal', true, 'offerte_id', p_offerte, 'fassung_id', f));
  return public.offerte_portal_wahl(p_offerte);
end
$$;

create or replace function intern.portal_wahl_bei_fassung() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o public.offerten;
begin
  if new.art <> 'offerte' or new.freigegeben_am is null then return new; end if;
  select * into o from public.offerten where id = new.bezug_id for update;
  if not found or not o.portal_wahl ? 'fassung_id' then return new; end if;
  if o.portal_wahl -> 'optionen' = intern.portal_optionen(o.id) and (o.portal_wahl ->> 'grund_rappen')::bigint = o.betrag_rappen then
    update public.offerten set portal_wahl = jsonb_set(portal_wahl, '{fassung_id}', to_jsonb(new.id)) where id = o.id;
  else
    -- Andere Komponenten oder Preise: auch «Werkvertrag gleich unterschreiben» ist aus, bis jemand es neu einschaltet.
    update public.offerten
       set portal_wahl = (portal_wahl - array['fassung_id', 'geprueft_am', 'geprueft_von'])
             || case when portal_wahl ? 'vertrag'
                     then jsonb_build_object('vertrag', (portal_wahl -> 'vertrag') || '{"aktiv": false}'::jsonb) else '{}'::jsonb end
     where id = o.id;
  end if;
  return new;
end
$$;

/**
 * Was der Kunde zu «Werkvertrag unterschreiben» wissen muss: ob es geht, und wenn schon ein Vertrag aus dem Portal
 * bereitliegt, welche Fassung, mit welcher Auswahl und wie weit er unterschrieben ist. Leer, wenn die Beraterin es
 * nicht eingeschaltet hat (dann bleibt die Auswahl ein Wunsch).
 */
create or replace function intern.portal_vertrag_stand(p_offerte uuid, p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  o public.offerten;
  v jsonb;
  w public.werkvertraege;
  f uuid;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null;
  v := o.portal_wahl -> 'vertrag';
  if not found or not coalesce((v ->> 'aktiv')::boolean, false) then return null; end if;
  w := intern.portal_vertrag_zu(o.id);
  if w.id is not null and w.portal is not null then f := intern.portal_vertrag_fassung(w.id); end if;
  return jsonb_build_object(
    'moeglich', intern.portal_vertrag_an(o.mandant)
                and intern.portal_darf_unterschreiben(p_zugang, o.objekt_id)
                and o.status not in ('angenommen', 'verloren')
                and intern.portal_unterschrift_bereit((v ->> 'unterzeichner_id')::uuid)
                and (w.id is null or (w.portal is not null and w.status in ('entwurf', 'erstellt')
                                      and (f is null or intern.portal_fassung_stand(f) = 'offen'))),
    'fassung_id', f,
    'stand', case when f is not null then intern.portal_fassung_stand(f) end,
    'auswahl', case when f is not null then w.portal -> 'auswahl' end,
    'summe_inkl_rappen', case when f is not null then w.betrag_rappen end,
    'fuer_halora', (select p.name from public.personen p where p.id = (v ->> 'unterzeichner_id')::uuid));
end
$$;

create or replace function intern.portal_wahl_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('wahl', coalesce((
    select jsonb_agg(jsonb_build_object(
             'fassung_id', d.id, 'titel', d.titel, 'annahme_bis', d.annahme_bis,
             'grund_inkl_rappen', intern.portal_inkl((o.portal_wahl ->> 'grund_rappen')::bigint),
             'mwst', public.mwst_satz(),
             'optionen', (select jsonb_agg(jsonb_build_object('k', x ->> 'k', 'name', x ->> 'name', 'gruppe', x ->> 'gruppe',
                                   'menge', x -> 'menge', 'einheit', x ->> 'einheit', 'preis_inkl_rappen', x -> 'preis_inkl_rappen',
                                   'braucht', coalesce(o.portal_wahl -> 'braucht' -> (x ->> 'k'), '[]'::jsonb),
                                   'nicht_mit', coalesce((select jsonb_agg(case when n.paar ->> 0 = x ->> 'k' then n.paar -> 1 else n.paar -> 0 end)
                                                            from jsonb_array_elements(o.portal_wahl -> 'nicht_mit') n(paar)
                                                           where n.paar ? (x ->> 'k')), '[]'::jsonb),
                                   'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb) ? (x ->> 'k'))
                                   order by ord)
                            from jsonb_array_elements(o.portal_wahl -> 'optionen') with ordinality as t(x, ord)),
             'vertrag', intern.portal_vertrag_stand(o.id, p_zugang),
             'wunsch', (select jsonb_build_object('id', a.id, 'am', a.erstellt_am, 'auswahl', a.wunsch -> 'auswahl',
                                 'summe_inkl_rappen', a.wunsch -> 'summe_inkl_rappen', 'bemerkung', a.wunsch -> 'bemerkung',
                                 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis,
                                 'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
                                 'beantwortet_von', (select p.name from public.personen p where p.id = a.beantwortet_von))
                          from public.portal_anliegen a
                         where a.fassung_id = d.id and a.wunsch is not null and a.geloescht_am is null
                         order by a.erstellt_am desc limit 1))
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten o on o.id = f.bezug_id and o.geloescht_am is null
     where d.art = 'offerte' and d.offen and o.portal_wahl ->> 'fassung_id' = d.id::text), '[]'::jsonb))
$$;

/**
 * Der Kunde hat gewählt und will den Werkvertrag unterschreiben: legt den Vertrag an (oder ändert den noch nicht
 * unterschriebenen aus dem Portal) und nennt dem Portal-Server alles, was er für das PDF braucht. Wiederholbar:
 * dieselbe ID vom Gerät gibt dieselbe Antwort. Die Regeln der Auswahl prüft die Datenbank hier nochmals.
 */
create or replace function public.portal_vertrag_vorbereiten(p_token text, p_id uuid, p_fassung uuid, p_auswahl text[],
  p_bemerkung text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  o public.offerten;
  f public.dokument_fassungen;
  w public.werkvertraege;
  wahl jsonb;
  v jsonb;
  auswahl text[] := coalesce(p_auswahl, '{}');
  bem text := nullif(trim(coalesce(p_bemerkung, '')), '');
  summe bigint;
  namen jsonb;
  zahlung jsonb;
  spr text;
  heute date := (now() at time zone 'Europe/Zurich')::date;
  alt uuid;
  pfad text;
  ang jsonb;
  herkunft jsonb;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  select x.* into f from intern.portal_dokumente_fuer(z_id) d join public.dokument_fassungen x on x.id = d.id
   where d.id = p_fassung and d.art = 'offerte';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if f.annahme_bis is not null and f.annahme_bis <= now() then
    raise exception using errcode = 'P0001', message = 'portal.offerte_abgelaufen';
  end if;
  -- Eine Offerte, ein Vertrag: zwei Personen am selben Haus oder ein Doppelklick laufen nacheinander.
  select * into o from public.offerten where id = f.bezug_id and geloescht_am is null for update;
  if not found or o.portal_wahl ->> 'fassung_id' is distinct from f.id::text then
    raise exception using errcode = 'P0001', message = 'portal.wahl_aus';
  end if;
  wahl := o.portal_wahl;
  v := wahl -> 'vertrag';
  if not coalesce((v ->> 'aktiv')::boolean, false) or not intern.portal_vertrag_an(o.mandant)
     or not intern.portal_unterschrift_bereit((v ->> 'unterzeichner_id')::uuid) then
    raise exception using errcode = 'P0001', message = 'portal.vertrag_aus';
  end if;
  if not intern.portal_darf_unterschreiben(z_id, o.objekt_id) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;
  if char_length(coalesce(bem, '')) > 500 then raise exception using errcode = 'P0001', message = 'portal.anliegen_text'; end if;
  if intern.portal_wahl_pruefen(wahl, auswahl) <> '' then
    raise exception using errcode = 'P0001', message = 'portal.wahl_ungueltig';
  end if;

  w := intern.portal_vertrag_zu(o.id);
  if w.id is not null then
    select * into w from public.werkvertraege where id = w.id for update;
    alt := intern.portal_vertrag_fassung(w.id);
    -- Dieselbe Sendung nochmals: nichts Neues. Liegt die Fassung schon bereit, geht es direkt zur Unterschrift.
    if w.portal ->> 'letzte_id' = p_id::text and w.portal ->> 'zugang_id' = z_id::text and w.status = 'erstellt' then
      if alt is not null then
        return jsonb_build_object('ok', true, 'fertig', true, 'werkvertrag_id', w.id, 'fassung_id', alt);
      end if;
    elsif w.portal is null or w.status not in ('entwurf', 'erstellt') or o.status in ('angenommen', 'verloren')
          or (alt is not null and intern.portal_fassung_stand(alt) <> 'offen') then
      -- Ein Vertrag aus dem CRM, ein schon (teilweise) unterschriebener oder eine entschiedene Offerte: nichts ändern.
      raise exception using errcode = 'P0001', message = 'portal.vertrag_besteht';
    end if;
  elsif o.status in ('angenommen', 'verloren') then
    raise exception using errcode = 'P0001', message = 'portal.offerte_zu';
  end if;

  select intern.portal_inkl((wahl ->> 'grund_rappen')::bigint) + coalesce(sum((x ->> 'preis_inkl_rappen')::bigint), 0),
         coalesce(jsonb_agg(x ->> 'name' order by ord), '[]'::jsonb)
    into summe, namen
    from jsonb_array_elements(wahl -> 'optionen') with ordinality as t(x, ord)
   where x ->> 'k' = any (auswahl);
  if summe is null then summe := intern.portal_inkl((wahl ->> 'grund_rappen')::bigint); namen := '[]'::jsonb; end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', v -> 'kondition', 'anzahlung_rappen', v -> 'anzahlung_rappen',
               'raten', v -> 'raten'));
  spr := case when o.sprache = 'fr' then 'fr' else 'de' end;
  -- Prüft die Zahlungsbedingung am wirklichen Preis, bevor etwas gespeichert wird.
  perform 1 from public.zahlungsplan_vorschlag(summe, zahlung, spr, heute, null);

  -- `gewaehlt` trägt die Bezeichnungen: so teilt das Dokument in «bestellt» und «nicht bestellt» wie im CRM.
  -- Die Bemerkung des Kunden kommt NIE in den Vertrag: Sonst stünde ein Text, den niemand bei uns gelesen hat, als
  -- Abmachung über unserer Unterschrift. Sie geht mit der Aufgabe an die zuständige Person (portal.bemerkung).
  ang := jsonb_strip_nulls(jsonb_build_object('gewaehlt', case when jsonb_array_length(namen) > 0 then namen end,
           'zahlung', zahlung));
  herkunft := jsonb_build_object('offerte_fassung_id', f.id, 'auswahl', to_jsonb(auswahl), 'zugang_id', z_id,
    'letzte_id', p_id, 'bemerkung', bem, 'unterzeichner_id', v -> 'unterzeichner_id', 'am', now());
  if w.id is null then
    insert into public.werkvertraege (nummer, offerte_id, kontakt_id, firma_id, sprache, betrag_rappen, status,
                                      erstellt_datum, notiz, angaben, erstellt_von)
    values (case when exists (select 1 from public.werkvertraege where nummer = o.nummer)
                 then o.nummer || '-' || (select count(*) + 1 from public.werkvertraege where nummer like o.nummer || '%')
                 else o.nummer end,
            o.id, o.kontakt_id, (select s.firma_id from public.standorte s where s.id = o.standort_id), spr, summe,
            'erstellt', heute, zahlung ->> 'kondition', ang, null)
    returning * into w;
  else
    update public.werkvertraege
       set sprache = spr, betrag_rappen = summe, notiz = zahlung ->> 'kondition', angaben = ang, version = version + 1,
           status = 'erstellt', erstellt_datum = heute
     where id = w.id returning * into w;
    -- Die bisherige Fassung gilt nicht mehr: der Kunde hat anders gewählt.
    update public.dokument_fassungen
       set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Auswahl im Kundenportal geändert'
     where art = 'werkvertrag' and bezug_id = w.id and freigegeben_am is not null and zurueckgezogen_am is null
       and geloescht_am is null;
  end if;
  -- Jeder Versuch hat seinen eigenen Ablageort: eine freigegebene Datei wird nie überschrieben.
  pfad := o.mandant || '/werkvertrag/' || w.id || '/' || p_id || '-' || w.version || '.pdf';
  update public.werkvertraege set portal = herkunft || jsonb_build_object('pfad', pfad) where id = w.id;
  perform intern.portal_vermerk(z_id, 'kunde', 'vertrag_vorbereitet',
    jsonb_build_object('werkvertrag_id', w.id, 'offerte_id', o.id, 'auswahl', to_jsonb(auswahl), 'summe_inkl_rappen', summe));

  return jsonb_build_object('ok', true, 'fertig', false, 'werkvertrag_id', w.id, 'pfad', pfad, 'mandant', o.mandant,
    'summe_inkl_rappen', summe,
    'zeile', (select to_jsonb(l) from public.werkvertraege_liste l where l.id = w.id)
             || jsonb_build_object('zahlungsplan', (
                  select coalesce(jsonb_agg(jsonb_build_object('bezeichnung', t.bezeichnung, 'betrag_rappen', t.betrag_rappen) order by t.nr), '[]'::jsonb)
                    from public.zahlungsplan_vorschlag(summe, zahlung, spr, heute, null) t)),
    'einstellung', (select e.wert from public.einstellungen e where e.schluessel = 'werkvertrag'),
    'stueckliste', o.stueckliste,
    'unterzeichner', (select p.name from public.personen p where p.id = (v ->> 'unterzeichner_id')::uuid));
end
$$;
revoke execute on function public.portal_vertrag_vorbereiten(text, uuid, uuid, text[], text) from public, anon, authenticated;
grant execute on function public.portal_vertrag_vorbereiten(text, uuid, uuid, text[], text) to service_role;

/**
 * Das PDF liegt im Speicher: jetzt wird daraus die feste Fassung des Werkvertrags, die der Kunde unterschreibt.
 * Frei gibt, wer die Auswahl freigeschaltet hat; die Annahmefrist ist die der Offerte. Wiederholbar.
 */
create or replace function public.portal_vertrag_freigeben(p_token text, p_werkvertrag uuid, p_sha256 text, p_bytes bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  w public.werkvertraege;
  o public.offerten;
  of public.dokument_fassungen;
  pfad text;
  n integer;
  v_id uuid;
begin
  select * into w from public.werkvertraege where id = p_werkvertrag and geloescht_am is null for update;
  if not found or w.portal is null or w.portal ->> 'zugang_id' is distinct from z_id::text then
    raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt';
  end if;
  pfad := w.portal ->> 'pfad';
  select id into v_id from public.dokument_fassungen
   where speicher_pfad = pfad and zurueckgezogen_am is null and geloescht_am is null;
  if v_id is not null then return jsonb_build_object('ok', true, 'fassung_id', v_id, 'doppelt', true); end if;
  if w.status <> 'erstellt' then raise exception using errcode = 'P0001', message = 'portal.vertrag_besteht'; end if;
  if coalesce(p_sha256, '') !~ '^[0-9a-f]{64}$' or coalesce(p_bytes, 0) <= 0
     or not exists (select 1 from storage.objects where bucket_id = 'portal' and name = pfad) then
    raise exception using errcode = 'P0001', message = 'portal.upload_fehlt';
  end if;
  select * into o from public.offerten where id = w.offerte_id and geloescht_am is null;
  select * into of from public.dokument_fassungen where id = (w.portal ->> 'offerte_fassung_id')::uuid;
  if o.id is null or o.portal_wahl ->> 'fassung_id' is distinct from of.id::text
     or not coalesce((o.portal_wahl -> 'vertrag' ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.vertrag_aus';
  end if;
  if of.annahme_bis is not null and of.annahme_bis <= now() then
    raise exception using errcode = 'P0001', message = 'portal.offerte_abgelaufen';
  end if;

  select coalesce(max(fassung), 0) + 1 into n from public.dokument_fassungen
   where bezug_tabelle = 'werkvertraege' and bezug_id = w.id and art = 'werkvertrag';
  insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, bytes,
    freigegeben_am, freigegeben_von, annahme_bis, mandant)
  values ('werkvertrag', 'werkvertraege', w.id, n, 'Werkvertrag ' || w.nummer, pfad, p_sha256, p_bytes, now(),
    nullif(o.portal_wahl ->> 'geprueft_von', '')::uuid, of.annahme_bis, w.mandant)
  returning id into v_id;
  perform intern.vermerke(w.kontakt_id, o.verkaufschance_id, null,
    'Werkvertrag ' || w.nummer || ', Fassung ' || n || ': im Kundenportal aus der Auswahl erstellt, bereit zur Unterschrift',
    jsonb_build_object('portal', true, 'werkvertrag_id', w.id, 'fassung_id', v_id, 'offerte_id', o.id));
  return jsonb_build_object('ok', true, 'fassung_id', v_id, 'doppelt', false);
end
$$;
revoke execute on function public.portal_vertrag_freigeben(text, uuid, text, bigint) from public, anon, authenticated;
grant execute on function public.portal_vertrag_freigeben(text, uuid, text, bigint) to service_role;

/**
 * Schliesst ab, sobald alle unterschrieben haben. Bei einem Vertrag aus dem Portal ist damit auch die Offerte
 * angenommen und der Auftrag angelegt, und die betreuende Person bekommt eine Aufgabe. Scheitert das Anlegen des
 * Auftrags, gilt die Unterschrift trotzdem: dann sagt die Aufgabe, dass der Auftrag von Hand zu erstellen ist.
 */
create or replace function intern.portal_abschluss_pruefen(p_fassung uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  f public.dokument_fassungen;
  w public.werkvertraege;
  o public.offerten;
  heute date := (now() at time zone 'Europe/Zurich')::date;
  v_projekt uuid;
  v_name text;
  v_person uuid;
  v_aufgabe uuid;
  v_text text;
begin
  select * into f from public.dokument_fassungen where id = p_fassung;
  if f.art <> 'werkvertrag' or intern.portal_fassung_stand(f.id) <> 'unterzeichnet' then return; end if;
  select * into w from public.werkvertraege where id = f.bezug_id and geloescht_am is null for update;
  if not found or w.status in ('unterschrieben', 'storniert') then return; end if;

  if w.portal is not null and w.projekt_id is null and w.offerte_id is not null then
    select * into o from public.offerten where id = w.offerte_id and geloescht_am is null;
    begin
      v_projekt := public.auftrag_erstellen(w.offerte_id, (w.angaben -> 'zahlung') || jsonb_build_object(
        'vertragswert_rappen', w.betrag_rappen, 'unterzeichnet_am', heute, 'sprache', w.sprache, 'werkvertrag', false));
      update public.offerten set entscheid_von = coalesce(entscheid_von, 'Kundenportal') where id = w.offerte_id;
      update public.werkvertraege set projekt_id = v_projekt where id = w.id;
      w.projekt_id := v_projekt;
    exception when others then
      -- Die Unterschrift des Kunden gilt. Was im CRM nicht ging, erledigt die betreuende Person von Hand.
      raise warning 'portal_abschluss_pruefen: Auftrag nicht angelegt: %', sqlerrm;
      v_projekt := null;
    end;
  end if;

  update public.werkvertraege
     set status = 'unterschrieben', unterschrieben_am = heute,
         unterschrift = coalesce(unterschrift, '{}'::jsonb)
           || jsonb_build_object('weg', 'portal', 'fassung', f.fassung, 'fassung_id', f.id, 'am', now())
   where id = w.id;
  if w.projekt_id is not null then
    update public.projekte set unterzeichnet_am = heute where id = w.projekt_id;
  end if;
  perform intern.vermerke(w.kontakt_id, null, w.projekt_id,
    'Werkvertrag ' || w.nummer || ': im Kundenportal unterzeichnet (Fassung ' || f.fassung || ')',
    jsonb_build_object('werkvertrag_id', w.id, 'fassung_id', f.id, 'status', 'unterschrieben'));
  perform intern.glocke(
    array[(select k.betreuer_id from public.kontakte k where k.id = w.kontakt_id),
          (select p.verantwortlich_id from public.projekte p where p.id = w.projekt_id), f.freigegeben_von,
          nullif(w.portal ->> 'unterzeichner_id', '')::uuid],
    'ok', 'Werkvertrag im Portal unterzeichnet', 'Contrat signé dans le portail',
    'Werkvertrag ' || w.nummer || ' ist verbindlich abgeschlossen.', 'Le contrat ' || w.nummer || ' est conclu.',
    '/workcontracts?vertrag=' || w.id);

  if w.portal is not null and o.id is not null then
    select intern.kontaktname(k) into v_name from public.kontakte k where k.id = w.kontakt_id;
    v_person := coalesce(o.verantwortlich_id, f.freigegeben_von);
    v_text := 'Der Kunde hat im Kundenportal gewählt und den Werkvertrag ' || w.nummer || ' unterschrieben. Preis '
      || intern.portal_chf(w.betrag_rappen) || ' inkl. MWST'
      || case when jsonb_array_length(coalesce(w.angaben -> 'gewaehlt', '[]'::jsonb)) > 0
              then ', mit ' || (select string_agg(x, ', ') from jsonb_array_elements_text(w.angaben -> 'gewaehlt') x)
              else ', ohne Zusätze' end || '. '
      || case when w.projekt_id is not null then 'Der Auftrag ist angelegt, bitte prüfen.'
              else 'Der Auftrag konnte nicht von selbst angelegt werden: bitte in der Offerte «Auftrag erstellen».' end
      || case when nullif(w.portal ->> 'bemerkung', '') is not null then ' Bemerkung des Kunden: ' || (w.portal ->> 'bemerkung') else '' end;
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, erstellt_von)
    values (left('Werkvertrag ' || w.nummer || ' im Kundenportal unterschrieben: ' || coalesce(v_name, ''), 200), v_text, heute,
            v_person, case when w.projekt_id is not null then 'projekte' else 'offerten' end,
            coalesce(w.projekt_id, o.id), 'portal', null)
    returning id into v_aufgabe;
    if v_person is not null then
      insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
      values (v_person, 'info', 'Auftrag aus dem Kundenportal: ' || coalesce(v_name, w.nummer),
        'Commande du portail client : ' || coalesce(v_name, w.nummer), left(v_text, 300), left(v_text, 300),
        '/tasks?aufgabe=' || v_aufgabe);
    end if;
  end if;
end
$$;

/**
 * Was der Portal-Server für den unterschriebenen Werkvertrag als PDF braucht: die gelesene Fassung (unverändert),
 * die Unterschriften der Kundenseite und, bei einem Vertrag aus dem Portal, wo die hinterlegte Unterschrift der
 * Person liegt, die für Halora zeichnet (nur wenn sie es weiterhin erlaubt). Der Server legt das fertige PDF einmal
 * unter `pfad_fertig` ab; danach gibt es immer dieses.
 */
create or replace function public.portal_vertrag_unterschrieben(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  d record;
  w public.werkvertraege;
  uz uuid;
  fertig text;
begin
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung and x.art = 'werkvertrag';
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if intern.portal_fassung_stand(p_fassung) <> 'unterzeichnet' then
    raise exception using errcode = 'P0002', message = 'portal.beleg_fehlt';
  end if;
  select x.* into w from public.werkvertraege x join public.dokument_fassungen f on f.bezug_id = x.id where f.id = p_fassung;
  uz := nullif(w.portal ->> 'unterzeichner_id', '')::uuid;
  fertig := w.mandant || '/unterschrieben/' || p_fassung || '.pdf';
  perform intern.portal_vermerk(z_id, 'kunde', 'dokument_geoeffnet',
    jsonb_build_object('fassung_id', p_fassung, 'art', 'werkvertrag_unterschrieben', 'fassung', d.fassung));
  return jsonb_build_object('ok', true, 'nummer', w.nummer, 'sprache', w.sprache, 'titel', d.titel,
    'ort', (select l.firma_ort from public.werkvertraege_liste l where l.id = w.id),
    'pfad_fassung', d.speicher_pfad, 'pfad_fertig', fertig,
    'vorhanden', exists (select 1 from storage.objects where bucket_id = 'portal' and name = fertig),
    'unterschriften', coalesce((
      select jsonb_agg(jsonb_build_object('name', u.name, 'am', u.unterzeichnet_am, 'weg', u.weg, 'kanal', u.kanal,
               'zeichnung', u.zeichnung) order by u.unterzeichnet_am)
        from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.status = 'unterzeichnet' and u.geloescht_am is null), '[]'::jsonb),
    'halora', case when uz is not null then jsonb_build_object(
      'name', (select p.name from public.personen p where p.id = uz),
      'am', w.unterschrift -> 'am',
      'pfad_bild', case when intern.portal_unterschrift_bereit(uz) then uz::text || '/unterschrift.png' end) end);
end
$$;
revoke execute on function public.portal_vertrag_unterschrieben(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_vertrag_unterschrieben(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
