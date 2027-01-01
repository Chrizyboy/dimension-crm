-- Prüfung 1.1.2027 (Runde 4, B3): Der Ausgangskorb sagt «Nach dem Senden steht die Offerte auf ‹versendet›»,
-- die Offerte blieb aber «in Arbeit», ohne Datum und ohne Nachfassen. Wie bei der Bestell-Mail
-- (gesendet = bestellt) gilt jetzt: Offert-Mail gesendet = Offerte versendet, mit dem Sendedatum.
-- Nur Offerten, die noch in Arbeit sind; entschiedene oder schon versendete bleiben, wie sie sind.

/** Ist die Offert-Mail gesendet, steht die Offerte auf «Offeriert» (Trigger offerte_vor_senden setzt Nachfassen). */
create or replace function intern.offerte_mail_gesendet() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o public.offerten;
  v_tag date := coalesce((new.gesendet_am at time zone 'Europe/Zurich')::date, current_date);
  v_hinweis text;
begin
  select * into o from public.offerten where id = new.offerte_id and status = 'in_arbeit' and geloescht_am is null;
  if not found then return null; end if;
  -- Braucht die Offerte eine Freigabe, setzt der Versand sie nicht still auf «Offeriert» (auch nicht vom Zeitplan).
  if o.freigabe is null and intern.offerte_freigabe_grund(o) is not null then
    v_hinweis := 'Offert-Mail gesendet, die Offerte wartet aber noch auf die Freigabe: Stand bitte prüfen.';
  else
    begin
      update public.offerten set status = 'offeriert', entscheid = null, angebot_am = v_tag where id = o.id;
    exception when others then
      -- Die Mail ist schon draussen: ein Fehler hier darf den Versand nie zurückrollen (sonst ginge sie nochmals).
      raise warning 'offerte_mail_gesendet: %', sqlerrm;
      v_hinweis := 'Offert-Mail gesendet, der Stand «Versendet» liess sich nicht setzen: bitte von Hand setzen.';
    end;
  end if;
  if v_hinweis is not null then
    begin
      insert into public.aktivitaeten (art, text, kontakt_id, verkaufschance_id, offerte_id)
      values ('notiz', v_hinweis, new.kontakt_id, coalesce(new.verkaufschance_id, o.verkaufschance_id), o.id);
    exception when others then
      raise warning 'offerte_mail_gesendet (Verlauf): %', sqlerrm;
    end;
  end if;
  return null;
end
$$;

create trigger offerte_mail_gesendet after update of status on public.ausgangskorb
  for each row when (new.art = 'offerte' and new.offerte_id is not null
                     and new.status = 'gesendet' and old.status is distinct from 'gesendet')
  execute function intern.offerte_mail_gesendet();

select intern.mandatslogik_einrichten();
