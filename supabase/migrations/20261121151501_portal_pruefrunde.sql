-- Kundenportal «Mein Halora»: Befunde der unabhängigen Prüfung vom 1.1.2027 (Chris: «prüf es selbst mit einem wirklich
-- unabhängigen sehr starken Agenten», «nochmals geprüft und nochmals behoben»).
--
--   * Fusszeile: Adresse, Impressum und Datenschutz der Firma stehen auf jeder Seite (`portal_kontakt`).
--   * Meilensteine: Ist die Montage im Gang oder die Anlage in Betrieb, gelten «Vorbereitung» und «Montage» für den
--     Kunden als abgeschlossen, auch wenn im CRM dort ein Haken fehlt. Sonst läse die Kundin «Anlage in Betrieb»
--     neben «Montage noch offen». Welche Meilensteine so folgen, steht als Daten in
--     `einstellungen.portal.meilensteine.<phase>.folge`.
--   * «Ihre Anlage wurde in Betrieb genommen» trägt das Datum der Inbetriebnahme, nicht den Tag der Erfassung.
--   * Ansprechperson: dieselbe Person auf Start, unter «Hilfe» und als Empfängerin der Aufgabe. Ohne Projektleitung
--     und ohne Betreuung ist es, wer die Anfrage führt.
--   * Mail «Antwort liegt bereit» führt direkt zu «Hilfe», der Betreff sagt, wessen Antwort es ist.

-- ---------- Einstellungen ----------
update public.einstellungen
   set wert = jsonb_set(jsonb_set(jsonb_set(wert,
         '{kontakt}', coalesce(wert -> 'kontakt', '{}'::jsonb) || jsonb_build_object('halora',
           jsonb_build_object('impressum', 'https://www.halora.ch/impressum/',
                              'datenschutz', 'https://www.halora.ch/datenschutz/')
           || coalesce(wert -> 'kontakt' -> 'halora', '{}'::jsonb))),
         '{meilensteine,vorb}', coalesce(wert -> 'meilensteine' -> 'vorb', '{}'::jsonb) || '{"folge": true}'::jsonb),
         '{meilensteine,montage}', coalesce(wert -> 'meilensteine' -> 'montage', '{}'::jsonb) || '{"folge": true}'::jsonb)
 where schluessel = 'portal';

-- Chris 30.12.2026: «Ja, überall mit AG». Nur wo noch der alte Vorschlag steht.
update public.einstellungen
   set wert = jsonb_set(wert, '{absender,halora}', '"Halora Energie AG"')
 where schluessel = 'portal' and wert -> 'absender' ->> 'halora' = 'Halora Energie';

-- Mail zur Antwort: Betreff eindeutig, Link direkt zu «Hilfe». Nur wo noch der alte Wortlaut steht.
update public.einstellungen
   set wert = jsonb_set(jsonb_set(jsonb_set(jsonb_set(wert,
         '{anliegen,antwort_mail,de,betreff}', to_jsonb(replace(wert #>> '{anliegen,antwort_mail,de,betreff}',
           'Ihre Antwort von {absender} liegt bereit', 'Antwort von {absender} auf Ihre Nachricht'))),
         '{anliegen,antwort_mail,fr,betreff}', to_jsonb(replace(wert #>> '{anliegen,antwort_mail,fr,betreff}',
           'Votre réponse de {absender} est disponible', 'Réponse de {absender} à votre message'))),
         '{anliegen,antwort_mail,de,text}', to_jsonb(replace(wert #>> '{anliegen,antwort_mail,de,text}',
           E'\n\n{link}\n\n', E'\n\n{link}/#hilfe\n\n'))),
         '{anliegen,antwort_mail,fr,text}', to_jsonb(replace(wert #>> '{anliegen,antwort_mail,fr,text}',
           E'\n\n{link}\n\n', E'\n\n{link}/#hilfe\n\n')))
 where schluessel = 'portal' and wert #>> '{anliegen,antwort_mail,de,text}' is not null
   and wert #>> '{anliegen,antwort_mail,fr,text}' is not null;

-- ---------- Firma, Adresse, Telefon, E-Mail, Impressum, Datenschutz ----------
/** Angaben der Firma für Kundinnen und Kunden eines Mandats. Leeres fällt weg, Links nur mit https. */
create or replace function intern.portal_kontakt(p_mandant text, p_sprache text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with quelle as (
    select coalesce((select e.wert -> 'kontakt' -> p_mandant from public.einstellungen e where e.schluessel = 'portal'),
                    '{}'::jsonb) as p,
           coalesce((select e.wert -> 'mandate' -> p_mandant from public.einstellungen e
                      where e.schluessel = 'werkvertrag'), '{}'::jsonb) as w
  ), roh as (
    select coalesce(nullif(trim(p ->> 'firma'), ''), nullif(trim(w ->> 'firma'), '')) as firma,
           coalesce(nullif(trim(p ->> 'adresse'), ''), nullif(trim(w ->> 'adresse'), '')) as adresse,
           -- Ohne Nummer in der Sprache der Person gilt die deutsche: lieber eine Nummer als keine.
           coalesce(nullif(trim(p ->> ('telefon_' || p_sprache)), ''), nullif(trim(p ->> 'telefon_de'), ''),
                    nullif(trim(w ->> ('telefon_' || p_sprache)), ''), nullif(trim(w ->> 'telefon_de'), '')) as telefon,
           lower(coalesce(nullif(trim(p ->> 'email'), ''), nullif(trim(w ->> 'email'), ''))) as email,
           coalesce(nullif(trim(p ->> ('impressum_' || p_sprache)), ''), nullif(trim(p ->> 'impressum'), '')) as impressum,
           coalesce(nullif(trim(p ->> ('datenschutz_' || p_sprache)), ''), nullif(trim(p ->> 'datenschutz'), '')) as datenschutz
      from quelle
  )
  select jsonb_strip_nulls(jsonb_build_object(
           'firma', firma,
           'adresse', adresse,
           -- Nur, was sich wählen bzw. anschreiben lässt: aus der Nummer wird im Portal ein Link.
           'telefon', case when telefon ~ '^\+?[0-9][0-9 ]{6,20}$' then telefon end,
           'email', case when email ~ '^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$' then email end,
           'impressum', case when impressum ~ '^https://[^\s<>"]+$' then impressum end,
           'datenschutz', case when datenschutz ~ '^https://[^\s<>"]+$' then datenschutz end))
    from roh
$$;
revoke execute on function intern.portal_kontakt(text, text) from public, anon, authenticated;

-- ---------- Meilensteine: was hinter uns liegt, ist für den Kunden abgeschlossen ----------
/**
 * Der Fahrplan eines Projekts, wie ihn der Kunde sieht (siehe Migration portal_projekt). Neu: Ein Meilenstein mit
 * `folge` in den Einstellungen gilt als abgeschlossen, sobald an einem späteren gearbeitet wird oder dieser fertig
 * ist. Seine offenen Schritte zeigt das Portal als erledigt, ohne Datum.
 */
create or replace function intern.portal_fahrplan(p_projekt uuid, p_sprache text, p_zahlungen boolean default true) returns jsonb
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select coalesce((select c.wert -> 'meilensteine' from public.einstellungen c where c.schluessel = 'portal'),
                    '{}'::jsonb) as m
  ), roh as (
    select f.phase, f.reihenfolge,
           case when p_sprache = 'fr' then coalesce(nullif(s.portal_fr, ''), s.portal_de) else s.portal_de end as text,
           case when f.stand = 'erledigt' then 'erledigt'
                -- «Teilweise» heisst bei den Zahlungen nur: eine frühere Rate ist bezahlt. Für den Kunden ist die
                -- Schlusszahlung damit nicht «in Arbeit».
                when (f.stand = 'teilweise' and coalesce(f.auto, '') <> 'schluss') or f.eingereicht_am is not null then 'laeuft'
                else 'offen' end as stand,
           f.erledigt_am, f.eingereicht_am
      from public.projekt_fahrplan f
      join public.ablauf_schritte s on s.id = f.ablauf_schritt_id
     where f.projekt_id = p_projekt and nullif(s.portal_de, '') is not null
       -- Was es bei diesem Projekt nicht braucht, steht auch beim Kunden nicht.
       and f.stand is distinct from 'nicht_noetig'
       and (p_zahlungen or coalesce(f.auto, '') not in ('anzahlung', 'schluss'))
  ), phasen as (
    select x.phase, min(x.reihenfolge) as nr, bool_or(x.stand <> 'offen') as bewegt from roh x group by x.phase
  ), vorn as (
    -- Der weiteste Meilenstein, an dem schon etwas geschehen ist.
    select max(y.nr) as nr from phasen y where y.bewegt
  ), schritte as (
    select x.phase, x.reihenfolge, x.text,
           case when x.stand <> 'erledigt' and ph.nr < v.nr and coalesce((cfg.m -> x.phase ->> 'folge')::boolean, false)
                then 'erledigt' else x.stand end as stand,
           x.erledigt_am, x.eingereicht_am
      from roh x
      join phasen ph on ph.phase = x.phase
      cross join vorn v
      cross join cfg
  ), meilensteine as (
    select x.phase, min(x.reihenfolge) as nr,
           case when bool_and(x.stand = 'erledigt') then 'erledigt'
                when bool_or(x.stand <> 'offen') then 'laeuft' else 'offen' end as stand,
           jsonb_agg(jsonb_strip_nulls(jsonb_build_object('text', x.text, 'stand', x.stand,
             'am', case when x.stand = 'erledigt' then x.erledigt_am end,
             'eingereicht_am', case when x.stand = 'laeuft' then x.eingereicht_am end)) order by x.reihenfolge) as schritte
      from schritte x group by x.phase
  ), weit as (
    -- Der Meilenstein, bis zu dem die Arbeit gekommen ist. Im Alltag wird nicht jeder Schritt der Reihe nach
    -- abgehakt: Läuft schon die Montage, stehen wir bei der Montage, auch wenn bei den Bewilligungen noch etwas offen ist.
    select max(y.nr) as nr from meilensteine y where y.stand <> 'offen'
  ), hier as (
    select coalesce(
      -- Dort wird gearbeitet.
      (select y.nr from meilensteine y, weit w where y.nr = w.nr and y.stand = 'laeuft'),
      -- Der weiteste ist fertig: wir stehen vor dem nächsten, der es noch nicht ist.
      (select min(y.nr) from meilensteine y, weit w where y.nr > w.nr and y.stand <> 'erledigt'),
      -- Sonst beim ersten, an dem noch etwas offen ist (leer, wenn alles abgeschlossen ist).
      (select min(y.nr) from meilensteine y where y.stand <> 'erledigt')) as nr
  )
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'phase', m.phase,
           'titel', coalesce(cfg.m -> m.phase ->> p_sprache, cfg.m -> m.phase ->> 'de', m.phase),
           'stand', m.stand,
           'jetzt', m.nr = h.nr,
           -- Liegt vor dem Jetzt und ist nicht fertig: dort ist etwas «noch offen», nicht «folgt».
           'nachzug', case when m.nr < h.nr and m.stand <> 'erledigt' then true end,
           'schritte', m.schritte)) order by m.nr), '[]'::jsonb)
    from meilensteine m
    cross join hier h
    cross join cfg
$$;
revoke execute on function intern.portal_fahrplan(uuid, text, boolean) from public, anon, authenticated;

-- ---------- «In Betrieb» mit dem Datum der Inbetriebnahme ----------
drop function if exists intern.portal_melde(text, boolean, text, uuid, text, uuid, uuid, uuid);
/**
 * Setzt oder entfernt ein Ereignis für das Portal (siehe Migration portal_ereignisse_ausloesen). Neu mit `p_am`: der
 * Tag, an dem es wirklich geschah. Ohne Angabe gilt jetzt.
 */
create or replace function intern.portal_melde(p_mandant text, p_gilt boolean, p_art text, p_kontakt uuid, p_schluessel text,
  p_objekt uuid default null, p_verkaufschance uuid default null, p_projekt uuid default null, p_am timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_kontakt is null or not coalesce(intern.portal_an(p_mandant), false) then return; end if;
  if p_gilt then
    update public.portal_ereignisse set geloescht_am = null, am = coalesce(p_am, now())
     where schluessel = p_schluessel and geloescht_am is not null;
    if not found then
      perform intern.portal_ereignis(p_art, p_kontakt, p_schluessel, p_objekt, p_verkaufschance, p_projekt, null,
        coalesce(p_am, now()));
    end if;
  else
    update public.portal_ereignisse set geloescht_am = now() where schluessel = p_schluessel and geloescht_am is null;
  end if;
exception when others then
  -- Bewusst kein Abbruch: das Portal ist Zusatz, der Ablauf im CRM geht vor.
  raise warning 'Portal-Ereignis % (%) nicht vermerkt: %', p_art, p_schluessel, sqlerrm;
end
$$;
revoke execute on function intern.portal_melde(text, boolean, text, uuid, text, uuid, uuid, uuid, timestamptz)
  from public, anon, authenticated;

/** Mittag in Schweizer Zeit an einem Tag: So zeigt jede Zeitzone denselben Tag. Nie in der Zukunft. */
create or replace function intern.portal_tag_mittag(p_tag date) returns timestamptz
language sql stable set search_path = '' as $$
  select least(((p_tag::text || ' 12:00')::timestamp at time zone 'Europe/Zurich'), now())
$$;

create or replace function intern.portal_aus_anlage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  jetzt boolean := new.ibn_am is not null and new.geloescht_am is null;
  vorher boolean := tg_op = 'UPDATE' and old.ibn_am is not null and old.geloescht_am is null;
  v_kontakt uuid;
begin
  if tg_op = 'INSERT' and new.alt_id is not null then return null; end if;
  -- Auch ein korrigiertes Datum zählt: Der Satz beim Kunden trägt danach den richtigen Tag.
  if jetzt is not distinct from vorher and (tg_op <> 'UPDATE' or new.ibn_am is not distinct from old.ibn_am) then
    return null;
  end if;
  select coalesce((select p.kontakt_id from public.projekte p where p.id = new.projekt_id),
                  (select o.kontakt_id from public.objekte o where o.id = new.objekt_id)) into v_kontakt;
  if jetzt and vorher then
    update public.portal_ereignisse set am = intern.portal_tag_mittag(new.ibn_am::date)
     where schluessel = 'betrieb:' || new.id and geloescht_am is null;
    return null;
  end if;
  perform intern.portal_melde(new.mandant, jetzt, 'in_betrieb', v_kontakt, 'betrieb:' || new.id,
    new.objekt_id, null, new.projekt_id, case when jetzt then intern.portal_tag_mittag(new.ibn_am::date) end);
  return null;
end
$$;

-- Was schon vermerkt ist, bekommt das Datum der Inbetriebnahme.
update public.portal_ereignisse e
   set am = intern.portal_tag_mittag(a.ibn_am::date)
  from public.anlagen a
 where e.schluessel = 'betrieb:' || a.id and a.ibn_am is not null and e.geloescht_am is null
   and (e.am at time zone 'Europe/Zurich')::date is distinct from a.ibn_am::date;

-- ---------- Eine Ansprechperson für Start, Hilfe und Aufgabe ----------
/**
 * Wer bei uns für diese Kundin zuständig ist: Projektleitung am Gebäude, sonst Betreuerin oder Betreuer, sonst wer
 * die jüngste laufende Anfrage führt. Dieselbe Person nennt das Portal, und sie bekommt Frage und Nachricht.
 */
create or replace function intern.portal_zustaendig(p_kontakt uuid, p_objekt uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select x.id
    from (select (select p.verantwortlich_id from public.projekte p
                   where p.kontakt_id = p_kontakt and p.geloescht_am is null and p.verantwortlich_id is not null
                   order by (p.objekt_id is not distinct from p_objekt) desc, p.erstellt_am desc limit 1) as id, 1 as rang
          union all
          select (select k.betreuer_id from public.kontakte k where k.id = p_kontakt), 2
          union all
          select (select y.id from public.verkaufschancen v
                    join public.personen y on y.kuerzel = v.zustaendig and y.aktiv and y.geloescht_am is null
                   where v.kontakt_id = p_kontakt and v.geloescht_am is null and nullif(v.zustaendig, '') is not null
                   order by (v.stufe in ('kein_interesse', 'abgeschlossen')), v.erstellt_am desc limit 1), 3) w
    join public.personen x on x.id = w.id and x.aktiv and x.geloescht_am is null
   order by w.rang limit 1
$$;

/** Die ganze Kundensicht. Neu: `ansprechperson` ist die zuständige Person nach `portal_zustaendig`. */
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
         || jsonb_build_object(
              'kontakt', coalesce(
                (select intern.portal_kontakt(z.mandant, z.sprache) from public.portal_zugaenge z where z.id = p_zugang),
                '{}'::jsonb),
              'ansprechperson', (
                select jsonb_build_object('name', x.name, 'email', x.email)
                  from public.portal_zugaenge z
                  join public.personen x on x.id = intern.portal_zustaendig(z.kontakt_id, null)
                 where z.id = p_zugang))
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

select intern.mandatslogik_einrichten();
