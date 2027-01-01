-- Varianten A/B/C einer Offerte (Chris 1.1.2027: «Eine Offerte, bis drei Varianten»): Richtofferte rechnet sie,
-- jede Eturnity-Variante kommt als eigenes PDF mit eigener Stückliste dazu. Die Wahl bestimmt Betrag, Leistung,
-- Batterie und Stückliste der Offerte (daraus Werkvertrag und Auswahl im Portal). Angenommen wird nur mit Wahl.

create or replace function public.offerte_angaben_setzen(p_offerte uuid, p jsonb)
 returns void
 language plpgsql
 set search_path to ''
as $function$
declare
  o public.offerten;
  v jsonb;
  gewaehlt jsonb;
begin
  select * into o from public.offerten where id = p_offerte and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'stand.unbekannt'; end if;
  if p ? 'varianten' then
    v := p -> 'varianten';
    if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 4
       or exists (select 1 from jsonb_array_elements(v) x where nullif(trim(coalesce(x ->> 'k', '')), '') is null) then
      raise exception using message = 'offerte.varianten_ungueltig';
    end if;
    -- Die Variante, die heute in der Offerte steht, behält deren Stückliste: sonst ginge sie beim Wechsel auf eine
    -- andere Variante (mit eigener Stückliste) verloren.
    if o.stueckliste is not null then
      v := (select coalesce(jsonb_agg(case
                when x -> 'stueckliste' is null and x ->> 'k' = coalesce(o.variante, v -> 0 ->> 'k')
                  then x || jsonb_build_object('stueckliste', o.stueckliste)
                else x end order by n), '[]'::jsonb)
              from jsonb_array_elements(v) with ordinality as e(x, n));
    end if;
  end if;
  if nullif(p ->> 'variante', '') is not null
     and not exists (select 1 from jsonb_array_elements(coalesce(v, o.varianten)) x where x ->> 'k' = p ->> 'variante') then
    raise exception using message = 'offerte.variante_unbekannt';
  end if;
  select x into gewaehlt from jsonb_array_elements(coalesce(v, o.varianten)) x
   where x ->> 'k' = coalesce(nullif(p ->> 'variante', ''), case when p ? 'variante' then null else o.variante end)
   limit 1;
  update public.offerten set
    gueltig_bis = case when p ? 'gueltig_bis' then nullif(p ->> 'gueltig_bis', '')::date else gueltig_bis end,
    chance_prozent = case when p ? 'chance_prozent' then nullif(p ->> 'chance_prozent', '')::int else chance_prozent end,
    entscheid_erwartet = case when p ? 'entscheid_erwartet' then nullif(p ->> 'entscheid_erwartet', '')::date else entscheid_erwartet end,
    konkurrenz = case when p ? 'konkurrenz' then nullif(trim(p ->> 'konkurrenz'), '') else konkurrenz end,
    rabatt_prozent = case when p ? 'rabatt_prozent' then nullif(p ->> 'rabatt_prozent', '')::numeric else rabatt_prozent end,
    unterlagen = case when jsonb_typeof(p -> 'unterlagen') = 'object' then unterlagen || (p -> 'unterlagen') else unterlagen end,
    varianten = coalesce(v, varianten),
    variante = case when p ? 'variante' then nullif(p ->> 'variante', '') else variante end,
    -- Die gewählte Variante bestimmt Betrag, Leistung, Batterie und Stückliste der Offerte.
    betrag_rappen = coalesce(nullif(gewaehlt ->> 'betrag_rappen', '')::bigint, betrag_rappen),
    leistung_kwp = coalesce(nullif(gewaehlt ->> 'kwp', '')::numeric, leistung_kwp),
    batterie = case when gewaehlt is null then batterie else nullif(gewaehlt ->> 'batterie', '') end,
    stueckliste = case when jsonb_typeof(gewaehlt -> 'stueckliste') = 'array' then gewaehlt -> 'stueckliste'
                       else stueckliste end
  where id = o.id;
  if p ? 'variante' and nullif(p ->> 'variante', '') is distinct from o.variante then
    perform intern.vermerke(o.kontakt_id, o.verkaufschance_id, null,
      format('Offerte %s: Variante %s gewählt', o.nummer, coalesce(nullif(p ->> 'variante', ''), '–')),
      jsonb_build_object('offerte_id', o.id, 'variante', p ->> 'variante'));
  end if;
end
$function$;

/** Mit mehr als einer Variante wird eine Offerte nur mit gewählter Variante angenommen (Werkvertrag daraus). */
create or replace function intern.offerte_variante_pruefen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'angenommen' and old.status is distinct from 'angenommen'
     and jsonb_array_length(coalesce(new.varianten, '[]'::jsonb)) > 1
     and (new.variante is null or not exists (select 1 from jsonb_array_elements(new.varianten) x where x ->> 'k' = new.variante)) then
    raise exception using message = 'offerte.variante_waehlen';
  end if;
  return new;
end
$$;
create trigger variante_pruefen before update of status on public.offerten
  for each row execute function intern.offerte_variante_pruefen();

select intern.mandatslogik_einrichten();
