-- Kundenportal Stufe 1 Teil 8 (Entscheid 0074): «Mein Zugang».
--  * Die Kundin wählt im Portal ihre Sprache und kann sich auf allen Geräten abmelden.
--  * Sie sieht, wer sonst Zugang zu ihrem Gebäude hat (Name und Rolle, nichts weiter).
--  * Halora lädt aus der Kundenakte eine weitere Person zu einem Gebäude ein (Partnerin, Mitbewohner, Verwaltung):
--    Kontakt wird gefunden oder angelegt und hängt als zweite Person am Haushalt. Die Einladung geht wie jede andere
--    über den Ausgangskorb. Den Wunsch dazu schreibt die Kundin als Nachricht (portal_anliegen).

/** Sprache des eigenen Zugangs ändern. Gilt für das Portal und für die Mails aus dem Portal. */
create or replace function public.portal_sprache_setzen(p_token text, p_sprache text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
begin
  if p_sprache is null or p_sprache not in ('de', 'fr') then
    raise exception using errcode = 'P0001', message = 'portal.sprache';
  end if;
  update public.portal_zugaenge set sprache = p_sprache where id = z_id and sprache <> p_sprache;
  if found then perform intern.portal_vermerk(z_id, 'kunde', 'sprache', jsonb_build_object('sprache', p_sprache)); end if;
  return jsonb_build_object('ok', true, 'sprache', p_sprache);
end
$$;
revoke execute on function public.portal_sprache_setzen(text, text) from public, anon, authenticated;
grant execute on function public.portal_sprache_setzen(text, text) to service_role;

/** Auf allen Geräten abmelden: beendet jede offene Sitzung dieses Zugangs, auch die eigene. */
create or replace function public.portal_abmelden_alle(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  n int;
begin
  update intern.portal_sitzungen set beendet_am = now() where zugang_id = z_id and beendet_am is null;
  get diagnostics n = row_count;
  perform intern.portal_vermerk(z_id, 'kunde', 'abgemeldet_alle', jsonb_build_object('sitzungen', n));
  return jsonb_build_object('ok', true, 'sitzungen', n);
end
$$;
revoke execute on function public.portal_abmelden_alle(text) from public, anon, authenticated;
grant execute on function public.portal_abmelden_alle(text) to service_role;

/**
 * Für die Kundensicht: der eigene Zugang (Adresse, Sprache, Anzahl angemeldeter Geräte) und wer an den eigenen
 * Gebäuden sonst Zugang hat. Von den anderen nur Name und Rolle; gesperrte Zugänge erscheinen nicht.
 */
create or replace function intern.portal_zugang_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'zugang', (
      select jsonb_build_object('email', z.email, 'sprache', z.sprache,
               'geraete', (select count(*) from intern.portal_sitzungen s
                            where s.zugang_id = z.id and s.beendet_am is null and s.gueltig_bis > now()))
        from public.portal_zugaenge z where z.id = p_zugang),
    'personen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'objekt_id', r.objekt_id, 'name', intern.kontaktname(k), 'rolle', r.rolle,
               'rolle_text', case when ich.sprache = 'fr' then a.text_fr else a.text_de end,
               'unterschreiben', coalesce((a.eigenschaften ->> 'unterschreiben')::boolean, false),
               'ich', x.id = p_zugang, 'angemeldet', x.erste_anmeldung_am is not null)
             order by (x.id = p_zugang) desc, a.reihenfolge, intern.kontaktname(k))
        from public.portal_rollen mein
        join public.portal_zugaenge ich on ich.id = mein.zugang_id
        join public.portal_rollen r on r.objekt_id = mein.objekt_id and r.geloescht_am is null
                                   and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
        join public.portal_zugaenge x on x.id = r.zugang_id and x.geloescht_am is null and x.status <> 'gesperrt'
        join public.kontakte k on k.id = x.kontakt_id
        left join public.auswahlwerte a on a.liste = 'portal_rolle' and a.schluessel = r.rolle and a.geloescht_am is null
       where mein.zugang_id = p_zugang and mein.objekt_id is not null and mein.geloescht_am is null
         and (mein.gueltig_bis is null or mein.gueltig_bis >= intern.heute_zuerich())), '[]'::jsonb))
$$;

/** Die ganze Kundensicht, jetzt mit dem eigenen Zugang und den Personen am Gebäude. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
$$;

/**
 * Für die Kundenakte: wer hat Zugang zu den Gebäuden dieses Kunden. Jede Zeile ist eine Person an einem Gebäude,
 * der Kunde selbst zuerst.
 */
create or replace function public.portal_personen(p_kontakt uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'zugang_id', x.id, 'kontakt_id', x.kontakt_id, 'name', intern.kontaktname(k), 'email', x.email,
             'status', x.status, 'rolle', r.rolle, 'objekt_id', o.id,
             'adresse', concat_ws(', ', nullif(o.strasse, ''), nullif(concat_ws(' ', o.plz, o.ort), '')),
             'letzte_anmeldung_am', x.letzte_anmeldung_am, 'eigen', x.kontakt_id = p_kontakt)
           order by (x.kontakt_id = p_kontakt) desc, o.strasse, intern.kontaktname(k))
      from public.objekte o
      join public.portal_rollen r on r.objekt_id = o.id and r.geloescht_am is null
                                 and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
      join public.portal_zugaenge x on x.id = r.zugang_id and x.geloescht_am is null
      join public.kontakte k on k.id = x.kontakt_id
     where o.kontakt_id = p_kontakt and o.geloescht_am is null), '[]'::jsonb);
end
$$;
revoke execute on function public.portal_personen(uuid) from public, anon;
grant execute on function public.portal_personen(uuid) to authenticated;

/**
 * Lädt eine weitere Person zu einem Gebäude ein. Gibt es im Mandat schon einen Kontakt mit dieser Mail-Adresse,
 * wird er verwendet, sonst entsteht ein neuer. Hat die Person schon einen Zugang, bekommt sie nur die Rolle an diesem
 * Gebäude dazu (keine zweite Mail). Die Person hängt als zweite Person am Haushalt des Eigentümers
 * (kontakt_zugehoerigkeiten), damit sie in der Kundenakte unter den Ansprechpersonen steht. Die Einladung selbst
 * macht portal_einladen: Sie liegt danach im Ausgangskorb und wartet auf die Freigabe.
 */
create or replace function public.portal_person_einladen(
  p_objekt uuid, p_vorname text, p_nachname text, p_email text, p_rolle text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  o public.objekte;
  k public.kontakte;
  z public.portal_zugaenge;
  v_mail text := lower(trim(coalesce(p_email, '')));
  v_vor text := nullif(trim(coalesce(p_vorname, '')), '');
  v_nach text := nullif(trim(coalesce(p_nachname, '')), '');
  neu boolean := false;
  r jsonb;
begin
  select * into o from public.objekte where id = p_objekt and geloescht_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'portal.objekt_unbekannt'; end if;
  if v_mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception using errcode = 'P0001', message = 'ausgang.empfaenger_fehlt';
  end if;
  if v_nach is null then raise exception using errcode = 'P0001', message = 'portal.name_fehlt'; end if;

  select * into k from public.kontakte
   where lower(trim(email)) = v_mail and geloescht_am is null order by erstellt_am limit 1;
  if not found then
    insert into public.kontakte (vorname, nachname, email, sprache)
    values (v_vor, v_nach, v_mail, coalesce((select e.sprache from public.kontakte e where e.id = o.kontakt_id), 'de'))
    returning * into k;
    neu := true;
  end if;
  if o.kontakt_id is not null and k.id <> o.kontakt_id then
    insert into public.kontakt_zugehoerigkeiten (person_id, firma_id, funktion)
    values (k.id, o.kontakt_id, (select a.text_de from public.auswahlwerte a
                                  where a.liste = 'portal_rolle' and a.schluessel = p_rolle and a.geloescht_am is null))
    on conflict (person_id, firma_id) where geloescht_am is null do nothing;
  end if;
  select * into z from public.portal_zugaenge where kontakt_id = k.id and geloescht_am is null order by erstellt_am limit 1;
  if found then
    -- Die Person hat schon einen Zugang: nur die Rolle an diesem Gebäude setzen, keine zweite Einladungs-Mail.
    if z.status = 'gesperrt' then raise exception using errcode = 'P0001', message = 'portal.gesperrt'; end if;
    if not exists (select 1 from public.auswahlwerte
                    where liste = 'portal_rolle' and schluessel = p_rolle and aktiv and geloescht_am is null) then
      raise exception using errcode = 'P0001', message = 'portal.rolle_unbekannt';
    end if;
    insert into public.portal_rollen (zugang_id, objekt_id, rolle) values (z.id, p_objekt, p_rolle)
    on conflict (zugang_id, objekt_id) where geloescht_am is null and objekt_id is not null
    do update set rolle = excluded.rolle, gueltig_bis = null;
    r := jsonb_build_object('zugang_id', z.id, 'ausgang_id', null);
  else
    r := public.portal_einladen(k.id, p_objekt, p_rolle);
  end if;
  perform intern.portal_vermerk((r ->> 'zugang_id')::uuid, 'halora', 'person_eingeladen',
    jsonb_build_object('objekt_id', p_objekt, 'rolle', p_rolle));
  return r || jsonb_build_object('kontakt_id', k.id, 'neu', neu);
end
$$;
revoke execute on function public.portal_person_einladen(uuid, text, text, text, text) from public, anon;
grant execute on function public.portal_person_einladen(uuid, text, text, text, text) to authenticated;

select intern.mandatslogik_einrichten();
