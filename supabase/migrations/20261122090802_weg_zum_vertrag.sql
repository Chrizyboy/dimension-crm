-- Eine gemeinsame Liste vom Termin bis zum Vertrag (Chris 1.1.2027 «Eine gemeinsame Liste», Prüfung M7/S5).
-- Vorher führten Vor Ort, Besichtigung im Lead, Unterlagen der Offerte, Richtofferte und Vertragsversand je eine
-- eigene Liste. Jetzt liefert die Datenbank die Tatsachen eines Verkaufs in einer Abfrage; die App rechnet daraus
-- die Punkte (src/lib/wegZumVertrag.ts), damit Lead, Offerte und Vertrag dieselbe Liste zeigen.
-- SECURITY INVOKER: es gelten RLS und das aktive Mandat der Person, nichts wird sichtbar, was sie nicht sehen darf.

create or replace function public.weg_zum_vertrag(p_verkaufschance_id uuid default null, p_offerte_id uuid default null)
returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_vc uuid := p_verkaufschance_id;
  v public.verkaufschancen%rowtype;
  o public.offerten%rowtype;
  w public.werkvertraege%rowtype;
  v_pdf boolean := false;
  v_mail text;
begin
  if p_offerte_id is not null then
    select * into o from public.offerten where id = p_offerte_id and geloescht_am is null;
    v_vc := coalesce(v_vc, o.verkaufschance_id);
  end if;
  if v_vc is not null then
    select * into v from public.verkaufschancen where id = v_vc and geloescht_am is null;
    if o.id is null then
      -- Die neueste Offerte zählt; eine verbindliche geht einer Richtofferte vor.
      select * into o from public.offerten
        where verkaufschance_id = v_vc and geloescht_am is null
        order by (status = 'angenommen') desc, richtofferte, erstellt_am desc limit 1;
    end if;
  end if;
  if o.id is not null then
    select exists (select 1 from public.dokumente d where d.bezug_tabelle = 'offerten' and d.bezug_id = o.id
                     and d.geloescht_am is null and d.name ~* '\.pdf$') into v_pdf;
    select * into w from public.werkvertraege
      where offerte_id = o.id and geloescht_am is null and status <> 'storniert'
      order by erstellt_am desc limit 1;
    select k.email into v_mail from public.kontakte k where k.id = o.kontakt_id;
  end if;

  return jsonb_build_object(
    'lead', case when v.id is null then null else jsonb_build_object(
      'id', v.id,
      'stand', v.stufe,
      'termin_am', v.termin_am,
      'vor_ort_ergebnis', v.besichtigung ->> 'ergebnis',
      'vor_ort_am', coalesce(v.besichtigung ->> 'abgeschlossenAm', v.besichtigung ->> 'datum'),
      'vor_ort_offen', nullif(v.besichtigung ->> 'offen', '')) end,
    'offerte', case when o.id is null then null else jsonb_build_object(
      'id', o.id,
      'nummer', o.nummer,
      'status', o.status,
      'richtofferte', coalesce(o.richtofferte, false),
      'betrag', coalesce(o.betrag_rappen, 0) > 0,
      'pdf', v_pdf,
      'varianten', case when jsonb_typeof(o.varianten) = 'array' then jsonb_array_length(o.varianten) else 0 end,
      'variante', o.variante,
      'angebot_am', o.angebot_am,
      'email', nullif(v_mail, '')) end,
    'vertrag', case when w.id is null then null else jsonb_build_object(
      'id', w.id,
      'status', w.status,
      'art', coalesce(w.angaben ->> 'art', 'werkvertrag'),
      'ziele', case when jsonb_typeof(w.angaben -> 'ziele') = 'array' then jsonb_array_length(w.angaben -> 'ziele') else 0 end,
      'beginn', nullif(w.angaben ->> 'beginn', ''),
      'pdf', w.dokument_id is not null,
      'versendet_am', w.versendet_am,
      'unterschrieben_am', w.unterschrieben_am,
      'projekt', w.projekt_id is not null) end);
end
$$;

grant execute on function public.weg_zum_vertrag(uuid, uuid) to authenticated;
