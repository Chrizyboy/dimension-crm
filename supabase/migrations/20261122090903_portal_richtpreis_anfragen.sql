-- Kundenportal: Richtofferte als Richtpreis, Terminanfrage, «Weitere Leistungen», Hinweis-Mail beim Freigeben
-- (Entscheide von Chris, 01.01.2027).
--   * Eine Richtofferte ist im Portal ein Richtpreis: nicht bestellbar, ohne Annahmefrist, mit «Termin anfragen».
--   * Bestehende Kunden fragen unter «Weitere Leistungen» an (Batterie, Wärmepumpe, Wartung …).
--   * Wer fürs Portal freigibt, kann dem Kunden gleich eine kurze Mail schicken (der Klick ist die Freigabe).

-- ---------- Richtofferte als Eigenschaft der Offerte ----------
alter table public.offerten add column if not exists richtofferte boolean not null default false;
comment on column public.offerten.richtofferte is
  'Richtofferte aus dem Rechner von Halora Work (Richtpreis ohne Besichtigung). Im Kundenportal nicht bestellbar.';
-- Bisherige Richtofferten erkennt man am Titel aus dem Rechner und daran, dass nichts aus Eturnity dazu gehört.
update public.offerten
   set richtofferte = true
 where titel in ('Richtofferte', 'Offre indicative') and eturnity_id is null and stueckliste is null and not richtofferte;

/** Zu einer Richtofferte gibt es im Portal nichts zusammenzustellen und keinen Werkvertrag aus der Auswahl. */
create or replace function intern.richtofferte_ohne_wahl() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.richtofferte and new.portal_wahl ? 'fassung_id' then
    raise exception using errcode = 'P0001', message = 'wahl.richtofferte';
  end if;
  return new;
end
$$;
drop trigger if exists richtofferte_ohne_wahl on public.offerten;
create trigger richtofferte_ohne_wahl before insert or update of richtofferte, portal_wahl on public.offerten
  for each row execute function intern.richtofferte_ohne_wahl();

-- Freigegebene Fassungen von Richtofferten: keine Annahmefrist, und sie heissen, was sie sind.
update public.dokument_fassungen f
   set annahme_bis = null,
       titel = case when f.titel = 'Offerte ' || o.nummer then 'Richtofferte ' || o.nummer else f.titel end
  from public.offerten o
 where f.art = 'offerte' and f.bezug_id = o.id and o.richtofferte and (f.annahme_bis is not null or f.titel = 'Offerte ' || o.nummer);

-- ---------- Anfragen aus dem Portal: Termin vor Ort, weitere Leistungen ----------
alter table public.portal_anliegen add column if not exists zweck text check (zweck in ('termin', 'leistung'));
alter table public.portal_anliegen add column if not exists angaben jsonb;
comment on column public.portal_anliegen.zweck is
  'Besondere Anfrage: termin = Termin vor Ort zur Richtofferte, leistung = weitere Leistung eines bestehenden Kunden.';

-- Was sich anfragen lässt und die Mail «Es liegt etwas bereit» sind Daten (nur Administration ändert sie).
update public.einstellungen e
   set wert = e.wert
     || case when e.wert ? 'leistungen' then '{}'::jsonb else jsonb_build_object('leistungen', '[
          {"k": "batterie", "de": "Batteriespeicher", "fr": "Batterie de stockage"},
          {"k": "ladestation", "de": "Ladestation fürs Elektroauto", "fr": "Borne de recharge pour voiture électrique"},
          {"k": "solar", "de": "Solaranlage (neu oder erweitern)", "fr": "Installation solaire (nouvelle ou extension)"},
          {"k": "waermepumpe", "de": "Wärmepumpe", "fr": "Pompe à chaleur"},
          {"k": "klima", "de": "Klimaanlage", "fr": "Climatisation"},
          {"k": "dach", "de": "Dachsanierung", "fr": "Rénovation de toiture"},
          {"k": "wartung", "de": "Wartungsvertrag", "fr": "Contrat d’entretien"}
        ]'::jsonb) end
     || case when e.wert ? 'hinweis_mail' then '{}'::jsonb else jsonb_build_object('hinweis_mail', '{
          "offerte": {
            "de": {"betreff": "Ihre Offerte liegt in Mein Halora bereit", "text": "Guten Tag {name}\n\nIhre Offerte liegt für Sie in Mein Halora bereit:\n\n{link}\n\nSie melden sich mit Ihrer E-Mail-Adresse an und erhalten einen Code.\n\nFreundliche Grüsse\n{person}\n{absender}"},
            "fr": {"betreff": "Votre offre vous attend dans Mein Halora", "text": "Bonjour {name}\n\nVotre offre vous attend dans Mein Halora :\n\n{link}\n\nVous vous connectez avec votre adresse e-mail et recevez un code.\n\nMeilleures salutations\n{person}\n{absender}"}},
          "richtofferte": {
            "de": {"betreff": "Ihr Richtpreis liegt in Mein Halora bereit", "text": "Guten Tag {name}\n\nIhre Richtofferte liegt für Sie in Mein Halora bereit:\n\n{link}\n\nDort können Sie auch gleich einen Termin bei Ihnen anfragen. Sie melden sich mit Ihrer E-Mail-Adresse an und erhalten einen Code.\n\nFreundliche Grüsse\n{person}\n{absender}"},
            "fr": {"betreff": "Votre prix indicatif vous attend dans Mein Halora", "text": "Bonjour {name}\n\nVotre offre indicative vous attend dans Mein Halora :\n\n{link}\n\nVous pouvez aussi y demander un rendez-vous chez vous. Vous vous connectez avec votre adresse e-mail et recevez un code.\n\nMeilleures salutations\n{person}\n{absender}"}},
          "werkvertrag": {
            "de": {"betreff": "Ihr Werkvertrag liegt in Mein Halora bereit", "text": "Guten Tag {name}\n\nIhr Werkvertrag liegt für Sie in Mein Halora bereit. Sie können ihn dort lesen und unterschreiben:\n\n{link}\n\nSie melden sich mit Ihrer E-Mail-Adresse an und erhalten einen Code.\n\nFreundliche Grüsse\n{person}\n{absender}"},
            "fr": {"betreff": "Votre contrat d’entreprise vous attend dans Mein Halora", "text": "Bonjour {name}\n\nVotre contrat d’entreprise vous attend dans Mein Halora. Vous pouvez l’y lire et le signer :\n\n{link}\n\nVous vous connectez avec votre adresse e-mail et recevez un code.\n\nMeilleures salutations\n{person}\n{absender}"}}
        }'::jsonb) end
 where e.schluessel = 'portal';

/**
 * Anfrage aus dem Portal mit festem Zweck. «termin»: Termin vor Ort zu einer Richtofferte. «leistung»: weitere
 * Leistung für bestehende Kunden. Beides ist eine Nachricht mit genau einer Aufgabe bei der zuständigen Person;
 * dieselbe ID nochmals legt nichts doppelt an.
 */
create or replace function public.portal_anfrage_erfassen(
  p_token text, p_id uuid, p_zweck text, p_text text default null, p_fassung uuid default null,
  p_objekt uuid default null, p_leistungen text[] default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  z_id uuid := intern.portal_sitzung(p_token);
  z public.portal_zugaenge;
  o public.offerten;
  v public.verkaufschancen;
  v_text text := left(trim(coalesce(p_text, '')), 500);
  v_name text;
  v_namen text;
  satz text;
  r jsonb;
  v_aufgabe uuid;
  v_person uuid;
  v_vorher uuid;
  v_titel text;
begin
  -- Dieselbe ID nochmals (Doppelklick, Funkloch): dieselbe Antwort.
  if exists (select 1 from public.portal_anliegen a where a.id = p_id and a.zugang_id = z_id) then
    return public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', 'x', null, null);
  end if;
  if p_zweck is null or p_zweck not in ('termin', 'leistung') then
    raise exception using errcode = 'P0001', message = 'portal.anfrage_zweck';
  end if;
  select * into z from public.portal_zugaenge where id = z_id;
  select intern.kontaktname(k) into v_name from public.kontakte k where k.id = z.kontakt_id;

  if p_zweck = 'termin' then
    select x.* into o from intern.portal_dokumente_fuer(z_id) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten x on x.id = f.bezug_id and x.geloescht_am is null
     where d.id = p_fassung and d.art = 'offerte';
    if o.id is null or not o.richtofferte then
      raise exception using errcode = 'P0002', message = 'portal.dokument_unbekannt';
    end if;
    -- Eine offene Terminanfrage je Richtofferte reicht: die zweite bekommt die Antwort der ersten.
    perform pg_advisory_xact_lock(hashtextextended('portal_terminanfrage:' || o.id, 0));
    select jsonb_build_object('ok', true, 'id', a.id, 'doppelt', true, 'rueckmeldung_bis', a.rueckmeldung_bis) into r
      from public.portal_anliegen a
      join public.dokument_fassungen f on f.id = a.fassung_id
     where a.zweck = 'termin' and f.bezug_id = o.id and a.antwort is null and a.geloescht_am is null
     order by a.erstellt_am desc limit 1;
    if r is not null then return r; end if;
    satz := case when z.sprache = 'fr'
      then 'Demande de rendez-vous pour l’offre indicative ' || o.nummer || ' : je souhaite un rendez-vous chez moi.'
           || case when v_text <> '' then ' Ce qui me convient : ' || v_text else '' end
      else 'Terminanfrage zur Richtofferte ' || o.nummer || ': Ich wünsche einen Termin bei mir vor Ort.'
           || case when v_text <> '' then ' Mir passt: ' || v_text else '' end end;
    r := public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', satz, null, p_fassung);
    if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
    select * into v from public.verkaufschancen x where x.id = o.verkaufschance_id and x.geloescht_am is null;
    -- Den Termin macht, wer die Anfrage führt; sonst wer die Richtofferte betreut.
    select y.id into v_person from public.personen y
     where y.aktiv and y.geloescht_am is null and (y.kuerzel = v.zustaendig or y.id = o.verantwortlich_id)
     order by (y.kuerzel is not distinct from v.zustaendig) desc limit 1;
    v_titel := 'Terminanfrage zur Richtofferte ' || o.nummer || ' (Kundenportal): ' || v_name;
    perform intern.vermerke(z.kontakt_id, v.id, null, 'Kunde wünscht einen Termin vor Ort (Kundenportal), Richtofferte '
      || o.nummer || case when v_text <> '' then ': ' || v_text else '' end,
      jsonb_build_object('portal', true, 'anliegen_id', p_id, 'offerte_id', o.id));
  else
    select string_agg(l ->> 'de', ', ' order by ord) into v_namen
      from jsonb_array_elements(coalesce((select e.wert -> 'leistungen' from public.einstellungen e where e.schluessel = 'portal'), '[]'::jsonb))
           with ordinality as t(l, ord)
     where l ->> 'k' = any (coalesce(p_leistungen, '{}'));
    if v_namen is null or (select count(distinct x) from unnest(p_leistungen) x) <> (
         select count(*) from jsonb_array_elements(coalesce((select e.wert -> 'leistungen' from public.einstellungen e where e.schluessel = 'portal'), '[]'::jsonb)) l
          where l ->> 'k' = any (p_leistungen)) then
      raise exception using errcode = 'P0001', message = 'portal.anfrage_leistung';
    end if;
    satz := case when z.sprache = 'fr'
      then 'Demande pour une autre prestation : ' || (
             select string_agg(coalesce(l ->> 'fr', l ->> 'de'), ', ' order by ord)
               from jsonb_array_elements((select e.wert -> 'leistungen' from public.einstellungen e where e.schluessel = 'portal'))
                    with ordinality as t(l, ord) where l ->> 'k' = any (p_leistungen)) || '.'
           || case when v_text <> '' then ' Remarque : ' || v_text else '' end
      else 'Anfrage für eine weitere Leistung: ' || v_namen || '.'
           || case when v_text <> '' then ' Bemerkung: ' || v_text else '' end end;
    r := public.portal_anliegen_erfassen(p_token, p_id, 'nachricht', satz, p_objekt, null);
    if not coalesce((r ->> 'ok')::boolean, false) then return r; end if;
    v_titel := 'Anfrage weitere Leistung (Kundenportal): ' || v_namen || ' · ' || v_name;
  end if;

  update public.portal_anliegen
     set zweck = p_zweck,
         angaben = case when p_zweck = 'leistung' then jsonb_build_object('leistungen', to_jsonb(p_leistungen)) end
   where id = p_id
  returning aufgabe_id into v_aufgabe;
  select t.person_id into v_vorher from public.aufgaben t where t.id = v_aufgabe;
  update public.aufgaben
     set titel = left(v_titel, 200),
         person_id = coalesce(v_person, person_id),
         bezug_tabelle = case when v.id is not null then 'verkaufschancen' when o.id is not null then 'offerten' else bezug_tabelle end,
         bezug_id = coalesce(v.id, o.id, bezug_id),
         wichtig = true
   where id = v_aufgabe
  returning person_id into v_person;
  -- Wer die Glocke zur Nachricht schon hat, bekommt keine zweite.
  if v_person is not null and v_person is distinct from v_vorher then
    insert into public.benachrichtigungen (person_id, art, titel_de, titel_fr, text_de, text_fr, ziel)
    values (v_person, 'info', left(v_titel, 200), left(v_titel, 200), left(satz, 300), left(satz, 300), '/tasks?aufgabe=' || v_aufgabe);
  end if;
  return r;
end
$$;
revoke execute on function public.portal_anfrage_erfassen(text, uuid, text, text, uuid, uuid, text[]) from public, anon, authenticated;
grant execute on function public.portal_anfrage_erfassen(text, uuid, text, text, uuid, uuid, text[]) to service_role;

/** Eine Zeile der Fragen und Meldungen fürs Portal, neu mit dem Zweck der Anfrage. */
create or replace function intern.portal_anliegen_zeile(a public.portal_anliegen, p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'art', a.art, 'zweck', a.zweck, 'text', a.text, 'am', a.erstellt_am, 'fassung_id', a.fassung_id, 'objekt_id', a.objekt_id,
    'ich', a.zugang_id is not distinct from p_zugang,
    'von', (select intern.kontaktname(k) from public.portal_zugaenge z join public.kontakte k on k.id = z.kontakt_id
             where z.id = a.zugang_id),
    'stand', case
      when f.id is not null and f.status = 'erledigt' then 'erledigt'
      when f.id is not null and f.status <> 'neu' then 'in_arbeit'
      when a.antwort is not null then 'beantwortet'
      else 'offen' end,
    'nummer', f.nummer, 'termin_am', f.termin_am,
    'rueckmeldung_bis', a.rueckmeldung_bis,
    'ueberfaellig', a.antwort is null and (f.id is null or f.status = 'neu') and a.rueckmeldung_bis < intern.heute_zuerich(),
    'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
    'beantwortet_von', (select x.name from public.personen x where x.id = a.beantwortet_von))
    from (select 1) eins
    left join public.service_faelle f on f.id = a.service_fall_id and f.geloescht_am is null
$$;

/** Fragen und Meldungen der Person, was sie melden darf und was sich unter «Weitere Leistungen» anfragen lässt. */
create or replace function intern.portal_anliegen_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'anliegen', coalesce((
      select jsonb_agg(intern.portal_anliegen_zeile(a, p_zugang) order by a.erstellt_am desc)
        from (select x.* from public.portal_anliegen x
               where x.geloescht_am is null
                 and (x.zugang_id = p_zugang
                      or (x.art in ('stoerung', 'mangel') and x.objekt_id in (
                            select r.objekt_id from public.portal_rollen r
                             where r.zugang_id = p_zugang and r.geloescht_am is null
                               and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich()))))
               order by x.erstellt_am desc limit 40) a), '[]'::jsonb),
    'melden', coalesce((
      select jsonb_agg(jsonb_build_object('objekt_id', r.objekt_id,
               'stoerung', intern.portal_darf_melden(p_zugang, 'stoerung', r.objekt_id),
               'mangel', intern.portal_darf_melden(p_zugang, 'mangel', r.objekt_id)))
        from public.portal_rollen r
       where r.zugang_id = p_zugang and r.objekt_id is not null and r.geloescht_am is null
         and (r.gueltig_bis is null or r.gueltig_bis >= intern.heute_zuerich())), '[]'::jsonb),
    -- Was sich unter «Weitere Leistungen» anfragen lässt, in der Sprache der Person (Liste in den Einstellungen).
    'leistungen', coalesce((
      select jsonb_agg(jsonb_build_object('k', l ->> 'k', 'name', coalesce(l ->> z.sprache, l ->> 'de')) order by ord)
        from public.portal_zugaenge z
        cross join lateral jsonb_array_elements(
          coalesce((select e.wert -> 'leistungen' from public.einstellungen e where e.schluessel = 'portal'), '[]'::jsonb))
          with ordinality as t(l, ord)
       where z.id = p_zugang), '[]'::jsonb))
$$;

/** Offerten zum Zusammenstellen. Eine Richtofferte gehört nie dazu. */
create or replace function intern.portal_wahl_fuer(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('wahl', coalesce((
    select jsonb_agg(jsonb_build_object(
             'fassung_id', d.id, 'titel', d.titel, 'annahme_bis', d.annahme_bis,
             'grund_inkl_rappen', intern.portal_inkl((o.portal_wahl ->> 'grund_rappen')::bigint),
             'mwst', public.mwst_satz(),
             'optionen', (select jsonb_agg(jsonb_build_object('k', x ->> 'k', 'name', x ->> 'name', 'gruppe', x ->> 'gruppe',
                                   'menge', x -> 'menge', 'einheit', x ->> 'einheit', 'preis_inkl_rappen', x -> 'preis_inkl_rappen',
                                   'braucht', coalesce(o.portal_wahl -> 'braucht' -> (x ->> 'k'), '[]'::jsonb),
                                   'nicht_mit', coalesce((select jsonb_agg(case when n.paar ->> 0 = x ->> 'k' then n.paar -> 1 else n.paar -> 0 end)
                                                            from jsonb_array_elements(o.portal_wahl -> 'nicht_mit') n(paar)
                                                           where n.paar ? (x ->> 'k')), '[]'::jsonb),
                                   'empfohlen', coalesce(o.portal_wahl -> 'empfohlen', '[]'::jsonb) ? (x ->> 'k'))
                                   order by ord)
                            from jsonb_array_elements(o.portal_wahl -> 'optionen') with ordinality as t(x, ord)),
             'vertrag', intern.portal_vertrag_stand(o.id, p_zugang),
             'wunsch', (select jsonb_build_object('id', a.id, 'am', a.erstellt_am, 'auswahl', a.wunsch -> 'auswahl',
                                 'summe_inkl_rappen', a.wunsch -> 'summe_inkl_rappen', 'bemerkung', a.wunsch -> 'bemerkung',
                                 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis,
                                 'antwort', a.antwort, 'beantwortet_am', a.beantwortet_am,
                                 'beantwortet_von', (select p.name from public.personen p where p.id = a.beantwortet_von))
                          from public.portal_anliegen a
                         where a.fassung_id = d.id and a.wunsch is not null and a.geloescht_am is null
                         order by a.erstellt_am desc limit 1))
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.dokument_fassungen f on f.id = d.id
      join public.offerten o on o.id = f.bezug_id and o.geloescht_am is null
     where d.art = 'offerte' and d.offen and o.portal_wahl ->> 'fassung_id' = d.id::text
       and not o.richtofferte
       -- Ist die Offerte angenommen oder ein Werkvertrag dazu unterschrieben, der nicht aus dieser Auswahl
       -- entstand (im Büro erstellt), gibt es nichts mehr zusammenzustellen. Sonst stünde Gewähltes als
       -- «nicht bestellt» neben dem unterschriebenen Vertrag.
       and (exists (select 1 from public.werkvertraege w
                     where w.offerte_id = o.id and w.geloescht_am is null and w.portal is not null)
            or (o.status is distinct from 'angenommen'
                and not exists (select 1 from public.werkvertraege w
                                 where w.offerte_id = o.id and w.geloescht_am is null and w.status = 'unterschrieben')))),
    '[]'::jsonb))
$$;

/** Sicht mit den Dokumenten. Neu: Richtofferte als Richtpreis mit dem Stand der Terminanfrage. */
create or replace function intern.portal_sicht_mit_dokumenten(p_zugang uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select intern.portal_sicht_fuer(p_zugang) || jsonb_build_object('dokumente', coalesce((
    select jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'titel', d.titel, 'fassung', d.fassung,
             'freigegeben_am', d.freigegeben_am, 'annahme_bis', d.annahme_bis, 'offen', d.offen, 'objekt_id', d.objekt_id,
             -- Richtofferte: ein Richtpreis, nicht bestellbar. Dazu die letzte Terminanfrage, damit die Seite
             -- «angefragt am …» zeigt statt den Knopf ein zweites Mal.
             'offerte_id', ro.id, 'richtpreis', case when ro.richtofferte then true end,
             'termin_anfrage', case when ro.richtofferte then (
               select jsonb_build_object('am', a.erstellt_am, 'offen', a.antwort is null, 'rueckmeldung_bis', a.rueckmeldung_bis)
                 from public.portal_anliegen a
                 join public.dokument_fassungen af on af.id = a.fassung_id
                where a.zweck = 'termin' and af.bezug_id = ro.id and a.geloescht_am is null
                order by a.erstellt_am desc limit 1) end,
             'unterschrift', case when coalesce((uc.cfg ->> 'aktiv')::boolean, false) and coalesce(uc.cfg -> 'arten', '[]'::jsonb) ? d.art
               then jsonb_build_object(
                 'stand', intern.portal_fassung_stand(d.id),
                 'ich', ich.status,
                 'kann', kann.ja,
                 'unterzeichner', intern.portal_unterzeichner(d.id, p_zugang),
                 'zeichnung', coalesce((uc.cfg ->> 'zeichnung')::boolean, false),
                 'fuer_halora', (select p.name from public.personen p
                                  where p.id = intern.portal_zeichner_von(d.id) and intern.portal_unterschrift_bereit(p.id)),
                 'erklaerungen', coalesce(uc.cfg -> 'erklaerungen' -> z.sprache, uc.cfg -> 'erklaerungen' -> 'de'))
                 || case when kann.ja then jsonb_build_object('code', intern.portal_code_stand(p_zugang, d.id)) else '{}'::jsonb end
               end)
             order by d.freigegeben_am desc)
      from intern.portal_dokumente_fuer(p_zugang) d
      join public.portal_zugaenge z on z.id = p_zugang
      left join public.dokument_fassungen df on df.id = d.id and d.art = 'offerte'
      left join public.offerten ro on ro.id = df.bezug_id
      cross join lateral (select intern.portal_unterschrift_cfg(z.mandant) as cfg) uc
      left join lateral (select u.status from public.portal_unterschriften u
                          where u.fassung_id = d.id and u.zugang_id = p_zugang and u.geloescht_am is null
                            and u.status <> 'entfallen' limit 1) ich on true
      cross join lateral (select d.offen and coalesce(ich.status, 'offen') = 'offen'
                                 and (ich.status is not null or intern.portal_darf_unterschreiben(p_zugang, d.objekt_id)) as ja) kann),
    '[]'))
$$;

/** Gibt eine Fassung fürs Portal frei. Neu: Eine Richtofferte bekommt keine Annahmefrist und heisst «Richtofferte». */
create or replace function public.portal_fassung_freigeben(
  p_art text, p_bezug uuid, p_pfad text, p_sha256 text, p_bytes bigint, p_titel text default null,
  p_annahme_bis timestamptz default null, p_unterzeichner uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  n integer;
  v_id uuid;
  bis timestamptz;
  richt boolean := false;
begin
  if p_art not in ('offerte', 'werkvertrag') then raise exception using errcode = 'P0001', message = 'fassung.art_unbekannt'; end if;
  select * into b from intern.portal_bezug(p_art, p_bezug);
  if b.kontakt_id is null then raise exception using errcode = 'P0002', message = 'fassung.bezug_unbekannt'; end if;
  if not intern.portal_an(b.mandant) then raise exception using errcode = 'P0001', message = 'portal.aus'; end if;
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  -- Den Werkvertrag gibt nur frei, wer dafür bestimmt ist (leer = nur Administration).
  if p_art = 'werkvertrag' and not intern.hat_recht('admin')
     and not coalesce(cfg -> 'vertrag_freigabe', '[]') ? ich.kuerzel then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  -- Kann der Kunde den Werkvertrag im Portal unterschreiben, steht fest, wer für uns unterschreibt: eine dafür
  -- eingetragene Person mit selbst hinterlegter und fürs Portal erlaubter Unterschrift. Sonst wäre der Vertrag nach
  -- der Unterschrift des Kunden «abgeschlossen», ohne dass unsere Unterschrift darin steht.
  if p_art = 'werkvertrag' and (p_unterzeichner is not null or intern.portal_vertrag_an(b.mandant)) then
    if p_unterzeichner is null or not intern.portal_darf_zeichnen(p_unterzeichner, b.mandant) then
      raise exception using errcode = 'P0001', message = 'wahl.unterzeichner_fehlt';
    end if;
    if not intern.portal_unterschrift_bereit(p_unterzeichner) then
      raise exception using errcode = 'P0001', message = 'wahl.unterschrift_fehlt';
    end if;
  end if;
  if coalesce(p_sha256, '') !~ '^[0-9a-f]{64}$' or coalesce(p_bytes, 0) <= 0 then
    raise exception using errcode = 'P0001', message = 'fassung.datei_fehlt';
  end if;
  if split_part(coalesce(p_pfad, ''), '/', 1) <> b.mandant
     or not exists (select 1 from storage.objects where bucket_id = 'portal' and name = p_pfad) then
    raise exception using errcode = 'P0001', message = 'fassung.datei_fehlt';
  end if;
  if exists (select 1 from public.dokument_fassungen where speicher_pfad = p_pfad) then
    raise exception using errcode = 'P0001', message = 'fassung.datei_vergeben';
  end if;

  -- Annahmefrist: gewählt, sonst Gültigkeit der Offerte, sonst die Tage aus den Einstellungen; immer bis Tagesende.
  -- Eine Richtofferte ist ein Richtpreis: Sie lässt sich nicht annehmen, also hat sie auch keine Annahmefrist.
  if p_art = 'offerte' then select o.richtofferte into richt from public.offerten o where o.id = p_bezug; end if;
  if coalesce(richt, false) then
    bis := null;
  else
    bis := coalesce(p_annahme_bis,
      ((coalesce(b.gueltig_bis, (now() at time zone 'Europe/Zurich')::date + coalesce((cfg ->> 'annahme_tage')::int, 30)) + 1)::timestamp
        at time zone 'Europe/Zurich') - interval '1 minute');
  end if;
  if bis <= now() then raise exception using errcode = 'P0001', message = 'fassung.frist_vorbei'; end if;

  perform pg_advisory_xact_lock(hashtext('fassung:' || p_bezug::text || ':' || p_art));
  select coalesce(max(fassung), 0) + 1 into n from public.dokument_fassungen
   where bezug_tabelle = case p_art when 'offerte' then 'offerten' else 'werkvertraege' end and bezug_id = p_bezug and art = p_art;
  update public.dokument_fassungen
     set zurueckgezogen_am = now(), zurueckgezogen_grund = 'Ersetzt durch Fassung ' || n
   where bezug_id = p_bezug and art = p_art and freigegeben_am is not null and zurueckgezogen_am is null and geloescht_am is null;
  insert into public.dokument_fassungen (art, bezug_tabelle, bezug_id, fassung, titel, speicher_pfad, sha256, bytes,
    freigegeben_am, freigegeben_von, annahme_bis, mandant, unterzeichner_id)
  values (p_art, case p_art when 'offerte' then 'offerten' else 'werkvertraege' end, p_bezug, n,
    coalesce(nullif(trim(p_titel), ''),
      case when coalesce(richt, false) then 'Richtofferte ' when p_art = 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer),
    p_pfad, p_sha256, p_bytes, now(), ich.id, bis, b.mandant, case when p_art = 'werkvertrag' then p_unterzeichner end)
  returning id into v_id;
  perform intern.vermerke(b.kontakt_id, null, null,
    case p_art when 'offerte' then 'Offerte ' else 'Werkvertrag ' end || b.nummer || ', Fassung ' || n || ' fürs Kundenportal freigegeben',
    jsonb_build_object('portal', true, 'fassung_id', v_id));
  -- Wer unterschreiben soll, erfährt es (ausser die Person gibt selbst frei).
  if p_art = 'werkvertrag' and p_unterzeichner is distinct from ich.id then
    perform intern.glocke(array[p_unterzeichner], 'info',
      'Werkvertrag im Portal mit Ihrer Unterschrift', 'Contrat dans le portail avec votre signature',
      'Werkvertrag ' || b.nummer || ': Der Kunde kann ihn im Kundenportal unterschreiben. Ihre hinterlegte Unterschrift steht dann im Vertrag.',
      'Contrat ' || b.nummer || ' : le client peut le signer dans le portail. Votre signature enregistrée y figurera.',
      '/workcontracts?vertrag=' || p_bezug);
  end if;
  return jsonb_build_object('id', v_id, 'fassung', n, 'annahme_bis', bis);
end
$$;

/**
 * Kurze Mail an den Kunden: «In Mein Halora liegt … bereit», ohne Preis und ohne Inhalt. Der Klick in Halora Work
 * ist die Freigabe dieser Mail. Jede Person bekommt sie zu einer Fassung höchstens einmal; wer mitunterschreibt,
 * bekommt sie ebenfalls.
 */
create or replace function public.portal_fassung_hinweis(p_fassung uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  f public.dokument_fassungen;
  b record;
  cfg jsonb := (select wert from public.einstellungen where schluessel = 'portal');
  ich public.personen;
  x record;
  art text;
  vorlage jsonb;
  absender text;
  n integer := 0;
  schon integer := 0;
begin
  select * into ich from public.personen where id = intern.meine_person_id();
  if ich.id is null or not intern.hat_recht('basis') then raise exception using errcode = '42501', message = 'recht.fehlt'; end if;
  select * into f from public.dokument_fassungen
   where id = p_fassung and geloescht_am is null and freigegeben_am is not null and zurueckgezogen_am is null;
  if not found then raise exception using errcode = 'P0002', message = 'fassung.unbekannt'; end if;
  if f.art = 'werkvertrag' and not intern.hat_recht('admin') and not coalesce(cfg -> 'vertrag_freigabe', '[]') ? ich.kuerzel then
    raise exception using errcode = '42501', message = 'fassung.nicht_berechtigt';
  end if;
  select * into b from intern.portal_bezug(f.art, f.bezug_id);
  if not intern.portal_an(b.mandant) or coalesce(cfg -> 'url' ->> b.mandant, '') = '' then
    raise exception using errcode = 'P0001', message = 'portal.aus';
  end if;
  art := case when f.art = 'offerte' and exists (select 1 from public.offerten o where o.id = f.bezug_id and o.richtofferte)
              then 'richtofferte' else f.art end;
  absender := coalesce(cfg -> 'absender' ->> b.mandant, 'Halora Energie');
  for x in
    select distinct z.id, z.email, z.sprache, z.kontakt_id, intern.kontaktname(k) as name
      from public.portal_zugaenge z
      join public.kontakte k on k.id = z.kontakt_id
     where z.mandant = b.mandant and z.geloescht_am is null and z.status in ('aktiv', 'eingeladen')
       and (z.kontakt_id = b.kontakt_id or exists (
             select 1 from public.portal_unterschriften u
              where u.fassung_id = f.id and u.zugang_id = z.id and u.geloescht_am is null and u.status = 'offen'))
       -- nur wer das Dokument im Portal auch sieht
       and exists (select 1 from intern.portal_dokumente_fuer(z.id) d where d.id = f.id)
  loop
    if exists (select 1 from public.ausgangskorb a
                where a.schluessel = 'portal_hinweis:' || f.id || ':' || x.id and a.status <> 'verworfen' and a.geloescht_am is null) then
      schon := schon + 1;
      continue;
    end if;
    vorlage := cfg -> 'hinweis_mail' -> art -> (case when x.sprache = 'fr' then 'fr' else 'de' end);
    if vorlage is null then continue; end if;
    perform public.ausgang_anlegen(jsonb_build_object('kanal', 'mail', 'art', 'portal_hinweis', 'an', x.email,
      'betreff', replace(vorlage ->> 'betreff', '{absender}', absender),
      'text', replace(replace(replace(replace(vorlage ->> 'text', '{name}', x.name),
                '{link}', cfg -> 'url' ->> b.mandant), '{person}', ich.name), '{absender}', absender),
      'sprache', x.sprache, 'kontakt_id', x.kontakt_id, 'bezug_tabelle', 'dokument_fassungen', 'bezug_id', f.id,
      'schluessel', 'portal_hinweis:' || f.id || ':' || x.id, 'freigeben', true));
    n := n + 1;
  end loop;
  if n > 0 then
    perform intern.vermerke(b.kontakt_id, null, null,
      case art when 'werkvertrag' then 'Werkvertrag ' when 'richtofferte' then 'Richtofferte ' else 'Offerte ' end || b.nummer
        || ': Hinweis-Mail «liegt im Kundenportal bereit» gesendet',
      jsonb_build_object('portal', true, 'fassung_id', f.id));
  end if;
  return jsonb_build_object('gesendet', n, 'schon', schon);
end
$$;
revoke execute on function public.portal_fassung_hinweis(uuid) from public, anon;
grant execute on function public.portal_fassung_hinweis(uuid) to authenticated, service_role;

select intern.mandatslogik_einrichten();
