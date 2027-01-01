-- «Versendet» gibt überall dasselbe Bild (Prüfung 1.1.2027, VERKAUF-13).
--
-- Warum: «Versendet» (`offerte_status_setzen`) und der Stand «Offeriert» in der Pipeline (`setze_stand`) setzen
-- `nachfassen_am = null` und verlassen sich darauf, dass der Trigger das Datum neu rechnet. Das tat er nur, wenn
-- sich Stand oder Sendedatum änderten. Sonst blieb das Datum leer, die Liste rechnete «nach 14 Tagen», der
-- Nachfass-Plan sagte «Tag 3». Und über die Pipeline wurde die Offerte «Offeriert», der Lead blieb aber in
-- «Neue Offerten».
--
-- Neu im Trigger (vor jeder Änderung einer Offerte, nicht beim Import):
-- - Offeriert ohne Nachfass-Datum: das Nachfassen beginnt am ersten Tag des Plans nach dem Sendedatum.
-- - Wird eine Offerte offeriert und liegt ihr Lead noch in «Neue Offerten», ist der Lead wie bei «Versendet»
--   abgeschlossen («offeriert»).

create or replace function intern.offerte_vor_senden() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := intern.offerten_cfg();
  import boolean := auth.uid() is null and new.alt_id is not null and new.alt_daten is distinct from old.alt_daten;
begin
  if new.rabatt_prozent is distinct from old.rabatt_prozent and old.freigabe is not null then
    new.freigabe := null;
  end if;
  if import then
    return new;
  end if;
  if new.status = 'offeriert' and old.status is distinct from 'offeriert' then
    if auth.uid() is not null and new.freigabe is null and intern.offerte_freigabe_grund(new) is not null then
      raise exception using message = 'offerte.freigabe_fehlt';
    end if;
  end if;
  if new.status = 'offeriert' and new.angebot_am is not null
     and (old.status is distinct from 'offeriert' or new.angebot_am is distinct from old.angebot_am) then
    -- «gesendet» markiert Offerten mit Nachfass-Plan; ein Datum in der Zukunft heisst dann nicht «vertagt».
    new.nachfass_schritt := 0;
    new.nachfass_ergebnis := 'gesendet';
    if new.nachfassen_am is null then
      new.nachfassen_am := new.angebot_am + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage());
    end if;
    if new.gueltig_bis is null or new.angebot_am is distinct from old.angebot_am then
      new.gueltig_bis := new.angebot_am + coalesce((cfg ->> 'gueltig_tage')::int, 30);
    end if;
  end if;
  if new.status = 'offeriert' and new.angebot_am is not null and new.nachfassen_am is null then
    -- Gleich wie beim ersten Senden: ohne Datum beginnt das Nachfassen nach Plan neu.
    new.nachfass_schritt := 0;
    new.nachfass_ergebnis := 'gesendet';
    new.nachfassen_am := new.angebot_am + coalesce(intern.nachfass_tag(0), intern.nachfassen_tage());
  end if;
  if new.status = 'offeriert' and old.status is distinct from 'offeriert' and new.verkaufschance_id is not null then
    update public.verkaufschancen
       set stufe = 'abgeschlossen', offerte_status = 'offeriert', offerte_seit = now()
     where id = new.verkaufschance_id and stufe = 'zur_offerte' and geloescht_am is null;
  end if;
  return new;
end
$$;

select intern.mandatslogik_einrichten();
