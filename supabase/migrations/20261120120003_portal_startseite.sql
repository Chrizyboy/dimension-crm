-- Kundenportal Stufe 1 Teil 4 (Entscheid 0074): Startseite des Kunden aus dem CRM rechnen.
--
-- Je Vorhaben (Anfrage mit Offerte, Werkvertrag, Projekt, Anlage) sagt die Datenbank, wo es steht:
--   * `station` 0 bis 6 für die sechs Stationen Beratung, Offerte, Vertrag, Vorbereitung, Montage, Übergabe
--     (6 = alles erledigt, Anlage in Betrieb),
--   * `phase` und der Satz dazu (Wortlaut als Daten in `einstellungen.portal.phasen`, Deutsch und Französisch),
--   * `rueckmeldung`: wann wir uns sehen oder wann sich Halora meldet. Nur Daten, die im CRM stehen: Termin,
--     Offerte bis (Termin + `offerten.ziel_arbeitstage`), nächstes Nachfassen, Baubeginn. Nichts Erfundenes.
--   * `zustaendig`: wer bei Halora dafür zuständig ist.
-- Verlorene Offerten und Anfragen ohne Interesse erscheinen nicht. Nie Beträge, Marge oder interne Notizen.

update public.einstellungen
   set wert = jsonb_build_object(
         'rueckmeldung', jsonb_build_object('offerte', true),
         'phasen', jsonb_build_object(
           'anfrage', jsonb_build_object(
             'de', 'Vielen Dank für Ihre Anfrage. Wir melden uns für einen Termin bei Ihnen.',
             'fr', 'Merci pour votre demande. Nous vous contactons pour fixer un rendez-vous.'),
           'termin_vereinbart', jsonb_build_object(
             'de', 'Wir freuen uns auf den Termin bei Ihnen.',
             'fr', 'Nous nous réjouissons de notre rendez-vous chez vous.'),
           'offerte_in_arbeit', jsonb_build_object(
             'de', 'Vielen Dank für das Gespräch. Wir erstellen Ihre persönliche Offerte.',
             'fr', 'Merci pour l’entretien. Nous préparons votre offre personnelle.'),
           'offerte_gesendet', jsonb_build_object(
             'de', 'Ihre Offerte ist bei Ihnen. Sie haben sie per E-Mail erhalten.',
             'fr', 'Votre offre vous est parvenue. Vous l’avez reçue par e-mail.'),
           'offerte_bereit', jsonb_build_object(
             'de', 'Ihre Offerte ist bereit.',
             'fr', 'Votre offre est prête.'),
           'vertrag_in_arbeit', jsonb_build_object(
             'de', 'Vielen Dank für Ihren Auftrag. Wir bereiten Ihren Werkvertrag vor.',
             'fr', 'Merci pour votre commande. Nous préparons votre contrat d’entreprise.'),
           'vertrag_bereit', jsonb_build_object(
             'de', 'Ihr Werkvertrag ist bereit.',
             'fr', 'Votre contrat d’entreprise est prêt.'),
           'vorbereitung', jsonb_build_object(
             'de', 'Ihr Auftrag ist bestätigt. Wir bereiten die Montage vor.',
             'fr', 'Votre commande est confirmée. Nous préparons le montage.'),
           'montage_geplant', jsonb_build_object(
             'de', 'Ihr Auftrag ist bestätigt. Der Montagetermin steht fest.',
             'fr', 'Votre commande est confirmée. La date du montage est fixée.'),
           'montage', jsonb_build_object(
             'de', 'Die Arbeiten an Ihrem Haus haben begonnen.',
             'fr', 'Les travaux chez vous ont commencé.'),
           'abnahme', jsonb_build_object(
             'de', 'Die Montage ist abgeschlossen. Als Nächstes folgt die Inbetriebnahme.',
             'fr', 'Le montage est terminé. La mise en service est la prochaine étape.'),
           'in_betrieb', jsonb_build_object(
             'de', 'Ihre Anlage ist in Betrieb.',
             'fr', 'Votre installation est en service.'))
       ) || wert
 where schluessel = 'portal';

/**
 * Alle Vorhaben eines Zugangs mit Station, Phase, Satz, Rückmeldung und zuständiger Person. Eine Stelle rechnet das,
 * Portal und Vorschau im CRM zeigen dasselbe.
 */
create or replace function intern.portal_vorgaenge_fuer(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  z public.portal_zugaenge;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ziel integer := coalesce((select (wert ->> 'ziel_arbeitstage')::integer from public.einstellungen where schluessel = 'offerten'), 5);
  heute date := (now() at time zone 'Europe/Zurich')::date;
  r record;
  erg jsonb := '[]'::jsonb;
  phase text;
  station integer;
  rueck jsonb;
  objekt uuid;
  bis date;
  betreuer uuid;
begin
  select * into z from public.portal_zugaenge where id = p_zugang and geloescht_am is null;
  if not found then return erg; end if;
  select k.betreuer_id into betreuer from public.kontakte k where k.id = z.kontakt_id;
  for r in
    select v.id as v_id, v.objekt_id as v_objekt, v.stufe, v.termin_am, v.zur_offerte_am, v.interesse, v.zustaendig,
           v.erstellt_am as v_am,
           o.id as o_id, o.status as o_status, o.titel as o_titel, o.nachfassen_am, o.verantwortlich_id as o_person,
           p.id as p_id, p.titel as p_titel, p.bau_status, p.baubeginn, p.unterzeichnet_am, p.objekt_id as p_objekt,
           p.verantwortlich_id as p_person, p.erstellt_am as p_am,
           w.id as w_id, w.status as w_status, a.ibn_am
      from (
        select v.id as v_id, null::uuid as p_id from public.verkaufschancen v
         where v.kontakt_id = z.kontakt_id and v.mandant = z.mandant and v.geloescht_am is null
        union all
        -- Projekte ohne Anfrage (zum Beispiel übernommene Aufträge).
        select null::uuid, p.id from public.projekte p
         where p.kontakt_id = z.kontakt_id and p.mandant = z.mandant and p.geloescht_am is null and p.verkaufschance_id is null
           and not exists (select 1 from public.offerten o2 where o2.id = p.offerte_id and o2.verkaufschance_id is not null)
      ) q
      left join public.verkaufschancen v on v.id = q.v_id
      left join lateral (
        select o.* from public.offerten o
         where v.id is not null and o.verkaufschance_id = v.id and o.geloescht_am is null and o.status <> 'archiviert'
         order by (o.status = 'angenommen') desc, (o.status = 'offeriert') desc, o.erstellt_am desc limit 1) o on true
      left join lateral (
        select p.* from public.projekte p
         where p.geloescht_am is null and (p.id = q.p_id or p.verkaufschance_id = v.id or p.offerte_id = o.id)
         order by p.erstellt_am desc limit 1) p on true
      left join lateral (
        select w.* from public.werkvertraege w
         where w.geloescht_am is null and w.status <> 'storniert' and (w.projekt_id = p.id or w.offerte_id = o.id)
         order by w.erstellt_am desc limit 1) w on true
      left join lateral (
        select a.ibn_am from public.anlagen a
         where a.projekt_id = p.id and a.geloescht_am is null order by a.ibn_am desc nulls last limit 1) a on true
     order by coalesce(p.erstellt_am, v.erstellt_am) desc
  loop
    objekt := coalesce(r.p_objekt, r.v_objekt);
    -- Nur Vorhaben an Gebäuden, für die der Zugang eine gültige Rolle hat.
    continue when objekt is not null and not exists (
      select 1 from public.portal_rollen x
       where x.zugang_id = z.id and x.objekt_id = objekt and x.geloescht_am is null
         and (x.gueltig_bis is null or x.gueltig_bis >= current_date));
    -- Was nicht zustande kam, zeigt das Portal nicht.
    continue when r.p_id is null and (r.o_status = 'verloren' or r.stufe = 'kein_interesse'
                                      or (r.stufe = 'abgeschlossen' and r.o_id is null));
    rueck := null;
    if r.ibn_am is not null or r.bau_status = 'fertig' then
      phase := 'in_betrieb'; station := 6;
    elsif r.bau_status = 'ibn' then
      phase := 'abnahme'; station := 5;
    elsif r.bau_status = 'terminiert' and r.baubeginn is not null and r.baubeginn <= heute then
      phase := 'montage'; station := 4;
    elsif r.bau_status = 'terminiert' and r.baubeginn is not null then
      phase := 'montage_geplant'; station := 3;
      rueck := jsonb_build_object('art', 'montage', 'am', r.baubeginn);
    -- Gibt es einen Werkvertrag, zählt nur sein Stand: `projekte.unterzeichnet_am` setzt das CRM schon beim Anlegen
    -- des Auftrags, das wäre für den Kunden zu früh. Ohne Werkvertrag (übernommene Aufträge) gilt das Datum.
    elsif r.w_status = 'unterschrieben' or (r.w_id is null and r.unterzeichnet_am is not null) then
      phase := 'vorbereitung'; station := 3;
    elsif r.w_id is not null or r.o_status = 'angenommen' or r.p_id is not null then
      station := 2;
      phase := case when exists (
                 select 1 from public.dokument_fassungen f
                  where f.art = 'werkvertrag' and f.bezug_id = r.w_id and f.freigegeben_am is not null
                    and f.zurueckgezogen_am is null and f.geloescht_am is null)
               then 'vertrag_bereit' else 'vertrag_in_arbeit' end;
    elsif r.o_status = 'offeriert' then
      station := 1;
      phase := case when exists (
                 select 1 from public.dokument_fassungen f
                  where f.art = 'offerte' and f.bezug_id = r.o_id and f.freigegeben_am is not null
                    and f.zurueckgezogen_am is null and f.geloescht_am is null)
               then 'offerte_bereit' else 'offerte_gesendet' end;
      if r.nachfassen_am is not null and r.nachfassen_am >= heute then
        rueck := jsonb_build_object('art', 'melden', 'am', r.nachfassen_am);
      end if;
    elsif r.o_id is not null or r.stufe = 'zur_offerte' or (r.termin_am is not null and r.termin_am < now()) then
      phase := 'offerte_in_arbeit'; station := 1;
      if coalesce((cfg -> 'rueckmeldung' ->> 'offerte')::boolean, false) then
        bis := intern.arbeitstage_plus(
          coalesce(r.zur_offerte_am, (r.termin_am at time zone 'Europe/Zurich')::date, (r.v_am at time zone 'Europe/Zurich')::date), ziel);
        rueck := jsonb_build_object('art', 'melden', 'am', bis, 'spaetestens', true, 'ueberfaellig', bis < heute);
      end if;
    elsif r.termin_am is not null then
      phase := 'termin_vereinbart'; station := 0;
      rueck := jsonb_build_object('art', 'treffen', 'am', r.termin_am);
    else
      phase := 'anfrage'; station := 0;
    end if;
    erg := erg || jsonb_build_object(
      'id', coalesce(r.p_id, r.v_id), 'objekt_id', objekt, 'station', station, 'phase', phase,
      'titel', coalesce(nullif(trim(r.p_titel), ''), nullif(trim(r.o_titel), ''), (
        select string_agg(case when z.sprache = 'fr' then coalesce(a.text_fr, a.text_de) else a.text_de end, ', ' order by a.reihenfolge)
          from public.auswahlwerte a where a.liste = 'interesse' and a.schluessel = any (r.interesse))),
      'satz', coalesce(cfg -> 'phasen' -> phase ->> z.sprache, cfg -> 'phasen' -> phase ->> 'de'),
      'rueckmeldung', rueck,
      -- Im Auftrag die Projektleitung, davor die Betreuung des Kunden oder wer die Anfrage führt (nie der Innendienst,
      -- der die Offerte ausarbeitet: den kennt der Kunde nicht).
      'zustaendig', (
        select jsonb_build_object('name', x.name) from public.personen x
         where x.aktiv and x.geloescht_am is null
           and (x.id = r.p_person or x.id = betreuer or x.kuerzel = r.zustaendig or x.id = r.o_person)
         order by (x.id = r.p_person) desc, (x.id = betreuer) desc, (x.kuerzel = r.zustaendig) desc limit 1),
      'offerte_id', r.o_id, 'werkvertrag_id', r.w_id);
  end loop;
  return erg;
end
$$;

/** Die ganze Kundensicht: Person, Gebäude, «Bisher erledigt», Dokumente und die Vorhaben mit ihrem Stand. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang) || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
$$;

create or replace function public.portal_sicht(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return intern.portal_sicht_ganz(intern.portal_sitzung(p_token));
end
$$;
revoke execute on function public.portal_sicht(text) from public, anon, authenticated;
grant execute on function public.portal_sicht(text) to service_role;

create or replace function public.portal_vorschau(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  if not exists (select 1 from public.portal_zugaenge where id = p_zugang and geloescht_am is null) then
    raise exception using errcode = 'P0002', message = 'portal.zugang_unbekannt';
  end if;
  return intern.portal_sicht_ganz(p_zugang);
end
$$;
revoke execute on function public.portal_vorschau(uuid) from public, anon;
grant execute on function public.portal_vorschau(uuid) to authenticated;

select intern.mandatslogik_einrichten();
