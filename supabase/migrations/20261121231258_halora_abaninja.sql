-- Halora und AbaNinja (Chris 1.1.2027): Lieferantenrechnungen hochladen, Chris oder Andy geben frei, danach gehen
-- sie von selbst an AbaNinja. Kundenrechnungen (Anzahlung, Zwischen-, Schlussrechnung) gibt im Mandat Halora nur
-- Chris oder Andy frei (Stellen = Freigabe); danach gehen sie als Entwurf an das eigene AbaNinja-Konto von Halora
-- (Karte 1.1.2027: nie ins Konto von Dimension) und der Abgleich holt Nummer, Stand und Zahlungen zurück.
-- Dimension bleibt, wie es ist («Dimension gibt es nachher nicht mehr»): dort ändert sich nichts.
--
-- 1. Freigebende je Mandat: einstellungen.finanzen.eingang.mandate.<m>.pruefer_ids bzw.
--    …rechnung_freigabe.mandate.<m>.person_ids, sonst Chris und Andy (kuerzel chris, andreas) für Halora.
-- 2. Belegadresse von AbaNinja je Mandat (…eingang.mandate.halora.abaninja_mail), nie die von Dimension für
--    Halora. Wird sie später eingetragen, gehen die schon freigegebenen Belege nach.
-- 3. Kundenrechnung Halora: Stellen nur durch Freigebende, gemerkt in freigegeben_von/_am.
-- 4. Zeitplan: abaninja_zu_uebergeben, abaninja_uebergabe_fehler, abaninja_abgleich_anwenden_mandat.

alter table public.rechnungen
  add column if not exists freigegeben_von uuid references public.personen (id),
  add column if not exists freigegeben_am timestamptz,
  add column if not exists abaninja_fehler text,
  add column if not exists abaninja_versucht_am timestamptz;
comment on column public.rechnungen.freigegeben_von is 'Halora: wer die Rechnung freigegeben (gestellt) hat.';
comment on column public.rechnungen.abaninja_fehler is 'Letzter Fehler der Übergabe an AbaNinja (Code), leer nach Erfolg.';

/** Personen aus einer Liste von IDs in der Konfiguration, sonst die mit den genannten Kürzeln. */
create or replace function intern.personen_aus(p_ids jsonb, p_kuerzel text[]) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null
        and p.id::text in (select jsonb_array_elements_text(case when jsonb_typeof(p_ids) = 'array' then p_ids else '[]' end))),
    (select array_agg(p.id) from public.personen p where p.aktiv and p.geloescht_am is null and p.kuerzel = any (p_kuerzel)),
    '{}')
$$;

/** Wer hochgeladene Lieferantenrechnungen eines Mandats freigibt. Halora: Chris oder Andy (Chris 1.1.2027). */
create or replace function intern.eingang_pruefer(p_mandant text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when p_mandant = 'halora'
    then intern.personen_aus(intern.fin_cfg() #> '{eingang,mandate,halora,pruefer_ids}', array['chris', 'andreas'])
    else intern.personen_aus(intern.fin_cfg() #> '{eingang,pruefer_ids}', array['erich', 'chris']) end
$$;

/** Wie bisher, aber für das aktive Mandat (Aufrufe aus der App laufen im Mandat der Rechnung). */
create or replace function intern.eingang_pruefer() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select intern.eingang_pruefer(coalesce(intern.mandant(), 'dimension'))
$$;

/** Beleg-Adresse von AbaNinja für ein Mandat. Halora nur die eigene, nie die von Dimension. */
create or replace function intern.eingang_belegadresse(p_mandant text) returns text
language sql stable security definer set search_path = '' as $$
  select nullif(trim(case when p_mandant = 'halora'
    then intern.fin_cfg() #>> '{eingang,mandate,halora,abaninja_mail}'
    else intern.fin_cfg() #>> '{eingang,abaninja_mail}' end), '')
$$;

/** Ein freigegebener, hochgeladener Beleg als Mail an AbaNinja (einmal pro Rechnung); gibt die Ausgangs-ID zurück. */
create or replace function intern.eingang_beleg_senden(e public.eingangsrechnungen) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_an text := intern.eingang_belegadresse(e.mandant);
  v_name text := intern.eingang_dateiname(e.datum, e.lieferant, e.nummer, e.grund);
  v_id uuid;
begin
  if e.quelle <> 'upload' or e.status not in ('bereit', 'bezahlt') or e.dokument_id is null
     or e.abaninja_ausgang_id is not null or v_an is null or e.geloescht_am is not null then
    return null;
  end if;
  perform set_config('app.mandant', e.mandant, true);
  insert into public.ausgangskorb (kanal, art, an, betreff, text, anhaenge, absender_person_id, sprache, bezug_tabelle,
                                   bezug_id, schluessel, status, freigegeben_von, freigegeben_am, mandant)
  values ('mail', 'abaninja_beleg', v_an, left(v_name, 200),
          e.lieferant || coalesce(' ' || e.nummer, '') || ' · ' || intern.chf_text((e.betrag_rappen)::bigint),
          jsonb_build_array(jsonb_build_object('dokument_id', e.dokument_id, 'name', v_name)),
          coalesce(e.visum_pl_von, e.hochgeladen_von), 'de', 'eingangsrechnungen', e.id,
          'eingang_abaninja:' || e.id, 'freigegeben', e.visum_pl_von, now(), e.mandant)
  on conflict do nothing
  returning id into v_id;
  if v_id is not null then
    update public.eingangsrechnungen set abaninja_ausgang_id = v_id where id = e.id;
  end if;
  return v_id;
end
$$;
revoke execute on function intern.eingang_beleg_senden(public.eingangsrechnungen) from public, anon, authenticated;

/** Nach der Freigabe einer hochgeladenen Rechnung: PDF an die Belegadresse des Mandats. */
create or replace function intern.eingang_an_abaninja() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'bereit' and old.status is distinct from 'bereit' then
    perform intern.eingang_beleg_senden(new);
  end if;
  return null;
end
$$;

/**
 * Belegadresse neu eingetragen: schon freigegebene Belege ohne Mail gehen jetzt nach (höchstens 90 Tage alt,
 * damit eine spät eingetragene Adresse nicht das ganze Archiv verschickt).
 */
create or replace function intern.eingang_belege_nachholen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  e public.eingangsrechnungen;
  v_alt text := current_setting('app.mandant', true);
begin
  if new.schluessel <> 'finanzen' or new.wert is not distinct from old.wert then return null; end if;
  for e in select * from public.eingangsrechnungen x
            where x.quelle = 'upload' and x.status in ('bereit', 'bezahlt') and x.abaninja_ausgang_id is null
              and x.dokument_id is not null and x.geloescht_am is null and x.visum_pl_am > now() - interval '90 days'
  loop
    perform intern.eingang_beleg_senden(e);
  end loop;
  perform set_config('app.mandant', coalesce(v_alt, ''), true);
  return null;
end
$$;
drop trigger if exists zz_belege_nachholen on public.einstellungen;
create trigger zz_belege_nachholen after update of wert on public.einstellungen
  for each row execute function intern.eingang_belege_nachholen();
revoke execute on function intern.eingang_belege_nachholen() from public, anon, authenticated;

/** Wer Kundenrechnungen eines Mandats freigibt (stellt). Halora: Chris oder Andy; andere Mandate: leer = wie bisher. */
create or replace function intern.rechnung_freigeber(p_mandant text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when p_mandant = 'halora'
    then intern.personen_aus(intern.fin_cfg() #> '{rechnung_freigabe,mandate,halora,person_ids}', array['chris', 'andreas'])
    else '{}'::uuid[] end
$$;

/** Darf ich Kundenrechnungen im aktiven Mandat freigeben? (App: Knopf «Freigeben und stellen».) */
create or replace function public.rechnung_darf_freigeben() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(intern.mandant(), 'dimension') <> 'halora'
      or intern.meine_person_id() = any (intern.rechnung_freigeber('halora'))
$$;
grant execute on function public.rechnung_darf_freigeben() to authenticated;

/**
 * Halora: Eine Kundenrechnung wird erst mit der Freigabe durch Chris oder Andy gestellt (Nummer, fällig, an
 * AbaNinja). Auch die Anzahlungsrechnung zum Werkvertrag. Der Zeitplan und der Abgleich (ohne Person) dürfen.
 */
create or replace function intern.rechnung_freigabe_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ich uuid := intern.meine_person_id();
begin
  if new.mandant <> 'halora' or old.status <> 'entwurf' or new.status = 'entwurf' or new.status = 'storniert'
     or coalesce(new.quelle, 'crm') <> 'crm' then
    return new;
  end if;
  if ich is null then return new; end if;
  if not (ich = any (intern.rechnung_freigeber('halora'))) then
    raise exception using errcode = 'P0001', message = 'finanzen.rechnung_freigabe';
  end if;
  new.freigegeben_von := ich;
  new.freigegeben_am := now();
  return new;
end
$$;
drop trigger if exists zz_freigabe on public.rechnungen;
create trigger zz_freigabe before update of status on public.rechnungen
  for each row execute function intern.rechnung_freigabe_pruefen();
revoke execute on function intern.rechnung_freigabe_pruefen() from public, anon, authenticated;

/**
 * Zeitplan: gestellte Rechnungen eines Mandats, die noch nicht in AbaNinja sind. Nach einem Fehler erst nach
 * 6 Stunden wieder, damit ein fehlender Kunde nicht jede Stunde dieselbe Meldung erzeugt.
 */
create or replace function public.abaninja_zu_uebergeben(p_mandant text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(r.id order by r.datum, r.nummer), '{}')
    from public.rechnungen r
   where r.mandant = p_mandant and r.geloescht_am is null and coalesce(r.quelle, 'crm') = 'crm'
     and r.status in ('gestellt', 'teilbezahlt') and r.nummer is not null and r.abaninja_uuid is null
     and r.abaninja_status is distinct from 'warteschlange'
     and (r.abaninja_fehler is null or r.abaninja_versucht_am < now() - interval '6 hours')
$$;

/** Zeitplan: Fehler der Übergabe merken (in der Akte sichtbar) und die Finanzen einmal pro Fehler informieren. */
create or replace function public.abaninja_uebergabe_fehler(p_id uuid, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.rechnungen;
begin
  select * into r from public.rechnungen where id = p_id;
  if not found then return; end if;
  update public.rechnungen set abaninja_fehler = left(p_code, 80), abaninja_versucht_am = now() where id = p_id;
  if r.abaninja_fehler is distinct from left(p_code, 80) then
    perform intern.glocke(intern.rechnung_freigeber(r.mandant), 'warnung', 'Rechnung nicht in AbaNinja',
                          'Facture pas dans AbaNinja', coalesce(r.nummer, '') || ' · ' || p_code,
                          coalesce(r.nummer, '') || ' · ' || p_code, '/invoices?rechnung=' || r.id);
  end if;
end
$$;

/** Zeitplan: Abgleich eines Mandats anwenden (wie aus der App, aber im Mandat des AbaNinja-Kontos). */
create or replace function public.abaninja_abgleich_anwenden_mandat(p_mandant text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_mandant is null or not exists (select 1 from public.mandanten m where m.schluessel = p_mandant) then
    raise exception using errcode = 'P0001', message = 'mandat.unbekannt';
  end if;
  perform set_config('app.mandant', p_mandant, true);
  return public.abaninja_abgleich_anwenden(p);
end
$$;

revoke execute on function public.abaninja_zu_uebergeben(text) from public, anon, authenticated;
revoke execute on function public.abaninja_uebergabe_fehler(uuid, text) from public, anon, authenticated;
revoke execute on function public.abaninja_abgleich_anwenden_mandat(text, jsonb) from public, anon, authenticated;
grant execute on function public.abaninja_zu_uebergeben(text) to service_role;
grant execute on function public.abaninja_uebergabe_fehler(uuid, text) to service_role;
grant execute on function public.abaninja_abgleich_anwenden_mandat(text, jsonb) to service_role;

-- 5. Rechnungsnummer über beide Mandate: Die Nummer ist in der ganzen Datenbank eindeutig, die Funktion sah aber nur
--    das aktive Mandat. Die erste Halora-Rechnung eines Jahres bekäme so «R2027-1», das Dimension schon hat, und
--    liesse sich nicht stellen (gefunden beim Test 1.1.2027). Sie zählt darum über alle Mandate weiter.
create or replace function intern.mandatslogik_ausnahme(p_oid oid) returns boolean
language sql stable as $$
  select p.proname in ('mandant', 'mandant_setzen', 'meine_mandate', 'mandant_wechseln', 'kunde_mandant_setzen',
                       'mandat_verschieben', 'firma_fuer_beleg', 'marke_im_text',
                       'ausgang_telefon_im_mandat', 'naechste_rechnungsnummer')
      or pg_get_functiondef(p.oid) ~* '(vault\.|\mnet\.|\mcron\.|storage\.|auth\.users|auth\.identities|auth\.sessions|supabase_migrations|(alter|create|drop)\s+(table|policy|trigger|index|function|role))'
    from pg_proc p where p.oid = p_oid
$$;
alter function intern.naechste_rechnungsnummer(integer) owner to postgres;
alter function intern.marke_im_text(text, text) owner to postgres;
alter function intern.ausgang_telefon_im_mandat() owner to postgres;

select intern.mandatslogik_einrichten();
