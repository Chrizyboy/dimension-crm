-- Chris, 1.12.2026: «wir hatten mal preise intern und preise für kunden, nun sind nurnoch kundenpreise drin» und
-- «auf die finanzen haben nur chris, erich, andy und loris zugriff». Seit Entscheid 0064 sieht die Administration
-- (Chris, Loris) alle Bereiche, das Recht «admin» brachte aber keine Einkaufspreise und keine Finanzen mit: Loris sah
-- in «Preise» nur «Für Kunden». Neu bringt «admin» Einkauf/Marge, Planung und Visum. Finanzen bringt «admin» bewusst
-- nicht mit: die sehen nur Chris, Erich, Andy und Loris, gesetzt als eigenes Recht «finanzen» an diesen vier Personen
-- (Finanzplan-Thread, 1.12.2026). Ebenso bleibt die Personal-Akte fremder Personen (Lohn, Notizen) bei «personal».

create or replace function intern.wirksame_rechte(p_person uuid)
returns text[]
language sql stable security definer set search_path = '' as $$
  with r as (
    select p.rechte || coalesce(ro.rechte, '{}') as roh
      from public.personen p
      left join public.rollen ro on ro.schluessel = p.rolle and ro.aktiv and ro.geloescht_am is null
     where p.id = p_person and p.aktiv and p.geloescht_am is null
       and (p.austritt_am is null or p.austritt_am >= intern.heute_ch())
  )
  select array(select distinct x from r, unnest(
           array['basis'] || r.roh
           || case when 'gl' = any (r.roh) then array['preise', 'finanzen', 'planung', 'personal', 'marge', 'visum']
                   else '{}'::text[] end
           || case when 'admin' = any (r.roh) then array['preise', 'planung', 'marge', 'visum']
                   else '{}'::text[] end) x order by 1)
    from r
$$;
