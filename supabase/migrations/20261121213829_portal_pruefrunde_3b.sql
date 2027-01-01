-- Kundenportal: zweiter Teil der Befunde aus der dritten unabhängigen Prüfung (01.01.2027).
--
--   * SMS mit dem Code zum Unterschreiben: der Code steht vor der Vertragsnummer. Vorher standen zwei sechsstellige
--     Zahlen nebeneinander, und das Handy schlug beim Einfügen die falsche vor. Geändert wird nur der Text, den
--     noch niemand angepasst hat.
--   * Störung oder Mangel aus dem Portal: der Service-Fall bekommt die Anlage des Gebäudes (wenn es genau eine ist),
--     einen Titel, der sagt, worum es geht, und eine Frist, die nie später endet als die Zusage an die Kundin.

update public.einstellungen e
   set wert = jsonb_set(jsonb_set(e.wert,
         '{unterschrift,sms,de}', to_jsonb('{absender}: Ihr Code lautet {code}. Er gilt {min} Minuten für den Werkvertrag Nr. {nummer}. Geben Sie ihn niemandem weiter.'::text)),
         '{unterschrift,sms,fr}', to_jsonb('{absender} : votre code est {code}. Valable {min} minutes pour le contrat no {nummer}. Ne le communiquez à personne.'::text))
 where e.schluessel = 'portal'
   and e.wert #>> '{unterschrift,sms,de}' = '{absender}: Ihr Code für den Werkvertrag {nummer} lautet {code}. Er gilt {min} Minuten. Geben Sie ihn niemandem weiter.';

/**
 * Meldung aus dem Portal erfassen (Frage, Nachricht, Störung, Mangel). Wiederholbar mit der ID aus dem Browser.
 * Neu: Störung und Mangel hängen an der Anlage des Gebäudes, wenn es genau eine gibt.
 */
create or replace function public.portal_anliegen_erfassen(p_token text, p_id uuid, p_art text, p_text text,
  p_objekt uuid default null, p_fassung uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  k public.kontakte;
  cfg jsonb := coalesce((select wert -> 'anliegen' from public.einstellungen where schluessel = 'portal'), '{}');
  a public.portal_anliegen;
  v_text text := trim(coalesce(p_text, ''));
  v_objekt uuid := p_objekt;
  v_person uuid;
  v_aufgabe uuid;
  v_fall public.service_faelle;
  v_bis date := intern.arbeitstage_plus(intern.heute_zuerich(), coalesce((cfg ->> 'antwort_arbeitstage')::int, 2));
  v_name text;
  v_titel text;
  v_anlage uuid;
begin
  if p_id is null then raise exception using errcode = 'P0001', message = 'portal.anliegen_id'; end if;
  select * into z from public.portal_zugaenge where id = z_id;
  -- Dieselbe Meldung nochmals: nichts Neues anlegen. Zeilen sperren, damit zwei gleichzeitige Versuche einer bleiben.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 96));
  select * into a from public.portal_anliegen where id = p_id;
  if found then
    if a.zugang_id <> z_id then raise exception using errcode = 'P0002', message = 'portal.anliegen_unbekannt'; end if;
    return jsonb_build_object('ok', true, 'id', a.id, 'doppelt', true, 'rueckmeldung_bis', a.rueckmeldung_bis,
      'nummer', (select f.nummer from public.service_faelle f where f.id = a.service_fall_id));
  end if;

  if p_art is null or p_art not in ('frage', 'nachricht', 'stoerung', 'mangel') then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_art';
  end if;
  if char_length(v_text) < 2 or char_length(v_text) > 4000 then
    raise exception using errcode = 'P0001', message = 'portal.anliegen_text';
  end if;
  if (select count(*) from public.portal_anliegen x
       where x.zugang_id = z_id and x.erstellt_am > now() - interval '1 day')
     >= coalesce((cfg ->> 'pro_tag')::int, 10) then
    perform intern.portal_vermerk(z_id, 'system', 'anliegen_gebremst');
    return jsonb_build_object('ok', false, 'grund', 'gebremst');
  end if;

  -- Das Gebäude: aus dem Dokument, sonst das genannte, sonst das einzige der Person.
  if p_fassung is not null then
    select d.objekt_id into v_objekt from intern.portal_dokumente_fuer(z_id) d where d.id = p_fassung;
    if not found then raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt'; end if;
  end if;
  if v_objekt is null then
    select min(r.objekt_id::text)::uuid into v_objekt from public.portal_rollen r
     where r.zugang_id = z_id and r.objekt_id is not null and r.geloescht_am is null
       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())
    having count(*) = 1;
  elsif p_fassung is null and not exists (select 1 from public.portal_rollen r
                     where r.zugang_id = z_id and r.objekt_id = v_objekt and r.geloescht_am is null
                       and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;
  if not intern.portal_darf_melden(z_id, p_art, v_objekt) then
    raise exception using errcode = '42501', message = 'portal.nicht_berechtigt';
  end if;

  select * into k from public.kontakte where id = z.kontakt_id;
  v_name := intern.kontaktname(k);

  if p_art in ('stoerung', 'mangel') then
    -- Steht auf dem Gebäude genau eine Anlage, ist sie gemeint: so hat der Fall gleich Projekt und Garantie.
    -- Bei mehreren wählt das Büro, geraten wird nicht.
    select min(an.id::text)::uuid into v_anlage from public.anlagen an
     where an.objekt_id = v_objekt and an.geloescht_am is null
    having count(*) = 1;
    -- Ein Service-Fall wie jeder andere: Nummer, Projekt, Reaktionszeit und Verteiler setzen die Trigger.
    -- Der Titel nennt, worum es geht (Anfang der Meldung), nicht nur, wer gemeldet hat.
    insert into public.service_faelle (nummer, titel, beschreibung, kategorie, prioritaet, status, quelle,
      kontakt_id, objekt_id, anlage_id, vor_ort_name, vor_ort_telefon, meldung, verlauf)
    values ('', left(case p_art when 'mangel' then 'Mangel' else 'Störung' end || ' · ' || v_name || ': '
                     || regexp_replace(left(v_text, 90), '\s+', ' ', 'g'), 200),
      v_text, case p_art when 'mangel' then 'reklamation' else 'stoerung' end, 'normal', 'neu', 'portal',
      -- Kunde des Falls ist, wem das Gebäude gehört; wer gemeldet hat, steht als Person vor Ort.
      coalesce((select o.kontakt_id from public.objekte o where o.id = v_objekt), z.kontakt_id), v_objekt, v_anlage, v_name,
      nullif(trim(coalesce(z.telefon, k.telefon)), ''),
      jsonb_build_object('portal', true, 'anliegen_id', p_id, 'art', p_art, 'name', v_name, 'email', z.email,
                         'text', v_text, 'sprache', z.sprache, 'am', now()),
      jsonb_build_array(jsonb_build_object('am', now(), 'person_id', null, 'art', 'system',
        'text', case p_art when 'mangel' then 'Mangel im Kundenportal gemeldet von ' else 'Störung im Kundenportal gemeldet von ' end
                || v_name || '.')))
    returning * into v_fall;
    -- Der Kundin ist eine Rückmeldung bis `v_bis` zugesagt. Die Frist im Haus darf nie später enden als diese Zusage.
    update public.service_faelle f
       set reaktion_bis = least(f.reaktion_bis, (v_bis::timestamp + time '17:00') at time zone 'Europe/Zurich')
     where f.id = v_fall.id and f.reaktion_bis > (v_bis::timestamp + time '17:00') at time zone 'Europe/Zurich';
  else
    v_person := intern.portal_zustaendig(z.kontakt_id, v_objekt);
    v_titel := left(case p_art when 'frage' then 'Frage aus dem Kundenportal: ' else 'Nachricht aus dem Kundenportal: ' end
                    || v_name, 200);
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, quelle, erstellt_von)
    values (v_titel, v_text, v_bis, v_person, 'kontakte', z.kontakt_id, 'portal', null)
    returning id into v_aufgabe;
    -- Glocke: zuständige Person, sonst alle mit Recht admin (die Aufgabe ist dann nicht zugeteilt).
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    select x.id, 'info', v_titel,
           case p_art when 'frage' then 'Question du portail client : ' else 'Message du portail client : ' end || v_name,
           left(v_text, 300), left(v_text, 300), '/tasks?aufgabe=' || v_aufgabe
      from public.personen x
      left join public.rollen ro on ro.schluessel = x.rolle
     where x.aktiv and x.geloescht_am is null
       and (x.id = v_person or (v_person is null and ('admin' = any (x.rechte) or 'admin' = any (coalesce(ro.rechte, '{}')))));
    perform intern.vermerke(z.kontakt_id, null, null,
      case p_art when 'frage' then 'Frage aus dem Kundenportal: ' else 'Nachricht aus dem Kundenportal: ' end || left(v_text, 500),
      jsonb_build_object('portal', true, 'anliegen_id', p_id));
  end if;

  insert into public.portal_anliegen (id, zugang_id, kontakt_id, objekt_id, art, fassung_id, text, aufgabe_id,
    service_fall_id, rueckmeldung_bis)
  values (p_id, z_id, z.kontakt_id, v_objekt, p_art, p_fassung, v_text, v_aufgabe, v_fall.id, v_bis);
  perform intern.portal_vermerk(z_id, 'kunde', 'anliegen', jsonb_build_object('id', p_id, 'art', p_art));
  return jsonb_build_object('ok', true, 'id', p_id, 'doppelt', false, 'rueckmeldung_bis', v_bis, 'nummer', v_fall.nummer);
end
$$;


select intern.mandatslogik_einrichten();
