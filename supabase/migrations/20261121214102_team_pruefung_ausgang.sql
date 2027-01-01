-- Ausgangskorb nach der unabhängigen Prüfung vom 1.1.2027 (Bericht TEAM):
--  - «Mein Tag per E-Mail» geht nur an die eigene Adresse (TEAM-04: ging an jede Adresse, ohne Freigabe).
--  - «Kopie an» wird wie «An» geprüft (TEAM-22: «x» wurde angenommen).
--  - «Später senden» nimmt keine Zeit in der Vergangenheit (TEAM-14).
--  - «Aus meinem Outlook senden» setzt auch den Namen in der Unterschrift auf mich (TEAM-11).
--  - Spesen: Datum nicht in der Zukunft, Betrag und Kilometer mit vernünftiger Obergrenze (TEAM-10).

/** Prüft neue Einträge, bevor sie im Ausgangskorb liegen (gilt für jeden Weg, auch für künftige). */
create or replace function intern.ausgang_eingang_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  -- Nur neue oder geänderte Kopie-Adressen, damit ältere Einträge weiter bearbeitet werden können.
  if new.kanal = 'mail' and (tg_op = 'INSERT' or new.cc is distinct from old.cc)
     and nullif(trim(coalesce(new.cc, '')), '') is not null
     and trim(new.cc) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+(\s*[,;]\s*[^@\s]+@[^@\s]+\.[^@\s]+)*$' then
    raise exception using errcode = 'P0001', message = 'ausgang.adresse_ungueltig';
  end if;
  if new.art = 'tagesuebersicht' and auth.uid() is not null
     and (tg_op = 'INSERT' or new.an is distinct from old.an or new.cc is distinct from old.cc) then
    select lower(trim(p.email)) into v_email from public.personen p where p.id = intern.meine_person_id();
    if v_email is null or lower(trim(new.an)) <> v_email or nullif(trim(coalesce(new.cc, '')), '') is not null then
      raise exception using errcode = 'P0001', message = 'ausgang.nur_an_mich';
    end if;
  end if;
  return new;
end
$$;
drop trigger if exists eingang_pruefen on public.ausgangskorb;
create trigger eingang_pruefen before insert or update of cc, an on public.ausgangskorb
  for each row execute function intern.ausgang_eingang_pruefen();

/**
 * Freigeben, auf Wunsch zu einer späteren Zeit (p_sende_ab) und mit kurzer Frist zum Zurückholen (p_warten_s, höchstens
 * 60 Sekunden). Gibt die Zahl der freigegebenen Einträge zurück. Eine gewählte Zeit muss in der Zukunft liegen.
 */
create or replace function public.ausgang_freigeben(p_ids uuid[], p_sende_ab timestamptz default null,
                                                    p_warten_s int default 0) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_n int;
begin
  if p_sende_ab is not null and p_sende_ab < now() - interval '1 minute' then
    raise exception using errcode = 'P0001', message = 'ausgang.zeit_vorbei';
  end if;
  update public.ausgangskorb
     set status = 'freigegeben', freigegeben_von = intern.meine_person_id(), freigegeben_am = now(), fehler = null,
         sende_ab = coalesce(p_sende_ab, sende_ab),
         rueckgaengig_bis = case when coalesce(p_warten_s, 0) > 0
                                 then now() + make_interval(secs => least(p_warten_s, 60)) end,
         zurueck_an = null
   where id = any (p_ids) and status in ('wartet', 'fehler') and geloescht_am is null;
  get diagnostics v_n = row_count;
  return v_n;
end
$$;

/** Sendezeit setzen oder ändern (null = sofort nach der Freigabe); eine gewählte Zeit muss in der Zukunft liegen. */
create or replace function public.ausgang_planen(p_ids uuid[], p_sende_ab timestamptz) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_n int;
begin
  if p_sende_ab is not null and p_sende_ab < now() - interval '1 minute' then
    raise exception using errcode = 'P0001', message = 'ausgang.zeit_vorbei';
  end if;
  update public.ausgangskorb set sende_ab = p_sende_ab
   where id = any (p_ids) and status in ('wartet', 'freigegeben', 'fehler') and geloescht_am is null;
  get diagnostics v_n = row_count;
  return v_n;
end
$$;

/**
 * Absender auf mich wechseln (z. B. Microsoft-Verbindung der Kollegin abgelaufen): geht dann aus meinem Outlook. Der
 * Name des bisherigen Absenders in der Unterschrift (am Schluss des Textes) wird durch meinen ersetzt, damit die Mail
 * nicht aus meinem Postfach mit fremdem Namen unterschrieben ankommt (Prüfung 1.1.2027).
 */
create or replace function public.ausgang_absender_ich(p_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  a public.ausgangskorb;
  v_ich uuid := intern.meine_person_id();
  v_alt text;
  v_neu text := (select p.name from public.personen p where p.id = v_ich);
begin
  select * into a from public.ausgangskorb
   where id = p_id and kanal = 'mail' and status in ('wartet', 'fehler') and geloescht_am is null;
  if not found then raise exception using errcode = 'P0001', message = 'ausgang.nicht_aenderbar'; end if;
  v_alt := (select p.name from public.personen p where p.id = a.absender_person_id);
  update public.ausgangskorb
     set absender_person_id = v_ich,
         text = case when v_alt is null or v_neu is null or a.text is null or a.absender_person_id = v_ich then a.text
                     else left(a.text, greatest(length(a.text) - 400, 0))
                          || replace(right(a.text, least(length(a.text), 400)), v_alt, v_neu) end,
         html = case when v_alt is null or v_neu is null or a.html is null or a.absender_person_id = v_ich then a.html
                     else left(a.html, greatest(length(a.html) - 1500, 0))
                          || replace(right(a.html, least(length(a.html), 1500)), v_alt, v_neu) end
   where id = p_id;
end
$$;

/** Spesen mit Datum in der Zukunft oder offensichtlichem Tippfehler ablehnen (nur beim Erfassen und Ändern). */
create or replace function intern.spesen_grenzen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if new.datum > (now() at time zone 'Europe/Zurich')::date then
    raise exception using errcode = 'P0001', message = 'spesen.datum_zukunft';
  end if;
  if coalesce(new.betrag_rappen, 0) > 10000000 or coalesce(new.km, 0) > 5000 then
    raise exception using errcode = 'P0001', message = 'spesen.zu_hoch';
  end if;
  return new;
end
$$;
drop trigger if exists grenzen on public.spesen;
create trigger grenzen before insert or update of datum, betrag_rappen, km on public.spesen
  for each row execute function intern.spesen_grenzen();

select intern.mandatslogik_einrichten();
