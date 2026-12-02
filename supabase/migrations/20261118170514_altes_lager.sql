-- Bestand im alten Lager (Chris 02.12.2026): die bisher gezählte Lagerliste gehört ins CRM, aber NICHT ins neue Lager
-- Bulle. Darum eine eigene, einfache Liste ohne Lagerplatz, Reservierung oder Bewegung; Bestellvorschlag und
-- «Lager buchen» sehen sie nicht. Was später ins neue Lager kommt, wird dort normal eingebucht.
-- Wiederholbar, weil Chris die Liste vorab über den SQL Editor einspielen kann (dann überspringt der Doppelklick sie).

do $$
begin
  if to_regclass('public.lager_altbestand') is not null then return; end if;
  create table public.lager_altbestand (
    id          uuid primary key default gen_random_uuid(),
    bezeichnung text not null check (trim(bezeichnung) <> ''),
    nummer      text,
    typ         text,
    hersteller  text,
    -- leer = Menge noch unklar («?» in der Zählliste)
    menge       numeric check (menge >= 0),
    zustand     text,
    -- leer = noch nicht entschieden, ob verkauft wird
    verkauf     boolean,
    notiz       text
  );
  comment on table public.lager_altbestand is 'Gezählter Bestand im alten Lager, getrennt vom neuen Lager (lagerbestand).';
  perform intern.richte_fachtabelle_ein('lager_altbestand');
end
$$;
