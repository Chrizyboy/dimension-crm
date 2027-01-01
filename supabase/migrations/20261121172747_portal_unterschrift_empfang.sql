-- Kundenportal: Empfangsbeleg per E-Mail nach der Unterschrift (Prüfrunde 1, Lücke «nach der Unterschrift kommt nichts»).
--
-- Wer den Werkvertrag im Portal unterschreibt, bekommt gleich danach eine kurze E-Mail: was, wann, und wo Vertrag und
-- Nachweis liegen. Chris hat am 29.12.2026 gewählt, dass «Nur Anmelde-Codes und Empfangsbelege» von selbst hinausgehen
-- dürfen; das hier ist ein Empfangsbeleg. Die Mail hat keinen Link (wie die Code-Mails) und nennt keinen Preis.
-- Die Datenbank sagt dem Portal-Server genau einmal je Person und Fassung, dass er sie senden soll.

/** Auftrag für den Empfangsbeleg: genau einmal je Person und Fassung, nur nach der eigenen Unterschrift im Portal. */
create or replace function public.portal_unterschrift_empfang(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  u public.portal_unterschriften;
  f public.dokument_fassungen;
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  zeichner uuid;
begin
  select * into z from public.portal_zugaenge where id = z_id;
  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.status = 'unterzeichnet' and x.weg = 'portal'
     and x.geloescht_am is null;
  if not found or z.status <> 'aktiv' then return jsonb_build_object('senden', false); end if;
  select * into f from public.dokument_fassungen where id = p_fassung and art = 'werkvertrag' and geloescht_am is null;
  if not found then return jsonb_build_object('senden', false); end if;
  -- Einmal: der Vermerk ist zugleich die Sperre gegen eine zweite Mail (Doppelklick, zweites Gerät).
  perform pg_advisory_xact_lock(hashtext('empfang:' || z_id::text || ':' || p_fassung::text));
  if exists (select 1 from intern.portal_protokoll p
              where p.zugang_id = z_id and p.was = 'empfang_mail' and p.details ->> 'fassung_id' = p_fassung::text) then
    return jsonb_build_object('senden', false);
  end if;
  perform intern.portal_vermerk(z_id, 'system', 'empfang_mail', jsonb_build_object('fassung_id', p_fassung));
  select * into b from intern.portal_bezug('werkvertrag', f.bezug_id);
  zeichner := intern.portal_zeichner_von(p_fassung);
  return jsonb_build_object(
    'senden', true, 'an', z.email, 'sprache', z.sprache,
    'name', (select intern.kontaktname(k) from public.kontakte k where k.id = z.kontakt_id),
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'nummer', b.nummer, 'am', u.unterzeichnet_am,
    'stand', intern.portal_fassung_stand(p_fassung),
    'fuer_halora', (select p.name from public.personen p where p.id = zeichner and intern.portal_unterschrift_bereit(p.id)),
    'telefon', intern.portal_kontakt(z.mandant, z.sprache) ->> 'telefon');
end
$$;
revoke execute on function public.portal_unterschrift_empfang(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_unterschrift_empfang(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
