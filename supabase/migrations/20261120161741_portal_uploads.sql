-- Kundenportal Stufe 1 Teil 9 (Entscheid 0074): Unterlagen vom Kunden (Stromrechnung, Fotos).
--
--   * Die Kundin lädt im Portal eine Datei hoch. Sie landet im Speicher «dokumente» und erscheint in der Kundenakte
--     unter Dokumente, Ordner «Vom Kunden (Portal)». Die zuständige Person bekommt eine Glocke.
--   * Zwei Schritte, beide wiederholbar: «beginnen» merkt sich die Datei und nennt den Ablageort, «abschliessen»
--     prüft, dass sie wirklich im Speicher liegt, und legt erst dann das Dokument an. Die ID kommt vom Gerät:
--     dieselbe Datei zweimal gesendet bleibt eine Datei.
--   * Die Datei selbst geht vom Portal-Server direkt in den Speicher (Link nur für diesen einen Ablageort), nie
--     durch die Datenbank und nie vom Browser zu Supabase.
--   * Erlaubt sind PDF und Fotos bis zur Grösse aus den Einstellungen. Der Ablageort enthält keinen Namen der
--     Kundin, nur IDs.

update public.einstellungen
   set wert = jsonb_build_object('upload', jsonb_build_object(
         'max_mb', 15,
         -- Höchstens so viele Dateien je Person und Tag.
         'pro_tag', 20,
         'typen', jsonb_build_array('application/pdf', 'image/jpeg', 'image/png', 'image/webp'))) || wert
 where schluessel = 'portal';

create table public.portal_uploads (
  -- Kommt vom Gerät der Kundin: dieselbe Datei zweimal gesendet bleibt eine Datei.
  id uuid primary key,
  zugang_id uuid not null references public.portal_zugaenge (id),
  kontakt_id uuid not null references public.kontakte (id),
  objekt_id uuid references public.objekte (id),
  art text not null check (art in ('stromrechnung', 'foto', 'dokument')),
  name text not null check (char_length(name) between 1 and 160),
  typ text not null,
  bytes bigint not null check (bytes > 0),
  -- Ablageort im Speicher «dokumente».
  pfad text not null unique,
  stand text not null default 'offen' check (stand in ('offen', 'da')),
  dokument_id uuid references public.dokumente (id),
  fertig_am timestamptz
);
select intern.richte_fachtabelle_ein('portal_uploads');
select intern.richte_mandat_ein('portal_uploads');
create index portal_uploads_zugang on public.portal_uploads (zugang_id, erstellt_am desc);
-- Schreiben nur über die Funktionen unten.
drop policy if exists anlegen on public.portal_uploads;
drop policy if exists aendern on public.portal_uploads;

create or replace function intern.mandatstabellen()
returns text[]
language sql
immutable
as $$
  select array[
    'kontakte', 'objekte', 'verkaufschancen', 'offerten', 'kalkulationen', 'projekte', 'werkvertraege', 'zahlungsplan',
    'einsaetze', 'rapporte', 'nachtraege', 'baustellen_meldungen', 'rechnungen', 'rechnung_zahlungen',
    'service_faelle', 'garantiefaelle', 'anlagen', 'wartungsvertraege', 'wartung_angebote', 'aufgaben',
    'ausgangskorb', 'kalender_eintraege', 'aktivitaeten', 'dokumente', 'grossprojekte', 'ausschreibungen',
    'anschreiben', 'eingangsrechnungen', 'kreditor_zahlungen', 'bestellungen', 'lager_bestellliste',
    'erwartete_eingaenge', 'material_zahlungen', 'fixkosten', 'konto_buchungen', 'zahllaeufe', 'mwst_abrechnungen',
    'monatsabschluesse', 'finanz_konten', 'finanz_einstellungen', 'spesen', 'spesen_auszahlungen', 'kampagnen',
    'marketing_kampagnen', 'newsletter', 'social_posts', 'lead_einkauf', 'empfehlungen', 'bewertungsanfragen',
    'eturnity_eingang', 'posteingang', 'firmen', 'fahrzeuge',
    'werbe_kampagnen', 'werbe_kosten', 'anfrage_stufen', 'werbe_entscheide',
    'marketing_plaene', 'marketing_plan_aufgaben', 'marketing_plan_kosten', 'website_zahlen',
    'portal_zugaenge', 'portal_rollen', 'dokument_fassungen', 'portal_ereignisse', 'portal_unterschriften',
    'portal_anliegen', 'portal_uploads'
  ]::text[]
$$;

/** Dateiname ohne Pfad und Steuerzeichen, höchstens 120 Zeichen. Leer wird «Datei». */
create or replace function intern.portal_dateiname(p_name text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(trim(regexp_replace(regexp_replace(coalesce(p_name, ''), '^.*[/\\]', ''),
           '[[:cntrl:]<>:"|?*]', '', 'g')), 120), ''), 'Datei')
$$;

/**
 * Schritt 1: merkt sich die Datei und nennt den Ablageort. Prüft Art, Typ, Grösse, Tagesmenge und das Gebäude.
 * Dieselbe ID nochmals gibt denselben Ablageort; `vorhanden` sagt, ob die Datei schon im Speicher liegt.
 */
create or replace function public.portal_upload_beginnen(
  p_token text, p_id uuid, p_art text, p_name text, p_typ text, p_bytes bigint, p_objekt uuid default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  u public.portal_uploads;
  cfg jsonb := coalesce((select wert -> 'upload' from public.einstellungen where schluessel = 'portal'), '{}');
  v_objekt uuid := p_objekt;
  v_pfad text;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.upload_id'; end if;
  perform pg_advisory_xact_lock(hashtextextended('portal_upload:' || p_id, 0));
  select * into z from public.portal_zugaenge where id = z_id;
  select * into u from public.portal_uploads where id = p_id;
  if found then
    if u.zugang_id <> z_id or u.geloescht_am is not null then
      raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt';
    end if;
    return jsonb_build_object('ok', true, 'pfad', u.pfad, 'typ', u.typ, 'fertig', u.stand = 'da',
      'vorhanden', exists (select 1 from storage.objects o where o.bucket_id = 'dokumente' and o.name = u.pfad));
  end if;

  if p_art is null or p_art not in ('stromrechnung', 'foto', 'dokument') then
    raise exception using errcode = 'P0001', message = 'portal.upload_art';
  end if;
  if not coalesce(cfg -> 'typen', '[]'::jsonb) ? coalesce(p_typ, '') then
    raise exception using errcode = 'P0001', message = 'portal.upload_typ';
  end if;
  if p_bytes is null or p_bytes < 1 or p_bytes > coalesce((cfg ->> 'max_mb')::int, 15) * 1048576 then
    raise exception using errcode = 'P0001', message = 'portal.upload_gross';
  end if;
  if (select count(*) from public.portal_uploads x
       where x.zugang_id = z_id and x.erstellt_am > now() - interval '24 hours')
     >= coalesce((cfg ->> 'pro_tag')::int, 20) then
    return jsonb_build_object('ok', false, 'grund', 'gebremst');
  end if;
  if v_objekt is null then
    select min(r.objekt_id::text)::uuid into v_objekt from public.portal_rollen r
     where r.zugang_id = z_id and r.objekt_id is not null and r.geloescht_am is null
       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
    having count(*) = 1;
  elsif not exists (select 1 from public.portal_rollen r
                     where r.zugang_id = z_id and r.objekt_id = v_objekt and r.geloescht_am is null
                       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;

  v_pfad := 'portal/' || z.mandant || '/' || z.kontakt_id || '/' || p_id
            || case p_typ when 'application/pdf' then '.pdf' when 'image/jpeg' then '.jpg'
                          when 'image/png' then '.png' when 'image/webp' then '.webp' else '' end;
  insert into public.portal_uploads (id, zugang_id, kontakt_id, objekt_id, art, name, typ, bytes, pfad)
  values (p_id, z_id, z.kontakt_id, v_objekt, p_art, intern.portal_dateiname(p_name), p_typ, p_bytes, v_pfad);
  return jsonb_build_object('ok', true, 'pfad', v_pfad, 'typ', p_typ, 'fertig', false, 'vorhanden', false);
end
$$;
revoke execute on function public.portal_upload_beginnen(text, uuid, text, text, text, bigint, uuid) from public, anon, authenticated;
grant execute on function public.portal_upload_beginnen(text, uuid, text, text, text, bigint, uuid) to service_role;

/**
 * Schritt 2: Die Datei liegt im Speicher. Jetzt entsteht das Dokument beim Kunden (wem das Gebäude gehört, sonst
 * bei der Person selbst), dazu Glocke, Verlauf und Protokoll. Nochmals aufgerufen ändert sich nichts.
 */
create or replace function public.portal_upload_abschliessen(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  u public.portal_uploads;
  k public.kontakte;
  cfg jsonb := coalesce((select wert -> 'upload' from public.einstellungen where schluessel = 'portal'), '{}');
  v_bytes bigint;
  v_kunde uuid;
  v_person uuid;
  v_dok uuid;
  v_art text;
  v_art_fr text;
  v_titel text;
begin
  select * into u from public.portal_uploads where id = p_id and geloescht_am is null for update;
  if not found or u.zugang_id <> z_id then
    raise exception using errcode = 'P0002', message = 'portal.upload_unbekannt';
  end if;
  if u.stand = 'da' then return jsonb_build_object('ok', true, 'doppelt', true); end if;
  select (o.metadata ->> 'size')::bigint into v_bytes from storage.objects o
   where o.bucket_id = 'dokumente' and o.name = u.pfad;
  if not found then raise exception using errcode = 'P0002', message = 'portal.upload_fehlt'; end if;
  if coalesce(v_bytes, u.bytes) > coalesce((cfg ->> 'max_mb')::int, 15) * 1048576 then
    raise exception using errcode = 'P0001', message = 'portal.upload_gross';
  end if;

  select * into k from public.kontakte where id = u.kontakt_id;
  v_kunde := coalesce((select o.kontakt_id from public.objekte o where o.id = u.objekt_id), u.kontakt_id);
  v_art := case u.art when 'stromrechnung' then 'Stromrechnung' when 'foto' then 'Foto' else 'Dokument' end;
  v_art_fr := case u.art when 'stromrechnung' then 'Facture d’électricité' when 'foto' then 'Photo' else 'Document' end;
  insert into public.dokumente (name, mime_typ, bytes, ordner, speicher, speicher_pfad, bezug_tabelle, bezug_id,
                                hochgeladen_von, hochgeladen_am)
  values (v_art || ': ' || u.name, u.typ, coalesce(v_bytes, u.bytes), 'kundenportal', 'intern', u.pfad, 'kontakte', v_kunde,
          'Kundenportal: ' || intern.kontaktname(k), now())
  returning id into v_dok;
  update public.portal_uploads set stand = 'da', dokument_id = v_dok, fertig_am = now(), bytes = coalesce(v_bytes, bytes)
   where id = p_id;

  v_person := intern.portal_zustaendig(v_kunde, u.objekt_id);
  v_titel := v_art || ' aus dem Kundenportal: ' || intern.kontaktname(k);
  insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
  select x.id, 'info', v_titel, v_art_fr || ' du portail client : ' || intern.kontaktname(k), u.name, u.name,
         '/customers?kunde=' || v_kunde
    from public.personen x
    left join public.rollen ro on ro.schluessel = x.rolle
   where x.aktiv and x.geloescht_am is null
     and (x.id = v_person or (v_person is null and ('admin' = any (x.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')))));
  perform intern.vermerke(v_kunde, null, null, v_art || ' im Kundenportal hochgeladen: ' || u.name,
    jsonb_build_object('portal', true, 'dokument_id', v_dok));
  perform intern.portal_vermerk(z_id, 'kunde', 'upload', jsonb_build_object('id', p_id, 'art', u.art));
  return jsonb_build_object('ok', true, 'doppelt', false);
end
$$;
revoke execute on function public.portal_upload_abschliessen(text, uuid) from public, anon, authenticated;
grant execute on function public.portal_upload_abschliessen(text, uuid) to service_role;

/** Für die Kundensicht: was die Person selbst hochgeladen hat (nur Fertiges), dazu die Grenzen fürs Formular. */
create or replace function intern.portal_uploads_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'uploads', coalesce((
      select jsonb_agg(jsonb_build_object('id', u.id, 'art', u.art, 'name', u.name, 'am', u.fertig_am, 'bytes', u.bytes)
               order by u.fertig_am desc)
        from (select * from public.portal_uploads x
               where x.zugang_id = p_zugang and x.stand = 'da' and x.geloescht_am is null
               order by x.fertig_am desc limit 30) u), '[]'::jsonb),
    'upload', (select jsonb_build_object('max_mb', coalesce((wert -> 'upload' ->> 'max_mb')::int, 15),
                        'typen', coalesce(wert -> 'upload' -> 'typen', '[]'::jsonb))
                 from public.einstellungen where schluessel = 'portal'))
$$;

/** Die ganze Kundensicht, jetzt mit den eigenen Unterlagen. */
create or replace function intern.portal_sicht_ganz(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_mit_dokumenten(p_zugang)
         || jsonb_build_object('vorgaenge', intern.portal_vorgaenge_fuer(p_zugang))
         || intern.portal_anliegen_fuer(p_zugang)
         || intern.portal_zugang_fuer(p_zugang)
         || intern.portal_uploads_fuer(p_zugang)
$$;

select intern.mandatslogik_einrichten();
