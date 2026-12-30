-- Kundenportal «Mein Halora», Stufe 0: das Fundament in der Datenbank (Entscheid 0074).
--
-- Was hier entsteht und warum:
--  * Zugang je Kundin/Kunde (`portal_zugaenge`) mit Rollen je Gebäude oder Grossprojekt (`portal_rollen`). Ein
--    Eigentümerwechsel ist darum kein Sonderfall: die alte Rolle endet (`gueltig_bis`), die neue Person bekommt ihre.
--  * Anmeldung ohne Passwort: ein Code per Mail, der nur als Prüfsumme gespeichert ist, einmal gilt und verfällt.
--    Sitzung als Zufallswert, auch nur als Prüfsumme. Der Kunde spricht nie direkt mit der Datenbank, nur die
--    Edge Function `portal` ruft diese Funktionen (service_role).
--  * `dokument_fassungen`: eine freigegebene Fassung (Offerte, Werkvertrag, Bedingungen, Beleg) ist unveränderlich.
--    Ändern heisst neue Fassung. Das braucht die Unterschrift in Stufe 1.
--  * `portal_ereignisse`: «Das haben wir bereits für Sie erledigt». Nur feste Arten mit einmal freigegebenem Satz
--    aus `einstellungen.portal`, nie freier Text aus Notizen.
--  * Protokoll, wer sich wann angemeldet oder was bestätigt hat, ohne IP-Adresse und ohne Gerätekennung.
--  * Die Einladung geht wie alles nach aussen über den Ausgangskorb und wartet auf die Freigabe (Regel 6).
--
-- Eingeschaltet wird das Portal in `einstellungen.portal` (`aktiv`, `mandate`). Start: aus, nur Mandat Halora.

insert into public.einstellungen (schluessel, wert) values ('portal', '{
  "aktiv": false,
  "mandate": ["halora"],
  "absender": {"halora": "Halora Energie", "dimension": "Dimension Solaire"},
  "url": {"halora": "https://mein.halora.ch"},
  "code_gueltig_min": 10,
  "code_versuche": 5,
  "codes_pro_stunde": 5,
  "sitzung_tage": 30,
  "einladung": {
    "de": {"betreff": "Ihr persönlicher Zugang bei {absender}",
           "text": "Guten Tag {name}\n\nWir haben für Sie einen persönlichen Zugang eingerichtet. Dort sehen Sie jederzeit, wo Ihr Projekt steht, was als Nächstes kommt und wer bei uns für Sie zuständig ist.\n\n{link}\n\nSie melden sich mit dieser Mail-Adresse an und erhalten jedes Mal einen Code per Mail. Ein Passwort brauchen Sie nicht.\n\nFreundliche Grüsse\n{person}\n{absender}"},
    "fr": {"betreff": "Votre accès personnel chez {absender}",
           "text": "Bonjour {name}\n\nNous avons ouvert pour vous un accès personnel. Vous y voyez à tout moment où en est votre projet, la prochaine étape et votre interlocuteur chez nous.\n\n{link}\n\nVous vous connectez avec cette adresse e-mail et recevez chaque fois un code par e-mail. Aucun mot de passe n''est nécessaire.\n\nMeilleures salutations\n{person}\n{absender}"}
  },
  "ereignisse": {
    "termin_bestaetigt":   {"de": "Wir haben Ihren Termin vereinbart.", "fr": "Nous avons fixé votre rendez-vous."},
    "unterlagen_erhalten": {"de": "Ihre Unterlagen sind bei uns eingegangen.", "fr": "Nous avons bien reçu vos documents."},
    "offerte_bereit":      {"de": "Ihre Offerte steht für Sie bereit.", "fr": "Votre offre est à votre disposition."},
    "vertrag_unterzeichnet": {"de": "Ihr Werkvertrag ist unterzeichnet.", "fr": "Votre contrat d''entreprise est signé."},
    "gesuch_eingereicht":  {"de": "Wir haben Ihr Gesuch bei der Gemeinde eingereicht.", "fr": "Nous avons déposé votre demande auprès de la commune."},
    "netz_angemeldet":     {"de": "Wir haben Ihre Anlage beim Netzbetreiber angemeldet.", "fr": "Nous avons annoncé votre installation au gestionnaire de réseau."},
    "nachgefragt":         {"de": "Wir haben beim Netzbetreiber nachgefragt.", "fr": "Nous avons relancé le gestionnaire de réseau."},
    "material_bestellt":   {"de": "Wir haben das Material für Ihre Anlage bestellt.", "fr": "Nous avons commandé le matériel pour votre installation."},
    "montage_fertig":      {"de": "Die Montage ist abgeschlossen.", "fr": "Le montage est terminé."},
    "in_betrieb":          {"de": "Ihre Anlage wurde in Betrieb genommen.", "fr": "Votre installation a été mise en service."}
  }
}'::jsonb)
on conflict (schluessel) do nothing;

-- Rollen sind Daten (Regel 8). `unterschreiben`: darf Verträge bestätigen. `preise`: sieht Beträge.
insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge, eigenschaften) values
  ('portal_rolle', 'eigentuemer',     'Eigentümerin oder Eigentümer', 'Propriétaire',             1, '{"unterschreiben": true,  "preise": true}'),
  ('portal_rolle', 'vertragspartner', 'Vertragspartner (zahlt)',      'Partie au contrat (payeur)', 2, '{"unterschreiben": true,  "preise": true}'),
  ('portal_rolle', 'bevollmaechtigt', 'Bevollmächtigte Person',       'Personne mandatée',        3, '{"unterschreiben": true,  "preise": true}'),
  ('portal_rolle', 'mitbewohner',     'Mitbewohnerin oder Mitbewohner', 'Cohabitant',             4, '{"unterschreiben": false, "preise": true}'),
  ('portal_rolle', 'verwaltung',      'Verwaltung',                   'Gérance',                  5, '{"unterschreiben": false, "preise": true}'),
  ('portal_rolle', 'technik',         'Technik oder Hauswartung',     'Technique ou conciergerie', 6, '{"unterschreiben": false, "preise": false}');

-- ---------- Tabellen ----------

create table public.portal_zugaenge (
  id uuid primary key default gen_random_uuid(),
  kontakt_id uuid not null references public.kontakte (id),
  -- Adresse der Anmeldung, bei der Einladung aus dem Kontakt übernommen. Bewusst eine eigene Spalte: ändert jemand
  -- die Mail am Kontakt, darf sich der Zugang nicht still auf eine andere Adresse verschieben.
  email text not null,
  telefon text,
  sprache text not null default 'de' check (sprache in ('de', 'fr')),
  status text not null default 'eingeladen' check (status in ('eingeladen', 'aktiv', 'gesperrt')),
  eingeladen_am timestamptz,
  eingeladen_von uuid references public.personen (id),
  einladung_ausgang_id uuid references public.ausgangskorb (id),
  erste_anmeldung_am timestamptz,
  letzte_anmeldung_am timestamptz,
  gesperrt_am timestamptz,
  gesperrt_von uuid references public.personen (id),
  gesperrt_grund text
);
select intern.richte_fachtabelle_ein('portal_zugaenge');
select intern.richte_mandat_ein('portal_zugaenge');
-- Eine Mail-Adresse meldet genau eine Person an. Teilen sich zwei Personen eine Adresse, bekommt die zweite eine
-- Rolle am Gebäude der ersten oder eine eigene Adresse.
create unique index portal_zugaenge_mail on public.portal_zugaenge (mandant, lower(email)) where geloescht_am is null;
create index portal_zugaenge_kontakt on public.portal_zugaenge (kontakt_id);

create table public.portal_rollen (
  id uuid primary key default gen_random_uuid(),
  zugang_id uuid not null references public.portal_zugaenge (id),
  objekt_id uuid references public.objekte (id),
  grossprojekt_id uuid references public.grossprojekte (id),
  rolle text not null,
  gueltig_bis date,
  check (objekt_id is not null or grossprojekt_id is not null)
);
select intern.richte_fachtabelle_ein('portal_rollen');
select intern.richte_mandat_ein('portal_rollen');
create unique index portal_rollen_objekt on public.portal_rollen (zugang_id, objekt_id) where geloescht_am is null and objekt_id is not null;
create unique index portal_rollen_gp on public.portal_rollen (zugang_id, grossprojekt_id) where geloescht_am is null and grossprojekt_id is not null;

create table public.dokument_fassungen (
  id uuid primary key default gen_random_uuid(),
  art text not null check (art in ('offerte', 'werkvertrag', 'bedingungen', 'beilage', 'beleg')),
  bezug_tabelle text not null,
  bezug_id uuid not null,
  fassung integer not null check (fassung > 0),
  titel text,
  speicher_pfad text,
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  bytes bigint,
  freigegeben_am timestamptz,
  freigegeben_von uuid references public.personen (id),
  annahme_bis timestamptz,
  zurueckgezogen_am timestamptz,
  zurueckgezogen_grund text,
  unique (bezug_tabelle, bezug_id, art, fassung),
  -- Freigeben geht nur mit Datei und Prüfsumme, sonst wäre nicht belegbar, was der Kunde gesehen hat.
  check (freigegeben_am is null or (speicher_pfad is not null and sha256 is not null and freigegeben_von is not null))
);
select intern.richte_fachtabelle_ein('dokument_fassungen');
select intern.richte_mandat_ein('dokument_fassungen');

/** Eine freigegebene Fassung bleibt, wie sie ist. Danach lässt sie sich nur noch zurückziehen (mit Grund). */
create or replace function intern.fassung_fest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.freigegeben_am is not null then raise exception using errcode = 'P0001', message = 'fassung.fest'; end if;
    return old;
  end if;
  if old.freigegeben_am is not null then
    if (to_jsonb(new) - array['zurueckgezogen_am', 'zurueckgezogen_grund', 'geaendert_am'])
       is distinct from (to_jsonb(old) - array['zurueckgezogen_am', 'zurueckgezogen_grund', 'geaendert_am']) then
      raise exception using errcode = 'P0001', message = 'fassung.fest';
    end if;
    if new.zurueckgezogen_am is not null and nullif(trim(new.zurueckgezogen_grund), '') is null then
      raise exception using errcode = 'P0001', message = 'fassung.grund_fehlt';
    end if;
  end if;
  return new;
end
$$;
create trigger fest before update or delete on public.dokument_fassungen
  for each row execute function intern.fassung_fest();

create table public.portal_ereignisse (
  id uuid primary key default gen_random_uuid(),
  kontakt_id uuid not null references public.kontakte (id),
  objekt_id uuid references public.objekte (id),
  verkaufschance_id uuid references public.verkaufschancen (id),
  projekt_id uuid references public.projekte (id),
  art text not null,
  gewerk text,
  am timestamptz not null default now(),
  -- Jede Folge wirkt genau einmal (Doppelklick, zweiter Lauf des Zeitplans).
  schluessel text not null unique
);
select intern.richte_fachtabelle_ein('portal_ereignisse');
select intern.richte_mandat_ein('portal_ereignisse');
create index portal_ereignisse_kontakt on public.portal_ereignisse (kontakt_id, am desc);

-- Codes, Sitzungen und Protokoll liegen in `intern`: die App und der Kunde sehen sie nie direkt.
create table intern.portal_codes (
  id uuid primary key default gen_random_uuid(),
  zugang_id uuid not null references public.portal_zugaenge (id),
  zweck text not null check (zweck in ('anmeldung', 'unterschrift')),
  -- Wofür genau (bei einer Unterschrift die Fassung). Ein Code gilt nie für etwas anderes.
  bezug text not null default '',
  kanal text not null check (kanal in ('mail', 'sms')),
  code_hash bytea not null,
  gueltig_bis timestamptz not null,
  versuche integer not null default 0,
  verbraucht_am timestamptz,
  erstellt_am timestamptz not null default now()
);
create index portal_codes_zugang on intern.portal_codes (zugang_id, erstellt_am desc);

create table intern.portal_sitzungen (
  id uuid primary key default gen_random_uuid(),
  zugang_id uuid not null references public.portal_zugaenge (id),
  token_hash bytea not null unique,
  gueltig_bis timestamptz not null,
  erstellt_am timestamptz not null default now(),
  zuletzt_am timestamptz not null default now(),
  beendet_am timestamptz
);
create index portal_sitzungen_zugang on intern.portal_sitzungen (zugang_id);

create table intern.portal_protokoll (
  id bigint generated always as identity primary key,
  zugang_id uuid references public.portal_zugaenge (id),
  am timestamptz not null default now(),
  -- von = 'kunde' | 'halora' | 'system'
  von text not null default 'system',
  person_id uuid references public.personen (id),
  was text not null,
  details jsonb not null default '{}'
);
create index portal_protokoll_zugang on intern.portal_protokoll (zugang_id, am desc);


-- Die neuen Tabellen mit eigenen Datensätzen gehören zu den Mandatstabellen (Entscheid 0068).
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
    'marketing_plaene', 'marketing_plan_aufgaben', 'marketing_plan_kosten', 'website_zahlen',
    'portal_zugaenge', 'portal_rollen', 'dokument_fassungen', 'portal_ereignisse'
  ]::text[]
$$;

-- ---------- Hilfen ----------

/** Protokollzeile zum Portal. Eigene Funktion, weil die Tabelle in `intern` liegt. */
create or replace function intern.portal_vermerk(p_zugang uuid, p_von text, p_was text, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into intern.portal_protokoll (zugang_id, von, person_id, was, details)
  values (p_zugang, p_von, case when p_von = 'halora' then intern.meine_person_id() end, p_was, coalesce(p_details, '{}'))
$$;

/** Prüfsumme eines Codes oder Sitzungswerts. Der Zugang geht mit hinein, damit gleiche Codes verschieden aussehen. */
create or replace function intern.portal_hash(p_zugang uuid, p_wert text) returns bytea
language sql immutable set search_path = '' as $$
  select extensions.digest(coalesce(p_zugang::text, '') || ':' || p_wert, 'sha256')
$$;

/** Ist das Portal für dieses Mandat eingeschaltet? */
create or replace function intern.portal_an(p_mandant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((wert ->> 'aktiv')::boolean, false) and wert -> 'mandate' ? p_mandant
    from public.einstellungen where schluessel = 'portal'
$$;

/** Ein Ereignis für «Das haben wir bereits für Sie erledigt». Nur bekannte Arten, jede Folge nur einmal. */
create or replace function intern.portal_ereignis(p_art text, p_kontakt uuid, p_schluessel text, p_objekt uuid default null,
  p_verkaufschance uuid default null, p_projekt uuid default null, p_gewerk text default null, p_am timestamptz default now())
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.einstellungen where schluessel = 'portal' and wert -> 'ereignisse' ? p_art) then
    raise exception using errcode = 'P0001', message = 'portal.ereignis_unbekannt';
  end if;
  insert into public.portal_ereignisse (art, kontakt_id, objekt_id, verkaufschance_id, projekt_id, gewerk, am, schluessel)
  values (p_art, p_kontakt, p_objekt, p_verkaufschance, p_projekt, p_gewerk, coalesce(p_am, now()), p_schluessel)
  on conflict (schluessel) do nothing;
end
$$;

-- ---------- Aus Halora Work: einladen, sperren, ansehen ----------

/**
 * Lädt eine Kundin oder einen Kunden ins Portal ein. Legt den Zugang an (oder nimmt den bestehenden), gibt die Rolle
 * am Gebäude und legt die Einladung in den Ausgangskorb. Sie geht erst nach der Freigabe hinaus (Regel 6).
 * Ohne Gebäude gilt die Rolle für alle Gebäude der Person.
 */
create or replace function public.portal_einladen(p_kontakt uuid, p_objekt uuid default null, p_rolle text default 'eigentuemer')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  k public.kontakte;
  z public.portal_zugaenge;
  ich public.personen;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  sprache text;
  absender text;
  link text;
  text_ text;
  aus uuid;
  o uuid;
begin
  select * into k from public.kontakte where id = p_kontakt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.kontakt_unbekannt'; end if;
  if not intern.portal_an(k.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  if nullif(trim(k.email), '') is null then raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt'; end if;
  if not exists (select 1 from public.auswahlwerte where liste = 'portal_rolle' and schluessel = p_rolle and aktiv and geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'portal.rolle_unbekannt';
  end if;
  if p_objekt is not null and not exists (select 1 from public.objekte where id = p_objekt and geloescht_am is null) then
    raise exception using errcode = 'P0002', message = 'portal.objekt_unbekannt';
  end if;
  sprache := case when k.sprache = 'fr' then 'fr' else 'de' end;

  select * into z from public.portal_zugaenge where kontakt_id = k.id and geloescht_am is null order by erstellt_am limit 1;
  if found and z.status = 'gesperrt' then raise exception using errcode = 'P0001', message = 'portal.gesperrt'; end if;
  if not found then
    if exists (select 1 from public.portal_zugaenge where lower(email) = lower(trim(k.email)) and geloescht_am is null) then
      raise exception using errcode = 'P0001', message = 'portal.mail_vergeben';
    end if;
    insert into public.portal_zugaenge (kontakt_id, email, telefon, sprache)
    values (k.id, lower(trim(k.email)), nullif(trim(k.telefon), ''), sprache)
    returning * into z;
  end if;

  for o in select ob.id from public.objekte ob
            where ob.geloescht_am is null and (ob.id = p_objekt or (p_objekt is null and ob.kontakt_id = k.id))
  loop
    insert into public.portal_rollen (zugang_id, objekt_id, rolle) values (z.id, o, p_rolle)
    on conflict (zugang_id, objekt_id) where geloescht_am is null and objekt_id is not null
    do update set rolle = excluded.rolle, gueltig_bis = null;
  end loop;

  select * into ich from public.personen where id = intern.meine_person_id();
  absender := coalesce(cfg -> 'absender' ->> k.mandant, 'Halora Energie');
  link := coalesce(cfg -> 'url' ->> k.mandant, '');
  if link = '' then raise exception using errcode = 'P0001', message = 'portal.url_fehlt'; end if;
  text_ := replace(replace(replace(replace(cfg -> 'einladung' -> sprache ->> 'text',
    '{name}', intern.kontaktname(k)), '{link}', link), '{person}', coalesce(ich.name, absender)), '{absender}', absender);
  aus := public.ausgang_anlegen(jsonb_build_object('kanal', 'mail', 'art', 'portal_einladung', 'an', z.email,
    'betreff', replace(cfg -> 'einladung' -> sprache ->> 'betreff', '{absender}', absender),
    'text', text_, 'sprache', sprache, 'kontakt_id', k.id,
    'bezug_tabelle', 'portal_zugaenge', 'bezug_id', z.id,
    'schluessel', 'portal_einladung:' || z.id || ':' || current_date));
  update public.portal_zugaenge
     set eingeladen_am = now(), eingeladen_von = ich.id, einladung_ausgang_id = aus
   where id = z.id;
  perform intern.portal_vermerk(z.id, 'halora', 'eingeladen', jsonb_build_object('rolle', p_rolle, 'objekt_id', p_objekt));
  perform intern.vermerke(k.id, null, null, 'Einladung ins Kundenportal vorbereitet (wartet auf Freigabe)',
    jsonb_build_object('portal', true));
  return jsonb_build_object('zugang_id', z.id, 'ausgang_id', aus);
end
$$;
revoke execute on function public.portal_einladen(uuid, uuid, text) from public, anon;
grant execute on function public.portal_einladen(uuid, uuid, text) to authenticated;

/**
 * Stand des Portals für eine Kundin oder einen Kunden, für die Kundenakte: ist das Portal im Mandat eingeschaltet,
 * gibt es einen Zugang, und wartet die Einladung noch im Ausgangskorb?
 */
create or replace function public.portal_stand(p_kontakt uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'an', intern.portal_an(k.mandant),
    'zugang', (
      select jsonb_build_object('id', z.id, 'status', z.status, 'email', z.email, 'eingeladen_am', z.eingeladen_am,
               'erste_anmeldung_am', z.erste_anmeldung_am, 'letzte_anmeldung_am', z.letzte_anmeldung_am,
               'gesperrt_am', z.gesperrt_am, 'gesperrt_grund', z.gesperrt_grund,
               'einladung', (select a.status from public.ausgangskorb a where a.id = z.einladung_ausgang_id))
        from public.portal_zugaenge z
       where z.kontakt_id = k.id and z.geloescht_am is null
       order by z.erstellt_am limit 1))
    from public.kontakte k where k.id = p_kontakt and k.geloescht_am is null
$$;
revoke execute on function public.portal_stand(uuid) from public, anon;
grant execute on function public.portal_stand(uuid) to authenticated;

/** Sperrt einen Zugang sofort (Widerruf): alle Sitzungen und offenen Codes enden. Grund ist Pflicht. */
create or replace function public.portal_sperren(p_zugang uuid, p_grund text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if nullif(trim(p_grund), '') is null then raise exception using errcode = 'P0001', message = 'portal.grund_fehlt'; end if;
  update public.portal_zugaenge
     set status = 'gesperrt', gesperrt_am = now(), gesperrt_von = intern.meine_person_id(), gesperrt_grund = trim(p_grund)
   where id = p_zugang and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt'; end if;
  update intern.portal_sitzungen set beendet_am = now() where zugang_id = p_zugang and beendet_am is null;
  update intern.portal_codes set verbraucht_am = now() where zugang_id = p_zugang and verbraucht_am is null;
  perform intern.portal_vermerk(p_zugang, 'halora', 'gesperrt', jsonb_build_object('grund', trim(p_grund)));
end
$$;
revoke execute on function public.portal_sperren(uuid, text) from public, anon;
grant execute on function public.portal_sperren(uuid, text) to authenticated;

/** Hebt die Sperre auf. Die Person meldet sich danach neu mit einem Code an. */
create or replace function public.portal_entsperren(p_zugang uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  update public.portal_zugaenge
     set status = case when erste_anmeldung_am is null then 'eingeladen' else 'aktiv' end,
         gesperrt_am = null, gesperrt_von = null, gesperrt_grund = null
   where id = p_zugang and status = 'gesperrt' and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt'; end if;
  perform intern.portal_vermerk(p_zugang, 'halora', 'entsperrt');
end
$$;
revoke execute on function public.portal_entsperren(uuid) from public, anon;
grant execute on function public.portal_entsperren(uuid) to authenticated;

/** Protokoll eines Zugangs für die Kundenakte. */
create or replace function public.portal_protokoll(p_zugang uuid)
returns table (am timestamptz, von text, person text, was text, details jsonb)
language sql stable security definer set search_path = '' as $$
  select p.am, p.von, pe.name, p.was, p.details
    from intern.portal_protokoll p
    left join public.personen pe on pe.id = p.person_id
   where p.zugang_id = p_zugang and intern.hat_recht('basis')
     and exists (select 1 from public.portal_zugaenge z where z.id = p_zugang)
   order by p.am desc, p.id desc
$$;
revoke execute on function public.portal_protokoll(uuid) from public, anon;
grant execute on function public.portal_protokoll(uuid) to authenticated;

/**
 * Was eine Kundin oder ein Kunde im Portal sieht. Eine einzige Stelle rechnet es, für das Portal selbst und für die
 * Vorschau «So sieht es der Kunde» in Halora Work. Nie Marge, Einkauf oder interne Notizen.
 */
create or replace function intern.portal_sicht_fuer(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  z public.portal_zugaenge;
  k public.kontakte;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  betreuer jsonb;
begin
  select * into z from public.portal_zugaenge where id = p_zugang and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt'; end if;
  select * into k from public.kontakte where id = z.kontakt_id;
  select jsonb_build_object('name', p.name, 'email', p.email) into betreuer
    from public.personen p where p.id = k.betreuer_id and p.aktiv and p.geloescht_am is null;
  return jsonb_build_object(
    'person', jsonb_build_object('anrede', k.anrede, 'vorname', k.vorname, 'nachname', k.nachname, 'firma', k.firma,
                                 'sprache', z.sprache),
    'mandant', z.mandant,
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'ansprechperson', betreuer,
    'gebaeude', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'strasse', o.strasse, 'plz', o.plz, 'ort', o.ort, 'rolle', r.rolle,
               'unterschreiben', coalesce((a.eigenschaften ->> 'unterschreiben')::boolean, false),
               'preise', coalesce((a.eigenschaften ->> 'preise')::boolean, false)) order by o.erstellt_am)
        from public.portal_rollen r
        join public.objekte o on o.id = r.objekt_id and o.geloescht_am is null
        left join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
       where r.zugang_id = z.id and r.geloescht_am is null and (r.gueltig_bis is null or r.gueltig_bis >= current_date)), '[]'),
    'erledigt', coalesce((
      select jsonb_agg(jsonb_build_object('art', e.art, 'am', e.am, 'objekt_id', e.objekt_id, 'gewerk', e.gewerk,
               'text', coalesce(cfg -> 'ereignisse' -> e.art ->> z.sprache, cfg -> 'ereignisse' -> e.art ->> 'de')) order by e.am desc)
        from (select * from public.portal_ereignisse e
               where e.kontakt_id = k.id and e.geloescht_am is null
                 and (e.objekt_id is null or e.objekt_id in (
                       select r.objekt_id from public.portal_rollen r
                        where r.zugang_id = z.id and r.geloescht_am is null and (r.gueltig_bis is null or r.gueltig_bis >= current_date)))
               order by e.am desc limit 30) e), '[]')
  );
end
$$;

/** Vorschau «So sieht es der Kunde» für Halora Work. */
create or replace function public.portal_vorschau(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  return intern.portal_sicht_fuer(p_zugang);
end
$$;
revoke execute on function public.portal_vorschau(uuid) from public, anon;
grant execute on function public.portal_vorschau(uuid) to authenticated;

-- ---------- Für die Edge Function `portal` (nur service_role) ----------

/**
 * Anmeldecode anfordern. Antwortet für unbekannte und gesperrte Adressen gleich wie für bekannte (`senden: false`),
 * die Edge Function sagt dem Aufrufer in jedem Fall dasselbe. Der Code steht nur in der Antwort an den Server,
 * gespeichert wird die Prüfsumme.
 */
create or replace function public.portal_code_anfordern(p_mandant text, p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  z public.portal_zugaenge;
  k public.kontakte;
  code text;
begin
  if not intern.portal_an(p_mandant) then return jsonb_build_object('senden', false); end if;
  perform set_config('app.mandant', p_mandant, true);
  select * into z from public.portal_zugaenge
   where mandant = p_mandant and lower(email) = lower(trim(p_email)) and geloescht_am is null and status <> 'gesperrt';
  if not found then return jsonb_build_object('senden', false); end if;
  if (select count(*) from intern.portal_codes c where c.zugang_id = z.id and c.erstellt_am > now() - interval '1 hour')
     >= coalesce((cfg ->> 'codes_pro_stunde')::int, 5) then
    perform intern.portal_vermerk(z.id, 'system', 'code_gebremst');
    return jsonb_build_object('senden', false);
  end if;
  -- Sechs Ziffern aus sicheren Zufallsbytes.
  code := lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
  update intern.portal_codes set verbraucht_am = now()
   where zugang_id = z.id and zweck = 'anmeldung' and verbraucht_am is null;
  insert into intern.portal_codes (zugang_id, zweck, kanal, code_hash, gueltig_bis)
  values (z.id, 'anmeldung', 'mail', intern.portal_hash(z.id, code),
          now() + make_interval(mins => coalesce((cfg ->> 'code_gueltig_min')::int, 10)));
  select * into k from public.kontakte where id = z.kontakt_id;
  perform intern.portal_vermerk(z.id, 'kunde', 'code_angefordert', jsonb_build_object('kanal', 'mail'));
  return jsonb_build_object('senden', true, 'an', z.email, 'code', code, 'sprache', z.sprache,
    'name', intern.kontaktname(k), 'absender', coalesce(cfg -> 'absender' ->> p_mandant, ''),
    'gueltig_min', coalesce((cfg ->> 'code_gueltig_min')::int, 10));
end
$$;
revoke execute on function public.portal_code_anfordern(text, text) from public, anon, authenticated;
grant execute on function public.portal_code_anfordern(text, text) to service_role;

/** Code prüfen und Sitzung eröffnen. Falscher Code zählt als Versuch; nach zu vielen ist der Code verbraucht. */
create or replace function public.portal_anmelden(p_mandant text, p_email text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  z public.portal_zugaenge;
  c intern.portal_codes;
  token text;
  bis timestamptz;
begin
  if not intern.portal_an(p_mandant) then return jsonb_build_object('ok', false); end if;
  perform set_config('app.mandant', p_mandant, true);
  select * into z from public.portal_zugaenge
   where mandant = p_mandant and lower(email) = lower(trim(p_email)) and geloescht_am is null and status <> 'gesperrt';
  if not found then return jsonb_build_object('ok', false); end if;
  select * into c from intern.portal_codes
   where zugang_id = z.id and zweck = 'anmeldung' and verbraucht_am is null and gueltig_bis > now()
   order by erstellt_am desc limit 1 for update;
  if not found then return jsonb_build_object('ok', false); end if;
  if c.code_hash is distinct from intern.portal_hash(z.id, regexp_replace(coalesce(p_code, ''), '\D', '', 'g')) then
    update intern.portal_codes
       set versuche = versuche + 1,
           verbraucht_am = case when versuche + 1 >= coalesce((cfg ->> 'code_versuche')::int, 5) then now() end
     where id = c.id;
    perform intern.portal_vermerk(z.id, 'kunde', 'code_falsch');
    return jsonb_build_object('ok', false);
  end if;
  update intern.portal_codes set verbraucht_am = now() where id = c.id;
  token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');
  bis := now() + make_interval(days => coalesce((cfg ->> 'sitzung_tage')::int, 30));
  insert into intern.portal_sitzungen (zugang_id, token_hash, gueltig_bis) values (z.id, intern.portal_hash(null, token), bis);
  update public.portal_zugaenge
     set status = 'aktiv', erste_anmeldung_am = coalesce(erste_anmeldung_am, now()), letzte_anmeldung_am = now()
   where id = z.id;
  perform intern.portal_vermerk(z.id, 'kunde', 'angemeldet');
  return jsonb_build_object('ok', true, 'token', token, 'gueltig_bis', bis);
end
$$;
revoke execute on function public.portal_anmelden(text, text, text) from public, anon, authenticated;
grant execute on function public.portal_anmelden(text, text, text) to service_role;

/** Sitzung prüfen: gibt den Zugang zurück und stellt das Mandat für den Rest der Abfrage ein. */
create or replace function intern.portal_sitzung(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  s intern.portal_sitzungen;
  m text;
begin
  select * into s from intern.portal_sitzungen
   where token_hash = intern.portal_hash(null, coalesce(p_token, '')) and beendet_am is null and gueltig_bis > now();
  if not found then raise exception using errcode = '28000', message = 'portal.sitzung'; end if;
  select mandant into m from public.portal_zugaenge where id = s.zugang_id and geloescht_am is null and status = 'aktiv';
  if not found or not intern.portal_an(m) then raise exception using errcode = '28000', message = 'portal.sitzung'; end if;
  perform set_config('app.mandant', m, true);
  update intern.portal_sitzungen set zuletzt_am = now() where id = s.id and zuletzt_am < now() - interval '5 minutes';
  return s.zugang_id;
end
$$;

/** Die Sicht der angemeldeten Person. */
create or replace function public.portal_sicht(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return intern.portal_sicht_fuer(intern.portal_sitzung(p_token));
end
$$;
revoke execute on function public.portal_sicht(text) from public, anon, authenticated;
grant execute on function public.portal_sicht(text) to service_role;

/** Abmelden beendet die Sitzung. Ein unbekannter Wert ist kein Fehler. */
create or replace function public.portal_abmelden(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  z uuid;
begin
  update intern.portal_sitzungen set beendet_am = now()
   where token_hash = intern.portal_hash(null, coalesce(p_token, '')) and beendet_am is null
  returning zugang_id into z;
  if z is not null then perform intern.portal_vermerk(z, 'kunde', 'abgemeldet'); end if;
end
$$;
revoke execute on function public.portal_abmelden(text) from public, anon, authenticated;
grant execute on function public.portal_abmelden(text) to service_role;

select intern.mandatslogik_einrichten();
