-- Kundenportal: Werkvertrag online unterschreiben (Chris 31.12.2026: «online unterschrift geht das?», «sie sollen
-- den werkvertrag unterschreiben»).
--
--   * Zur Bestätigung im Portal gehört jetzt die Unterschrift von Hand: mit dem Finger oder der Maus gezeichnet,
--     zusammen mit den zwei Erklärungen, vor dem Code. Der Code per SMS belegt weiter, wer unterschrieben hat.
--   * Gespeichert sind die Striche (`portal_unterschriften.zeichnung`: {striche: [[x, y, x, y …] …]}, Feld 1000 × 400),
--     kein Bild: klein, scharf in jeder Grösse, und nichts anderes als Striche kommt je in die Datenbank.
--   * Die Unterschrift steht auf dem Beleg (PDF) und in der Akte im CRM. Im Portal sieht jede Person nur ihre eigene.
--   * Schalter `einstellungen.portal.unterschrift.zeichnung` (Standard an). Aus = wie bisher nur Erklärungen und Code.
--   * Papier bleibt Papier: wer von Hand als unterschrieben erfasst wird, hat keine Zeichnung.

update public.einstellungen
   set wert = jsonb_set(wert, '{unterschrift,zeichnung}', 'true')
 where schluessel = 'portal' and wert ? 'unterschrift' and not (wert -> 'unterschrift') ? 'zeichnung';

alter table public.portal_unterschriften add column if not exists zeichnung jsonb;

/**
 * Ist das eine Unterschrift, wie das Portal sie zeichnet? 1 bis 120 Striche, jeder mit mindestens zwei Punkten,
 * nur ganze Zahlen im Feld 1000 × 400, zusammen mindestens 8 und höchstens 1200 Punkte.
 */
create or replace function intern.portal_zeichnung_ok(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  a jsonb;
  n jsonb;
  i integer;
  punkte integer := 0;
begin
  if p is null or jsonb_typeof(p) <> 'object' or jsonb_typeof(p -> 'striche') <> 'array' then return false; end if;
  if jsonb_array_length(p -> 'striche') not between 1 and 120 then return false; end if;
  for a in select x from jsonb_array_elements(p -> 'striche') t(x) loop
    if jsonb_typeof(a) <> 'array' or jsonb_array_length(a) < 4 or jsonb_array_length(a) % 2 <> 0 then return false; end if;
    punkte := punkte + jsonb_array_length(a) / 2;
    if punkte > 1200 then return false; end if;
    i := 0;
    for n in select x from jsonb_array_elements(a) t(x) loop
      if jsonb_typeof(n) <> 'number' or n::text !~ '^[0-9]{1,4}$' then return false; end if;
      -- x bis 1000, y (jede zweite Zahl) bis 400.
      if i % 2 = 0 and (n::text)::integer > 1000 then return false; end if;
      if i % 2 = 1 and (n::text)::integer > 400 then return false; end if;
      i := i + 1;
    end loop;
  end loop;
  return punkte >= 8;
end
$$;

/**
 * Schritt 2 im Portal, jetzt mit der Unterschrift von Hand: Erklärungen und Zeichnung festhalten, Code erzeugen.
 */
drop function if exists public.portal_unterschrift_code(text, uuid, jsonb);
create or replace function public.portal_unterschrift_code(p_token text, p_fassung uuid, p_erklaerungen jsonb,
  p_zeichnung jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  k public.kontakte;
  d record;
  u public.portal_unterschriften;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  uc jsonb;
  b record;
  kanal text;
  an text;
  code text;
  minuten integer;
begin
  select * into z from public.portal_zugaenge where id = z_id;
  uc := intern.portal_unterschrift_cfg(z.mandant);
  if not coalesce((uc ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if not (coalesce(uc -> 'arten', '[]'::jsonb) ? d.art) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  if not d.offen then raise exception using errcode = 'P0001', message = 'portal.frist_vorbei'; end if;
  if coalesce((p_erklaerungen ->> 'zustimmung')::boolean, false) is not true
     or coalesce((p_erklaerungen ->> 'berechtigung')::boolean, false) is not true then
    raise exception using errcode = 'P0001', message = 'portal.erklaerung_fehlt';
  end if;

  -- Die Unterschrift von Hand gehört dazu, sobald sie eingeschaltet ist. Was keine Zeichnung ist, wird nie gespeichert.
  if coalesce((uc ->> 'zeichnung')::boolean, false) and not intern.portal_zeichnung_ok(p_zeichnung) then
    raise exception using errcode = 'P0001', message = 'portal.zeichnung_fehlt';
  end if;

  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.geloescht_am is null and x.status <> 'entfallen' for update;
  if not found then
    -- Zugang erst nach der Freigabe eingeladen: die Zeile entsteht jetzt, wenn die Rolle unterschreiben darf.
    if not intern.portal_darf_unterschreiben(z_id, d.objekt_id) then
      raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
    end if;
    select * into k from public.kontakte where id = z.kontakt_id;
    insert into public.portal_unterschriften (fassung_id, zugang_id, kontakt_id, name, mandant)
    values (p_fassung, z_id, z.kontakt_id, intern.kontaktname(k), z.mandant) returning * into u;
  end if;
  if u.status = 'unterzeichnet' then return jsonb_build_object('senden', false, 'grund', 'unterzeichnet'); end if;

  if (select count(*) from intern.portal_codes c
       where c.zugang_id = z_id and c.zweck = 'unterschrift' and c.erstellt_am > now() - interval '1 hour')
     >= coalesce((cfg ->> 'codes_pro_stunde')::int, 5) then
    perform intern.portal_vermerk(z_id, 'system', 'code_gebremst');
    return jsonb_build_object('senden', false, 'grund', 'gebremst');
  end if;

  select * into k from public.kontakte where id = z.kontakt_id;
  kanal := case when uc ->> 'kanal' = 'mail' then 'mail' else 'sms' end;
  if kanal = 'sms' then
    -- Der zweite Weg muss ein Handy sein. Ohne Handynummer bleibt der Papierweg.
    if not intern.ist_handy(k.telefon) then return jsonb_build_object('senden', false, 'grund', 'keine_nummer'); end if;
    an := intern.sms_nummer(k.telefon);
  else
    an := z.email;
  end if;

  minuten := coalesce((cfg ->> 'code_gueltig_min')::int, 10);
  code := lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
  update intern.portal_codes set verbraucht_am = now()
   where zugang_id = z_id and zweck = 'unterschrift' and verbraucht_am is null;
  insert into intern.portal_codes (zugang_id, zweck, bezug, kanal, code_hash, gueltig_bis)
  values (z_id, 'unterschrift', p_fassung::text, kanal, intern.portal_hash(z_id, code), now() + make_interval(mins => minuten));
  update public.portal_unterschriften
     set erklaerungen = jsonb_build_object('sprache', z.sprache, 'bestaetigt_am', now(),
           'texte', coalesce(uc -> 'erklaerungen' -> z.sprache, uc -> 'erklaerungen' -> 'de')),
         zeichnung = case when intern.portal_zeichnung_ok(p_zeichnung) then jsonb_build_object('striche', p_zeichnung -> 'striche') end
   where id = u.id;
  select * into b from intern.portal_bezug(d.art, (select bezug_id from public.dokument_fassungen where id = p_fassung));
  perform intern.portal_vermerk(z_id, 'kunde', 'unterschrift_code', jsonb_build_object('fassung_id', p_fassung, 'kanal', kanal));
  return jsonb_build_object('senden', true, 'kanal', kanal, 'an', an,
    'an_kurz', case when kanal = 'sms' then '… ' || right(an, 2) else regexp_replace(an, '^(.).*(@.*)$', '\1…\2') end,
    'code', code, 'sprache', z.sprache, 'name', intern.kontaktname(k),
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''), 'gueltig_min', minuten, 'nummer', b.nummer,
    'sms_absender', coalesce(uc ->> 'sms_absender', 'Halora'),
    'text', replace(replace(replace(replace(coalesce(uc -> 'sms' ->> z.sprache, uc -> 'sms' ->> 'de', '{code}'),
      '{absender}', coalesce(cfg -> 'absender' ->> z.mandant, '')), '{nummer}', coalesce(b.nummer, '')),
      '{code}', code), '{min}', minuten::text));
end
$$;
revoke execute on function public.portal_unterschrift_code(text, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.portal_unterschrift_code(text, uuid, jsonb, jsonb) to service_role;

/** Schritt 3: wie bisher, aber nie ohne die Unterschrift von Hand, wenn sie verlangt ist. */
create or replace function public.portal_unterschreiben(p_token text, p_fassung uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  f public.dokument_fassungen;
  u public.portal_unterschriften;
  d record;
  c intern.portal_codes;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  -- Die Fassung sperren: gleichzeitige Bestätigungen und ein Rückzug laufen nacheinander.
  select * into f from public.dokument_fassungen where id = p_fassung and geloescht_am is null for update;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  select * into u from public.portal_unterschriften x
   where x.fassung_id = p_fassung and x.zugang_id = z_id and x.geloescht_am is null and x.status <> 'entfallen' for update;
  if found and u.status = 'unterzeichnet' then
    return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
      'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
  end if;
  if not coalesce((intern.portal_unterschrift_cfg(z.mandant) ->> 'aktiv')::boolean, false) then
    raise exception using errcode = 'P0001', message = 'portal.unterschrift_aus';
  end if;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found or u.id is null then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  if not d.offen then raise exception using errcode = 'P0001', message = 'portal.frist_vorbei'; end if;
  if u.erklaerungen is null then raise exception using errcode = 'P0001', message = 'portal.erklaerung_fehlt'; end if;
  if coalesce((intern.portal_unterschrift_cfg(z.mandant) ->> 'zeichnung')::boolean, false) and u.zeichnung is null then
    raise exception using errcode = 'P0001', message = 'portal.zeichnung_fehlt';
  end if;

  select * into c from intern.portal_codes
   where zugang_id = z_id and zweck = 'unterschrift' and bezug = p_fassung::text and verbraucht_am is null and gueltig_bis > now()
   order by erstellt_am desc limit 1 for update;
  if not found then return jsonb_build_object('ok', false, 'grund', 'code'); end if;
  if c.code_hash is distinct from intern.portal_hash(z_id, regexp_replace(coalesce(p_code, ''), '\D', '', 'g')) then
    update intern.portal_codes
       set versuche = versuche + 1,
           verbraucht_am = case when versuche + 1 >= coalesce((cfg ->> 'code_versuche')::int, 5) then now() end
     where id = c.id;
    perform intern.portal_vermerk(z_id, 'kunde', 'code_falsch', jsonb_build_object('fassung_id', p_fassung));
    return jsonb_build_object('ok', false, 'grund', 'code');
  end if;
  update intern.portal_codes set verbraucht_am = now() where id = c.id;
  update public.portal_unterschriften
     set status = 'unterzeichnet', weg = 'portal', kanal = c.kanal, sha256 = f.sha256, unterzeichnet_am = now()
   where id = u.id;
  perform intern.portal_vermerk(z_id, 'kunde', 'unterzeichnet',
    jsonb_build_object('fassung_id', p_fassung, 'fassung', f.fassung, 'kanal', c.kanal));
  perform intern.portal_abschluss_pruefen(f.id);
  return jsonb_build_object('ok', true, 'stand', intern.portal_fassung_stand(f.id),
    'unterzeichner', intern.portal_unterzeichner(f.id, z_id));
end
$$;
revoke execute on function public.portal_unterschreiben(text, uuid, text) from public, anon, authenticated;
grant execute on function public.portal_unterschreiben(text, uuid, text) to service_role;

/** Kundensicht: sagt dem Portal, ob von Hand unterschrieben wird. */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', d.offen and coalesce(ich.status, 'offen') = 'offen'
                         and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)),
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'zeichnung', coalesce((uc.cfg ->> 'zeichnung')::boolean, false),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true), '[]'))
$$;

/** Wer bestätigen muss; die eigene Unterschrift kommt mit, sobald sie gilt. */
create or replace function intern.portal_unterzeichner(p_fassung uuid, p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'funktion', u.funktion, 'am', u.unterzeichnet_am,
           'weg', u.weg, 'ich', u.zugang_id is not distinct from p_zugang,
           -- Die eigene Unterschrift sieht nur, wer sie gesetzt hat; die der anderen steht erst auf dem Beleg.
           'zeichnung', case when u.zugang_id is not distinct from p_zugang and u.status = 'unterzeichnet' then u.zeichnung end)
           order by u.erstellt_am, u.name), '[]')
    from public.portal_unterschriften u
   where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'
$$;

/** Der Beleg trägt die Unterschriften. */
create or replace function public.portal_beleg(p_token text, p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  d record;
  b record;
  stand text;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
begin
  select * into z from public.portal_zugaenge where id = z_id;
  select * into d from intern.portal_dokumente_fuer(z_id) x where x.id = p_fassung;
  if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  stand := intern.portal_fassung_stand(p_fassung);
  if stand = 'offen' then raise exception using errcode = 'P0002', message = 'portal.beleg_fehlt'; end if;
  select * into b from intern.portal_bezug(d.art, (select bezug_id from public.dokument_fassungen where id = p_fassung));
  perform intern.portal_vermerk(z_id, 'kunde', 'beleg_geoeffnet', jsonb_build_object('fassung_id', d.id, 'fassung', d.fassung));
  return jsonb_build_object('ok', true, 'beleg', jsonb_build_object(
    'absender', coalesce(cfg -> 'absender' ->> z.mandant, ''),
    'sprache', z.sprache,
    'art', d.art, 'titel', d.titel, 'nummer', b.nummer, 'fassung', d.fassung,
    'freigegeben_am', d.freigegeben_am, 'sha256', d.sha256,
    'stand', stand,
    -- Abgeschlossen ist erst, wenn alle bestätigt haben: dann zählt die letzte Bestätigung.
    'abgeschlossen_am', case when stand = 'unterzeichnet' then (
      select max(u.unterzeichnet_am) from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet') end,
    'unterzeichner', (
      select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'funktion', u.funktion, 'am', u.unterzeichnet_am,
               'weg', u.weg, 'kanal', u.kanal, 'ich', u.zugang_id is not distinct from z_id,
               'zeichnung', case when u.status = 'unterzeichnet' then u.zeichnung end)
               order by u.erstellt_am, u.name), '[]')
        from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status <> 'entfallen'),
    -- Der Wortlaut, dem zugestimmt wurde: der eigene, sonst der der ersten Person (er ist für alle derselbe).
    'erklaerungen', (
      select u.erklaerungen -> 'texte' from public.portal_unterschriften u
       where u.fassung_id = p_fassung and u.geloescht_am is null and u.status = 'unterzeichnet'
         and u.weg = 'portal' and u.erklaerungen is not null
       order by (u.zugang_id is not distinct from z_id) desc, u.unterzeichnet_am limit 1)));
end
$$;
revoke execute on function public.portal_beleg(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_beleg(text, uuid) to service_role;

select intern.mandatslogik_einrichten();
