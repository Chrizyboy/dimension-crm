-- Marketingplan 2027 Halora (Chris 27.12.2026): Plan als Daten je Mandat und Jahr (Ziele, Budget, Kanäle, Fokus),
-- Plan-Aufgaben nach Monat (Chris/Loris zusätzlich als echte Aufgaben), Ist-Kosten je Budget-Posten und Monat,
-- Herkunft je Lead wählbar (Auswahlliste «herkunft») und Zahlen je Monat und Herkunft für die Übersicht.

-- ---------------------------------------------------------------------------------------------------------------
-- Herkunft je Lead: Codes als Auswahlliste, gewählter Code überschreibt den erkannten (herkunft.code).
-- ---------------------------------------------------------------------------------------------------------------
insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge, eigenschaften) values
  ('herkunft', 'solarguide', 'Solarguide', 'Solarguide', 10, '{"gekauft": true}'),
  ('herkunft', 'google-ads', 'Google-Anzeige', 'Annonce Google', 20, '{}'),
  ('herkunft', 'meta', 'Facebook/Instagram-Anzeige', 'Annonce Facebook/Instagram', 30, '{}'),
  ('herkunft', 'social-facebook', 'Facebook-Beitrag', 'Publication Facebook', 32, '{}'),
  ('herkunft', 'social-instagram', 'Instagram-Beitrag', 'Publication Instagram', 34, '{}'),
  ('herkunft', 'social-linkedin', 'LinkedIn-Beitrag', 'Publication LinkedIn', 36, '{}'),
  ('herkunft', 'rechner', 'Rechner auf der Website', 'Calculateur du site', 40, '{}'),
  ('herkunft', 'website', 'Website', 'Site web', 50, '{}'),
  ('herkunft', 'empfehlung', 'Empfehlung', 'Recommandation', 60, '{}'),
  ('herkunft', 'partner', 'Partner', 'Partenaire', 70, '{}'),
  ('herkunft', 'alte-offerte', 'Alte Offerte', 'Ancienne offre', 80, '{}'),
  ('herkunft', 'bestandskunde', 'Bestandskunde', 'Client existant', 90, '{}'),
  ('herkunft', 'flyer', 'Flyer', 'Flyer', 100, '{}'),
  ('herkunft', 'bautafel', 'Bautafel', 'Panneau de chantier', 110, '{}'),
  ('herkunft', 'fahrzeug', 'Fahrzeug', 'Véhicule', 120, '{}'),
  ('herkunft', 'brief', 'Brief', 'Lettre', 130, '{}'),
  ('herkunft', 'zeitung', 'Zeitung', 'Journal', 140, '{}'),
  ('herkunft', 'infoabend', 'Infoabend', 'Soirée d’information', 150, '{}'),
  ('herkunft', 'messe', 'Messe', 'Salon', 160, '{}'),
  ('herkunft', 'telefon', 'Telefon', 'Téléphone', 170, '{}')
on conflict do nothing;

alter table public.verkaufschancen add column if not exists herkunft_code text;
comment on column public.verkaufschancen.herkunft_code is
  'Herkunft-Code (Auswahlliste herkunft), gesetzt vom Trigger aus herkunft und quelle; von Hand über lead_herkunft_setzen.';

create or replace function intern.herkunft_code_setzen() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.herkunft_code := intern.herkunft_code(coalesce(new.herkunft, '{}'), new.quelle);
  return new;
end
$$;
drop trigger if exists herkunft_code on public.verkaufschancen;
create trigger herkunft_code before insert or update of herkunft, quelle on public.verkaufschancen
  for each row execute function intern.herkunft_code_setzen();
update public.verkaufschancen set herkunft_code = intern.herkunft_code(coalesce(herkunft, '{}'), quelle)
 where herkunft_code is distinct from intern.herkunft_code(coalesce(herkunft, '{}'), quelle);

/** Herkunft eines Leads von Hand wählen (Telefon, Messe, Empfehlung …); leer = wieder automatisch erkennen. */
create or replace function public.lead_herkunft_setzen(p_id uuid, p_code text)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if nullif(p_code, '') is not null and not exists (
       select 1 from public.auswahlwerte where liste = 'herkunft' and schluessel = p_code and aktiv) then
    raise exception using errcode = 'P0001', message = 'marketingplan.herkunft';
  end if;
  update public.verkaufschancen
     set herkunft = case when nullif(p_code, '') is null then coalesce(herkunft, '{}') - 'code'
                         else coalesce(herkunft, '{}') || jsonb_build_object('code', p_code) end
   where id = p_id and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'marketingplan.lead_fehlt'; end if;
end
$$;
revoke execute on function public.lead_herkunft_setzen(uuid, text) from public, anon;
grant execute on function public.lead_herkunft_setzen(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Plan, Plan-Aufgaben, Ist-Kosten
-- ---------------------------------------------------------------------------------------------------------------
create table public.marketing_plaene (
  id     uuid primary key default gen_random_uuid(),
  jahr   int not null check (jahr between 2020 and 2100),
  -- ziele, budget (posten mit kanal), kanaele (mit stand und herkunft), quartale, monatsfokus, ablauf, regeln,
  -- offene_entscheide: so wie aus der Datei, Stand der Kanäle nur über marketing_kanal_stand
  daten  jsonb not null default '{}'
);
select intern.richte_fachtabelle_ein('marketing_plaene');
comment on table public.marketing_plaene is 'Marketingplan je Mandat und Jahr als Daten (Ziele, Budget, Kanäle).';

create table public.marketing_plan_aufgaben (
  id          uuid primary key default gen_random_uuid(),
  jahr        int not null,
  monat       int not null check (monat between 1 and 12),
  text        text not null check (length(btrim(text)) > 0),
  wer_id      uuid references public.personen (id),
  wer         text,                                   -- Name aus der Datei, falls die Person (noch) fehlt
  notiz       text,
  erledigt_am timestamptz,
  aufgabe_id  uuid references public.aufgaben (id),    -- echte Aufgabe für Chris und Loris (Mein Tag, Glocke)
  reihenfolge int not null default 0
);
select intern.richte_fachtabelle_ein('marketing_plan_aufgaben');
create index marketing_plan_aufgaben_monat_idx on public.marketing_plan_aufgaben (jahr, monat);
comment on table public.marketing_plan_aufgaben is 'Aufgaben des Marketingplans nach Monat; Chris/Loris auch als echte Aufgabe.';

create table public.marketing_plan_kosten (
  id      uuid primary key default gen_random_uuid(),
  jahr    int not null,
  monat   int not null check (monat between 1 and 12),
  posten  text not null,
  rappen  bigint not null default 0 check (rappen >= 0)
);
select intern.richte_fachtabelle_ein('marketing_plan_kosten', 'preise');
comment on table public.marketing_plan_kosten is
  'Ist-Kosten je Budget-Posten und Monat, nur für Posten ohne Werbe-Kanal (die anderen kommen aus werbe_kosten).';

create or replace function intern.mandatstabellen()
returns text[]
language sql
immutable
as $$
  select array[
    'kontakte', 'objekte', 'verkaufschancen', 'offerten', 'kalkulationen', 'projekte', 'werkvertraege', 'zahlungsplan',
    'einsaetze', 'rapporte', 'nachtraege', 'baustellen_meldungen', 'rechnungen', 'rechnung_zahlungen',
    'service_faelle', 'garantiefaelle', 'anlagen', 'wartungsvertraege', 'wartung_angebote', 'aufgaben',
    'ausgangskorb', 'kalender_eintraege', 'aktivitaeten', 'dokumente', 'grossprojekte', 'ausschreibungen',
    'anschreiben', 'eingangsrechnungen', 'kreditor_zahlungen', 'bestellungen', 'lager_bestellliste',
    'erwartete_eingaenge', 'material_zahlungen', 'fixkosten', 'konto_buchungen', 'zahllaeufe', 'mwst_abrechnungen',
    'monatsabschluesse', 'finanz_konten', 'finanz_einstellungen', 'spesen', 'spesen_auszahlungen', 'kampagnen',
    'marketing_kampagnen', 'newsletter', 'social_posts', 'lead_einkauf', 'empfehlungen', 'bewertungsanfragen',
    'eturnity_eingang', 'posteingang', 'firmen', 'fahrzeuge',
    'werbe_kampagnen', 'werbe_kosten', 'anfrage_stufen', 'werbe_entscheide',
    'marketing_plaene', 'marketing_plan_aufgaben', 'marketing_plan_kosten'
  ]::text[]
$$;
select intern.richte_mandat_ein('marketing_plaene');
select intern.richte_mandat_ein('marketing_plan_aufgaben');
select intern.richte_mandat_ein('marketing_plan_kosten');
create unique index marketing_plaene_jahr_idx on public.marketing_plaene (mandant, jahr) where geloescht_am is null;
create unique index marketing_plan_kosten_idx on public.marketing_plan_kosten (mandant, jahr, monat, posten)
  where geloescht_am is null;

/** Person zu einem Vornamen aus dem Plan (nur aktive im aktiven Mandat). */
create or replace function intern.plan_person(p_wer text) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.personen p
   where p.aktiv and nullif(btrim(p_wer), '') is not null
     and (p.name ilike btrim(p_wer) || ' %' or p.name ilike btrim(p_wer))
     and intern.mandant() = any (coalesce(p.mandate, '{dimension}'))
   order by p.name limit 1
$$;

/** Echte Aufgabe zur Plan-Aufgabe (nur Chris und Loris laut Chris 27.12.), fällig Ende des Monats. */
create or replace function intern.plan_aufgabe_spiegeln(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a public.marketing_plan_aufgaben;
  v_faellig date;
begin
  select * into a from public.marketing_plan_aufgaben where id = p_id;
  if a.wer_id is null or a.geloescht_am is not null then return; end if;
  if not exists (select 1 from public.personen p where p.id = a.wer_id
                  and (p.name ilike 'Chris %' or p.name ilike 'Loris %')) then return; end if;
  v_faellig := (make_date(a.jahr, a.monat, 1) + interval '1 month - 1 day')::date;
  if a.aufgabe_id is null then
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, mandant, erledigt_am)
    values (left(a.text, 200), coalesce(a.notiz, ''), v_faellig, a.wer_id, 'marketing_plan_aufgaben', a.id,
            'marketingplan', a.mandant, a.erledigt_am)
    returning id into a.aufgabe_id;
    update public.marketing_plan_aufgaben set aufgabe_id = a.aufgabe_id where id = a.id;
  else
    update public.aufgaben
       set titel = left(a.text, 200), faellig_am = v_faellig, person_id = a.wer_id, erledigt_am = a.erledigt_am
     where id = a.aufgabe_id
       and (titel, faellig_am, person_id, erledigt_am) is distinct from (left(a.text, 200), v_faellig, a.wer_id, a.erledigt_am);
  end if;
end
$$;

/** Erledigt die Person die echte Aufgabe (Mein Tag, Aufgaben), ist auch die Plan-Aufgabe erledigt. */
create or replace function intern.plan_aufgabe_zurueck() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.bezug_tabelle = 'marketing_plan_aufgaben' and new.erledigt_am is distinct from old.erledigt_am then
    update public.marketing_plan_aufgaben set erledigt_am = new.erledigt_am
     where id = new.bezug_id and erledigt_am is distinct from new.erledigt_am;
  end if;
  return null;
end
$$;
drop trigger if exists plan_aufgabe on public.aufgaben;
create trigger plan_aufgabe after update of erledigt_am on public.aufgaben
  for each row execute function intern.plan_aufgabe_zurueck();

/**
 * Plan-Aufgabe anlegen oder ändern (Text, Monat, wer, Notiz, erledigt). Wer sie sieht, darf sie ändern; die echte
 * Aufgabe zieht mit. p_id leer = neue Aufgabe.
 */
create or replace function public.marketing_aufgabe_speichern(
  p_id uuid, p_jahr int, p_monat int, p_text text, p_wer_id uuid, p_notiz text, p_erledigt boolean)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
begin
  if nullif(btrim(coalesce(p_text, '')), '') is null then
    raise exception using errcode = 'P0001', message = 'marketingplan.text_fehlt';
  end if;
  if v_id is null then
    insert into public.marketing_plan_aufgaben (jahr, monat, text, wer_id, notiz, erledigt_am, reihenfolge)
    values (p_jahr, p_monat, btrim(p_text), p_wer_id, nullif(btrim(p_notiz), ''),
            case when p_erledigt then now() end, 1000)
    returning id into v_id;
  else
    update public.marketing_plan_aufgaben
       set monat = p_monat, text = btrim(p_text), wer_id = p_wer_id, notiz = nullif(btrim(p_notiz), ''),
           wer = case when p_wer_id is distinct from wer_id then null else wer end,
           erledigt_am = case when p_erledigt then coalesce(erledigt_am, now()) end
     where id = v_id and geloescht_am is null;
    if not found then raise exception using errcode = 'P0001', message = 'marketingplan.aufgabe_fehlt'; end if;
  end if;
  perform intern.plan_aufgabe_spiegeln(v_id);
  return v_id;
end
$$;
revoke execute on function public.marketing_aufgabe_speichern(uuid, int, int, text, uuid, text, boolean) from public, anon;
grant execute on function public.marketing_aufgabe_speichern(uuid, int, int, text, uuid, text, boolean) to authenticated;

/** Plan-Aufgabe in den Papierkorb, die echte Aufgabe gleich mit. */
create or replace function public.marketing_aufgabe_loeschen(p_id uuid)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_aufgabe uuid;
begin
  update public.marketing_plan_aufgaben set geloescht_am = now() where id = p_id and geloescht_am is null
  returning aufgabe_id into v_aufgabe;
  if not found then raise exception using errcode = 'P0001', message = 'marketingplan.aufgabe_fehlt'; end if;
  if v_aufgabe is not null then
    update public.aufgaben set geloescht_am = now() where id = v_aufgabe and erledigt_am is null;
  end if;
end
$$;
revoke execute on function public.marketing_aufgabe_loeschen(uuid) from public, anon;
grant execute on function public.marketing_aufgabe_loeschen(uuid) to authenticated;

/**
 * Plan aus der Datei einspielen (nur Administration): Plan-Daten ersetzen (Stand der Kanäle bleibt), Aufgaben nach
 * id anlegen oder Text/Monat/wer aktualisieren, solange nicht erledigt. Gibt die Zahl der Aufgaben zurück.
 */
create or replace function public.marketingplan_einspielen(p_daten jsonb)
returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_jahr int := (p_daten ->> 'jahr')::int;
  v_alt jsonb;
  v_daten jsonb;
  a jsonb;
  v_id uuid;
  v_n int := 0;
begin
  if not intern.hat_recht('admin') then raise exception using errcode = 'P0001', message = 'marketingplan.kein_recht'; end if;
  if v_jahr is null or jsonb_typeof(p_daten -> 'aufgaben') <> 'array' then
    raise exception using errcode = 'P0001', message = 'marketingplan.datei';
  end if;
  select daten into v_alt from public.marketing_plaene where jahr = v_jahr and geloescht_am is null;
  -- Stand der Kanäle aus der laufenden Fassung behalten (Loris hat ihn vielleicht schon geändert)
  v_daten := (p_daten - 'aufgaben') || jsonb_build_object('kanaele', coalesce((
    select jsonb_agg(case when s.stand is null then k else k || jsonb_build_object('stand', s.stand) end order by o)
      from jsonb_array_elements(p_daten -> 'kanaele') with ordinality as x(k, o)
      left join lateral (select ak ->> 'stand' as stand from jsonb_array_elements(coalesce(v_alt -> 'kanaele', '[]')) ak
                          where ak ->> 'id' = k ->> 'id') s on true), '[]'));
  insert into public.marketing_plaene (jahr, daten) values (v_jahr, v_daten)
  on conflict (mandant, jahr) where geloescht_am is null do update set daten = excluded.daten;

  for a in select * from jsonb_array_elements(p_daten -> 'aufgaben') loop
    continue when nullif(a ->> 'id', '') is null or nullif(a ->> 'text', '') is null;
    select id into v_id from public.marketing_plan_aufgaben
     where alt_id = 'json:' || (a ->> 'id') and jahr = v_jahr and geloescht_am is null;
    if v_id is null then
      insert into public.marketing_plan_aufgaben (alt_id, jahr, monat, text, wer, wer_id, reihenfolge, erledigt_am)
      values ('json:' || (a ->> 'id'), v_jahr, (a ->> 'monat')::int, a ->> 'text', a ->> 'wer',
              intern.plan_person(a ->> 'wer'), v_n, case when (a ->> 'erledigt')::boolean then now() end)
      returning id into v_id;
    else
      update public.marketing_plan_aufgaben
         set monat = (a ->> 'monat')::int, text = a ->> 'text', wer = a ->> 'wer',
             wer_id = coalesce(intern.plan_person(a ->> 'wer'), wer_id), reihenfolge = v_n
       where id = v_id and erledigt_am is null;
    end if;
    perform intern.plan_aufgabe_spiegeln(v_id);
    v_n := v_n + 1;
  end loop;
  return v_n;
end
$$;
revoke execute on function public.marketingplan_einspielen(jsonb) from public, anon;
grant execute on function public.marketingplan_einspielen(jsonb) to authenticated;

/** Stand eines Kanals ändern (geplant, läuft, pausiert, erledigt, weglassen). */
create or replace function public.marketing_kanal_stand(p_jahr int, p_kanal text, p_stand text)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_stand not in ('geplant', 'läuft', 'pausiert', 'erledigt', 'weglassen') then
    raise exception using errcode = 'P0001', message = 'marketingplan.stand';
  end if;
  update public.marketing_plaene
     set daten = jsonb_set(daten, '{kanaele}', (
           select coalesce(jsonb_agg(case when k ->> 'id' = p_kanal then k || jsonb_build_object('stand', p_stand) else k end
                                     order by o), '[]')
             from jsonb_array_elements(daten -> 'kanaele') with ordinality as x(k, o)))
   where jahr = p_jahr and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'marketingplan.fehlt'; end if;
end
$$;
revoke execute on function public.marketing_kanal_stand(int, text, text) from public, anon;
grant execute on function public.marketing_kanal_stand(int, text, text) to authenticated;

/** Ist-Kosten eines Budget-Postens ohne Werbe-Kanal für einen Monat setzen (Recht Preise oder Finanzen). */
create or replace function public.marketing_kosten_setzen(p_jahr int, p_monat int, p_posten text, p_rappen bigint)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  if p_rappen is null or p_rappen < 0 then raise exception using errcode = 'P0001', message = 'marketingplan.betrag'; end if;
  insert into public.marketing_plan_kosten (jahr, monat, posten, rappen) values (p_jahr, p_monat, p_posten, p_rappen)
  on conflict (mandant, jahr, monat, posten) where geloescht_am is null do update set rappen = excluded.rappen;
end
$$;
revoke execute on function public.marketing_kosten_setzen(int, int, text, bigint) from public, anon;
grant execute on function public.marketing_kosten_setzen(int, int, text, bigint) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Zahlen für die Übersicht: je Monat und Herkunft aus den Leads des aktiven Mandats
-- ---------------------------------------------------------------------------------------------------------------
/**
 * Anfragen, Termine, Offerten, Aufträge und Auftragswert je Monat (Eingang) und Herkunft; dazu Summen für die
 * Reaktionszeit (Minuten bis zum ersten Kontakt) und die Tage bis zum Termin vor Ort, damit die App Mittelwerte
 * rechnen kann. Ohne Namen, nur Zahlen.
 */
create or replace function public.marketingplan_zahlen(p_jahr int)
returns table (monat int, code text, anfragen int, termine int, offerten int, auftraege int, auftragswert_rappen bigint,
               kontakt_minuten bigint, kontakt_n int, termin_tage bigint, termin_n int)
language sql stable security definer set search_path = '' as $$
  select extract(month from l.tag)::int, coalesce(l.code, 'ohne'), count(*)::int,
         count(*) filter (where l.termin is not null)::int,
         count(*) filter (where l.offerte)::int,
         count(*) filter (where l.auftrag is not null)::int,
         coalesce(sum(l.auftrag), 0)::bigint,
         coalesce(sum(extract(epoch from l.erstkontakt_am - l.erstellt_am) / 60)
                  filter (where l.erstkontakt_am >= l.erstellt_am), 0)::bigint,
         count(*) filter (where l.erstkontakt_am >= l.erstellt_am)::int,
         coalesce(sum(l.termin - l.tag) filter (where l.termin >= l.tag), 0)::bigint,
         count(*) filter (where l.termin >= l.tag)::int
    from (select coalesce(v.eingang_am, (v.erstellt_am at time zone 'Europe/Zurich')::date) as tag, v.herkunft_code as code,
                 v.erstellt_am, v.erstkontakt_am,
                 coalesce((v.termin_am at time zone 'Europe/Zurich')::date,
                          (select (s.am at time zone 'Europe/Zurich')::date from public.anfrage_stufen s
                            where s.verkaufschance_id = v.id and s.stufe = 'besichtigung' and s.geloescht_am is null)) as termin,
                 exists (select 1 from public.anfrage_stufen s where s.verkaufschance_id = v.id and s.stufe = 'offerte'
                            and s.geloescht_am is null) as offerte,
                 (select coalesce(s.betrag_rappen, 0) from public.anfrage_stufen s
                   where s.verkaufschance_id = v.id and s.stufe = 'auftrag' and s.geloescht_am is null) as auftrag
            from public.verkaufschancen v
           where v.geloescht_am is null and intern.im_mandat(v.mandant)) l
   where extract(year from l.tag) = p_jahr
   group by 1, 2
$$;
revoke execute on function public.marketingplan_zahlen(int) from public, anon;
grant execute on function public.marketingplan_zahlen(int) to authenticated;

/**
 * Ist-Kosten je Monat und Kanal bzw. Posten: Werbe-Kosten (Ebene Kampagne), Kanäle mit Preis je Lead (Solarguide)
 * und die von Hand erfassten Posten ohne Kanal. Nur mit Recht Preise oder Finanzen.
 */
create or replace function public.marketingplan_kosten(p_jahr int)
returns table (monat int, kanal text, rappen bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.werbung_pruefe_recht();
  return query
  select extract(month from w.monat)::int, w.kanal, sum(w.kosten_rappen)::bigint
    from public.werbung_kosten(make_date(p_jahr, 1, 1), make_date(p_jahr, 12, 31)) w
   where w.ebene = 'kampagne'
   group by 1, 2
  union all
  select k.monat, 'posten:' || k.posten, sum(k.rappen)::bigint
    from public.marketing_plan_kosten k
   where k.jahr = p_jahr and k.geloescht_am is null and intern.im_mandat(k.mandant)
   group by 1, 2;
end
$$;
revoke execute on function public.marketingplan_kosten(int) from public, anon;
grant execute on function public.marketingplan_kosten(int) to authenticated;

select intern.mandatslogik_einrichten();
