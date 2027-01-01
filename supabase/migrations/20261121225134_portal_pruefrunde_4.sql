-- Kundenportal: Befunde der vierten unabhängigen Prüfung (01.01.2027).
--
--   * Meilensteine: «Vorbereitung» und «Montage» gelten nur noch dann als hinter uns, wenn wirklich gebaut oder in
--     Betrieb genommen wurde (Schritte, die Halora Work selbst setzt). Ein von Hand abgehakter späterer Schritt
--     (Abnahme, Förderung) genügt nicht mehr. Einzelne Schritte, die niemand bestätigt hat, nennt das Portal nicht
--     als erledigt. «Hier stehen wir» geht nie über eine Montage oder Inbetriebnahme hinaus, die noch offen ist.
--   * Unterschrift: Ist der Code abgelaufen oder nach zu vielen falschen Eingaben gesperrt, sagt die Antwort
--     `code_weg`. Die Seite bietet dann einen neuen Code an, statt weiter «stimmt nicht» zu melden.
--   * Offerte zusammenstellen: nicht mehr, sobald die Offerte angenommen oder ein im Büro erstellter Werkvertrag
--     dazu unterschrieben ist.
--   * Ansprechperson: schon vor dem Vertrag, wer die Offerte betreut.
--   * Satz «Offerte bereit» in der Liste des Erledigten neutral gefasst.
--   * `portal_personen` sagt, bei wem die Handynummer für den Code fehlt.

/**
 * Der Fahrplan eines Projekts, wie ihn der Kunde sieht. Ein Meilenstein mit `folge` in den Einstellungen gilt als
 * abgeschlossen, sobald an einem späteren wirklich gebaut wird (Montage oder Inbetriebnahme begonnen).
 */
create or replace function intern.portal_fahrplan(p_projekt uuid, p_sprache text, p_zahlungen boolean default true) returns jsonb
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select coalesce((select c.wert -> 'meilensteine' from public.einstellungen c where c.schluessel = 'portal'),
                    '{}'::jsonb) as m
  ), roh as (
    select f.phase, f.reihenfolge, f.auto,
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
    select x.phase, min(x.reihenfolge) as nr,
           -- Nur Montage und Inbetriebnahme setzt Halora Work selbst (Einsatz, Rapport, Protokoll). Alles andere
           -- lässt sich von Hand in jeder Reihenfolge abhaken und beweist darum nichts über frühere Meilensteine.
           bool_or(coalesce(x.auto, '') in ('montage', 'ibn') and x.stand <> 'offen') as gebaut,
           bool_or(coalesce(x.auto, '') in ('montage', 'ibn') and x.stand <> 'erledigt') as bau_offen
      from roh x group by x.phase
  ), vorn as (
    -- Der weiteste Meilenstein, an dem wirklich gebaut oder in Betrieb genommen wurde.
    select max(y.nr) as nr from phasen y where y.gebaut
  ), grenze as (
    -- Der erste Meilenstein, dessen Montage oder Inbetriebnahme noch nicht fertig ist. Weiter als bis dorthin
    -- stehen wir nie, auch wenn ein späterer Schritt (Abnahme, Förderung) schon abgehakt ist.
    select min(y.nr) as nr from phasen y where y.bau_offen
  ), schritte as (
    select x.phase, x.reihenfolge, x.text,
           case when x.stand <> 'erledigt' and ph.nr < v.nr and coalesce((cfg.m -> x.phase ->> 'folge')::boolean, false)
                then 'erledigt' else x.stand end as stand,
           -- Solche Schritte zeigt das Portal nicht einzeln: Der Meilenstein liegt hinter uns, aber wir behaupten
           -- nicht, ein einzelner Schritt («Material bestellt») sei erledigt, wenn es niemand bestätigt hat.
           coalesce(x.stand <> 'erledigt' and ph.nr < v.nr and coalesce((cfg.m -> x.phase ->> 'folge')::boolean, false),
                    false) as still,
           x.erledigt_am, x.eingereicht_am
      from roh x
      join phasen ph on ph.phase = x.phase
      cross join vorn v
      cross join cfg
  ), meilensteine as (
    select x.phase, min(x.reihenfolge) as nr,
           case when bool_and(x.stand = 'erledigt') then 'erledigt'
                when bool_or(x.stand <> 'offen') then 'laeuft' else 'offen' end as stand,
           coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('text', x.text, 'stand', x.stand,
             'am', case when x.stand = 'erledigt' then x.erledigt_am end,
             'eingereicht_am', case when x.stand = 'laeuft' then x.eingereicht_am end)) order by x.reihenfolge) filter (where not x.still), '[]'::jsonb) as schritte
      from schritte x group by x.phase
  ), weit as (
    -- Der Meilenstein, bis zu dem die Arbeit gekommen ist. Im Alltag wird nicht jeder Schritt der Reihe nach
    -- abgehakt: Läuft schon die Montage, stehen wir bei der Montage, auch wenn bei den Bewilligungen noch etwas offen ist.
    select max(y.nr) as nr from meilensteine y
     where y.stand <> 'offen' and y.nr <= coalesce((select g.nr from grenze g), y.nr)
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

/**
 * Schritt 3 der Unterschrift: Code prüfen und abschliessen, genau einmal. Neu: `grund` «code_weg», wenn kein Code
 * mehr gilt.
 */
create or replace function public.portal_unterschreiben(p_token text, p_fassung uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  f public.dokument_fassungen;
  u public.portal_unterschriften;
  d record;
  c intern.portal_codes;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  -- Die Fassung sperren: gleichzeitige Bestätigungen und ein Rückzug laufen nacheinander.
  select * into f from public.dokument_fassungen where id = p_fassung and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.geloescht_am is null and x.status <> 'entfallen' for update;
  if found and u.status = 'unterzeichnet' then
    return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
      'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
  end if;
  if not coalesce((intern.portal_unterschrift_cfg(z.mandant) ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found or u.id is null then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if not d.offen then raise exception using errcode = 'P0001', message = 'portal.frist_vorbei'; end if;
  if u.erklaerungen is null then raise exception using errcode = 'P0001', message = 'portal.erklaerung_fehlt'; end if;
  if coalesce((intern.portal_unterschrift_cfg(z.mandant) ->> 'zeichnung')::boolean, false) and u.zeichnung is null then
    raise exception using errcode = 'P0001', message = 'portal.zeichnung_fehlt';
  end if;

  select * into c from intern.portal_codes
   where zugang_id = z_id and zweck = 'unterschrift' and bezug = p_fassung::text and verbraucht_am is null and gueltig_bis > now()
   order by erstellt_am desc limit 1 for update;
  -- Kein gültiger Code mehr (abgelaufen oder gesperrt): Das sagt die Antwort, damit die Seite einen neuen anbietet.
  if not found then return jsonb_build_object('ok', false, 'grund', 'code_weg'); end if;
  if c.code_hash is distinct from intern.portal_hash(z_id, regexp_replace(coalesce(p_code, ''), '\D', '', 'g')) then
    update intern.portal_codes
       set versuche = versuche + 1,
           verbraucht_am = case when versuche + 1 >= coalesce((cfg ->> 'code_versuche')::int, 5) then now() end
     where id = c.id;
    perform intern.portal_vermerk(z_id, 'kunde', 'code_falsch', jsonb_build_object('fassung_id', p_fassung));
    -- Mit diesem Fehlversuch ist der Code gesperrt: nicht weiter «stimmt nicht» sagen, sondern «gilt nicht mehr».
    return jsonb_build_object('ok', false, 'grund',
      case when c.versuche + 1 >= coalesce((cfg ->> 'code_versuche')::int, 5) then 'code_weg' else 'code' end);
  end if;
  update intern.portal_codes set verbraucht_am = now() where id = c.id;
  update public.portal_unterschriften
     set status = 'unterzeichnet', weg = 'portal', kanal = c.kanal, sha256 = f.sha256, unterzeichnet_am = now()
   where id = u.id;
  perform intern.portal_vermerk(z_id, 'kunde', 'unterzeichnet',
    jsonb_build_object('fassung_id', p_fassung, 'fassung', f.fassung, 'kanal', c.kanal));
  perform intern.portal_abschluss_pruefen(f.id);
  return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
    'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
end
$$;

/**
 * Offerten, die die Person im Portal zusammenstellen kann. Neu: nicht mehr, sobald die Offerte angenommen oder ein
 * im Büro erstellter Werkvertrag dazu unterschrieben ist.
 */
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
     where d.art = 'offerte' and d.offen and o.portal_wahl ->> 'fassung_id' = d.id::text
       -- Ist die Offerte angenommen oder ein Werkvertrag dazu unterschrieben, der nicht aus dieser Auswahl
       -- entstand (im Büro erstellt), gibt es nichts mehr zusammenzustellen. Sonst stünde Gewähltes als
       -- «nicht bestellt» neben dem unterschriebenen Vertrag.
       and (exists (select 1 from public.werkvertraege w
                     where w.offerte_id = o.id and w.geloescht_am is null and w.portal is not null)
            or (o.status is distinct from 'angenommen'
                and not exists (select 1 from public.werkvertraege w
                                 where w.offerte_id = o.id and w.geloescht_am is null and w.status = 'unterschrieben')))),
    '[]'::jsonb))
$$;

/**
 * Wer für eine Kundin zuständig ist: Projektleitung, sonst Betreuer, sonst (neu) wer die Offerte betreut, sonst
 * wer die Anfrage hat.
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
          -- Wer die laufende oder letzte Offerte betreut, ist schon vor dem Vertrag die Ansprechperson.
          select (select o.verantwortlich_id from public.offerten o
                   where o.kontakt_id = p_kontakt and o.geloescht_am is null and o.verantwortlich_id is not null
                   order by (o.status = 'verloren'), (o.objekt_id is not distinct from p_objekt) desc, o.erstellt_am desc limit 1), 3
          union all
          select (select y.id from public.verkaufschancen v
                    join public.personen y on y.kuerzel = v.zustaendig and y.aktiv and y.geloescht_am is null
                   where v.kontakt_id = p_kontakt and v.geloescht_am is null and nullif(v.zustaendig, '') is not null
                   order by (v.stufe in ('kein_interesse', 'abgeschlossen')), v.erstellt_am desc limit 1), 4) w
    join public.personen x on x.id = w.id and x.aktiv and x.geloescht_am is null
   order by w.rang limit 1
$$;

/**
 * Personen mit Zugang zu den Gebäuden eines Kunden. Neu mit `sms_fehlt`: Halora Work warnt, bevor jemand ohne
 * Handynummer als Mitunterzeichner eingetragen wird.
 */
create or replace function public.portal_personen(p_kontakt uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'zugang_id', x.id, 'kontakt_id', x.kontakt_id, 'name', intern.kontaktname(k), 'email', x.email,
             'status', x.status, 'rolle', r.rolle, 'objekt_id', o.id,
             'adresse', concat_ws(', ', nullif(o.strasse, ''), nullif(concat_ws(' ', o.plz, o.ort), '')),
             'letzte_anmeldung_am', x.letzte_anmeldung_am, 'eigen', x.kontakt_id = p_kontakt,
             -- Nur die Auskunft, keine Nummer: Der Code zum Unterschreiben kommt per SMS und käme bei dieser Person nicht an.
             'sms_fehlt', coalesce(intern.portal_unterschrift_cfg(x.mandant) ->> 'kanal', 'sms') <> 'mail'
                          and not intern.ist_handy(k.telefon))
           order by (x.kontakt_id = p_kontakt) desc, o.strasse, intern.kontaktname(k))
      from public.objekte o
      join public.portal_rollen r on r.objekt_id = o.id and r.geloescht_am is null
                                 and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
      join public.portal_zugaenge x on x.id = r.zugang_id and x.geloescht_am is null
      join public.kontakte k on k.id = x.kontakt_id
     where o.kontakt_id = p_kontakt and o.geloescht_am is null), '[]'::jsonb);
end
$$;

-- «Das haben wir bereits für Sie erledigt»: Der Satz zur Offerte stimmt auch dann, wenn die Offerte per Mail kam und
-- nicht im Portal liegt. Nur dort, wo der Wortlaut noch der alte Standard ist.
update public.einstellungen e
   set wert = jsonb_set(e.wert, '{ereignisse,offerte_bereit}',
         '{"de": "Wir haben Ihre Offerte erstellt.", "fr": "Nous avons établi votre offre."}'::jsonb)
 where e.schluessel = 'portal'
   and e.wert #>> '{ereignisse,offerte_bereit,de}' = 'Ihre Offerte steht für Sie bereit.';

select intern.mandatslogik_einrichten();
