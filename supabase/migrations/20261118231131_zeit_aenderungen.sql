-- Nachträglich erfasste oder geänderte Zeiten sichtbar machen (Chris 2.12.2026: «man soll sehen, wenn ein Mitarbeiter
-- nachträglich die Zeit ändert, um Betrug zu vermeiden»).
-- Der Trigger merkt sich, ohne dass jemand etwas tun muss:
--   - nachgetragen_am/-von: Zeit wurde ganz von Hand erfasst (mit Ende) statt gestempelt.
--   - aenderungen: jede spätere Änderung an Beginn, Ende, Pause oder Posten mit Zeitpunkt, wer, und den alten Werten;
--     auch «Gehen» mehr als 15 Minuten rückwirkend und das Entfernen. Diese Spalten ändert nur der Trigger.

alter table public.zeiten
  add column if not exists nachgetragen_am timestamptz,
  add column if not exists nachgetragen_von uuid references public.personen (id),
  add column if not exists aenderungen jsonb not null default '[]';
comment on column public.zeiten.nachgetragen_am is 'Von Hand nachgetragen (nicht gestempelt) am; setzt nur der Trigger.';
comment on column public.zeiten.aenderungen is
  'Spätere Änderungen [{am, von, wer, was, alt: {start, stopp, pause_min, intern}}]; setzt nur der Trigger.';

create or replace function intern.zeit_aenderung_merken() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_ich uuid := intern.meine_person_id();
  v_wer text := (select coalesce(p.kurzzeichen, p.name) from public.personen p where p.id = v_ich);
  v_was text;
begin
  if tg_op = 'INSERT' then
    new.aenderungen := '[]';
    new.nachgetragen_am := null;
    new.nachgetragen_von := null;
    -- Gestempelt wird ohne Ende; wer gleich mit Ende erfasst, trägt nach.
    if new.stopp is not null then
      new.nachgetragen_am := now();
      new.nachgetragen_von := v_ich;
    end if;
    return new;
  end if;

  -- Diese Spalten setzt nur der Trigger.
  new.aenderungen := old.aenderungen;
  new.nachgetragen_am := old.nachgetragen_am;
  new.nachgetragen_von := old.nachgetragen_von;

  if new.geloescht_am is not null and old.geloescht_am is null then
    v_was := 'entfernt';
  elsif old.stopp is not null
        and (new.start, new.stopp, new.pause_min, new.intern) is distinct from (old.start, old.stopp, old.pause_min, old.intern) then
    v_was := 'geaendert';
  elsif old.stopp is null and new.start is distinct from old.start then
    v_was := 'geaendert';
  elsif old.stopp is null and new.stopp is not null and new.stopp < now() - interval '15 minutes' then
    v_was := 'gehen_spaeter';
  end if;

  if v_was is not null then
    new.aenderungen := old.aenderungen || jsonb_build_array(jsonb_build_object(
      'am', now(), 'von', v_ich, 'wer', v_wer, 'was', v_was,
      'alt', jsonb_build_object('start', old.start, 'stopp', old.stopp, 'pause_min', old.pause_min, 'intern', old.intern)));
  end if;
  return new;
end
$$;

drop trigger if exists aenderung_merken on public.zeiten;
create trigger aenderung_merken before insert or update on public.zeiten
  for each row execute function intern.zeit_aenderung_merken();
