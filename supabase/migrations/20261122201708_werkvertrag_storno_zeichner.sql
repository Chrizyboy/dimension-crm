-- Werkvertrag stornieren oder in den Papierkorb legen: in einem Mandat mit Zeichnenden nur sie
-- (Chris, 1.1.2027, Karte «Wähle, wer einen Werkvertrag stornieren oder löschen darf.»: «Nur du und Andreas»).
-- Anlass: Die unabhängige Prüfung fand, dass bei Halora nur die Zeichnenden freigeben und senden, aber jede Person
-- mit Zugriff einen Vertrag stornieren oder weglegen konnte, auch einen unterschriebenen.
-- Wer zeichnet, steht wie bisher in `einstellungen.werkvertrag.mandate.<m>.zeichner`; ohne Eintrag (Dimension)
-- bleibt alles, wie es war. Abläufe ohne angemeldete Person (Kundenportal, Zeitplan, Sicherung) sind nicht betroffen;
-- von selbst storniert oder löscht ohnehin keiner einen Werkvertrag.

/**
 * Stand eines Werkvertrags in einem Mandat mit Zeichnenden: «versendet» und «storniert» setzen nur sie.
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
  if new.status = 'unterschrieben' and old.status <> 'versendet'
     and coalesce(new.freigabe ->> 'stand', '') <> 'freigegeben' then
    raise exception using errcode = '42501', message = 'werkvertrag.freigabe_fehlt';
  end if;
  return new;
end
$$;

/** Papierkorb: Auch wer an `papierkorb_legen` vorbei direkt ändert, legt in einem solchen Mandat nichts weg. */
create or replace function intern.vertrag_papierkorb_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.geloescht_am is null and new.geloescht_am is not null and intern.vertrag_regel_an(new.mandant)
     and intern.meine_person_id() is not null and not intern.darf_vertrag_freigeben(new.mandant) then
    raise exception using errcode = '42501', message = 'werkvertrag.loeschen_nur_zeichner';
  end if;
  return new;
end
$$;
revoke all on function intern.vertrag_papierkorb_pruefen() from public, anon, authenticated;
drop trigger if exists vertrag_papierkorb on public.werkvertraege;
create trigger vertrag_papierkorb before update of geloescht_am on public.werkvertraege
  for each row execute function intern.vertrag_papierkorb_pruefen();

-- Die Sperre des Papierkorbs sagt dasselbe schon vor dem Versuch (unverändert bis auf den Zweig «werkvertraege»).
CREATE OR REPLACE FUNCTION intern.papierkorb_sperre(p_tabelle text, p_id uuid, p_zurueck boolean DEFAULT false)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'intern'
AS $function$
declare
  v_text text;
  v_zeit timestamptz;
begin
  if p_zurueck then
    -- Zusammengeführte Doppelte bleiben weg, sonst gäbe es den Kunden wieder zweimal.
    if p_tabelle = 'kontakte'
       and exists (select 1 from public.kontakte where id = p_id and zusammengefuehrt_in is not null) then
      return 'papierkorb.zusammengefuehrt';
    end if;
    -- Eine Zahlung kommt nicht auf eine inzwischen stornierte Rechnung zurück.
    if p_tabelle = 'rechnung_zahlungen'
       and exists (select 1 from public.rechnung_zahlungen z join public.rechnungen r on r.id = z.rechnung_id
                    where z.id = p_id and r.status = 'storniert') then
      return 'papierkorb.zahlung_storniert';
    end if;
    return null;
  end if;

  case p_tabelle
    when 'rechnungen' then
      select status into v_text from public.rechnungen where id = p_id;
      if v_text is not null and v_text <> 'entwurf' then return 'papierkorb.rechnung_stornieren'; end if;
    when 'bestellungen' then
      select status into v_text from public.bestellungen where id = p_id;
      if v_text is not null and v_text not in ('entwurf', 'storniert') then return 'papierkorb.bestellung_stornieren'; end if;
    when 'spesen', 'spesen_auszahlungen' then
      return 'papierkorb.spesen_stornieren';
    when 'rechnung_zahlungen' then
      -- Eine von Hand erfasste Zahlung ist ein Eintrag der Person, keine Buchung: sie darf in den Papierkorb
      -- (mit Rückgängig und Vermerk im Verlauf). Zahlungen aus AbaNinja und auf stornierten Rechnungen bleiben.
      if not exists (select 1 from public.rechnung_zahlungen z join public.rechnungen r on r.id = z.rechnung_id
                      where z.id = p_id and z.quelle = 'hand' and r.status <> 'storniert') then
        return 'papierkorb.gebucht';
      end if;
    when 'kreditor_zahlungen', 'firmenkarte_buchungen', 'lagerbewegungen', 'lagerbestand', 'zeiten_wochen' then
      return 'papierkorb.gebucht';
    when 'zeiten' then
      select exportiert_am into v_zeit from public.zeiten where id = p_id;
      if v_zeit is not null then return 'papierkorb.zeit_exportiert'; end if;
    when 'personen' then
      return 'papierkorb.person_deaktivieren';
    when 'ausgangskorb' then
      select status into v_text from public.ausgangskorb where id = p_id;
      if v_text = 'wird_gesendet' then return 'papierkorb.wird_gesendet'; end if;
    when 'werkvertraege' then
      -- In einem Mandat mit Zeichnenden entscheiden nur sie (auch über einen Entwurf, auch statt der Administration);
      -- sonst wie bisher: Unterschriebenes nur die Administration.
      select mandant, unterschrieben_am into v_text, v_zeit from public.werkvertraege where id = p_id;
      if intern.vertrag_regel_an(v_text) then
        if not intern.darf_vertrag_freigeben(v_text) then return 'werkvertrag.loeschen_nur_zeichner'; end if;
      elsif v_zeit is not null and not intern.hat_recht('admin') then
        return 'papierkorb.nur_admin';
      end if;
    when 'rapporte' then
      select abgeschlossen_am into v_zeit from public.rapporte where id = p_id;
      if v_zeit is not null and not intern.hat_recht('admin') then return 'papierkorb.nur_admin'; end if;
    else
      null;
  end case;
  return null;
end;
$function$;

/** Stand der Freigabe für die Akte; `darf` gilt auch für «Stornieren» und «In den Papierkorb». */
comment on function public.werkvertrag_freigabe(uuid) is
  'Stand der Freigabe eines Werkvertrags. «darf» heisst in einem Mandat mit Zeichnenden auch: darf stornieren und in den Papierkorb legen.';

select intern.mandatslogik_einrichten();
