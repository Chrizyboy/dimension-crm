-- Zwei Mandate in einer Datenbank: Dimension Solaire und Halora Energie (Chris 15.12.2026, Entscheid 0068).
--
-- Warum eine Datenbank: Dimension Solaire fällt später weg, Halora übernimmt; Kunden wandern einzeln hinüber.
-- Bewegungsdaten (Kunden, Leads, Offerten, Projekte, Rechnungen …) gehören genau einem Mandat. Konfiguration
-- (Einstellungen, Preisliste, Abläufe, Automationen, Auswahllisten) bleibt gemeinsam, damit beide Mandate die
-- identischen Funktionen haben. Wer angemeldet ist, arbeitet im aktiven Mandat (personen.mandant_aktiv) und sieht
-- nur dessen Daten (zusätzliche RESTRICTIVE-Regel je Tabelle). Neue Datensätze erben das Mandat vom übergeordneten
-- Datensatz (Projekt, Offerte, Kunde …), sonst vom aktiven Mandat der Person, sonst Dimension Solaire.

create table public.mandanten (
  schluessel text primary key check (schluessel ~ '^[a-z]+$'),
  name       text not null,
  website    text,
  email      text,
  reihenfolge int not null default 0
);
alter table public.mandanten enable row level security;
create policy lesen on public.mandanten for select to authenticated using (true);
grant select on public.mandanten to authenticated;

insert into public.mandanten (schluessel, name, website, email, reihenfolge) values
  ('dimension', 'Dimension Solaire', 'https://www.dimension-solaire.ch', 'info@dimension-solaire.ch', 1),
  ('halora', 'Halora Energie', 'https://www.halora.ch', 'info@halora.ch', 2);

-- Wer darf in welches Mandat, und in welchem arbeitet die Person gerade.
alter table public.personen
  add column mandate text[] not null default '{dimension}',
  add column mandant_aktiv text not null default 'dimension' references public.mandanten (schluessel);
alter table public.personen add constraint personen_mandant_aktiv_erlaubt check (mandant_aktiv = any (mandate));

-- Halora (Chris 15.12.2026): Chris, Andy, Loris und Davis arbeiten in beiden Mandaten.
update public.personen set mandate = '{dimension,halora}' where kuerzel in ('chris', 'andreas', 'loris', 'davis');

/** Aktives Mandat: von einer Server-Funktion gesetztes app.mandant, sonst das der angemeldeten Person, sonst null. */
create or replace function intern.mandant()
returns text
language sql
stable
security definer
set search_path = public
as $$
  -- app.mandant setzen nur Server-Funktionen für die Dauer einer Abfrage (Website-Eingang); es geht vor.
  select coalesce(
    nullif(current_setting('app.mandant', true), ''),
    (select p.mandant_aktiv from public.personen p
      where p.auth_user_id = auth.uid() and p.geloescht_am is null limit 1)
  )
$$;
grant execute on function intern.mandant() to authenticated, anon, service_role;

/**
 * Für SECURITY-DEFINER-Funktionen (umgehen RLS): gehört der Datensatz ins aktive Mandat?
 * Ohne aktives Mandat (Zeitplan, Server) zählt alles, damit Hintergrund-Jobs beide Mandate bearbeiten.
 */
create or replace function intern.im_mandat(p_mandant text)
returns boolean
language sql
stable
as $$
  select p_mandant is null or intern.mandant() is null or p_mandant = intern.mandant()
$$;
grant execute on function intern.im_mandat(text) to authenticated, anon, service_role;

-- Übergeordnete Tabelle je Fremdschlüssel-Spalte, in der Reihenfolge, in der das Mandat geerbt wird.
create or replace function intern.mandant_eltern()
returns table (spalte text, tabelle text)
language sql
immutable
as $$
  values ('projekt_id', 'projekte'), ('offerte_id', 'offerten'), ('verkaufschance_id', 'verkaufschancen'),
         ('service_fall_id', 'service_faelle'), ('rechnung_id', 'rechnungen'), ('wartungsvertrag_id', 'wartungsvertraege'),
         ('anlage_id', 'anlagen'), ('objekt_id', 'objekte'), ('kontakt_id', 'kontakte'),
         ('grossprojekt_id', 'grossprojekte'), ('ausschreibung_id', 'ausschreibungen'), ('bestellung_id', 'bestellungen'),
         ('kreditor_zahlung_id', 'kreditor_zahlungen'), ('spese_id', 'spesen'), ('firma_id', 'firmen')
$$;

/** Setzt beim Anlegen das Mandat, falls keines mitgegeben wurde (siehe Kopf der Datei). */
create or replace function intern.mandant_setzen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb := to_jsonb(new);
  e record;
  m text;
begin
  if coalesce(new.mandant, '') <> '' then
    return new;
  end if;
  for e in select * from intern.mandant_eltern() loop
    if v ->> e.spalte is not null and intern.ist_mandatstabelle(e.tabelle) and e.tabelle <> tg_table_name then
      execute format('select mandant from public.%I where id = $1', e.tabelle) into m using (v ->> e.spalte)::uuid;
      exit when m is not null;
    end if;
  end loop;
  if m is null and v ->> 'bezug_id' is not null and intern.ist_mandatstabelle(v ->> 'bezug_tabelle') then
    execute format('select mandant from public.%I where id = $1', v ->> 'bezug_tabelle') into m
      using (v ->> 'bezug_id')::uuid;
  end if;
  new.mandant := coalesce(m, intern.mandant(), 'dimension');
  return new;
end;
$$;

/** Tabellen mit Mandat (Bewegungsdaten). Neue Tabelle: hier ergänzen und intern.richte_mandat_ein aufrufen. */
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
    'eturnity_eingang', 'posteingang', 'firmen'
  ]::text[]
$$;

create or replace function intern.ist_mandatstabelle(p_tabelle text)
returns boolean
language sql
immutable
as $$
  select p_tabelle = any (intern.mandatstabellen())
$$;

/** Spalte, Index, Erb-Trigger und Mandats-Regel für eine Tabelle. Bestehende Zeilen gehören Dimension Solaire. */
create or replace function intern.richte_mandat_ein(p_tabelle text)
returns void
language plpgsql
as $$
begin
  execute format('alter table public.%I add column if not exists mandant text not null default %L
                    references public.mandanten (schluessel)', p_tabelle, 'dimension');
  -- 'dimension' nur für die bestehenden Zeilen. Neue: leer = «noch offen», der Trigger setzt es (siehe Kopf);
  -- bleibt es leer, scheitert der Fremdschlüssel auf mandanten. So bleibt die Spalte beim Anlegen optional.
  execute format('alter table public.%I alter column mandant set default %L', p_tabelle, '');
  execute format('create index if not exists %I on public.%I (mandant)', p_tabelle || '_mandant_idx', p_tabelle);
  execute format('drop trigger if exists aa_mandant on public.%I', p_tabelle);
  execute format('create trigger aa_mandant before insert on public.%I
                  for each row execute function intern.mandant_setzen()', p_tabelle);
  execute format('drop policy if exists mandat on public.%I', p_tabelle);
  execute format('create policy mandat on public.%I as restrictive for all to authenticated
                  using (mandant = intern.mandant()) with check (mandant = intern.mandant())', p_tabelle);
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array intern.mandatstabellen() loop
    perform intern.richte_mandat_ein(t);
  end loop;
end;
$$;

-- Liquiditäts-Einstellungen (Kontostand …) gibt es je Mandat.
alter table public.finanz_einstellungen drop constraint if exists finanz_einstellungen_schluessel_key;
alter table public.finanz_einstellungen add constraint finanz_einstellungen_mandant_schluessel_key
  unique (mandant, schluessel);

-- Personen: im Mandat Halora erscheinen nur die Halora-Personen (Teamlisten, Auswahl Zuständige).
create policy mandat on public.personen as restrictive for select to authenticated
  using (intern.mandant() = any (mandate) or auth_user_id = auth.uid());

-- Halora als eigene Firma (Absender, Rechnungen, Werkverträge). Standort bleibt Muri, keinen in der Westschweiz.
insert into public.firmen (kuerzel, name, strasse, plz, ort, sprache, mandant)
values ('halora', 'Halora Energie', 'Aarauerstrasse 7', '5630', 'Muri AG', 'de', 'halora')
on conflict (kuerzel) do nothing;

/** Wechselt das aktive Mandat der angemeldeten Person (nur in erlaubte). */
create or replace function public.mandant_wechseln(p_mandant text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.personen set mandant_aktiv = p_mandant
   where auth_user_id = auth.uid() and p_mandant = any (mandate);
  if not found then
    raise exception 'mandant_nicht_erlaubt';
  end if;
  return p_mandant;
end;
$$;
revoke execute on function public.mandant_wechseln(text) from public, anon;
grant execute on function public.mandant_wechseln(text) to authenticated;

/** Aktives Mandat und die Mandate, in die die Person wechseln darf (für den Umschalter oben). */
create or replace function public.meine_mandate()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'aktiv', p.mandant_aktiv,
    'mandate', (select jsonb_agg(jsonb_build_object('schluessel', m.schluessel, 'name', m.name) order by m.reihenfolge)
                  from public.mandanten m where m.schluessel = any (p.mandate))
  )
  from public.personen p
  where p.auth_user_id = auth.uid() and p.geloescht_am is null
$$;
revoke execute on function public.meine_mandate() from public, anon;
grant execute on function public.meine_mandate() to authenticated;
