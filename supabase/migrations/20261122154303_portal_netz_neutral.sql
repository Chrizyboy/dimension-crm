-- Kundenportal: Die zwei Sätze zum Netzbetreiber sagen nicht mehr «Wir haben …» (Chris 01.01.2027).
--
-- Die Anmeldung beim Netzbetreiber reicht je nach Auftrag der beauftragte Elektriker ein. Der neutrale Satz stimmt,
-- egal wer anmeldet.
-- Geändert wird nur der ursprüngliche Wortlaut: hat die Administration einen Satz schon selbst angepasst, bleibt er.

do $$
declare
  s record;
begin
  -- Ein Satz nach dem andern: vier Änderungen an derselben Zeile in einem einzigen UPDATE träfen nur einmal.
  for s in
    select * from (values
      ('netz_angemeldet', 'de', 'Wir haben Ihre Anlage beim Netzbetreiber angemeldet.',
                                'Ihre Anlage ist beim Netzbetreiber angemeldet.'),
      ('netz_angemeldet', 'fr', 'Nous avons annoncé votre installation au gestionnaire de réseau.',
                                'Votre installation est annoncée auprès du gestionnaire de réseau.'),
      ('nachgefragt',     'de', 'Wir haben beim Netzbetreiber nachgefragt.',
                                'Beim Netzbetreiber ist nachgefragt.'),
      ('nachgefragt',     'fr', 'Nous avons relancé le gestionnaire de réseau.',
                                'Une relance a été faite auprès du gestionnaire de réseau.')
    ) as v(art, sprache, alt, neu)
  loop
    update public.einstellungen e
       set wert = jsonb_set(e.wert, array['ereignisse', s.art, s.sprache], to_jsonb(s.neu))
     where e.schluessel = 'portal'
       and e.wert #>> array['ereignisse', s.art, s.sprache] = s.alt;
  end loop;
end $$;
