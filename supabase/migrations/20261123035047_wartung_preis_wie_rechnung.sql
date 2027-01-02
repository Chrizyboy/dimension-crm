-- Wartung: Preis inkl. MWST wie auf der Rechnung (Prüfrunde 6, N17, 02.01.2027). Der Vertrag zeigte CHF 377.25
-- (Total auf 5 Rappen gerundet), die Jahresrechnung CHF 377.27 (MWST auf den Rappen, wie jede Rechnung in Work).
-- Verbindlich ist die Rechnung: preis_rappen = Preis exkl. + MWST auf den Rappen genau, ohne 5-Rappen-Rundung.

/**
 * Nummer, Paket-Regeln und Preis. Paket gesetzt: Rhythmus aus dem Paket (Essentiel ohne Inspektion), Tarif der
 * Website festhalten; der Preis ist der Tarif, ausser jemand gibt einen Rabattpreis ein (Entscheid Chris 1B:
 * Tarif als Vorschlag, Abweichung markiert). Preis inkl. MWST (preis_rappen) folgt daraus wie auf der Rechnung.
 */
create or replace function intern.wartung_vorbereiten() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_paket jsonb;
  v_tarif int;
begin
  if coalesce(new.nummer, '') = '' then
    new.nummer := 'W' || lpad(nextval('intern.wartung_nummer')::text, 3, '0');
  end if;
  if new.paket is not null then
    select p into v_paket from public.einstellungen e, jsonb_array_elements(e.wert -> 'pakete') p
     where e.schluessel = 'wartung_pakete' and p ->> 'id' = new.paket;
    if v_paket is null then raise exception using errcode = 'P0001', message = 'wartung.paket_unbekannt'; end if;
    new.rhythmus_monate := nullif(v_paket ->> 'inspektion_monate', '')::int;
    if tg_op = 'INSERT' or new.paket is distinct from old.paket or new.anlage_kwp is distinct from old.anlage_kwp then
      v_tarif := public.wartung_tarif(new.paket, new.anlage_kwp);
      new.tarif_netto_rappen := v_tarif;
      if new.preis_netto_rappen is null then new.preis_netto_rappen := v_tarif; end if;
      if tg_op = 'INSERT' or new.paket is distinct from old.paket then
        new.naechste_wartung := null;
      end if;
    end if;
    -- Rückdatierter Vertrag (z. B. aus dem alten CRM): frühere Vertragsjahre sind dort verrechnet, die erste
    -- Jahresrechnung gilt dem laufenden Vertragsjahr, damit der Zeitplan keine alten Jahre nachträgt.
    if new.start_am is not null and new.start_am < current_date and new.verrechnet_bis is null
       and (tg_op = 'INSERT' or old.paket is null) then
      new.verrechnet_bis := ((public.wartung_laeuft_bis(new.start_am, 1, current_date) + 1)
                             - interval '1 year')::date - 1;
    end if;
  end if;
  if new.preis_netto_rappen is not null then
    new.preis_rappen := new.preis_netto_rappen + round(new.preis_netto_rappen * public.mwst_satz() / 100)::int;
  end if;
  if new.naechste_wartung is null and new.start_am is not null and new.status = 'aktiv'
     and (new.paket is null or new.rhythmus_monate is not null) then
    new.naechste_wartung := (new.start_am + make_interval(months => coalesce(new.rhythmus_monate, 12)))::date;
  end if;
  if new.paket is not null and new.rhythmus_monate is null then new.naechste_wartung := null; end if;
  return new;
end
$$;

-- Bestehende Verträge nachziehen (abgeleiteter Wert, der Trigger rechnet ihn gleich).
update public.wartungsvertraege
   set preis_rappen = preis_netto_rappen + round(preis_netto_rappen * public.mwst_satz() / 100)::int
 where preis_netto_rappen is not null
   and preis_rappen is distinct from preis_netto_rappen + round(preis_netto_rappen * public.mwst_satz() / 100)::int;

select intern.mandatslogik_einrichten();
