-- Mails des Kundenportals im Kundenmail-Rahmen (Entscheid 0089, Chris 1.1.2027: «in allen mails die wir an die
-- kunden schicken»). Anmeldecode, Bestätigungscode und die Empfangsbelege gehen sofort und ohne Ausgangskorb
-- hinaus (Edge Function portal). Sie bekommen hier dieselben Angaben wie die Mails aus dem Ausgangskorb
-- (`ausgang_rahmen`): zuständige Person wie im Portal und die Firmenangaben. Bewusst ohne Adresse des Portals:
-- in diesen Mails steht kein Link ins Web.

/** Rahmen für einen Portal-Zugang oder null, wenn das Mandat keinen Kundenmail-Rahmen hat. */
create or replace function intern.portal_mail_rahmen(p_zugang uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  z public.portal_zugaenge;
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'kundenmail'), '{}'::jsonb);
  spr text;
  p jsonb;
begin
  select * into z from public.portal_zugaenge where id = p_zugang and geloescht_am is null;
  if z.id is null or not coalesce(cfg -> 'mandate', '[]'::jsonb) ? coalesce(z.mandant, '') then return null; end if;
  -- Sprache wie überall an Kunden: nur, was das Mandat anbietet (Entscheid 0091).
  spr := intern.mandat_sprache(z.sprache, z.mandant);
  -- Dieselbe Person und dieselben Felder wie in `ausgang_rahmen`, damit jede Mail dieselbe Karte zeigt.
  select jsonb_strip_nulls(jsonb_build_object(
           'name', x.name,
           'position', nullif(trim(x.profil ->> 'position'), ''),
           'email', x.email,
           'telefon', coalesce(nullif(trim(x.profil ->> 'mobil'), ''), nullif(trim(x.profil ->> 'telefon'), '')),
           'portrait', x.portrait))
    into p
    from public.personen x
   where x.id = intern.portal_zustaendig(z.kontakt_id, null) and x.geloescht_am is null;
  return jsonb_strip_nulls(jsonb_build_object(
    'mandant', z.mandant,
    'sprache', spr,
    'person', p,
    'firma', intern.portal_kontakt(z.mandant, spr)));
end
$$;
revoke execute on function intern.portal_mail_rahmen(uuid) from public, anon, authenticated;

/** Rahmen für die Mail an eine angemeldete Person (Bestätigungscode, Empfangsbelege). */
create or replace function public.portal_mail_rahmen(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return intern.portal_mail_rahmen(intern.portal_sitzung(p_token));
end
$$;
comment on function public.portal_mail_rahmen(text) is
  'Kundenmail-Rahmen (Person, Firma) für die Mails des Portals an eine angemeldete Person. Nur für den Portal-Dienst.';
revoke execute on function public.portal_mail_rahmen(text) from public, anon, authenticated;
grant execute on function public.portal_mail_rahmen(text) to service_role;

/**
 * Rahmen für die Mail mit dem Anmeldecode. Hier gibt es noch keine Sitzung: gesucht wird derselbe Zugang, an den
 * `portal_code_anfordern` den Code schickt. Ohne Zugang null, dann geht auch kein Code hinaus.
 */
create or replace function public.portal_code_rahmen(p_mandant text, p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid;
begin
  if not intern.portal_an(p_mandant) then return null; end if;
  perform set_config('app.mandant', p_mandant, true);
  select z.id into z_id from public.portal_zugaenge z
   where z.mandant = p_mandant and lower(z.email) = lower(trim(p_email)) and z.geloescht_am is null
     and z.status <> 'gesperrt';
  return intern.portal_mail_rahmen(z_id);
end
$$;
comment on function public.portal_code_rahmen(text, text) is
  'Kundenmail-Rahmen (Person, Firma) für die Mail mit dem Anmeldecode. Nur für den Portal-Dienst.';
revoke execute on function public.portal_code_rahmen(text, text) from public, anon, authenticated;
grant execute on function public.portal_code_rahmen(text, text) to service_role;

select intern.mandatslogik_einrichten();
