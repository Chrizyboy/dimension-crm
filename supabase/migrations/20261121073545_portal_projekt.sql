-- Kundenportal «Mein Halora»: Seite «Projekt» mit Meilensteinen.
--
-- Chris 29.12.2026 (Auswahl, Frage 7 «Wie offen zeigen wir die Baustelle?»): «Nur Meilensteine». 31.12.2026: «nein
-- alles gleich machen» (Projekt, Rechnungen, Service, Anlage sollen ins echte Portal, bevor es für Kunden aufgeht).
--
--   * Der Kunde sieht den Fahrplan seines Projekts als Meilensteine (die Phasen der Ablauf-Vorlage) und darunter nur
--     die Schritte, die einen Wortlaut für Kunden haben (`ablauf_schritte.portal_de`/`portal_fr`). Interne Schritte
--     (Installationsanzeige, IAT, Kontrollorgan …) haben keinen und erscheinen nie.
--   * Der Stand kommt aus derselben Sicht wie im CRM (`projekt_fahrplan`), also auch für automatische Schritte.
--     Niemand pflegt fürs Portal etwas doppelt.
--   * Keine Fristen, keine Beträge, keine Notizen: nur erledigt (mit Datum), eingereicht (mit Datum) oder offen.
--   * Wer am Gebäude keine Preise sieht (Rolle ohne «preise», zum Beispiel die Hauswartung), sieht auch die Schritte
--     zu Zahlungen nicht (Anzahlung, Schlussrechnung).
--   * Wortlaut und Titel der Meilensteine sind Daten; die Texte hier sind ein Vorschlag von Claude.

alter table public.ablauf_schritte
  add column if not exists portal_de text,
  add column if not exists portal_fr text;
comment on column public.ablauf_schritte.portal_de is
  'Wortlaut des Schritts im Kundenportal. Leer = der Kunde sieht diesen Schritt nicht.';

-- Vorschlag für den Wortlaut, nur wo noch keiner steht. Schritte ohne Eintrag hier bleiben intern.
update public.ablauf_schritte s
   set portal_de = w.de, portal_fr = w.fr
  from (values
    ('vertrag',   'Werkvertrag unterschrieben',                          'Contrat d’entreprise signé'),
    ('anzahlung', 'Anzahlung eingegangen',                              'Acompte reçu'),
    ('gemeinde',  'Meldung oder Baugesuch bei der Gemeinde',            'Annonce ou demande de permis à la commune'),
    ('netz',      'Anschlussgesuch beim Netzbetreiber',                 'Demande de raccordement auprès du gestionnaire de réseau'),
    ('foerd',     'Förderung bei Kanton oder Gemeinde beantragt',       'Subvention demandée au canton ou à la commune'),
    ('schema',    'Detailplanung der Anlage',                           'Planification détaillée de l’installation'),
    ('material',  'Material bestellt',                                  'Matériel commandé'),
    ('termin',    'Montagetermin vereinbart',                           'Date de montage convenue'),
    ('geruest',   'Gerüst und Absturzsicherung organisiert',            'Échafaudage et protection contre les chutes organisés'),
    ('montage',   'Montage',                                            'Montage'),
    ('elektro',   'Elektroinstallation',                                'Installation électrique'),
    ('ibn',       'Inbetriebnahme',                                     'Mise en service'),
    ('sina',      'Sicherheitsnachweis erstellt',                       'Rapport de sécurité établi'),
    ('abnahme',   'Abnahme durch den Netzbetreiber, Zähler montiert',   'Réception par le gestionnaire de réseau, compteur posé'),
    ('pronovo',   'Einmalvergütung bei Pronovo beantragt',              'Rétribution unique demandée à Pronovo'),
    ('uebergabe', 'Überwachung eingerichtet, Dokumentation übergeben',  'Surveillance installée, documentation remise'),
    ('schluss',   'Schlussrechnung bezahlt',                            'Facture finale payée')
  ) as w(schluessel, de, fr)
 where s.schluessel = w.schluessel and s.portal_de is null and s.geloescht_am is null;

-- Titel der Meilensteine je Phase der Ablauf-Vorlage.
update public.einstellungen
   set wert = jsonb_build_object('meilensteine', jsonb_build_object(
         'auftrag',   jsonb_build_object('de', 'Auftrag',                        'fr', 'Commande'),
         'bew',       jsonb_build_object('de', 'Bewilligungen und Förderung',    'fr', 'Autorisations et subventions'),
         'vorb',      jsonb_build_object('de', 'Vorbereitung',                   'fr', 'Préparation'),
         'montage',   jsonb_build_object('de', 'Montage',                        'fr', 'Montage'),
         'ibn',       jsonb_build_object('de', 'Inbetriebnahme und Abnahme',     'fr', 'Mise en service et réception'),
         'abschluss', jsonb_build_object('de', 'Abschluss',                      'fr', 'Clôture'))) || wert
 where schluessel = 'portal';

/**
 * Der Fahrplan eines Projekts, wie ihn der Kunde sieht: Meilensteine in der Reihenfolge der Vorlage, darunter die
 * Schritte mit Wortlaut für Kunden. Stand je Schritt: «erledigt» (mit Datum), «laeuft» (eingereicht oder teilweise)
 * oder «offen». Ein Meilenstein ist erledigt, wenn alle seine sichtbaren Schritte es sind; der erste nicht erledigte
 * trägt `jetzt`. Ohne Vorlage oder ohne sichtbare Schritte: leer. Ohne `p_zahlungen` fehlen die Schritte, die eine
 * Zahlung melden.
 */
create or replace function intern.portal_fahrplan(p_projekt uuid, p_sprache text, p_zahlungen boolean default true) returns jsonb
language sql stable security definer set search_path = '' as $$
  with schritte as (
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
           'titel', coalesce(c.wert -> 'meilensteine' -> m.phase ->> p_sprache, c.wert -> 'meilensteine' -> m.phase ->> 'de', m.phase),
           'stand', m.stand,
           'jetzt', m.nr = h.nr,
           -- Liegt vor dem Jetzt und ist nicht fertig: dort ist etwas «noch offen», nicht «folgt».
           'nachzug', case when m.nr < h.nr and m.stand <> 'erledigt' then true end,
           'schritte', m.schritte)) order by m.nr), '[]'::jsonb)
    from meilensteine m
    cross join hier h
    left join public.einstellungen c on c.schluessel = 'portal'
$$;

/**
 * Die Projekte hinter den Vorhaben eines Zugangs, sobald der Auftrag bestätigt ist (Station «Vorbereitung» oder
 * später). Welche Vorhaben der Zugang sieht, hat `portal_vorgaenge_fuer` schon entschieden; hier kommt nur der
 * Fahrplan dazu. Der Montagetermin steht nur, wenn er im CRM fixiert ist.
 */
create or replace function intern.portal_projekte_aus(p_zugang uuid, p_vorgaenge jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'id', p.id, 'objekt_id', p.objekt_id, 'titel', v.e ->> 'titel', 'station', v.e -> 'station',
           'phase', v.e ->> 'phase', 'satz', v.e ->> 'satz', 'zustaendig', v.e -> 'zustaendig',
           'rueckmeldung', v.e -> 'rueckmeldung',
           'montage_ab', case when p.bau_status = 'terminiert' then p.baubeginn end,
           'meilensteine', intern.portal_fahrplan(p.id, z.sprache, exists (
             select 1 from public.portal_rollen r
               join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle
              where r.zugang_id = z.id and r.objekt_id = p.objekt_id and r.geloescht_am is null
                and (r.gueltig_bis is null or r.gueltig_bis >= current_date)
                and coalesce((a.eigenschaften ->> 'preise')::boolean, false))))) order by v.nr), '[]'::jsonb)
    from public.portal_zugaenge z
    cross join jsonb_array_elements(coalesce(p_vorgaenge, '[]'::jsonb)) with ordinality as v(e, nr)
    join public.projekte p on p.id = (v.e ->> 'id')::uuid and p.geloescht_am is null and p.mandant = z.mandant
   where z.id = p_zugang and (v.e ->> 'station')::integer >= 3
$$;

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
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

revoke execute on function intern.portal_fahrplan(uuid, text, boolean) from public, anon, authenticated;
revoke execute on function intern.portal_projekte_aus(uuid, jsonb) from public, anon, authenticated;

select intern.mandatslogik_einrichten();
