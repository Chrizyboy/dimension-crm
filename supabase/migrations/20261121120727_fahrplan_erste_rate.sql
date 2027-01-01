-- Fahrplan: welche Rate die erste ist, bestimmt bei gleichem Datum die Reihenfolge des Zahlungsplans.
--
-- Der Schritt «Anzahlung» gilt als erledigt, wenn die erste Rate bezahlt ist. Die erste Rate wurde nach Fälligkeit und
-- Anlagezeit gesucht. Raten eines Plans entstehen aber im selben Augenblick und haben oft kein Fälligkeitsdatum (es
-- steht auf der Rechnung, nicht im Vertrag). Dann war die Wahl Zufall: Sobald die Anzahlung bezahlt war, konnte eine
-- andere Rate als «erste» gelten und der Schritt blieb offen. Aufgefallen am 01.01.2027 im Testlauf des Kundenportals
-- (Seite «Projekt» sagte «Anzahlung folgt», die Seite «Zahlungen» «bezahlt»).
-- Neu entscheidet bei Gleichstand `zahlungsplan.reihenfolge`. Sonst ist die Sicht unverändert.

create or replace view public.projekt_fahrplan with (security_invoker = true) as
with projekt as (
  select p.id as projekt_id, p.status, p.bau_status, p.material_status, p.unterzeichnet_am, p.checkliste, p.ablauf_vorlage_id,
         e.fest_von, e.fest_bis, coalesce(e.anzahl, 0) as einsaetze,
         coalesce(z.anzahl, 0) as tranchen, z.erste_bezahlt, z.bezahlt,
         exists (select 1 from public.anlagen a where a.projekt_id = p.id and a.ibn_am is not null and a.geloescht_am is null) as anlage_ibn
    from public.projekte p
    left join lateral (
      select min(x.von) filter (where x.art <> 'geplant') as fest_von, max(x.bis) filter (where x.art <> 'geplant') as fest_bis,
             count(*) as anzahl
        from public.einsaetze x where x.projekt_id = p.id and x.geloescht_am is null
    ) e on true
    left join lateral (
      select count(*) as anzahl, count(*) filter (where y.bezahlt_am is not null) as bezahlt,
             (array_agg(y.bezahlt_am is not null order by y.faellig_am nulls last, y.reihenfolge, y.erstellt_am))[1] as erste_bezahlt
        from public.zahlungsplan y where y.projekt_id = p.id and y.geloescht_am is null
    ) z on true
   where p.geloescht_am is null
), basis as (
  select p.*,
         s.id as ablauf_schritt_id, s.phase, s.schluessel, s.name_de, s.name_fr, s.reihenfolge, s.pflicht,
         s.bewilligung, s.elektriker, s.auto, s.hinweis_de, s.hinweis_fr, s.frist_nach, s.frist_tage,
         ps.stand as gespeichert, ps.frist as eigene_frist, ps.eingereicht_am, ps.erledigt_am, ps.notiz,
         r.erledigt_am as bezug_erledigt_am
    from projekt p
    join public.ablauf_schritte s on s.ablauf_vorlage_id = p.ablauf_vorlage_id and s.geloescht_am is null
    left join public.projekt_schritte ps on ps.projekt_id = p.projekt_id and ps.schluessel = s.schluessel and ps.geloescht_am is null
    left join public.projekt_schritte r on r.projekt_id = p.projekt_id and r.schluessel = s.frist_nach and r.stand = 'erledigt'
                                       and r.geloescht_am is null
), stand as (
  select b.*,
    case b.auto
      when 'vertrag' then case when b.unterzeichnet_am is not null or b.status in ('auftrag', 'im_bau', 'abgeschlossen') then 'erledigt' else 'offen' end
      when 'anzahlung' then case when b.tranchen > 0 then case when b.erste_bezahlt then 'erledigt' else 'offen' end
                                 else coalesce(b.gespeichert, 'offen') end
      when 'schluss' then case when b.tranchen > 1 then case when b.bezahlt = b.tranchen then 'erledigt' when b.bezahlt > 0 then 'teilweise' else 'offen' end
                               else coalesce(b.gespeichert, 'offen') end
      when 'termin' then case when b.status = 'abgeschlossen' or b.bau_status in ('terminiert', 'ibn', 'fertig') or b.fest_von is not null then 'erledigt'
                              when b.einsaetze > 0 then 'teilweise' else 'offen' end
      when 'montage' then case when b.status = 'abgeschlossen' or b.bau_status in ('ibn', 'fertig') then 'erledigt'
                               when b.fest_von is null then 'offen'
                               when b.fest_bis < current_date then 'erledigt'
                               when b.fest_von <= current_date then 'teilweise' else 'offen' end
      when 'ibn' then case when b.status = 'abgeschlossen' or b.bau_status = 'fertig' or b.anlage_ibn then 'erledigt'
                           when b.bau_status = 'ibn' then 'teilweise' else 'offen' end
      when 'material' then case b.material_status when 'lager' then 'erledigt' when 'bestellt' then 'teilweise'
                                else coalesce(b.gespeichert, 'offen') end
      when 'elektro' then coalesce(b.gespeichert, case when b.status = 'abgeschlossen' or b.bau_status in ('ibn', 'fertig') then 'erledigt' else 'offen' end)
      else coalesce(b.gespeichert,
        case b.schluessel
          when 'netz' then intern.checkliste_stand(b.checkliste ->> 'drt')
          when 'ia' then intern.checkliste_stand(b.checkliste ->> 'ai')
          when 'schema' then intern.checkliste_stand(b.checkliste ->> 'schema')
          when 'iat' then intern.checkliste_stand(b.checkliste ->> 'iat')
          when 'sina' then intern.checkliste_paar(b.checkliste ->> 'rsF', b.checkliste ->> 'pmF')
          when 'kontrolle' then intern.checkliste_paar(b.checkliste ->> 'rsR', b.checkliste ->> 'pmR')
          when 'cert' then intern.checkliste_stand(b.checkliste ->> 'certification')
        end, 'offen')
    end as stand,
    coalesce(b.auto in ('vertrag', 'termin', 'montage', 'ibn') or (b.auto in ('anzahlung', 'schluss') and b.tranchen > 0), false)
      as automatisch
  from basis b
), frist as (
  select s.*, coalesce(s.eigene_frist, s.bezug_erledigt_am + coalesce(s.frist_tage, 0)) as frist
  from stand s
)
select f.projekt_id, f.ablauf_schritt_id, f.phase, f.schluessel, f.name_de, f.name_fr, f.reihenfolge, f.pflicht,
       f.bewilligung, f.elektriker, f.auto, f.automatisch, f.hinweis_de, f.hinweis_fr,
       f.stand, f.gespeichert, f.frist, f.eigene_frist, f.eingereicht_am, f.erledigt_am, f.notiz,
       f.stand not in ('erledigt', 'nicht_noetig') and f.frist < current_date as ueberfaellig,
       f.stand not in ('erledigt', 'nicht_noetig') and f.frist between current_date and current_date + 7 as bald
  from frist f;
