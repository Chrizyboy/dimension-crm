-- Service-Fälle nur an Personen zuteilen, die Aftersales öffnen können (Chris 1.1.2027, Karte «Nur Personen mit
-- Zugriff»; Prüfung TEAM). Gleiche Regel wie die Seitenleiste (src/lib/rechte.ts `darfModul`): Recht «admin» sieht
-- alles, sonst die freigegebenen Bereiche der Person, ohne eigene Auswahl die der Rolle. Übergang wie dort: «gl» ohne
-- jede Auswahl sieht alles.

/** Kann die Person den Bereich in der App öffnen? */
create or replace function intern.sieht_bereich(p_person uuid, p_bereich text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select 'admin' = any (intern.wirksame_rechte(p.id))
        or p_bereich = any (case when cardinality(p.bereiche) > 0 then p.bereiche else coalesce(r.bereiche, '{}') end)
        or (cardinality(coalesce(nullif(p.bereiche, '{}'), r.bereiche, '{}')) = 0
            and 'gl' = any (intern.wirksame_rechte(p.id)))
      from public.personen p
      left join public.rollen r on r.schluessel = p.rolle
     where p.id = p_person), false)
$$;

/** Wer für die Zuteilung eines Service-Falls zur Wahl steht: aktive Personen mit Zugriff auf Aftersales. */
create or replace function public.service_personen() returns table (id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name
    from public.personen p
   where p.aktiv and p.geloescht_am is null and intern.meine_person_id() is not null
     and intern.sieht_bereich(p.id, 'aftersales')
   order by p.name
$$;
revoke execute on function public.service_personen() from public, anon;
grant execute on function public.service_personen() to authenticated;

/** Mitarbeiter für einen Fall wählen. Sonst wie 20261117204605, neu nur Personen mit Zugriff auf Aftersales. */
create or replace function public.service_zuteilen(p_fall uuid, p_person uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
  wer text := (select name from public.personen where id = p_person and aktiv and geloescht_am is null);
  f public.service_faelle;
begin
  if wer is null then raise exception using errcode = 'P0001', message = 'service.person_unbekannt'; end if;
  if not intern.sieht_bereich(p_person, 'aftersales') then
    raise exception using errcode = 'P0001', message = 'service.person_ohne_zugriff';
  end if;
  update public.service_faelle
     set person_id = p_person, zugeteilt_am = now(),
         verlauf = coalesce(verlauf, '[]') || jsonb_build_array(jsonb_build_object('am', now(), 'person_id', ich,
                     'art', 'system', 'text', 'Zugeteilt an ' || wer))
   where id = p_fall and geloescht_am is null
  returning * into f;
  if not found then raise exception using errcode = 'P0001', message = 'service.nicht_gefunden'; end if;
  if p_person is distinct from ich then perform intern.service_zuteilung_melden(f.id); end if;
end
$$;
revoke execute on function public.service_zuteilen(uuid, uuid) from public, anon;
grant execute on function public.service_zuteilen(uuid, uuid) to authenticated;

select intern.mandatslogik_einrichten();
