-- Kundenportal Stufe 1 Teil 10 (Entscheid 0074): der Termin bei der Kundin zu Hause.
--
--   * Das Portal zeigt den vereinbarten Termin (wann, wie lange, wer kommt, wo), wie er abläuft und was die Kundin
--     vorbereiten kann. Ablauf und Vorbereitung je Bereich sind Daten in einstellungen.portal.termin.
--   * Die Kundin kann den Termin bestätigen («Ich bin da») oder um einen anderen bitten. Beides gilt für genau
--     diesen Termin (Anfrage + Zeitpunkt): Wurde er inzwischen verschoben, lehnt die Datenbank ab und das Portal
--     zeigt den neuen Stand.
--   * «Passt nicht» ist ein Wunsch, kein Selbst-Umbuchen: Es entsteht eine Aufgabe für die Person, die zum Termin
--     kommt, dazu Glocke und Eintrag im Verlauf der Anfrage. Der Wunsch steht im Portal unter «Ihre Fragen und
--     Meldungen» mit Rückmeldetag. Setzt Halora im CRM den neuen Termin, ist der Wunsch damit beantwortet und die
--     Aufgabe erledigt, ohne weiteren Klick.

update public.einstellungen
   set wert = jsonb_build_object('termin', jsonb_build_object(
     'ablauf', jsonb_build_object(
       'de', 'Wir schauen uns Ihr Gebäude gemeinsam an, besprechen Ihre Wünsche und beantworten Ihre Fragen. Danach erstellen wir Ihre Offerte.',
       'fr', 'Nous examinons votre bâtiment ensemble, discutons de vos souhaits et répondons à vos questions. Nous préparons ensuite votre offre.'),
     -- Je Bereich (Auswahlliste «interesse»): was die Kundin bereitlegen kann. «upload» verweist auf «Unterlagen für
     -- uns»; ist so eine Datei schon da, hakt das Portal die Zeile ab.
     'vorbereitung', jsonb_build_object(
       'pv', jsonb_build_array(
         jsonb_build_object('de', 'Ihre letzte Stromrechnung (Jahresverbrauch)', 'fr', 'Votre dernière facture d’électricité (consommation annuelle)', 'upload', 'stromrechnung'),
         jsonb_build_object('de', 'Zugang zum Zählerkasten und zum Estrich', 'fr', 'Accès au tableau électrique et aux combles')),
       'batterie', jsonb_build_array(
         jsonb_build_object('de', 'Ihre letzte Stromrechnung (Jahresverbrauch)', 'fr', 'Votre dernière facture d’électricité (consommation annuelle)', 'upload', 'stromrechnung'),
         jsonb_build_object('de', 'Zugang zum Zählerkasten', 'fr', 'Accès au tableau électrique')),
       'wallbox', jsonb_build_array(
         jsonb_build_object('de', 'Zugang zum Zählerkasten und zum Parkplatz', 'fr', 'Accès au tableau électrique et à la place de parc')),
       'waermepumpe', jsonb_build_array(
         jsonb_build_object('de', 'Zugang zum Heizungsraum', 'fr', 'Accès au local de chauffage'),
         jsonb_build_object('de', 'Verbrauch von Öl, Gas oder Strom der letzten zwei Jahre', 'fr', 'Consommation de mazout, de gaz ou d’électricité des deux dernières années')),
       'dach', jsonb_build_array(
         jsonb_build_object('de', 'Zugang zum Estrich', 'fr', 'Accès aux combles'),
         jsonb_build_object('de', 'Pläne des Hauses, falls vorhanden', 'fr', 'Plans de la maison, si disponibles')),
       'klima', jsonb_build_array(
         jsonb_build_object('de', 'Welche Räume Sie kühlen möchten', 'fr', 'Les pièces que vous souhaitez climatiser'))))) || wert
 where schluessel = 'portal';

create table public.portal_termine (
  id uuid primary key default gen_random_uuid(),
  verkaufschance_id uuid not null references public.verkaufschancen (id),
  -- Genau dieser Zeitpunkt. Wird der Termin verschoben, gilt für den neuen nichts davon.
  termin_am timestamptz not null,
  kontakt_id uuid not null references public.kontakte (id),
  bestaetigt_am timestamptz,
  bestaetigt_von uuid references public.portal_zugaenge (id),
  -- Der Wunsch nach einem anderen Termin (eine Nachricht in portal_anliegen).
  verschieben_anliegen_id uuid references public.portal_anliegen (id),
  unique (verkaufschance_id, termin_am)
);
select intern.richte_fachtabelle_ein('portal_termine');
select intern.richte_mandat_ein('portal_termine');
-- Schreiben nur über die Funktionen unten.
drop policy if exists anlegen on public.portal_termine;
drop policy if exists aendern on public.portal_termine;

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
    'portal_anliegen', 'portal_uploads', 'portal_termine'
  ]::text[]
$$;

/** «12.01.2027, 14.00 Uhr» bzw. «12.01.2027 à 14 h 00», in Schweizer Zeit. */
create or replace function intern.portal_zeitpunkt(p_am timestamptz, p_sprache text) returns text
language sql stable set search_path = '' as $$
  select case when p_sprache = 'fr'
    then to_char(p_am at time zone 'Europe/Zurich', 'DD.MM.YYYY "à" FMHH24 "h" MI')
    else to_char(p_am at time zone 'Europe/Zurich', 'DD.MM.YYYY, HH24.MI "Uhr"') end
$$;

/**
 * Die Anfrage zu einem Termin, wenn der Zugang sie sehen darf (eigener Kontakt, Rolle am Gebäude) und der Termin
 * noch bevorsteht. Sonst keine Zeile.
 */
create or replace function intern.portal_termin_lead(p_zugang uuid, p_termin uuid) returns public.verkaufschancen
language sql stable security definer set search_path = '' as $$
  select v.* from public.verkaufschancen v
    join public.portal_zugaenge z on z.id = p_zugang and z.geloescht_am is null
   where v.id = p_termin and v.kontakt_id = z.kontakt_id and v.mandant = z.mandant and v.geloescht_am is null
     and v.stufe = 'termin_vereinbart' and v.termin_am > now()
     and (v.objekt_id is null or exists (
            select 1 from public.portal_rollen r
             where r.zugang_id = z.id and r.objekt_id = v.objekt_id and r.geloescht_am is null
               and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())))
$$;

/** Die Kundin bestätigt genau diesen Termin. Nochmals aufgerufen ändert sich nichts. */
create or replace function public.portal_termin_bestaetigen(p_token text, p_termin uuid, p_am timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  v public.verkaufschancen := intern.portal_termin_lead(z_id, p_termin);
  neu boolean;
begin
  if v.id is null then raise exception using errcode = 'P0002', message = 'portal.termin_unbekannt'; end if;
  -- Die Kundin hat einen Zeitpunkt gesehen, der nicht mehr gilt: nichts bestätigen, das Portal zeigt den neuen.
  if p_am is null or v.termin_am <> p_am then
    raise exception using errcode = 'P0001', message = 'portal.termin_geaendert';
  end if;
  insert into public.portal_termine (verkaufschance_id, termin_am, kontakt_id, bestaetigt_am, bestaetigt_von, mandant)
  values (v.id, v.termin_am, v.kontakt_id, now(), z_id, v.mandant)
  on conflict (verkaufschance_id, termin_am) do update
     set bestaetigt_am = now(), bestaetigt_von = excluded.bestaetigt_von
   where public.portal_termine.bestaetigt_am is null
  returning true into neu;
  if coalesce(neu, false) then
    perform intern.vermerke(v.kontakt_id, v.id, null,
      'Termin vom ' || intern.portal_zeitpunkt(v.termin_am, 'de') || ' im Kundenportal bestätigt', jsonb_build_object('portal', true));
    perform intern.portal_vermerk(z_id, 'kunde', 'termin_bestaetigt', jsonb_build_object('verkaufschance_id', v.id, 'termin_am', v.termin_am));
  end if;
  return jsonb_build_object('ok', true, 'doppelt', not coalesce(neu, false));
end
$$;
revoke execute on function public.portal_termin_bestaetigen(text, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.portal_termin_bestaetigen(text, uuid, timestamptz) to service_role;

/**
 * «Der Termin passt nicht»: ein Wunsch an Halora, kein Umbuchen. Legt genau eine Nachricht an (ID vom Gerät), die
 * Aufgabe dazu geht an die Person, die zum Termin kommt. Der Termin im CRM bleibt, bis Halora ihn verschiebt.
 */
create or replace function public.portal_termin_verschieben(p_token text, p_id uuid, p_termin uuid, p_am timestamptz, p_text text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  v public.verkaufschancen;
  v_text text := trim(coalesce(p_text, ''));
  v_name text;
  satz text;
  r jsonb;
  v_aufgabe uuid;
begin
  -- Dieselbe ID nochmals (Doppelklick, Funkloch): dieselbe Antwort, auch wenn der Termin inzwischen anders steht.
  if exists (select 1 from public.portal_anliegen a where a.id = p_id and a.zugang_id = z_id) then
    return public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', 'x', null, null);
  end if;
  v := intern.portal_termin_lead(z_id, p_termin);
  if v.id is null then raise exception using errcode = 'P0002', message = 'portal.termin_unbekannt'; end if;
  if p_am is null or v.termin_am <> p_am then
    raise exception using errcode = 'P0001', message = 'portal.termin_geaendert';
  end if;
  if char_length(v_text) < 2 or char_length(v_text) > 500 then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_text';
  end if;
  -- Ein Wunsch je Termin reicht: der zweite (anderes Gerät, andere Person) bekommt die Antwort des ersten.
  perform pg_advisory_xact_lock(hashtextextended('portal_termin:' || v.id, 0));
  if exists (select 1 from public.portal_termine t
              where t.verkaufschance_id = v.id and t.termin_am = v.termin_am and t.verschieben_anliegen_id is not null) then
    return jsonb_build_object('ok', true, 'doppelt', true, 'rueckmeldung_bis', (
      select a.rueckmeldung_bis from public.portal_termine t join public.portal_anliegen a on a.id = t.verschieben_anliegen_id
       where t.verkaufschance_id = v.id and t.termin_am = v.termin_am));
  end if;

  select * into z from public.portal_zugaenge where id = z_id;
  satz := case when z.sprache = 'fr'
    then 'Merci de déplacer mon rendez-vous du ' || intern.portal_zeitpunkt(v.termin_am, 'fr') || '. Ce qui me conviendrait mieux : ' || v_text
    else 'Bitte verschieben Sie meinen Termin vom ' || intern.portal_zeitpunkt(v.termin_am, 'de') || '. Mir passt besser: ' || v_text end;
  r := public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', satz, v.objekt_id, null);
  if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;

  select intern.kontaktname(k) into v_name from public.kontakte k where k.id = v.kontakt_id;
  select a.aufgabe_id into v_aufgabe from public.portal_anliegen a where a.id = p_id;
  update public.aufgaben
     set titel = left('Termin verschieben (Kundenportal): ' || v_name, 200),
         person_id = coalesce(v.tour_person_id, person_id), bezug_tabelle = 'verkaufschancen', bezug_id = v.id, wichtig = true
   where id = v_aufgabe;
  if v.tour_person_id is not null then
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel, popup)
    values (v.tour_person_id, 'info', 'Termin passt nicht: ' || v_name, 'Rendez-vous à déplacer : ' || v_name,
            left(satz, 300), left(satz, 300), '/sales?lead=' || v.id, true);
  end if;
  perform intern.vermerke(v.kontakt_id, v.id, null,
    'Kunde möchte den Termin vom ' || intern.portal_zeitpunkt(v.termin_am, 'de') || ' verschieben (Kundenportal): ' || v_text,
    jsonb_build_object('portal', true, 'anliegen_id', p_id));
  insert into public.portal_termine (verkaufschance_id, termin_am, kontakt_id, verschieben_anliegen_id, mandant)
  values (v.id, v.termin_am, v.kontakt_id, p_id, v.mandant)
  on conflict (verkaufschance_id, termin_am) do update set verschieben_anliegen_id = excluded.verschieben_anliegen_id;
  return r;
end
$$;
revoke execute on function public.portal_termin_verschieben(text, uuid, uuid, timestamptz, text) from public, anon, authenticated;
grant execute on function public.portal_termin_verschieben(text, uuid, uuid, timestamptz, text) to service_role;

/**
 * Halora setzt im CRM einen neuen Termin: Ein offener Wunsch «Termin passt nicht» zum alten Termin ist damit
 * beantwortet (der neue Zeitpunkt steht als Antwort im Portal) und die Aufgabe dazu erledigt. Direkt geschrieben und
 * nicht über aufgabe_erledigen, weil der Termin auch ohne angemeldete Person wechseln kann (Termin-Link).
 */
create or replace function intern.portal_termin_neu() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t record;
begin
  if new.termin_am is null or new.termin_am is not distinct from old.termin_am or old.termin_am is null then return null; end if;
  for t in
    select a.id, a.aufgabe_id, z.sprache
      from public.portal_termine pt
      join public.portal_anliegen a on a.id = pt.verschieben_anliegen_id and a.antwort is null and a.geloescht_am is null
      join public.portal_zugaenge z on z.id = a.zugang_id
     where pt.verkaufschance_id = new.id and pt.termin_am = old.termin_am
  loop
    update public.portal_anliegen
       set antwort = case when t.sprache = 'fr' then 'Votre nouveau rendez-vous : ' else 'Ihr neuer Termin: ' end
                     || intern.portal_zeitpunkt(new.termin_am, t.sprache) || '.',
           beantwortet_am = now(), beantwortet_von = intern.meine_person_id()
     where id = t.id;
    update public.aufgaben
       set erledigt_am = now(), erledigt_von = intern.meine_person_id(), erledigt_notiz = 'Neuer Termin gesetzt'
     where id = t.aufgabe_id and erledigt_am is null and geloescht_am is null;
  end loop;
  return null;
end
$$;
drop trigger if exists zz_portal_termin on public.verkaufschancen;
create trigger zz_portal_termin after update of termin_am on public.verkaufschancen
  for each row execute function intern.portal_termin_neu();

/** Für die Kundensicht: bevorstehende Termine mit Ablauf, Vorbereitung und dem Stand von Bestätigung und Wunsch. */
create or replace function intern.portal_termine_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('termine', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', v.id, 'art', 'beratung', 'am', v.termin_am, 'dauer_min', coalesce(v.termin_dauer_min, 60),
             'mit', (select x.name from public.personen x where x.id = v.tour_person_id and x.aktiv and x.geloescht_am is null),
             'ort', (select concat_ws(', ', nullif(trim(o.strasse), ''), nullif(trim(concat_ws(' ', o.plz, o.ort)), ''))
                       from public.objekte o where o.id = v.objekt_id),
             'bestaetigt', coalesce(pt.bestaetigt_am is not null, false),
             'verschieben', case when a.id is null then null else jsonb_build_object(
                'am', a.erstellt_am, 'rueckmeldung_bis', a.rueckmeldung_bis,
                'ueberfaellig', a.rueckmeldung_bis < intern.heute_zuerich()) end,
             'ablauf', coalesce(cfg.t -> 'ablauf' ->> z.sprache, cfg.t -> 'ablauf' ->> 'de'),
             'vorbereitung', coalesce((
                select jsonb_agg(jsonb_build_object(
                         'text', w.text, 'upload', w.upload,
                         'erledigt', w.upload is not null and exists (
                            select 1 from public.portal_uploads u
                             where u.kontakt_id = z.kontakt_id and u.art = w.upload and u.stand = 'da' and u.geloescht_am is null))
                         order by w.rang)
                  from (select distinct on (coalesce(p.wert ->> z.sprache, p.wert ->> 'de'))
                               coalesce(p.wert ->> z.sprache, p.wert ->> 'de') as text, p.wert ->> 'upload' as upload,
                               i.nr * 100 + p.nr as rang
                          from unnest(v.interesse) with ordinality i (schluessel, nr)
                          cross join lateral jsonb_array_elements(coalesce(cfg.t -> 'vorbereitung' -> i.schluessel, '[]'))
                                     with ordinality p (wert, nr)
                         order by coalesce(p.wert ->> z.sprache, p.wert ->> 'de'), i.nr * 100 + p.nr) w), '[]'::jsonb))
             order by v.termin_am)
      from public.portal_zugaenge z
      join public.verkaufschancen v on v.kontakt_id = z.kontakt_id and v.mandant = z.mandant
      cross join (select wert -> 'termin' as t from public.einstellungen where schluessel = 'portal') cfg
      left join public.portal_termine pt on pt.verkaufschance_id = v.id and pt.termin_am = v.termin_am and pt.geloescht_am is null
      left join public.portal_anliegen a on a.id = pt.verschieben_anliegen_id and a.antwort is null and a.geloescht_am is null
     where z.id = p_zugang and z.geloescht_am is null
       and (intern.portal_termin_lead(p_zugang, v.id)).id is not null), '[]'::jsonb))
$$;

/** Die ganze Kundensicht, jetzt mit den Terminen. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
$$;

select intern.mandatslogik_einrichten();
