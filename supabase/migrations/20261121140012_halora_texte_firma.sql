-- Halora-Texte mit der Firma (Aufräumen 01.01.2027, Chris: im Mandat Halora lautet alles auf Halora Energie AG).
--  1. Vorlagen (Automationen, SMS «nicht erreicht») nennen im Mandat Halora den Firmennamen aus `firmen`
--     («Halora Energie AG»), nicht den kurzen Namen des Mandats («Halora Energie», bleibt im Umschalter).
--  2. Termin-Link: SMS/Mail nennt die Firma des Mandats. Der Link zeigt auf eine Seite der Website; gibt es für das
--     Mandat keine eigene (`einstellungen.verkauf.termin_link.url_mandate.<m>`), bricht das Senden mit Hinweis ab,
--     statt Halora-Kunden auf die Website von Dimension Solaire zu schicken. Dimension bleibt unverändert.

/** Tauscht in einer Vorlage Name, Mail und Website von Dimension Solaire gegen jene des Mandats. */
create or replace function intern.marke_im_text(p_text text, p_mandant text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  d public.mandanten;
  m public.mandanten;
  t text := p_text;
  host_d text;
  host_m text;
  firma text;
begin
  if p_text is null or p_mandant is null or p_mandant = 'dimension' then return p_text; end if;
  select * into d from public.mandanten where schluessel = 'dimension';
  select * into m from public.mandanten where schluessel = p_mandant;
  if d.schluessel is null or m.schluessel is null then return p_text; end if;
  -- Voller Firmenname (Rechnung, Vertrag) vor dem kurzen Namen des Mandats.
  select f.name into firma from public.firmen f
   where f.mandant = p_mandant and f.geloescht_am is null order by f.name limit 1;
  t := replace(t, d.name, coalesce(nullif(firma, ''), m.name));
  if nullif(d.email, '') is not null and nullif(m.email, '') is not null then t := replace(t, d.email, m.email); end if;
  host_d := regexp_replace(coalesce(d.website, ''), '^https?://', '');
  host_m := regexp_replace(coalesce(m.website, ''), '^https?://', '');
  if host_d <> '' and host_m <> '' then
    -- Nur die blosse Adresse: Unterseiten (…/de/termin/) gibt es auf der anderen Website nicht.
    t := regexp_replace(t, regexp_replace(host_d, '([.\-])', '\\\1', 'g') || '(?!/[[:alnum:]])', host_m, 'g');
  end if;
  return t;
end
$function$;

create or replace function public.termin_link_senden(p_verkaufschance uuid, p_kanal text default 'sms') returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v public.verkaufschancen;
  k public.kontakte;
  ich public.personen;
  cfg jsonb := (select wert -> 'termin_link' from public.einstellungen where schluessel = 'verkauf');
  sprache text;
  seite text;
  link text;
  text_ text;
  an text;
  aus uuid;
begin
  select * into v from public.verkaufschancen where id = p_verkaufschance and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if v.stufe not in ('neu', 'offen', 'warten') then raise exception using errcode = 'P0001', message = 'termin_link.stand'; end if;
  if v.tour_person_id is null then raise exception using errcode = 'P0001', message = 'stand.person_fehlt'; end if;
  if p_kanal not in ('sms', 'mail') then raise exception using errcode = 'P0001', message = 'ausgang.kanal'; end if;
  select * into k from public.kontakte where id = v.kontakt_id;
  an := case when p_kanal = 'sms' then nullif(k.telefon, '') else nullif(k.email, '') end;
  if an is null then raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  sprache := case when k.sprache = 'fr' then 'fr' else 'de' end;
  -- Seite je Mandat: Dimension wie bisher `url`, andere Mandate nur mit eigener Seite.
  seite := case when coalesce(v.mandant, 'dimension') = 'dimension' then cfg -> 'url' ->> sprache
                else cfg -> 'url_mandate' -> v.mandant ->> sprache end;
  if nullif(seite, '') is null then raise exception using errcode = 'P0001', message = 'termin_link.keine_seite'; end if;

  if v.termin_link is null or coalesce(v.termin_link_bis, 'infinity') <= now() then
    v.termin_link := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_');
  end if;
  update public.verkaufschancen
     set termin_link = v.termin_link,
         termin_link_bis = now() + make_interval(days => coalesce((cfg ->> 'gueltig_tage')::int, 21))
   where id = v.id;

  link := seite || '?t=' || v.termin_link;
  -- Vorlage nennt Dimension Solaire: im anderen Mandat dessen Firma (vor dem Einsetzen, Eingesetztes bleibt).
  text_ := replace(replace(replace(intern.marke_im_text(cfg -> 'sms' ->> sprache, v.mandant),
    '{name}', intern.kontaktname(k)), '{link}', link),
    '{verkaeufer}', coalesce(ich.name, intern.marke_im_text('Dimension Solaire', v.mandant)));
  aus := public.ausgang_anlegen(jsonb_build_object('kanal', p_kanal, 'art', 'termin_link', 'an', an,
    'betreff', case when sprache = 'fr' then 'Votre rendez-vous de visite' else 'Ihr Termin für die Besichtigung' end,
    'text', text_, 'sprache', sprache, 'kontakt_id', k.id, 'verkaufschance_id', v.id,
    'schluessel', 'termin_link:' || v.id || ':' || current_date || ':' || p_kanal));
  perform intern.vermerke(k.id, v.id, null, 'Termin-Link vorbereitet (' || p_kanal || ', wartet auf Freigabe)',
    jsonb_build_object('termin_link', true));
  return jsonb_build_object('link', link, 'ausgang_id', aus);
end
$$;
revoke execute on function public.termin_link_senden(uuid, text) from public, anon;
grant execute on function public.termin_link_senden(uuid, text) to authenticated;


-- 3. Ein Lead = eine Person, und sie merkt es (Prüfung 01.01.2027, Chris 01.01.: «ein lead kann nicht bei mehreren
--    leuten sein»). Übergabe: offene Aufgaben des Leads wandern zur neuen Person, sie bekommt eine Glocke, der
--    Verlauf nennt beide Namen. Erneute Anfrage eines bekannten Kunden: Glocke und Aufgabe an die Person des Leads.

/** Nach dem Wechsel von «Termin bei» (Person des Leads): Aufgaben mitgeben, Glocke, Verlauf. */
create or replace function intern.lead_uebergeben() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  alt text := (select name from public.personen where id = old.tour_person_id);
  neu_ text := (select name from public.personen where id = new.tour_person_id);
  kunde text := (select intern.kontaktname(k) from public.kontakte k where k.id = new.kontakt_id);
  mit int;
begin
  update public.aufgaben set person_id = new.tour_person_id
   where bezug_tabelle = 'verkaufschancen' and bezug_id = new.id and person_id = old.tour_person_id
     and erledigt_am is null and geloescht_am is null;
  get diagnostics mit = row_count;
  -- Wandern Aufgaben mit, meldet schon deren Glocke «Neue Aufgabe»; sonst eine eigene, damit es nie zwei sind.
  if mit = 0 and new.tour_person_id is distinct from intern.meine_person_id() then
    perform intern.glocke(array[new.tour_person_id], 'info',
      'Lead übergeben: ' || coalesce(kunde, new.nummer), 'Lead transmis : ' || coalesce(kunde, new.nummer),
      'Von ' || coalesce(alt, '?') || ' an dich.', 'De ' || coalesce(alt, '?') || ' à toi.', '/sales?lead=' || new.id);
  end if;
  perform intern.vermerke(new.kontakt_id, new.id, null,
    'Lead übergeben von ' || coalesce(alt, '?') || ' an ' || coalesce(neu_, '?'), jsonb_build_object('uebergabe', true));
  return null;
end
$$;
drop trigger if exists zz_uebergabe on public.verkaufschancen;
create trigger zz_uebergabe after update of tour_person_id on public.verkaufschancen
  for each row when (old.tour_person_id is not null and new.tour_person_id is not null
                     and old.tour_person_id is distinct from new.tour_person_id and new.geloescht_am is null)
  execute function intern.lead_uebergeben();

/** Erneute Anfrage (Website oder Postfach) zu einem bestehenden Lead: nicht nur eine Verlaufszeile. */
create or replace function intern.anfrage_erneut_melden() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v public.verkaufschancen;
  kunde text;
begin
  select * into v from public.verkaufschancen where id = new.verkaufschance_id and geloescht_am is null;
  if v.id is null then return null; end if;
  -- Nur eine echte zweite Anfrage: «Ergänzung» (folgt oft Minuten nach dem Lead), Messe und Grossprojekt nicht.
  if not exists (select 1 from public.aktivitaeten a where a.mail_kennung = new.kennung and a.verkaufschance_id = v.id
                  and a.text like 'Erneute Anfrage über %') then
    return null;
  end if;
  -- Ohne Person (alter Lead): an wen die Regeln neue Leads geben, damit die Anfrage nicht untergeht.
  if v.tour_person_id is null then
    update public.verkaufschancen x
       set tour_person_id = intern.verkauf_zustaendig(k.sprache, x.standort_id, x.region_id, x.interesse)
      from public.kontakte k where x.id = v.id and k.id = x.kontakt_id
    returning x.* into v;
    if v.tour_person_id is null then return null; end if;
  end if;
  -- «Kein Interesse» und der Kunde fragt wieder an: der Lead ist wieder offen (Prüfung 01.01.2027, B3).
  if v.stufe = 'kein_interesse' then
    update public.verkaufschancen set stufe = 'neu', wiedervorlage_am = null, wiedervorlage_grund = null
     where id = v.id;
    perform intern.vermerke(v.kontakt_id, v.id, null, 'Wieder offen: Kunde hat nach «Kein Interesse» erneut angefragt',
                            jsonb_build_object('automatisch', true));
  end if;
  -- Schon eine offene Aufgabe dazu: nicht noch eine.
  if exists (select 1 from public.aufgaben a where a.bezug_tabelle = 'verkaufschancen' and a.bezug_id = v.id
              and a.titel like 'Erneute Anfrage:%' and a.erledigt_am is null and a.geloescht_am is null) then
    return null;
  end if;
  select intern.kontaktname(k) into kunde from public.kontakte k where k.id = v.kontakt_id;
  insert into public.aufgaben (titel, faellig_am, person_id, bezug_tabelle, bezug_id, text)
  values ('Erneute Anfrage: ' || coalesce(kunde, v.nummer), current_date, v.tour_person_id, 'verkaufschancen', v.id,
          'Der Kunde hat nochmals angefragt. Wunsch und Nachricht stehen im Verlauf des Leads.');
  perform intern.glocke(array[v.tour_person_id], 'warnung',
    'Erneute Anfrage: ' || coalesce(kunde, v.nummer), 'Nouvelle demande : ' || coalesce(kunde, v.nummer),
    'Der Kunde hat nochmals angefragt.', 'Le client a fait une nouvelle demande.', '/sales?lead=' || v.id);
  return null;
end
$$;
drop trigger if exists erneut_melden on intern.mail_eingang;
create trigger erneut_melden after insert on intern.mail_eingang
  for each row when (new.ergebnis = 'ergaenzt' and new.verkaufschance_id is not null)
  execute function intern.anfrage_erneut_melden();
revoke execute on function intern.lead_uebergeben(), intern.anfrage_erneut_melden() from public, anon, authenticated;


-- 4. Telefon der Firma in Kunden-Nachrichten (Prüfung 01.01.2027): Vorlagen setzen als Rückfall die Nummer von
--    Dimension Solaire ein (einstellungen.verkauf.telefon_de/_fr, werkvertrag.telefon_*). Im anderen Mandat steht
--    dort die Nummer seiner Firma (firmen.telefon). Dimension bleibt unverändert.
/** Tauscht in Text und Betreff eines Ausgangs-Eintrags die Firmennummern von Dimension gegen die des Mandats. */
create or replace function intern.ausgang_telefon_im_mandat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  eigene text;
  fremd text;
begin
  if coalesce(new.mandant, 'dimension') = 'dimension' then return new; end if;
  select nullif(f.telefon, '') into eigene from public.firmen f
   where f.mandant = new.mandant and f.geloescht_am is null order by f.name limit 1;
  if eigene is null then return new; end if;
  for fremd in
    select distinct x from (
      select e.wert ->> k as x from public.einstellungen e, unnest(array['telefon_de', 'telefon_fr']) k
       where e.schluessel in ('verkauf', 'werkvertrag')
      union all
      select f.telefon from public.firmen f where f.mandant = 'dimension' and f.geloescht_am is null) t
     where nullif(x, '') is not null and x <> eigene
  loop
    new.text := replace(new.text, fremd, eigene);
    new.html := replace(new.html, fremd, eigene);
  end loop;
  return new;
end
$$;
drop trigger if exists telefon_im_mandat on public.ausgangskorb;
create trigger telefon_im_mandat before insert on public.ausgangskorb
  for each row execute function intern.ausgang_telefon_im_mandat();
revoke execute on function intern.ausgang_telefon_im_mandat() from public, anon, authenticated;

-- marke_im_text liest nur Konfiguration (mandanten, firmen) und muss die Firma des Ziel-Mandats finden, auch wenn
-- die Person gerade im anderen Mandat arbeitet. Darum wie firma_fuer_beleg ohne Mandats-Filter (Ausnahme).
create or replace function intern.mandatslogik_ausnahme(p_oid oid)
returns boolean
language sql
stable
as $function$
  select p.proname in ('mandant', 'mandant_setzen', 'meine_mandate', 'mandant_wechseln', 'kunde_mandant_setzen',
                       'mandat_verschieben', 'firma_fuer_beleg', 'marke_im_text',
                       'ausgang_telefon_im_mandat')
      or pg_get_functiondef(p.oid) ~* '(vault\.|\mnet\.|\mcron\.|storage\.|auth\.users|auth\.identities|auth\.sessions|supabase_migrations|(alter|create|drop)\s+(table|policy|trigger|index|function|role))'
    from pg_proc p where p.oid = p_oid
$function$;
alter function intern.marke_im_text(text, text) owner to postgres;
alter function intern.ausgang_telefon_im_mandat() owner to postgres;

select intern.mandatslogik_einrichten();
