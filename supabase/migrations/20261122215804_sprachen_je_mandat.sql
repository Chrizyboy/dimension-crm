-- Sprachen je Mandat (Chris 01.01.2027: «Halora nur noch Deutsch»).
--
-- Halora hat keinen Standort in der Westschweiz: Kundenportal, Kundenmails und Unterlagen von Halora gibt es nur
-- auf Deutsch. Französisch wird dafür nicht gelöscht, sondern über eine Einstellung ausgeblendet:
--
--   einstellungen.sprachen = { "mandate": { "halora": ["de"] }, "frei_rollen": ["montage", "monteur"] }
--
--  * `mandate.<m>`: Sprachen, die ein Mandat seinen Kundinnen und Kunden anbietet. Ohne Eintrag gilt wie bisher
--    Deutsch und Französisch (Dimension Solaire bleibt unverändert). Wieder einschalten: ["de", "fr"] eintragen.
--  * `frei_rollen`: Rollen, die ihre eigene Sprache in der App behalten, auch wenn sie in einem Mandat mit nur
--    einer Sprache arbeiten (die französischsprachigen Monteure an einem Halora-Auftrag).
--
-- Eine Stelle für alle: `intern.mandat_sprache(sprache, mandant)` gibt die Sprache zurück, in der ein Mandat
-- schreibt. Neue Unterlagen (Offerte, Werkvertrag, Rechnung, Wartungsvertrag) und Portal-Zugänge entstehen nur in
-- einer angebotenen Sprache (Trigger `ab_sprache`). Die Sprache am Kunden selbst bleibt stehen, damit beim
-- Wiedereinschalten nichts verloren ist. Bestehende Unterlagen werden nicht angefasst.

insert into public.einstellungen (schluessel, wert)
values ('sprachen', '{"mandate": {"halora": ["de"]}, "frei_rollen": ["montage", "monteur"]}'::jsonb)
on conflict (schluessel) do nothing;

/** Sprachen, die ein Mandat anbietet, in der eingetragenen Reihenfolge. Ohne Eintrag: Deutsch und Französisch. */
create or replace function intern.mandat_sprachen(p_mandant text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select array_agg(s.wert order by s.nr)
       from public.einstellungen e,
            jsonb_array_elements_text(
              case when jsonb_typeof(e.wert -> 'mandate' -> p_mandant) = 'array'
                   then e.wert -> 'mandate' -> p_mandant else '[]'::jsonb end
            ) with ordinality as s (wert, nr)
      where e.schluessel = 'sprachen' and e.geloescht_am is null and s.wert in ('de', 'fr')),
    array['de', 'fr'])
$$;

/**
 * Sprache, in der ein Mandat schreibt: die gewünschte, wenn das Mandat sie anbietet, sonst seine erste.
 * Unbekanntes und Leeres wird wie bisher zu Deutsch.
 */
create or replace function intern.mandat_sprache(p_sprache text, p_mandant text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_sprache = any (s.sprachen) then p_sprache
              when 'de' = any (s.sprachen) then 'de'
              else s.sprachen[1] end
    from (select intern.mandat_sprachen(p_mandant) as sprachen) s
$$;

/**
 * Trigger `ab_sprache` (läuft nach `aa_mandant`): Eine Zeile entsteht nur in einer Sprache, die ihr Mandat anbietet.
 * Greift nur, wenn das Mandat die Sprache wirklich ausblendet. Leere Werte und Mandate ohne Eintrag bleiben,
 * wie sie sind.
 */
create or replace function intern.sprache_nach_mandat()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sprache in ('de', 'fr') and not (new.sprache = any (intern.mandat_sprachen(new.mandant))) then
    new.sprache := intern.mandat_sprache(new.sprache, new.mandant);
  end if;
  return new;
end
$$;

do $$
declare
  t text;
begin
  foreach t in array array['portal_zugaenge', 'offerten', 'werkvertraege', 'rechnungen', 'wartungsvertraege'] loop
    execute format('drop trigger if exists ab_sprache on public.%I', t);
    execute format(
      'create trigger ab_sprache before insert or update of sprache on public.%I
         for each row execute function intern.sprache_nach_mandat()', t);
  end loop;
end
$$;

-- Bestehende Portal-Zugänge: Das Portal ist noch nicht eingeschaltet, es gibt also höchstens Testzugänge.
update public.portal_zugaenge z
   set sprache = intern.mandat_sprache(z.sprache, z.mandant)
 where z.sprache is distinct from intern.mandat_sprache(z.sprache, z.mandant);

/**
 * Für die App: welche Sprachen die angemeldete Person sieht.
 * `kunden` = Sprachen für Kundinnen und Kunden des aktiven Mandats (Auswahl «Sprache» an Kunde, Lead, Vertrag).
 * `oberflaeche` = Sprachen der App selbst; Rollen aus `frei_rollen` behalten beide.
 */
create or replace function public.meine_sprachen()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'kunden', to_jsonb(intern.mandat_sprachen(p.mandant_aktiv)),
           'oberflaeche', to_jsonb(case
             when p.rolle in (select jsonb_array_elements_text(
                    coalesce((select case when jsonb_typeof(e.wert -> 'frei_rollen') = 'array'
                                          then e.wert -> 'frei_rollen' end
                                from public.einstellungen e
                               where e.schluessel = 'sprachen' and e.geloescht_am is null), '[]'::jsonb)))
               then array['de', 'fr']
             else intern.mandat_sprachen(p.mandant_aktiv) end))
    from public.personen p
   where p.auth_user_id = auth.uid() and p.geloescht_am is null
$$;

revoke all on function public.meine_sprachen() from public, anon;
grant execute on function public.meine_sprachen() to authenticated;

/** Für die Anmeldeseite des Kundenportals: welche Sprachen das Mandat anbietet (nur Server zu Server). */
create or replace function public.portal_sprachen(p_mandant text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select intern.mandat_sprachen(p_mandant)
$$;

revoke all on function public.portal_sprachen(text) from public, anon, authenticated;
grant execute on function public.portal_sprachen(text) to service_role;

-- Telefon und E-Mail für die Anmeldeseite: in der Sprache, die das Mandat anbietet.
create or replace function public.portal_kontakt(p_mandant text, p_sprache text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select intern.portal_kontakt(p_mandant, intern.mandat_sprache(p_sprache, p_mandant))
$$;

-- Sprache im Portal wählen: nur eine, die das Mandat anbietet.
create or replace function public.portal_sprache_setzen(p_token text, p_sprache text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  m text := (select z.mandant from public.portal_zugaenge z where z.id = z_id);
begin
  if p_sprache is null or p_sprache not in ('de', 'fr') or not (p_sprache = any (intern.mandat_sprachen(m))) then
    raise exception using errcode = 'P0001', message = 'portal.sprache';
  end if;
  update public.portal_zugaenge set sprache = p_sprache where id = z_id and sprache <> p_sprache;
  if found then perform intern.portal_vermerk(z_id, 'kunde', 'sprache', jsonb_build_object('sprache', p_sprache)); end if;
  return jsonb_build_object('ok', true, 'sprache', p_sprache);
end
$$;

-- Einladung und Werkvertrag aus dem Portal: Text und Raten in der Sprache des Mandats. Sonst unverändert.
CREATE OR REPLACE FUNCTION public.portal_einladen(p_kontakt uuid, p_objekt uuid DEFAULT NULL::uuid, p_rolle text DEFAULT 'eigentuemer'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
  zugang uuid;
begin
  -- Erst anlegen, dann lesen: in einer einzigen Abfrage sähe das Lesen die eben angelegte Zeile noch nicht.
  zugang := (public.portal_zugang_anlegen(p_kontakt, p_objekt, p_rolle) ->> 'zugang_id')::uuid;
  select * into z from public.portal_zugaenge where id = zugang;
  select * into k from public.kontakte where id = p_kontakt;
  sprache := intern.mandat_sprache(k.sprache, k.mandant);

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
$function$;

CREATE OR REPLACE FUNCTION public.portal_vertrag_vorbereiten(p_token text, p_id uuid, p_fassung uuid, p_auswahl text[], p_bemerkung text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  spr := intern.mandat_sprache(o.sprache, o.mandant);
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
$function$;

select intern.mandatslogik_einrichten();
