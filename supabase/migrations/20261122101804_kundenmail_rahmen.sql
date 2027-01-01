-- Gemeinsamer Rahmen für Kundenmails (Chris 1.1.2027, Entscheid 0088). Der Versand (Edge Function ausgang,
-- _shared/versand.ts) fragt je Mail hier nach, ob sie den Halora-Rahmen bekommt und mit welchen Angaben:
-- zuständige Person (wie im Kundenportal), Firmenangaben und, nur wenn das Portal an ist und die Empfängerin
-- dort mit genau dieser Adresse Zugang hat, die Adresse des Portals.

-- Welche Arten nie einen Rahmen bekommen (Lieferanten, Partner, intern, Werbung mit eigenem Layout). Daten statt
-- Code (Regel 8); ändern nur Administration (Trigger zz_nur_admin auf einstellungen).
insert into public.einstellungen (schluessel, wert)
values ('kundenmail', jsonb_build_object(
  'mandate', jsonb_build_array('halora'),
  'ohne_rahmen', jsonb_build_array('bestellung', 'subunternehmer', 'ausschreibung', 'spesen', 'tagesuebersicht',
                                   'newsletter', 'newsletter_test', 'serienmail', 'intern', 'helpdesk', 'beleg',
                                   'youdera_dossier', 'zahllauf')))
on conflict (schluessel) do nothing;

-- Was die Richtofferte dem Kunden nennt (Investition nach Förderung, Bandbreite, Termin ab), damit die Mail dazu
-- dieselben Zahlen zeigt wie das PDF (Vorgabe «Richtofferten Halora», Abschnitt 8 Antwortmail).
alter table public.offerten add column if not exists richtwerte jsonb;
comment on column public.offerten.richtwerte is
  'Richtofferte: {investition_rappen, von_rappen, bis_rappen, termin_ab} wie im PDF, für die Mail an den Kunden.';

create or replace function public.ausgang_rahmen(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a public.ausgangskorb;
  cfg jsonb := coalesce((select wert from public.einstellungen where schluessel = 'kundenmail'), '{}'::jsonb);
  pid uuid;
  p jsonb;
  url text;
begin
  select * into a from public.ausgangskorb where id = p_id;
  if a.id is null or a.kanal <> 'mail' or a.kontakt_id is null or coalesce(a.html, '') <> '' then return null; end if;
  if not coalesce(cfg -> 'mandate', '[]'::jsonb) ? coalesce(a.mandant, '') then return null; end if;
  if coalesce(cfg -> 'ohne_rahmen', '[]'::jsonb) ? coalesce(a.art, '') then return null; end if;
  -- Geschäftspartner (Adressbuch-Rolle) sind keine Kunden: Lieferant, Elektriker, Vermittler …
  if exists (select 1 from public.kontakt_rollen r where r.kontakt_id = a.kontakt_id and r.geloescht_am is null) then
    return null;
  end if;

  -- Wer zuständig ist, sagt das Portal; sonst die Person, aus deren Postfach die Mail geht.
  pid := coalesce(intern.portal_zustaendig(a.kontakt_id, null), a.absender_person_id, a.freigegeben_von);
  select jsonb_strip_nulls(jsonb_build_object(
           'name', x.name,
           'position', nullif(trim(x.profil ->> 'position'), ''),
           'email', x.email,
           'telefon', coalesce(nullif(trim(x.profil ->> 'mobil'), ''), nullif(trim(x.profil ->> 'telefon'), '')),
           -- Spalte portrait kommt mit dem Kundenportal (PR 233); über to_jsonb läuft es vorher und nachher.
           'portrait', to_jsonb(x) ->> 'portrait'))
    into p
    from public.personen x
   where x.id = pid and x.geloescht_am is null;

  url := nullif(trim((select e.wert -> 'url' ->> a.mandant from public.einstellungen e where e.schluessel = 'portal')), '');
  -- Die Einladung selbst enthält den Link schon: kein zweiter Knopf.
  if url is null or url !~ '^https://[^\s<>"]+$' or not intern.portal_an(a.mandant) or a.art = 'portal_einladung'
     or not exists (select 1 from public.portal_zugaenge z
                     where z.kontakt_id = a.kontakt_id and z.geloescht_am is null
                       and z.status in ('aktiv', 'eingeladen') and z.mandant = a.mandant
                       and lower(z.email) = lower(trim(a.an))) then
    url := null;
  end if;

  return jsonb_strip_nulls(jsonb_build_object(
    'mandant', a.mandant,
    'sprache', case when a.sprache = 'fr' then 'fr' else 'de' end,
    'person', p,
    'firma', intern.portal_kontakt(a.mandant, case when a.sprache = 'fr' then 'fr' else 'de' end),
    'portal', case when url is not null then jsonb_build_object('url', rtrim(url, '/') || '/#unterlagen') end));
end
$$;

comment on function public.ausgang_rahmen(uuid) is
  'Kundenmail-Rahmen für einen Ausgangs-Eintrag (Person, Firma, Portal) oder null. Nur für den Versand-Dienst.';

revoke all on function public.ausgang_rahmen(uuid) from public, anon, authenticated;
grant execute on function public.ausgang_rahmen(uuid) to service_role;

select intern.mandatslogik_einrichten();
