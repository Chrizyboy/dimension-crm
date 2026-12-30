-- Kundenportal: Beleg nach der Bestätigung des Werkvertrags.
--
-- Wer im Portal (oder auf Papier) bestätigt hat, soll das schwarz auf weiss haben: welche Fassung, wer, wann, über
-- welchen Weg, mit welchem Wortlaut. Die Datenbank liefert nur die Tatsachen aus `portal_unterschriften`; das PDF
-- zeichnet der Portal-Server jedes Mal gleich daraus. So gibt es keine zweite Wahrheit neben der Tabelle.

/**
 * Tatsachen für den Beleg einer Fassung. Nur für Personen, die das Dokument sehen dürfen, und erst wenn mindestens
 * eine Person bestätigt hat. Die Prüfsumme der Fassung steht nur hier, nie in der Kundensicht.
 */
create or replace function public.portal_beleg(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  d record;
  b record;
  stand text;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  stand := intern.portal_fassung_stand(p_fassung);
  if stand = 'offen' then raise exception using errcode = 'P0002', message = 'portal.beleg_fehlt'; end if;
  select * into b from intern.portal_bezug(d.art, (select bezug_id from public.dokument_fassungen where id = p_fassung));
  perform intern.portal_vermerk(z_id, 'kunde', 'beleg_geoeffnet', jsonb_build_object('fassung_id', d.id, 'fassung', d.fassung));
  return jsonb_build_object('ok', true, 'beleg', jsonb_build_object(
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'sprache', z.sprache,
    'art', d.art, 'titel', d.titel, 'nummer', b.nummer, 'fassung', d.fassung,
    'freigegeben_am', d.freigegeben_am, 'sha256', d.sha256,
    'stand', stand,
    -- Abgeschlossen ist erst, wenn alle bestätigt haben: dann zählt die letzte Bestätigung.
    'abgeschlossen_am', case when stand = 'unterzeichnet' then (
      select max(u.unterzeichnet_am) from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet') end,
    'unterzeichner', (
      select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'funktion', u.funktion, 'am', u.unterzeichnet_am,
               'weg', u.weg, 'kanal', u.kanal, 'ich', u.zugang_id is not distinct from z_id)
               order by u.erstellt_am, u.name), '[]')
        from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'),
    -- Der Wortlaut, dem zugestimmt wurde: der eigene, sonst der der ersten Person (er ist für alle derselbe).
    'erklaerungen', (
      select u.erklaerungen -> 'texte' from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet'
         and u.weg = 'portal' and u.erklaerungen is not null
       order by (u.zugang_id is not distinct from z_id) desc, u.unterzeichnet_am limit 1)));
end
$$;
revoke execute on function public.portal_beleg(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_beleg(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
