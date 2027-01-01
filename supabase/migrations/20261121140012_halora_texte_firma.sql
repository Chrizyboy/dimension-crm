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

-- 5. Anfragen richtig zuordnen (Prüfung 01.01.2027, Runde 4): Die Telefonnummer allein hängte eine Anfrage an eine
--    fremde Person (anderer Name, andere Mail), Name und Mail gingen verloren. Und ein Kunde mit erledigtem Auftrag,
--    der neu z. B. eine Wärmepumpe will, bekam nur einen Verlaufseintrag im gewonnenen Lead.
--    Jetzt: gleiche Person = gleiche Mail, oder gleiche Nummer ohne widersprechenden Namen/Mail, oder Name + PLZ.
--    Ergänzt wird nur ein Lead, der noch nicht gewonnen ist; sonst entsteht ein neuer Lead beim selben Kunden.
/** Passt die Person der Anfrage zum Kontakt? Nummer zählt nur, wenn Name und Mail nicht dagegen sprechen. */
create or replace function intern.anfrage_passt(k public.kontakte, p_telefon text, p_email text, p_name text)
returns boolean language sql stable set search_path = '' as $$
  select (nullif(trim(p_email), '') is not null and lower(k.email) = lower(trim(p_email)))
      or (length(intern.telefon_ziffern(p_telefon)) >= 9
          and intern.telefon_ziffern(k.telefon) = intern.telefon_ziffern(p_telefon)
          and (nullif(trim(p_name), '') is null or lower(intern.kontaktname(k)) = lower(trim(p_name)))
          and (nullif(trim(p_email), '') is null or nullif(trim(k.email), '') is null))
$$;

/** Offener (noch nicht gewonnener) Lead derselben Person, der jüngste zuerst. */
create or replace function intern.anfrage_finden(p_telefon text, p_email text, p_name text, p_plz text) returns uuid
language sql stable set search_path = '' as $$
  select v.id
    from public.verkaufschancen v
    join public.kontakte k on k.id = v.kontakt_id
    left join public.objekte o on o.id = v.objekt_id
   where v.geloescht_am is null and k.geloescht_am is null
     and not exists (select 1 from public.auswahlwerte w where w.liste = 'verkaufsstufe' and w.schluessel = v.stufe
                      and w.eigenschaften ->> 'abschluss' = 'gewonnen')
     and (intern.anfrage_passt(k, p_telefon, p_email, p_name)
       or (nullif(trim(p_name), '') is not null and lower(intern.kontaktname(k)) = lower(trim(p_name))
           and nullif(p_plz, '') is not null and o.plz = p_plz))
   order by v.eingang_am desc nulls last, v.erstellt_am desc
   limit 1
$$;

/** Bekannter Kunde für eine Anfrage ohne offenen Lead (gleiche Mail, oder Nummer ohne Widerspruch). */
create or replace function intern.anfrage_kontakt_finden(p_telefon text, p_email text, p_name text) returns uuid
language sql stable set search_path = '' as $$
  select k.id from public.kontakte k
   where k.geloescht_am is null and intern.anfrage_passt(k, p_telefon, p_email, p_name)
   order by (lower(k.email) = lower(trim(coalesce(p_email, '')))) desc, k.erstellt_am desc
   limit 1
$$;
revoke execute on function intern.anfrage_passt(public.kontakte, text, text, text),
  intern.anfrage_kontakt_finden(text, text, text) from public, anon, authenticated;

create or replace function public.anfrage_uebernehmen(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  kd jsonb := coalesce(p -> 'kontakt', '{}');
  od jsonb := coalesce(p -> 'objekt', '{}');
  ld jsonb := coalesce(p -> 'lead', '{}');
  v_kennung text := nullif(p ->> 'kennung', '');
  v_name text := nullif(trim(concat_ws(' ', kd ->> 'vorname', kd ->> 'nachname')), '');
  v_alt text := case when nullif(p ->> 'messe_sid', '') is not null then 'messe:' || (p ->> 'messe_sid') end;
  v_quelle text := coalesce(nullif(p ->> 'quelle_text', ''), p ->> 'quelle', 'Mail');
  v_lead uuid;
  v_kontakt uuid;
  v_offen text[] := '{}';
  v_feld record;
  v_wert text;
  v_schluessel text;
  v_ziel jsonb := '{}';
  v_ergebnis text;
  v_bekannt uuid;
  v_objekt uuid;
begin
  if v_kennung is null then raise exception using message = 'anfrage.kennung_fehlt'; end if;
  select m.verkaufschance_id into v_lead from intern.mail_eingang m where m.kennung = v_kennung;
  if found then return jsonb_build_object('ergebnis', 'schon', 'verkaufschance_id', v_lead); end if;

  if v_alt is not null then
    select v.id into v_lead from public.verkaufschancen v where v.alt_id = v_alt;
  end if;
  if v_lead is null then
    v_lead := intern.anfrage_finden(kd ->> 'telefon', kd ->> 'email', v_name, od ->> 'plz');
  end if;

  if v_lead is not null then
    -- Bekannt: fehlende Mail/Telefon ergänzen, Angaben als Vermerk (V233 «Ergänzung …»).
    select v.kontakt_id into v_kontakt from public.verkaufschancen v where v.id = v_lead;
    update public.kontakte k
       set email = coalesce(k.email, nullif(trim(kd ->> 'email'), '')),
           telefon = coalesce(k.telefon, nullif(trim(kd ->> 'telefon'), ''))
     where k.id = v_kontakt and (k.email is null or k.telefon is null);
    insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung, details)
    values ('aenderung',
            concat_ws(E'\n',
              case when p ->> 'art' = 'ergaenzung' then 'Ergänzung über ' || v_quelle else 'Erneute Anfrage über ' || v_quelle end
                || ' (' || to_char(coalesce(nullif(p ->> 'eingang_am', '')::date, current_date), 'DD.MM.YYYY') || ')',
              nullif(trim(ld ->> 'kommentar_kunde'), ''), nullif(trim(ld ->> 'notiz_intern'), '')),
            v_kontakt, v_lead, v_kennung, jsonb_build_object('quelle', p ->> 'quelle', 'automatisch', true));
    v_ergebnis := 'ergaenzt';
  else
    -- Neu: Auswahltexte zuordnen, Unbekanntes in die interne Notiz (V233 «Nicht automatisch zugeordnet»).
    for v_feld in select * from (values
        ('objekt', 'gebaeudeart', 'Gebäude'), ('objekt', 'dachform', 'Dachform'), ('objekt', 'eigentum', 'Eigentum'),
        ('lead', 'finanzierung', 'Finanzierung'), ('lead', 'foerderung', 'Förderung'),
        ('lead', 'zeithorizont', 'Zeithorizont'), ('lead', 'erreichbarkeit', 'Erreichbarkeit')) f(teil, feld, titel)
    loop
      v_wert := nullif(trim(case when v_feld.teil = 'objekt' then od else ld end ->> v_feld.feld), '');
      continue when v_wert is null;
      v_schluessel := intern.auswahl_finden(v_feld.feld, v_wert);
      if v_schluessel is null then
        v_offen := v_offen || (v_feld.titel || ': ' || v_wert);
      else
        v_ziel := v_ziel || jsonb_build_object(v_feld.teil || '.' || v_feld.feld, v_schluessel);
      end if;
    end loop;

    -- Bekannter Kunde ohne offenen Lead (z. B. Auftrag erledigt, jetzt Wärmepumpe): neuer Lead beim selben Kunden,
    -- am selben Gebäude, wenn die PLZ passt (Prüfung 01.01.2027). Sonst neuer Kunde.
    v_bekannt := intern.anfrage_kontakt_finden(kd ->> 'telefon', kd ->> 'email', v_name);
    if v_bekannt is not null then
      select o.id into v_objekt from public.objekte o
       where o.kontakt_id = v_bekannt and o.geloescht_am is null
         and (nullif(od ->> 'plz', '') is null or o.plz = od ->> 'plz')
         and (nullif(trim(od ->> 'strasse'), '') is null or o.strasse is null
              or lower(replace(o.strasse, ' ', '')) = lower(replace(od ->> 'strasse', ' ', '')))
       order by o.erstellt_am limit 1;
    end if;
    v_lead := public.lead_anlegen(jsonb_build_object(
      'kontakt_id', v_bekannt, 'objekt_id', v_objekt,
      -- ohne Namen (z. B. nur Telefon von der Landingpage): Mail oder Nummer als Name, damit der Lead entsteht
      'kontakt', jsonb_build_object('vorname', kd ->> 'vorname',
                   'nachname', coalesce(nullif(trim(kd ->> 'nachname'), ''),
                                        case when nullif(trim(kd ->> 'vorname'), '') is null
                                             then coalesce(nullif(trim(kd ->> 'email'), ''), nullif(trim(kd ->> 'telefon'), ''), 'Unbekannt') end),
                   'email', kd ->> 'email', 'telefon', kd ->> 'telefon', 'sprache', nullif(p ->> 'sprache', '')),
      'objekt', jsonb_build_object('strasse', od ->> 'strasse', 'plz', od ->> 'plz', 'ort', od ->> 'ort',
                   'gebaeudeart', v_ziel ->> 'objekt.gebaeudeart', 'dachform', v_ziel ->> 'objekt.dachform',
                   'eigentum', v_ziel ->> 'objekt.eigentum'),
      'lead', jsonb_build_object('quelle', p ->> 'quelle', 'eingang_am', p ->> 'eingang_am', 'alt_id', v_alt,
                   'finanzierung', v_ziel ->> 'lead.finanzierung', 'foerderung', v_ziel ->> 'lead.foerderung',
                   'zeithorizont', v_ziel ->> 'lead.zeithorizont', 'erreichbarkeit', v_ziel ->> 'lead.erreichbarkeit',
                   'interesse', coalesce(ld -> 'interesse', '[]'),
                   'kommentar_kunde', ld ->> 'kommentar_kunde',
                   'notiz_intern', nullif(concat_ws(E'\n\n', nullif(trim(ld ->> 'notiz_intern'), ''),
                     case when cardinality(v_offen) > 0
                          then 'Nicht automatisch zugeordnet:' || E'\n' || array_to_string(v_offen, E'\n') end), ''))));
    -- Messe: Terminwunsch als Wiedervorlage (V233 mxiBody)
    update public.verkaufschancen
       set wiedervorlage_am = nullif(ld ->> 'wiedervorlage_am', '')::date,
           wiedervorlage_grund = nullif(ld ->> 'wiedervorlage_grund', '')
     where id = v_lead and nullif(ld ->> 'wiedervorlage_am', '') is not null;
    select v.kontakt_id into v_kontakt from public.verkaufschancen v where v.id = v_lead;
    insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, mail_kennung, details)
    values ('aenderung', case when v_bekannt is not null
                              then 'Neue Anfrage eines bestehenden Kunden über ' || v_quelle || ' – eigener Lead'
                              else 'Anfrage über ' || v_quelle || ' eingegangen – automatisch aus dem Postfach übernommen' end,
            v_kontakt, v_lead, v_kennung, jsonb_build_object('quelle', p ->> 'quelle', 'automatisch', true));
    v_ergebnis := 'neu';
  end if;

  insert into intern.mail_eingang (kennung, quelle, ergebnis, verkaufschance_id)
  values (v_kennung, coalesce(p ->> 'quelle', '?'), v_ergebnis, v_lead);
  return jsonb_build_object('ergebnis', v_ergebnis, 'verkaufschance_id', v_lead);
end
$$;

-- 6. Lager je Mandat (Chris 01.01.2027, Karte «Eigener Lagerort nur für Halora»): Halora hat kein Lager Bulle, nur ein
--    kleines Zwischenlager bei Sprinter Logistik in Muri. Dimension behält Lager Bulle. Bestehende Lagerorte gehören
--    Dimension; die Liste wird aus der geltenden ergänzt, damit andere Migrationen ihre Einträge behalten.
do $$
declare
  l text[] := intern.mandatstabellen();
begin
  if not 'lagerorte' = any (l) then
    execute format('create or replace function intern.mandatstabellen() returns text[] language sql immutable
                    as $f$ select %L::text[] $f$', l || 'lagerorte'::text);
  end if;
end;
$$;
select intern.richte_mandat_ein('lagerorte');
insert into public.lagerorte (standort_id, name, mandant)
select s.id, 'Zwischenlager Sprinter Logistik', 'halora' from public.standorte s
 where s.kuerzel = 'muri'
   and not exists (select 1 from public.lagerorte l where l.mandant = 'halora' and l.geloescht_am is null);

select intern.mandatslogik_einrichten();
