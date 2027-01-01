-- Prüfung 1.1.2027 (Runde 4, B3): Der Ausgangskorb sagt «Nach dem Senden steht die Offerte auf ‹versendet›»,
-- die Offerte blieb aber «in Arbeit», ohne Datum und ohne Nachfassen. Wie bei der Bestell-Mail
-- (gesendet = bestellt) gilt jetzt: Offert-Mail gesendet = Offerte versendet, mit dem Sendedatum.
-- Nur Offerten, die noch in Arbeit sind; entschiedene oder schon versendete bleiben, wie sie sind.

/** Ist die Offert-Mail gesendet, steht die Offerte auf «Offeriert» (Trigger offerte_vor_senden setzt Nachfassen). */
create or replace function intern.offerte_mail_gesendet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    update public.offerten
       set status = 'offeriert', entscheid = null,
           angebot_am = coalesce(new.gesendet_am::date, current_date)
     where id = new.offerte_id and status = 'in_arbeit' and geloescht_am is null;
  exception when others then
    -- Die Mail ist schon draussen: ein Fehler hier darf den Versand nie zurückrollen (sonst ginge sie nochmals).
    raise warning 'offerte_mail_gesendet: %', sqlerrm;
  end;
  return null;
end
$$;

create trigger offerte_mail_gesendet after update of status on public.ausgangskorb
  for each row when (new.art = 'offerte' and new.offerte_id is not null
                     and new.status = 'gesendet' and old.status is distinct from 'gesendet')
  execute function intern.offerte_mail_gesendet();

select intern.mandatslogik_einrichten();
