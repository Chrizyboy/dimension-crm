-- Kundenportal: Der Werklohn steht vor der Unterschrift auf der Seite.
--
-- Unabhängige Prüfung vom 1.1.2027: Gibt jemand in Work einen Werkvertrag fürs Portal frei, bevor ein Projekt mit
-- Zahlungsplan besteht, nannte die Seite «Werkvertrag unterschreiben» keinen Preis; er stand nur im PDF. Die Sicht
-- gibt darum zu jedem Werkvertrag den Werklohn inkl. MWST mit (`werkvertraege.betrag_rappen`).
--
-- Dazu: Die Ansprechperson im Portal ist vor der ersten Offerte die Person, der die Anfrage zugeteilt ist
-- (`intern.portal_zustaendig`); bisher zählte dort nur das ältere Kürzel und die Stelle blieb meist leer.
--
-- Und: Wird ein freigegebener Werkvertrag geändert, gilt die Freigabe nicht mehr (Trigger `vertrag_freigabe_fassung`).

/**
 * Wer für eine Kundin zuständig ist: Projektleitung, sonst Betreuer, sonst wer die Offerte betreut, sonst wer die
 * Anfrage hat. Neu zählt bei der Anfrage zuerst die zugeteilte Person (`tour_person_id`, setzt die Zuteilung);
 * das ältere Kürzel in `zustaendig` bleibt als Rückfall. So steht im Portal schon vor der ersten Offerte ein Name.
 */
create or replace function intern.portal_zustaendig(p_kontakt uuid, p_objekt uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select x.id
    from (select (select p.verantwortlich_id from public.projekte p
                   where p.kontakt_id = p_kontakt and p.geloescht_am is null and p.verantwortlich_id is not null
                   order by (p.objekt_id is not distinct from p_objekt) desc, p.erstellt_am desc limit 1) as id, 1 as rang
          union all
          select (select k.betreuer_id from public.kontakte k where k.id = p_kontakt), 2
          union all
          -- Wer die laufende oder letzte Offerte betreut, ist schon vor dem Vertrag die Ansprechperson.
          select (select o.verantwortlich_id from public.offerten o
                   where o.kontakt_id = p_kontakt and o.geloescht_am is null and o.verantwortlich_id is not null
                   order by (o.status = 'verloren'), (o.objekt_id is not distinct from p_objekt) desc, o.erstellt_am desc limit 1), 3
          union all
          select (select v.tour_person_id from public.verkaufschancen v
                   where v.kontakt_id = p_kontakt and v.geloescht_am is null and v.tour_person_id is not null
                     and v.stufe <> 'kein_interesse'
                   order by (v.stufe = 'abgeschlossen'), v.erstellt_am desc limit 1), 4
          union all
          select (select y.id from public.verkaufschancen v
                    join public.personen y on y.kuerzel = v.zustaendig and y.aktiv and y.geloescht_am is null
                   where v.kontakt_id = p_kontakt and v.geloescht_am is null and nullif(v.zustaendig, '') is not null
                   order by (v.stufe in ('kein_interesse', 'abgeschlossen')), v.erstellt_am desc limit 1), 5) w
    join public.personen x on x.id = w.id and x.aktiv and x.geloescht_am is null
   order by w.rang limit 1
$$;

create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             -- Richtofferte: ein Richtpreis, nicht bestellbar. Dazu die letzte Terminanfrage, damit die Seite
             -- «angefragt am …» zeigt statt den Knopf ein zweites Mal.
             'offerte_id', ro.id, 'richtpreis', case when ro.richtofferte then true end,
             -- Werkvertrag: der Werklohn inkl. MWST, damit er vor der Unterschrift auf der Seite steht, auch wenn noch
             -- kein Projekt mit Zahlungsplan besteht.
             'werklohn_rappen', wv.betrag_rappen,
             'termin_anfrage', case when ro.richtofferte then (
               select jsonb_build_object('am', a.erstellt_am, 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis)
                 from public.portal_anliegen a
                 join public.dokument_fassungen af on af.id = a.fassung_id
                where a.zweck = 'termin' and af.bezug_id = ro.id and a.geloescht_am is null
                order by a.erstellt_am desc limit 1) end,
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
      left join public.dokument_fassungen df on df.id = d.id and d.art = 'offerte'
      left join public.offerten ro on ro.id = df.bezug_id
      left join public.dokument_fassungen wf on wf.id = d.id and d.art = 'werkvertrag'
      left join public.werkvertraege wv on wv.id = wf.bezug_id and wv.geloescht_am is null
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true
      cross join lateral (select d.offen and coalesce(ich.status, 'offen') = 'offen'
                                 and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)) as ja) kann),
    '[]'))
$$;

/**
 * Ändert jemand einen freigegebenen Werkvertrag (neue Fassung), gilt die Freigabe nicht mehr: Freigegeben war die
 * alte Fassung. Der Stand wird geleert (das Band «Freigegeben» verschwindet, Senden braucht eine neue Freigabe),
 * und die Zeichnenden bekommen die Glocke, wenn es jemand anderes war.
 */
create or replace function intern.vertrag_freigabe_nach_aenderung() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ich public.personen;
begin
  if new.version is not distinct from old.version or coalesce(old.freigabe ->> 'stand', '') <> 'freigegeben' then
    return new;
  end if;
  new.freigabe := null;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is not null and not intern.darf_vertrag_freigeben(new.mandant) then
    perform intern.glocke(intern.vertrag_zeichner_ids(new.mandant), 'info',
      'Werkvertrag ' || new.nummer || ' wurde nach der Freigabe geändert',
      'Le contrat ' || new.nummer || ' a été modifié après la validation',
      ich.name || ' hat den Vertrag geändert. Die Freigabe gilt nicht mehr.',
      ich.name || ' a modifié le contrat. La validation n’est plus valable.',
      '/workcontracts?vertrag=' || new.id);
  end if;
  return new;
end
$$;
drop trigger if exists vertrag_freigabe_fassung on public.werkvertraege;
create trigger vertrag_freigabe_fassung before update of version on public.werkvertraege
  for each row execute function intern.vertrag_freigabe_nach_aenderung();


select intern.mandatslogik_einrichten();
