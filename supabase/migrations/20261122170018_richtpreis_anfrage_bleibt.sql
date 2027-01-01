-- Prüfrunde 5 (K5-03): «Bearbeiten» ändert eine Richtpreis-Anfrage nicht mehr in eine gewöhnliche Offerte.

create or replace function public.offerte_status_setzen(p_verkaufschance uuid, p_status text, p_angaben jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v public.verkaufschancen;
  -- Wie in V233 steht hier der Vorname («Loris»), das passt zu den übernommenen Daten.
  ich text := intern.mein_vorname();
  notiz text := nullif(trim(coalesce(p_angaben ->> 'notiz', '')), '');
  d date := coalesce(nullif(p_angaben ->> 'datum', '')::date, current_date);
  o uuid;
  t text;
begin
  select * into v from public.verkaufschancen where id = p_verkaufschance and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if v.stufe <> 'zur_offerte' then raise exception using message = 'offerte.nicht_neu'; end if;
  if p_status not in ('neu', 'bearbeitung', 'rueckfrage', 'pruefung', 'offeriert') then
    raise exception using message = 'stand.unbekannt';
  end if;
  if v.offerte_von is not null and v.offerte_von <> ich and v.offerte_status in ('bearbeitung', 'rueckfrage')
     and not coalesce((p_angaben ->> 'uebernehmen')::boolean, false) then
    raise exception using message = 'offerte.in_bearbeitung';
  end if;

  select id into o from public.offerten
   where verkaufschance_id = v.id and geloescht_am is null order by erstellt_am desc limit 1;
  -- Prüfrunde 5 (K5-03): «Bearbeiten» bei einer Richtpreis-Anfrage legte eine gewöhnliche Offerte an; danach war der
  -- Weg «Richtofferte erstellen» weg und das Portal zeigte den Richtpreis als verbindliche Offerte. Bei einer
  -- Richtofferte entsteht die Offerte erst mit «Richtofferte erstellen» oder dem abgelegten Eturnity-PDF.
  if o is null and (p_status in ('pruefung', 'offeriert')
                    or (p_status = 'bearbeitung' and v.offerte_hinweis is distinct from 'Richtofferte')) then
    o := public.offerte_anlegen(jsonb_build_object('verkaufschance_id', v.id));
  end if;

  case p_status
    when 'neu' then
      update public.verkaufschancen set offerte_status = 'neu', offerte_von = null, offerte_seit = null where id = v.id;
      t := 'Neue Offerte';
    when 'bearbeitung' then
      update public.verkaufschancen set offerte_status = 'bearbeitung', offerte_von = ich, offerte_seit = now() where id = v.id;
      t := 'Offerte in Bearbeitung';
    when 'rueckfrage' then
      update public.verkaufschancen
         set offerte_status = 'rueckfrage', offerte_rueckfrage = intern.pflicht(notiz, 'offerte.notiz_fehlt'),
             offerte_von = ich, offerte_seit = now()
       where id = v.id;
      t := 'Rückfrage: ' || notiz;
    when 'pruefung' then
      -- Prüfen tut der Aussendienst des Termins; bei einer Richtofferte (ohne Termin) wer sie bearbeitet.
      update public.verkaufschancen
         set offerte_status = 'pruefung', offerte_hinweis = coalesce(notiz, offerte_hinweis), offerte_hinweis_von = ich,
             offerte_von = ich, offerte_seit = now()
       where id = v.id;
      update public.offerten set status = 'in_arbeit' where id = o;
      t := concat_ws(' · ', 'Zur Prüfung an den Aussendienst', notiz);
    when 'offeriert' then
      update public.offerten set status = 'offeriert', angebot_am = d, nachfassen_am = null, entscheid = null where id = o;
      update public.verkaufschancen set stufe = 'abgeschlossen', offerte_status = 'offeriert', offerte_von = ich,
             offerte_seit = now()
       where id = v.id;
      t := 'Offerte versendet';
  end case;
  perform intern.vermerke(v.kontakt_id, v.id, null, t, jsonb_build_object('offerte_status', p_status, 'offerte_id', o));
  return o;
end
$function$;

select intern.mandatslogik_einrichten();
