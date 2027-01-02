-- Vom Kunden unterschriebener Werkvertrag: in einem Mandat mit Zeichnenden ändern ihn nur noch sie
-- (Chris, 2.1.2027, Karte «Wähle, wer einen vom Kunden unterschriebenen Werkvertrag noch ändern darf.»:
-- «Nur du und Andreas»).
-- Anlass: Die unabhängige Nachprüfung fand, dass eine Person ohne Zeichnungsrecht über «Auftrag ändern» die
-- Zahlungsbedingung eines unterschriebenen Vertrags von 50/30/20 auf 70/30 stellen konnte. Das Kundenportal nannte
-- der Kundin danach eine andere Anzahlung als ihr unterschriebenes Dokument.
-- Wer zeichnet, steht wie bisher in `einstellungen.werkvertrag.mandate.<m>.zeichner`; ohne Eintrag (Dimension)
-- bleibt alles, wie es war. Abläufe ohne angemeldete Person (Kundenportal, Zeitplan, Sicherung) sind nicht betroffen.

/**
 * Stand eines Werkvertrags in einem Mandat mit Zeichnenden: «versendet» und «storniert» setzen nur sie, und einen
 * unterschriebenen Vertrag nimmt niemand sonst auf einen anderen Stand zurück.
 * «Unterschrieben» kann jede Person eintragen, aber nur bei einem Vertrag, der freigegeben oder schon versendet ist:
 * Sonst gälte ein Vertrag als geschlossen, den niemand von den Zeichnenden gesehen hat.
 */
create or replace function intern.vertrag_status_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status or not intern.vertrag_regel_an(new.mandant)
     or intern.meine_person_id() is null or intern.darf_vertrag_freigeben(new.mandant) then
    return new;
  end if;
  if new.status = 'versendet' then
    raise exception using errcode = '42501', message = 'werkvertrag.nur_zeichner';
  end if;
  if new.status = 'storniert' then
    raise exception using errcode = '42501', message = 'werkvertrag.storno_nur_zeichner';
  end if;
  if old.status = 'unterschrieben' then
    raise exception using errcode = '42501', message = 'werkvertrag.aendern_nur_zeichner';
  end if;
  if new.status = 'unterschrieben' and old.status <> 'versendet'
     and coalesce(new.freigabe ->> 'stand', '') <> 'freigegeben' then
    raise exception using errcode = '42501', message = 'werkvertrag.freigabe_fehlt';
  end if;
  return new;
end
$$;

/**
 * Was im unterschriebenen Vertrag steht (Preis, Inhalt, Zahlungsbedingung, Sprache, Fassung, Datum und Angaben der
 * Unterschrift), ändern in einem Mandat mit Zeichnenden nur sie: auch wer an «Auftrag ändern» vorbei direkt schreibt.
 * Notiz, abgelegtes PDF, Projekt und Papierkorb gehören nicht dazu (dafür gelten die eigenen Regeln).
 */
create or replace function intern.vertrag_unterschrieben_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status <> 'unterschrieben' or new.status <> 'unterschrieben' or not intern.vertrag_regel_an(new.mandant)
     or intern.meine_person_id() is null or intern.darf_vertrag_freigeben(new.mandant) then
    return new;
  end if;
  if new.betrag_rappen is distinct from old.betrag_rappen or new.angaben is distinct from old.angaben
     or new.konditionen is distinct from old.konditionen or new.sprache is distinct from old.sprache
     or new.version is distinct from old.version or new.unterschrieben_am is distinct from old.unterschrieben_am
     or new.unterschrift is distinct from old.unterschrift then
    raise exception using errcode = '42501', message = 'werkvertrag.aendern_nur_zeichner';
  end if;
  return new;
end
$$;
revoke all on function intern.vertrag_unterschrieben_pruefen() from public, anon, authenticated;
drop trigger if exists vertrag_unterschrieben on public.werkvertraege;
create trigger vertrag_unterschrieben before update on public.werkvertraege
  for each row execute function intern.vertrag_unterschrieben_pruefen();

-- «Auftrag ändern» (unverändert bis auf die Prüfung vor dem Speichern und den Vermerk).
CREATE OR REPLACE FUNCTION public.auftrag_erstellen(p_offerte uuid, p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  o public.offerten;
  std uuid;
  spr text;
  kond text := coalesce(nullif(p ->> 'kondition', ''), 'normal');
  zahlung jsonb;
  wert bigint := nullif(p ->> 'vertragswert_rappen', '')::bigint;
  unterz date := coalesce(nullif(p ->> 'unterzeichnet_am', '')::date, current_date);
  -- Ohne «angaben» bleiben die gespeicherten Texte (z. B. Aufruf aus einer Online-Annahme).
  ang jsonb := case when p ? 'angaben' then intern.werkvertrag_angaben(p -> 'angaben') end;
  pr public.projekte;
  wv public.werkvertraege;
  fest public.werkvertraege;
  geaendert boolean := false;
  firma uuid;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if o.status in ('verloren', 'archiviert') then raise exception using message = 'auftrag.offerte_verloren'; end if;
  if wert is null or wert <= 0 then raise exception using message = 'auftrag.wert_fehlt'; end if;
  zahlung := jsonb_strip_nulls(jsonb_build_object('kondition', kond,
               'anzahlung_rappen', case when kond = 'anzahlung' then nullif(p ->> 'anzahlung_rappen', '')::bigint end,
               'raten', case when kond = 'eigene' then p -> 'raten' end));
  -- Prüft die Bedingung, bevor etwas gespeichert wird (z. B. Anzahlung fehlt).
  perform 1 from public.zahlungsplan_vorschlag(wert, zahlung, 'de', unterz);
  std := coalesce(nullif(p ->> 'standort_id', '')::uuid, o.standort_id);
  spr := coalesce(nullif(p ->> 'sprache', ''), (select sprache from public.standorte where id = std), o.sprache);
  select firma_id into firma from public.standorte where id = std;
  -- Der Standort gehört zu Dimension Solaire; im Mandat Halora ist die Firma des Mandats Vertragspartnerin.
  firma := intern.firma_im_mandat(firma, o.mandant);

  update public.offerten set status = 'angenommen', entscheid = 'angenommen',
         entscheid_am = coalesce(entscheid_am, unterz), entscheid_von = intern.mein_vorname()
   where id = o.id;

  select * into pr from public.projekte where offerte_id = o.id and geloescht_am is null order by erstellt_am desc limit 1;
  -- Hat der Kunde den Werkvertrag unterschrieben, stehen Preis und Zahlungsbedingung fest. In einem Mandat mit
  -- Zeichnenden ändern sie danach nur diese (Chris, 2.1.2027); mit gleichen Werten (z. B. nur ein anderer Standort)
  -- speichern weiterhin alle. Abläufe ohne angemeldete Person (Unterschrift im Kundenportal) sind nicht betroffen.
  select * into fest from public.werkvertraege
   where offerte_id = o.id and geloescht_am is null and status = 'unterschrieben' order by erstellt_am desc limit 1;
  if fest.id is not null and (wert is distinct from fest.betrag_rappen
       or zahlung is distinct from coalesce(fest.angaben -> 'zahlung',
            jsonb_build_object('kondition', coalesce(pr.zahlungskonditionen, 'normal')))) then
    if intern.vertrag_regel_an(o.mandant) and intern.meine_person_id() is not null
       and not intern.darf_vertrag_freigeben(o.mandant) then
      raise exception using errcode = '42501', message = 'werkvertrag.aendern_nur_zeichner';
    end if;
    geaendert := true;
  end if;

  if pr.id is null then
    insert into public.projekte (nummer, kontakt_id, objekt_id, offerte_id, verkaufschance_id, titel, status, standort_id,
                                 verantwortlich_id, unterzeichnet_am, vertragswert_rappen, vertrag_sprache, zahlungskonditionen,
                                 ablauf_vorlage_id)
    values (case when exists (select 1 from public.projekte where nummer = o.nummer) then o.nummer || '-A' else o.nummer end,
            o.kontakt_id, o.objekt_id, o.id, o.verkaufschance_id, o.titel, 'auftrag', std,
            o.verantwortlich_id, unterz, wert, spr, kond, intern.ablauf_fuer_offerte(o))
    returning * into pr;
  else
    update public.projekte set standort_id = std, unterzeichnet_am = unterz, vertragswert_rappen = wert,
           vertrag_sprache = spr, zahlungskonditionen = kond,
           ablauf_vorlage_id = coalesce(ablauf_vorlage_id, intern.ablauf_fuer_offerte(o))
     where id = pr.id returning * into pr;
  end if;

  if not exists (select 1 from public.zahlungsplan z where z.projekt_id = pr.id and z.geloescht_am is null
                  and (z.rechnung_nr is not null or z.bezahlt_am is not null or z.abaninja_id is not null
                       or exists (select 1 from public.rechnungen r where r.zahlungsplan_id = z.id
                                     and r.geloescht_am is null and r.status <> 'storniert'))) then
    -- Papierkorb statt Löschen: der alte Plan bleibt nachvollziehbar.
    update public.zahlungsplan set geloescht_am = now() where projekt_id = pr.id and geloescht_am is null;
    insert into public.zahlungsplan (projekt_id, bezeichnung, betrag_rappen, faellig_am)
    select pr.id, z.bezeichnung, z.betrag_rappen, z.faellig_am
      from public.zahlungsplan_vorschlag(wert, zahlung, spr, unterz, pr.baubeginn) z order by z.nr;
  end if;

  if coalesce((p ->> 'werkvertrag')::boolean, true) then
    select * into wv from public.werkvertraege
     where offerte_id = o.id and geloescht_am is null and status <> 'storniert' order by erstellt_am desc limit 1;
    if wv.id is null then
      insert into public.werkvertraege (nummer, offerte_id, projekt_id, kontakt_id, firma_id, sprache, betrag_rappen,
                                        status, erstellt_datum, notiz, angaben)
      values (case when exists (select 1 from public.werkvertraege where nummer = o.nummer)
                   then o.nummer || '-' || (select count(*) + 1 from public.werkvertraege where nummer like o.nummer || '%')
                   else o.nummer end,
              -- Die Zahlungsbedingung steht in angaben.zahlung; die Notiz bleibt für Menschen (war «40_30_30»).
              o.id, pr.id, o.kontakt_id, firma, spr, wert, 'erstellt', current_date, null,
              coalesce(ang, '{}') || jsonb_build_object('zahlung', zahlung));
    elsif wv.status in ('entwurf', 'erstellt', 'versendet') then
      ang := coalesce(ang, intern.werkvertrag_angaben(wv.angaben)) || jsonb_build_object('zahlung', zahlung);
      update public.werkvertraege
         set projekt_id = pr.id, firma_id = firma, sprache = spr, betrag_rappen = wert,
             notiz = case when notiz in (select a.schluessel from public.auswahlwerte a where a.liste = 'zahlungskondition')
                          then null else notiz end,
             angaben = ang,
             version = case when wv.status = 'versendet' or betrag_rappen is distinct from wert
                              or sprache is distinct from spr or angaben is distinct from ang
                            then version + 1 else version end,
             status = 'erstellt', versendet_am = null, erstellt_datum = current_date
       where id = wv.id;
    end if;
  end if;

  perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, pr.id,
    format(case when geaendert
                then 'Auftrag nach der Unterschrift des Kunden geändert: %s · %s inkl. MWST (das unterschriebene Dokument bleibt)'
                else 'Auftrag erstellt: %s · %s inkl. MWST' end, o.nummer, intern.chf_text(wert::bigint)),
    jsonb_build_object('offerte_id', o.id, 'projekt_id', pr.id, 'kondition', kond, 'meilenstein', true));
  return pr.id;
end
$function$;

select intern.mandatslogik_einrichten();
