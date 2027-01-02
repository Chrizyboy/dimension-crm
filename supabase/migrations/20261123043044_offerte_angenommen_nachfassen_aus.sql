-- Prüfrunde 6 (Verkauf N10): Ist eine Offerte angenommen oder verloren, endet das automatische Nachfassen sofort.
-- Bisher wartete der Lauf bis zu seinem Prüf-Schritt und stand so lange als «Automatisch geplant: nachfassen» in
-- der Akte, obwohl der Vertrag schon unterschrieben war. Der Prüf-Schritt bleibt als Sicherung bestehen.

create or replace function intern.offerte_nachfassen_beenden() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  l record;
begin
  if new.status is not distinct from old.status or new.status not in ('angenommen', 'verloren') then return new; end if;
  for l in
    select x.id, x.schritt from public.automation_laeufe x
      join public.automationen a on a.id = x.automation_id
     where x.tabelle = 'offerten' and x.bezug_id = new.id and x.stand in ('laeuft', 'wartet')
       and a.ausloeser = 'offerte.gesendet'
  loop
    perform intern.automation_vermerk(l.id, l.schritt, 'pruefen', jsonb_build_object('ergebnis', 'uebersprungen',
      'meldung', 'erledigt_vorher', 'werte', jsonb_build_object('feld', 'offerte.stand', 'ist', new.status)));
    update public.automation_laeufe set stand = 'fertig', beendet_am = now(), nur_schritt = null where id = l.id;
  end loop;
  return new;
end
$$;

drop trigger if exists zz_nachfassen_aus on public.offerten;
create trigger zz_nachfassen_aus after update of status on public.offerten
  for each row execute function intern.offerte_nachfassen_beenden();

select intern.mandatslogik_einrichten();
