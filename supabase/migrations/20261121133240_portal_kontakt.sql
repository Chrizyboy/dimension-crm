-- Kundenportal: Telefon und E-Mail der Firma. Viele Sätze im Portal sagen «rufen Sie uns an», aber nirgends stand eine
-- Nummer. Sie kommt aus den Einstellungen und steht auf der Anmeldeseite (ohne Anmeldung) und unter «Hilfe».
--
-- Woher: zuerst `einstellungen.portal.kontakt.<mandat>` (telefon_de, telefon_fr, email, firma), sonst die Angaben der
-- Vertragspartei in `einstellungen.werkvertrag.mandate.<mandat>`. So steht im Portal dieselbe Nummer wie im Vertrag,
-- und wer fürs Portal eine andere will, trägt sie ein, ohne den Vertrag zu ändern.

/** Firma, Telefon und E-Mail für Kundinnen und Kunden eines Mandats. Leeres fällt weg. */
create or replace function intern.portal_kontakt(p_mandant text, p_sprache text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with quelle as (
    select coalesce((select e.wert -> 'kontakt' -> p_mandant from public.einstellungen e where e.schluessel = 'portal'),
                    '{}'::jsonb) as p,
           coalesce((select e.wert -> 'mandate' -> p_mandant from public.einstellungen e
                      where e.schluessel = 'werkvertrag'), '{}'::jsonb) as w
  ), roh as (
    select coalesce(nullif(trim(p ->> 'firma'), ''), nullif(trim(w ->> 'firma'), '')) as firma,
           -- Ohne Nummer in der Sprache der Person gilt die deutsche: lieber eine Nummer als keine.
           coalesce(nullif(trim(p ->> ('telefon_' || p_sprache)), ''), nullif(trim(p ->> 'telefon_de'), ''),
                    nullif(trim(w ->> ('telefon_' || p_sprache)), ''), nullif(trim(w ->> 'telefon_de'), '')) as telefon,
           lower(coalesce(nullif(trim(p ->> 'email'), ''), nullif(trim(w ->> 'email'), ''))) as email
      from quelle
  )
  select jsonb_strip_nulls(jsonb_build_object(
           'firma', firma,
           -- Nur, was sich wählen bzw. anschreiben lässt: aus der Nummer wird im Portal ein Link.
           'telefon', case when telefon ~ '^\+?[0-9][0-9 ]{6,20}$' then telefon end,
           'email', case when email ~ '^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$' then email end))
    from roh
$$;
revoke execute on function intern.portal_kontakt(text, text) from public, anon, authenticated;

/**
 * Dasselbe für die Anmeldeseite, wo noch niemand angemeldet ist. Es sind die öffentlichen Angaben der Firma, darum
 * braucht es keine Sitzung; aufrufen kann es trotzdem nur der Server (Edge Function «portal»).
 */
create or replace function public.portal_kontakt(p_mandant text, p_sprache text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_kontakt(p_mandant, case when p_sprache = 'fr' then 'fr' else 'de' end)
$$;
revoke execute on function public.portal_kontakt(text, text) from public, anon, authenticated;
grant execute on function public.portal_kontakt(text, text) to service_role;

/** Die ganze Kundensicht, jetzt mit `kontakt` (Firma, Telefon, E-Mail) in der Sprache der Person. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', v.liste,
              'projekte', intern.portal_projekte_aus(p_zugang, v.liste))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
         || intern.portal_termine_fuer(p_zugang)
         || intern.portal_wahl_fuer(p_zugang)
         || intern.portal_rechnungen_fuer(p_zugang)
         || coalesce(intern.portal_anlagen_fuer(p_zugang), '{}'::jsonb)
         || jsonb_build_object('kontakt', coalesce(
              (select intern.portal_kontakt(z.mandant, z.sprache) from public.portal_zugaenge z where z.id = p_zugang),
              '{}'::jsonb))
    from (select intern.portal_vorgaenge_fuer(p_zugang) as liste) v
$$;

select intern.mandatslogik_einrichten();
