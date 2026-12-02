-- Pause-Knopf in der Stempeluhr (Chris 2.12.2026: «Kommen, Gehen und Pausen stempeln»).
-- Eine laufende Zeit kann in Pause gehen (`pause_seit`) und weiterlaufen; jede Pause steht mit von/bis in
-- `pausen`, die Summe wie bisher in `pause_min`, damit Soll/Ist, Rapporte und Export unverändert rechnen.

alter table public.zeiten
  add column if not exists pause_seit timestamptz,
  add column if not exists pausen jsonb not null default '[]';

comment on column public.zeiten.pause_seit is 'Laufende Pause seit (nur bei laufender Zeit), sonst leer.';
comment on column public.zeiten.pausen is 'Gestempelte Pausen [{von, bis}] dieser Zeit; Summe steht in pause_min.';

/**
 * Schliesst eine offene Pause, sobald die Zeit endet, egal über welchen Weg (Gehen, neuer Start, Korrektur):
 * Pause endet beim Stopp, Minuten kommen zu `pause_min`. Warum Trigger: `zeit_starten` beendet die laufende
 * Zeit selbst, und die Handy-Warteschlange stoppt über dieselben Funktionen.
 */
create or replace function intern.zeit_pause_schliessen() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_bis timestamptz;
begin
  if new.stopp is not null and new.pause_seit is not null then
    v_bis := greatest(least(new.stopp, now()), new.pause_seit);
    new.pausen := coalesce(new.pausen, '[]') || jsonb_build_array(jsonb_build_object('von', new.pause_seit, 'bis', v_bis));
    new.pause_min := coalesce(new.pause_min, 0) + round(extract(epoch from (v_bis - new.pause_seit)) / 60.0)::int;
    new.pause_seit := null;
  end if;
  return new;
end
$$;

drop trigger if exists pause_schliessen on public.zeiten;
create trigger pause_schliessen before insert or update on public.zeiten
  for each row execute function intern.zeit_pause_schliessen();

/** Pause beginnen (p: id). Nur eigene laufende Zeit; schon in Pause: nichts tun (Doppelklick, Funkloch). */
create or replace function public.zeit_pause(p jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  z public.zeiten;
begin
  select * into z from public.zeiten where id = (p ->> 'id')::uuid and geloescht_am is null;
  if not found or z.person_id is distinct from intern.meine_person_id() then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_nicht_gefunden';
  end if;
  if z.stopp is not null or z.pause_seit is not null then return; end if;
  update public.zeiten set pause_seit = coalesce(nullif(p ->> 'zeit', '')::timestamptz, now()) where id = z.id;
end
$$;

/** Pause beenden, weiter arbeiten (p: id). Nicht in Pause: nichts tun. */
create or replace function public.zeit_weiter(p jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  z public.zeiten;
  v_bis timestamptz;
begin
  select * into z from public.zeiten where id = (p ->> 'id')::uuid and geloescht_am is null;
  if not found or z.person_id is distinct from intern.meine_person_id() then
    raise exception using errcode = 'P0001', message = 'baustelle.zeit_nicht_gefunden';
  end if;
  if z.stopp is not null or z.pause_seit is null then return; end if;
  v_bis := greatest(coalesce(nullif(p ->> 'zeit', '')::timestamptz, now()), z.pause_seit);
  update public.zeiten
     set pausen = pausen || jsonb_build_array(jsonb_build_object('von', z.pause_seit, 'bis', v_bis)),
         pause_min = pause_min + round(extract(epoch from (v_bis - z.pause_seit)) / 60.0)::int,
         pause_seit = null
   where id = z.id;
end
$$;

grant execute on function public.zeit_pause(jsonb) to authenticated;
grant execute on function public.zeit_weiter(jsonb) to authenticated;
