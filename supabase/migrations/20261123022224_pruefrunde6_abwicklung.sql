-- Prüfrunde 6, Abwicklung.

-- N2: Die Verkäuferin wurde still Projektleitung (aus der Offerte). Danach verlangte das System Erstvisa von ihr,
-- die sie mangels Recht «visum» und Bereich nicht geben konnte, und Baustellen-Meldungen gingen nur an sie.
-- Regel (nur Mandat Halora, Dimension bleibt wie bisher): Die Person aus der Offerte bleibt Projektleitung, wenn sie
-- das Recht «visum» hat. Sonst: Einstellung `zustaendigkeiten.projektleitung` (Kürzel, auch je Mandat
-- `{"halora": "andreas"}`) → Rolle «projektleitung» → Geschäftsleitung («gl»). Findet sich niemand, bleibt es wie vorher.
create or replace function intern.projektleitung_fuer(p_vorschlag uuid, p_mandant text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cfg jsonb := (select wert -> 'projektleitung' from public.einstellungen where schluessel = 'zustaendigkeiten');
  v_kuerzel text := case jsonb_typeof(v_cfg) when 'string' then v_cfg #>> '{}'
                                             when 'object' then v_cfg ->> p_mandant end;
  v_id uuid;
begin
  if p_vorschlag is not null and 'visum' = any (intern.wirksame_rechte(p_vorschlag)) then
    return p_vorschlag;
  end if;
  select p.id into v_id from public.personen p
   where p.aktiv and p.geloescht_am is null and (p_mandant is null or p_mandant = any (p.mandate))
     and (p.kuerzel = v_kuerzel
          or (v_kuerzel is null and p.rolle = 'projektleitung'))
   order by (p.kuerzel = v_kuerzel) desc nulls last, p.name
   limit 1;
  if v_id is null then
    select p.id into v_id from public.personen p
     where p.id = any (intern.gl_personen()) and (p_mandant is null or p_mandant = any (p.mandate))
     order by p.name limit 1;
  end if;
  return coalesce(v_id, p_vorschlag);
end
$$;

create or replace function intern.projektleitung_setzen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.mandant = 'halora' then
    new.verantwortlich_id := intern.projektleitung_fuer(new.verantwortlich_id, new.mandant);
  end if;
  return new;
end
$$;

-- Nach aa_mandant (Name), damit das Mandat schon gesetzt ist.
drop trigger if exists ab_projektleitung on public.projekte;
create trigger ab_projektleitung before insert on public.projekte
  for each row execute function intern.projektleitung_setzen();

revoke execute on function intern.projektleitung_fuer(uuid, text) from public;
revoke execute on function intern.projektleitung_setzen() from public;


-- N7: Die Aufgabe «… prüfen und stellen» blieb offen, nachdem die Rechnung gestellt war. Ist kein Entwurf des
-- Projekts mehr offen, erledigt die Datenbank die automatischen Aufgaben zum Stellen selbst.
create or replace function intern.stellen_aufgaben_erledigen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.projekt_id is null then return null; end if;
  if exists (select 1 from public.rechnungen r where r.projekt_id = new.projekt_id and r.status = 'entwurf'
                and r.geloescht_am is null) then
    return null;
  end if;
  update public.aufgaben a
     set erledigt_am = now(), erledigt_notiz = 'Rechnung gestellt'
   where a.bezug_tabelle = 'projekte' and a.bezug_id = new.projekt_id and a.lauf_id is not null
     and a.erledigt_am is null and a.geloescht_am is null
     and (a.titel ilike '%stellen:%' or a.titel ilike '%émettre%');
  return null;
end
$$;

drop trigger if exists zz_stellen_aufgaben on public.rechnungen;
create trigger zz_stellen_aufgaben after update of status on public.rechnungen
  for each row when (old.status = 'entwurf' and new.status <> 'entwurf')
  execute function intern.stellen_aufgaben_erledigen();
revoke execute on function intern.stellen_aufgaben_erledigen() from public;

-- S6: Die Übergabe liess sich mit offenem Mangel auf «Nicht nötig» setzen und so umgehen. Jetzt gilt die Sperre
-- für «Erledigt» und «Nicht nötig».
create or replace function intern.projekt_uebergabe_pruefen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.schluessel = 'uebergabe' and new.stand in ('erledigt', 'nicht_noetig')
     and (tg_op = 'INSERT' or old.stand is distinct from new.stand)
     and exists (select 1 from public.projekt_maengel m
                  where m.projekt_id = new.projekt_id and m.status = 'offen' and m.geloescht_am is null) then
    raise exception using errcode = 'P0001', message = 'projekte.maengel_offen';
  end if;
  return new;
end
$$;

select intern.mandatslogik_einrichten();
