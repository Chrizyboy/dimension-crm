-- Prüfrunde 5 (K5-06a): Der Zahlungsplan im Vertrag zeigte «fällig 11.01.» (10 Tage nach Unterschrift), die gestellte
-- Rechnung und das Kundenportal «31.01.» (Zahlungsfrist der Rechnung). Verbindlich ist die Rechnung (Chris 27.11.2026:
-- «Zahlungsdatum steht auf der Rechnung»). Sobald eine Rechnung zu einer Rate gestellt ist, übernimmt die Rate deren
-- Fälligkeit; so zeigen Vertrag, Rechnung und Portal dasselbe Datum.

create or replace function intern.rate_faellig_aus_rechnung()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if new.zahlungsplan_id is not null and new.faellig_am is not null and new.geloescht_am is null
     and new.status in ('gestellt', 'teilbezahlt', 'bezahlt') then
    update public.zahlungsplan set faellig_am = new.faellig_am
     where id = new.zahlungsplan_id and faellig_am is distinct from new.faellig_am;
  end if;
  return null;
end;
$function$;

revoke all on function intern.rate_faellig_aus_rechnung() from public;

drop trigger if exists zz_rate_faellig on public.rechnungen;
create trigger zz_rate_faellig after insert or update of status, faellig_am on public.rechnungen
  for each row execute function intern.rate_faellig_aus_rechnung();

-- Bestehende gestellte Rechnungen einmal nachziehen.
update public.zahlungsplan z set faellig_am = r.faellig_am
  from public.rechnungen r
 where r.zahlungsplan_id = z.id and r.faellig_am is not null and r.geloescht_am is null
   and r.status in ('gestellt', 'teilbezahlt', 'bezahlt') and z.faellig_am is distinct from r.faellig_am;

select intern.mandatslogik_einrichten();
