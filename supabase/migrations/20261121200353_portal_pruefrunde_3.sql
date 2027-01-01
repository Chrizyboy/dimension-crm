-- Kundenportal: Befunde der dritten unabhängigen Prüfung (1.1.2027), Entscheid 0084.
--  1. Eine Rechnung steht erst im Portal, wenn sie versendet ist. «Gestellt» allein heisst noch nicht, dass der
--     Kunde sie hat; vorher behauptete das Portal «haben Sie per E-Mail oder Post erhalten» und mahnte eine
--     «offene Zahlung» an, die niemand zahlen konnte. Bis dahin bleibt die Rate «wird später verrechnet».
--  2. Die Kundensicht sagt vor dem Anfordern, wohin der Code für die Unterschrift geht, und ob schon ein gültiger
--     Code unterwegs ist (mit der dazu gesetzten Unterschrift). So übersteht der Ablauf ein Neuladen oder den
--     Wechsel zur SMS-App am Handy, ohne dass die Person neu unterschreiben und einen neuen Code holen muss.

/** Die Rechnungen, die ein Zugang sehen darf: versendet oder (teil)bezahlt, auf seinen Kontakt, in seinem Mandat. */
create or replace function intern.portal_rechnungen_sichtbar(p_zugang uuid) returns setof public.rechnungen
language sql stable security definer set search_path = '' as $$
  select r.*
    from public.portal_zugaenge z
    join public.rechnungen r on r.kontakt_id = z.kontakt_id and r.mandant = z.mandant
    left join public.projekte p on p.id = r.projekt_id
   where z.id = p_zugang and z.geloescht_am is null
     and r.geloescht_am is null
     and (r.status in ('teilbezahlt', 'bezahlt') or (r.status = 'gestellt' and intern.rechnung_versendet(r.id)))
     and (p.id is null or p.objekt_id is null or intern.portal_preise_am(z.id, p.objekt_id))
$$;
revoke execute on function intern.portal_rechnungen_sichtbar(uuid) from public, anon, authenticated;

/**
 * Wohin der Code für die Unterschrift geht (gekürzt) und ob ein gültiger Code unterwegs ist. Ohne Handynummer beim
 * Weg «SMS» fehlt `an`: Dann bleibt nur der Papierweg, und die Seite sagt es, bevor jemand unterschreibt.
 */
create or replace function intern.portal_code_stand(p_zugang uuid, p_fassung uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
           'kanal', w.kanal,
           'an', case when w.kanal = 'mail' then regexp_replace(z.email, '^(.).*(@.*)$', '\1…\2')
                      when intern.ist_handy(k.telefon) then '… ' || right(intern.sms_nummer(k.telefon), 2) end,
           'offen_bis', c.bis,
           'gueltig_min', coalesce((cfg.wert ->> 'code_gueltig_min')::int, 10),
           -- Die Unterschrift, für die der Code gilt: nur der Person selbst, nur solange der Code gilt.
           'zeichnung', case when c.bis is not null then (
             select u.zeichnung from public.portal_unterschriften u
              where u.fassung_id = p_fassung and u.zugang_id = p_zugang and u.geloescht_am is null
                and u.status = 'offen' limit 1) end))
    from public.portal_zugaenge z
    join public.kontakte k on k.id = z.kontakt_id
    cross join lateral (select case when intern.portal_unterschrift_cfg(z.mandant) ->> 'kanal' = 'mail'
                                    then 'mail' else 'sms' end as kanal) w
    left join public.einstellungen cfg on cfg.schluessel = 'portal'
    left join lateral (
      select max(x.gueltig_bis) as bis from intern.portal_codes x
       where x.zugang_id = z.id and x.zweck = 'unterschrift' and x.bezug = p_fassung::text
         and x.verbraucht_am is null and x.gueltig_bis > now()) c on true
   where z.id = p_zugang and z.geloescht_am is null
$$;
revoke execute on function intern.portal_code_stand(uuid, uuid) from public, anon, authenticated;

/** Kundensicht: sagt dem Portal auch, wer für uns unterschreibt, wohin der Code geht und ob einer unterwegs ist. */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', kann.ja,
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'zeichnung', coalesce((uc.cfg ->> 'zeichnung')::boolean, false),
                 'fuer_halora', (select p.name from public.personen p
                                  where p.id = intern.portal_zeichner_von(d.id) and intern.portal_unterschrift_bereit(p.id)),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
                 || case when kann.ja then jsonb_build_object('code', intern.portal_code_stand(p_zugang, d.id)) else '{}'::jsonb end
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true
      cross join lateral (select d.offen and coalesce(ich.status, 'offen') = 'offen'
                                 and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)) as ja) kann),
    '[]'))
$$;

select intern.mandatslogik_einrichten();
