-- Kundenportal Stufe 1 Teil 7 (Entscheid 0074): Fragen und Meldungen aus dem Portal.
--
--   * Die Kundin schreibt im Portal eine Frage (auch zu einer Offerte oder einem Vertrag), eine Nachricht, meldet
--     eine Störung oder einen Mangel. Jede Meldung ist genau EIN Vorgang (`portal_anliegen`) mit genau EINER Folge
--     im CRM: Frage und Nachricht werden eine Aufgabe der zuständigen Person, Störung und Mangel ein Service-Fall
--     (der wie jeder Service-Fall zuerst zum Verteiler geht, Entscheid 0032).
--   * Die ID kommt vom Gerät. Dieselbe Meldung zweimal gesendet (Doppelklick, Funkloch, zweiter Versuch) bleibt
--     ein Vorgang, eine Aufgabe, ein Service-Fall.
--   * Beantwortet wird im CRM (`portal_anliegen_beantworten`). Die Antwort steht nur im Portal; die Kundin bekommt
--     eine kurze Mail ohne Inhalt, dass eine Antwort bereitliegt (Klick der Person = Freigabe).
--   * Nichts wird überschrieben: eine Meldung hat einen Text und höchstens eine Antwort. Eine Rückfrage ist eine
--     neue Meldung.
--   * Wer was darf: fragen und schreiben alle. Störung melden, wer an einem Gebäude mit Anlage oder Projekt
--     eingetragen ist. Mangel melden nur, wer auch Verträge bestätigen darf.

update public.einstellungen
   set wert = jsonb_build_object('anliegen', jsonb_build_object(
         -- Höchstens so viele Meldungen je Person und Tag.
         'pro_tag', 10,
         -- Zusage an die Kundin: Antwort innert so vielen Arbeitstagen. Die Aufgabe wird an diesem Tag fällig.
         'antwort_arbeitstage', 2,
         'antwort_mail', jsonb_build_object(
           'de', jsonb_build_object(
             'betreff', 'Ihre Antwort von {absender} liegt bereit',
             'text', E'Guten Tag {name}\n\nWir haben Ihre Nachricht beantwortet. Sie finden die Antwort in Ihrem Kundenportal:\n\n{link}\n\nFreundliche Grüsse\n{person}\n{absender}'),
           'fr', jsonb_build_object(
             'betreff', 'Votre réponse de {absender} est disponible',
             'text', E'Bonjour {name}\n\nNous avons répondu à votre message. Vous trouvez la réponse dans votre portail client :\n\n{link}\n\nMeilleures salutations\n{person}\n{absender}'))
       )) || wert
 where schluessel = 'portal';

insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge)
select 'servicequelle', 'portal', 'Kundenportal', 'Portail client', 7
 where not exists (select 1 from public.auswahlwerte where liste = 'servicequelle' and schluessel = 'portal');

create table public.portal_anliegen (
  -- Kommt vom Gerät der Kundin: dieselbe Meldung zweimal gesendet bleibt ein Vorgang.
  id uuid primary key,
  zugang_id uuid not null references public.portal_zugaenge (id),
  kontakt_id uuid not null references public.kontakte (id),
  objekt_id uuid references public.objekte (id),
  art text not null check (art in ('frage', 'nachricht', 'stoerung', 'mangel')),
  -- Frage zu einem bestimmten Dokument (Offerte, Werkvertrag).
  fassung_id uuid references public.dokument_fassungen (id),
  text text not null check (char_length(text) between 2 and 4000),
  -- Die eine Folge im CRM.
  aufgabe_id uuid references public.aufgaben (id),
  service_fall_id uuid references public.service_faelle (id),
  check (num_nonnulls(aufgabe_id, service_fall_id) <= 1),
  -- Bis wann wir uns gemeldet haben wollen. Steht so auch im Portal.
  rueckmeldung_bis date,
  antwort text check (antwort is null or char_length(antwort) between 2 and 4000),
  beantwortet_von uuid references public.personen (id),
  beantwortet_am timestamptz,
  check ((antwort is null) = (beantwortet_am is null))
);
select intern.richte_fachtabelle_ein('portal_anliegen');
select intern.richte_mandat_ein('portal_anliegen');
create index portal_anliegen_kontakt on public.portal_anliegen (kontakt_id, erstellt_am desc);
create index portal_anliegen_zugang on public.portal_anliegen (zugang_id, erstellt_am desc);
-- Schreiben nur über die Funktionen unten.
drop policy if exists anlegen on public.portal_anliegen;
drop policy if exists aendern on public.portal_anliegen;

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
    'portal_zugaenge', 'portal_rollen', 'dokument_fassungen', 'portal_ereignisse', 'portal_unterschriften',
    'portal_anliegen'
  ]::text[]
$$;


/** Wer bei uns für diese Kundin zuständig ist: Projektleitung am Gebäude, sonst Betreuerin oder Betreuer. */
create or replace function intern.portal_zustaendig(p_kontakt uuid, p_objekt uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select x.id
    from (select (select p.verantwortlich_id from public.projekte p
                   where p.kontakt_id = p_kontakt and p.geloescht_am is null and p.verantwortlich_id is not null
                   order by (p.objekt_id is not distinct from p_objekt) desc, p.erstellt_am desc limit 1) as id, 1 as rang
          union all
          select (select k.betreuer_id from public.kontakte k where k.id = p_kontakt), 2) w
    join public.personen x on x.id = w.id and x.aktiv and x.geloescht_am is null
   order by w.rang limit 1
$$;

/** Was die Person im Portal melden darf. Dieselbe Prüfung nutzt `portal_anliegen_erfassen`. */
create or replace function intern.portal_darf_melden(p_zugang uuid, p_art text, p_objekt uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when p_art in ('frage', 'nachricht') then true
    when p_objekt is null then false
    when not exists (select 1 from public.portal_rollen r
                      where r.zugang_id = p_zugang and r.objekt_id = p_objekt and r.geloescht_am is null
                        and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())) then false
    -- Störung: am Gebäude steht eine Anlage von uns oder läuft ein Projekt.
    when p_art = 'stoerung' then
      exists (select 1 from public.anlagen a where a.objekt_id = p_objekt and a.geloescht_am is null)
      or exists (select 1 from public.projekte p where p.objekt_id = p_objekt and p.geloescht_am is null)
    -- Mangel: verbindlich, darum nur wer auch Verträge bestätigen darf, und erst wenn gebaut wird oder wurde.
    when p_art = 'mangel' then
      intern.portal_darf_unterschreiben(p_zugang, p_objekt)
      and exists (select 1 from public.projekte p
                   where p.objekt_id = p_objekt and p.geloescht_am is null and p.status in ('im_bau', 'abgeschlossen'))
    else false end
$$;

/**
 * Nimmt eine Frage, Nachricht, Störung oder einen Mangel aus dem Portal entgegen. Wiederholbar: dieselbe ID gibt
 * denselben Vorgang zurück, ohne zweite Aufgabe und ohne zweiten Service-Fall.
 */
create or replace function public.portal_anliegen_erfassen(p_token text, p_id uuid, p_art text, p_text text,
  p_objekt uuid default null, p_fassung uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  k public.kontakte;
  cfg jsonb := coalesce((select wert -> 'anliegen' from public.einstellungen where schluessel = 'portal'), '{}');
  a public.portal_anliegen;
  v_text text := trim(coalesce(p_text, ''));
  v_objekt uuid := p_objekt;
  v_person uuid;
  v_aufgabe uuid;
  v_fall public.service_faelle;
  v_bis date := intern.arbeitstage_plus(intern.heute_zuerich(), coalesce((cfg ->> 'antwort_arbeitstage')::int, 2));
  v_name text;
  v_titel text;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  select * into z from public.portal_zugaenge where id = z_id;
  -- Dieselbe Meldung nochmals: nichts Neues anlegen. Zeilen sperren, damit zwei gleichzeitige Versuche einer bleiben.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 96));
  select * into a from public.portal_anliegen where id = p_id;
  if found then
    if a.zugang_id <> z_id then raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt'; end if;
    return jsonb_build_object('ok', true, 'id', a.id, 'doppelt', true, 'rueckmeldung_bis', a.rueckmeldung_bis,
      'nummer', (select f.nummer from public.service_faelle f where f.id = a.service_fall_id));
  end if;

  if p_art is null or p_art not in ('frage', 'nachricht', 'stoerung', 'mangel') then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_art';
  end if;
  if char_length(v_text) < 2 or char_length(v_text) > 4000 then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_text';
  end if;
  if (select count(*) from public.portal_anliegen x
       where x.zugang_id = z_id and x.erstellt_am > now() - interval '1 day')
     >= coalesce((cfg ->> 'pro_tag')::int, 10) then
    perform intern.portal_vermerk(z_id, 'system', 'anliegen_gebremst');
    return jsonb_build_object('ok', false, 'grund', 'gebremst');
  end if;

  -- Das Gebäude: aus dem Dokument, sonst das genannte, sonst das einzige der Person.
  if p_fassung is not null then
    select d.objekt_id into v_objekt from intern.portal_dokumente_fuer(z_id) d where d.id = p_fassung;
    if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  end if;
  if v_objekt is null then
    select min(r.objekt_id::text)::uuid into v_objekt from public.portal_rollen r
     where r.zugang_id = z_id and r.objekt_id is not null and r.geloescht_am is null
       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
    having count(*) = 1;
  elsif p_fassung is null and not exists (select 1 from public.portal_rollen r
                     where r.zugang_id = z_id and r.objekt_id = v_objekt and r.geloescht_am is null
                       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;
  if not intern.portal_darf_melden(z_id, p_art, v_objekt) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;

  select * into k from public.kontakte where id = z.kontakt_id;
  v_name := intern.kontaktname(k);

  if p_art in ('stoerung', 'mangel') then
    -- Ein Service-Fall wie jeder andere: Nummer, Projekt, Reaktionszeit und Verteiler setzen die Trigger.
    insert into public.service_faelle (nummer, titel, beschreibung, kategorie, prioritaet, status, quelle,
      kontakt_id, objekt_id, vor_ort_name, vor_ort_telefon, meldung, verlauf)
    values ('', left(case p_art when 'mangel' then 'Mangel gemeldet' else 'Störung gemeldet' end || ' · ' || v_name, 200),
      v_text, case p_art when 'mangel' then 'reklamation' else 'stoerung' end, 'normal', 'neu', 'portal',
      -- Kunde des Falls ist, wem das Gebäude gehört; wer gemeldet hat, steht als Person vor Ort.
      coalesce((select o.kontakt_id from public.objekte o where o.id = v_objekt), z.kontakt_id), v_objekt, v_name,
      nullif(trim(coalesce(z.telefon, k.telefon)), ''),
      jsonb_build_object('portal', true, 'anliegen_id', p_id, 'art', p_art, 'name', v_name, 'email', z.email,
                         'text', v_text, 'sprache', z.sprache, 'am', now()),
      jsonb_build_array(jsonb_build_object('am', now(), 'person_id', null, 'art', 'system',
        'text', case p_art when 'mangel' then 'Mangel im Kundenportal gemeldet von ' else 'Störung im Kundenportal gemeldet von ' end
                || v_name || '.')))
    returning * into v_fall;
  else
    v_person := intern.portal_zustaendig(z.kontakt_id, v_objekt);
    v_titel := left(case p_art when 'frage' then 'Frage aus dem Kundenportal: ' else 'Nachricht aus dem Kundenportal: ' end
                    || v_name, 200);
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, erstellt_von)
    values (v_titel, v_text, v_bis, v_person, 'kontakte', z.kontakt_id, 'portal', null)
    returning id into v_aufgabe;
    -- Glocke: zuständige Person, sonst alle mit Recht admin (die Aufgabe ist dann nicht zugeteilt).
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    select x.id, 'info', v_titel,
           case p_art when 'frage' then 'Question du portail client : ' else 'Message du portail client : ' end || v_name,
           left(v_text, 300), left(v_text, 300), '/tasks?aufgabe=' || v_aufgabe
      from public.personen x
      left join public.rollen ro on ro.schluessel = x.rolle
     where x.aktiv and x.geloescht_am is null
       and (x.id = v_person or (v_person is null and ('admin' = any (x.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')))));
    perform intern.vermerke(z.kontakt_id, null, null,
      case p_art when 'frage' then 'Frage aus dem Kundenportal: ' else 'Nachricht aus dem Kundenportal: ' end || left(v_text, 500),
      jsonb_build_object('portal', true, 'anliegen_id', p_id));
  end if;

  insert into public.portal_anliegen (id, zugang_id, kontakt_id, objekt_id, art, fassung_id, text, aufgabe_id,
    service_fall_id, rueckmeldung_bis)
  values (p_id, z_id, z.kontakt_id, v_objekt, p_art, p_fassung, v_text, v_aufgabe, v_fall.id, v_bis);
  perform intern.portal_vermerk(z_id, 'kunde', 'anliegen', jsonb_build_object('id', p_id, 'art', p_art));
  return jsonb_build_object('ok', true, 'id', p_id, 'doppelt', false, 'rueckmeldung_bis', v_bis, 'nummer', v_fall.nummer);
end
$$;
revoke execute on function public.portal_anliegen_erfassen(text, uuid, text, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.portal_anliegen_erfassen(text, uuid, text, text, uuid, uuid) to service_role;

/**
 * Antwort auf eine Meldung aus dem Portal. Genau eine Antwort je Meldung; sie steht danach im Portal. Die Aufgabe
 * dazu ist damit erledigt. Die Kundin bekommt eine kurze Mail ohne Inhalt (der Klick ist die Freigabe).
 */
create or replace function public.portal_anliegen_beantworten(p_id uuid, p_antwort text, p_mail boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.portal_anliegen;
  z public.portal_zugaenge;
  k public.kontakte;
  ich public.personen;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  v_text text := trim(coalesce(p_antwort, ''));
  vorlage jsonb;
  absender text;
  aus uuid;
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into a from public.portal_anliegen where id = p_id and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt'; end if;
  if a.antwort is not null then raise exception using errcode = 'P0001', message = 'portal.anliegen_beantwortet'; end if;
  if char_length(v_text) < 2 or char_length(v_text) > 4000 then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_text';
  end if;

  update public.portal_anliegen set antwort = v_text, beantwortet_von = ich.id, beantwortet_am = now() where id = p_id;
  if a.aufgabe_id is not null and exists (select 1 from public.aufgaben t
                                           where t.id = a.aufgabe_id and t.erledigt_am is null and t.geloescht_am is null) then
    perform public.aufgabe_erledigen(a.aufgabe_id, null);
  end if;
  if a.service_fall_id is not null then
    perform public.service_notiz(a.service_fall_id, 'Antwort im Kundenportal: ' || v_text);
  end if;
  select * into z from public.portal_zugaenge where id = a.zugang_id;
  select * into k from public.kontakte where id = a.kontakt_id;
  perform intern.vermerke(a.kontakt_id, null, null, 'Antwort im Kundenportal: ' || left(v_text, 500),
    jsonb_build_object('portal', true, 'anliegen_id', p_id));
  perform intern.portal_vermerk(a.zugang_id, 'halora', 'anliegen_beantwortet', jsonb_build_object('id', p_id));

  if coalesce(p_mail, true) and z.status = 'aktiv' and z.geloescht_am is null then
    vorlage := cfg -> 'anliegen' -> 'antwort_mail' -> (case when z.sprache = 'fr' then 'fr' else 'de' end);
    absender := coalesce(cfg -> 'absender' ->> a.mandant, 'Halora Energie');
    if vorlage is not null and coalesce(cfg -> 'url' ->> a.mandant, '') <> '' then
      aus := public.ausgang_anlegen(jsonb_build_object('kanal', 'mail', 'art', 'portal_antwort', 'an', z.email,
        'betreff', replace(vorlage ->> 'betreff', '{absender}', absender),
        'text', replace(replace(replace(replace(vorlage ->> 'text', '{name}', intern.kontaktname(k)),
                  '{link}', cfg -> 'url' ->> a.mandant), '{person}', ich.name), '{absender}', absender),
        'sprache', z.sprache, 'kontakt_id', a.kontakt_id, 'bezug_tabelle', 'portal_anliegen', 'bezug_id', p_id,
        'schluessel', 'portal_antwort:' || p_id, 'freigeben', true));
    end if;
  end if;
  return jsonb_build_object('ok', true, 'ausgang_id', aus);
end
$$;
revoke execute on function public.portal_anliegen_beantworten(uuid, text, boolean) from public, anon;
grant execute on function public.portal_anliegen_beantworten(uuid, text, boolean) to authenticated;

/** Eine Meldung so, wie Portal und Kundenakte sie zeigen. Der Stand eines Service-Falls kommt immer aus dem Fall. */
create or replace function intern.portal_anliegen_zeile(a public.portal_anliegen, p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'art', a.art, 'text', a.text, 'am', a.erstellt_am, 'fassung_id', a.fassung_id, 'objekt_id', a.objekt_id,
    'ich', a.zugang_id is not distinct from p_zugang,
    'von', (select intern.kontaktname(k) from public.portal_zugaenge z join public.kontakte k on k.id = z.kontakt_id
             where z.id = a.zugang_id),
    'stand', case
      when f.id is not null and f.status = 'erledigt' then 'erledigt'
      when f.id is not null and f.status <> 'neu' then 'in_arbeit'
      when a.antwort is not null then 'beantwortet'
      else 'offen' end,
    'nummer', f.nummer, 'termin_am', f.termin_am,
    'rueckmeldung_bis', a.rueckmeldung_bis,
    'ueberfaellig', a.antwort is null and (f.id is null or f.status = 'neu') and a.rueckmeldung_bis < intern.heute_zuerich(),
    'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
    'beantwortet_von', (select x.name from public.personen x where x.id = a.beantwortet_von))
    from (select 1) eins
    left join public.service_faelle f on f.id = a.service_fall_id and f.geloescht_am is null
$$;

/**
 * Die Meldungen für die Kundensicht: eigene immer; Störungen und Mängel auch die der anderen Personen am selben
 * Gebäude, damit alle denselben Stand sehen. Fragen und Nachrichten bleiben bei der Person, die sie schrieb.
 */
create or replace function intern.portal_anliegen_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'anliegen', coalesce((
      select jsonb_agg(intern.portal_anliegen_zeile(a, p_zugang) order by a.erstellt_am desc)
        from (select x.* from public.portal_anliegen x
               where x.geloescht_am is null
                 and (x.zugang_id = p_zugang
                      or (x.art in ('stoerung', 'mangel') and x.objekt_id in (
                            select r.objekt_id from public.portal_rollen r
                             where r.zugang_id = p_zugang and r.geloescht_am is null
                               and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich()))))
               order by x.erstellt_am desc limit 40) a), '[]'::jsonb),
    'melden', coalesce((
      select jsonb_agg(jsonb_build_object('objekt_id', r.objekt_id,
               'stoerung', intern.portal_darf_melden(p_zugang, 'stoerung', r.objekt_id),
               'mangel', intern.portal_darf_melden(p_zugang, 'mangel', r.objekt_id)))
        from public.portal_rollen r
       where r.zugang_id = p_zugang and r.objekt_id is not null and r.geloescht_am is null
         and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())), '[]'::jsonb))
$$;

/** Für die Kundenakte: alle Meldungen aus dem Portal von dieser Person oder zu ihren Gebäuden, neueste zuerst. */
create or replace function public.portal_anliegen_liste(p_kontakt uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  return coalesce((
    select jsonb_agg(intern.portal_anliegen_zeile(a, null)
             || jsonb_build_object('aufgabe_id', a.aufgabe_id, 'service_fall_id', a.service_fall_id)
             order by a.erstellt_am desc)
      from public.portal_anliegen a
     where a.geloescht_am is null
       and (a.kontakt_id = p_kontakt
            or a.objekt_id in (select o.id from public.objekte o where o.kontakt_id = p_kontakt and o.geloescht_am is null))),
    '[]'::jsonb);
end
$$;
revoke execute on function public.portal_anliegen_liste(uuid) from public, anon;
grant execute on function public.portal_anliegen_liste(uuid) to authenticated;

/** Die ganze Kundensicht, jetzt mit den Meldungen und dem, was die Person melden darf. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
         || intern.portal_anliegen_fuer(p_zugang)
$$;

select intern.mandatslogik_einrichten();
