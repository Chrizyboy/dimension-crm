-- Datensicherung zuverlässig (Chris 01.12.2026: «Datensicherung fehlgeschlagen: canceling statement due to statement
-- timeout» alle 5 Minuten in der Glocke).
--  * Ursache: Die Sicherung las jede Tabelle in einer einzigen Abfrage. Über die Schnittstelle hat jede Abfrage
--    höchstens 8 Sekunden; seit den Importen sind einzelne Tabellen dafür zu gross. Neu liest die Edge Function
--    jede Tabelle in Teilen (`sicherung_teil`, nach Primärschlüssel, als fertiger JSON-Text) und
--    verkleinert die Teile selbst, wenn einer zu lange braucht.
--  * Wiederholung: Ein fehlgeschlagener Termin war im nächsten Zeitplan-Lauf (5 Minuten) wieder fällig. Neu erst nach
--    `einstellungen.sicherung.wiederholen_minuten` (Standard 30).
--  * Glocke: Jeder Fehlversuch schickte eine neue Glocke, dazu der Wächter je Versuch und für den Job. Neu eine
--    Glocke pro Störung und Grund (`intern.waechter_melden`, Schlüssel «sicherung»); nach einer erfolgreichen
--    Sicherung läutet ein neuer Ausfall wieder. Die Flut von heute wird bis auf die neueste Meldung ausgeblendet.

update public.einstellungen set wert = jsonb_build_object('wiederholen_minuten', 30) || wert
 where schluessel = 'sicherung';

/** Prüft die Tabelle (gehört in die Sicherung) und gibt die Sortierung nach Primärschlüssel zurück. */
create or replace function intern.sicherung_ordnung(p_tabelle text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tabelle oid;
  v_ordnung text;
begin
  -- Ohne sicherung_tabellen(): die Reihenfolge braucht es hier nicht, und jeder Teil soll schnell sein.
  select c.oid into v_tabelle
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname = p_tabelle
     and c.relname <> all (intern.sicherung_ohne());
  if v_tabelle is null then
    raise exception 'sicherung.tabelle_unbekannt' using errcode = 'P0001';
  end if;
  select string_agg(format('%I', a.attname), ', ' order by k.nr) into v_ordnung
    from pg_index i
    cross join unnest(i.indkey::int2[]) with ordinality k (attnum, nr)
    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.attnum
   where i.indrelid = v_tabelle and i.indisprimary;
  return coalesce(v_ordnung, 'ctid');
end
$$;
revoke execute on function intern.sicherung_ordnung(text) from public, anon, authenticated;

/** Inhalt einer Tabelle als JSON, auf Wunsch in Teilen (ab Zeile p_ab, höchstens p_anzahl), nach Primärschlüssel. */
drop function if exists public.sicherung_tabelle(text);
create function public.sicherung_tabelle(p_tabelle text, p_ab bigint default 0, p_anzahl int default null)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ordnung text := intern.sicherung_ordnung(p_tabelle);
  v jsonb;
begin
  execute format(
    'select coalesce(jsonb_agg(to_jsonb(t) order by %2$s), ''[]''::jsonb)
       from (select * from public.%1$I order by %2$s limit %3$s offset %4$s) t',
    p_tabelle, v_ordnung, case when p_anzahl is null then 'all' else greatest(p_anzahl, 1)::text end,
    greatest(coalesce(p_ab, 0), 0))
    into v;
  return v;
end
$$;

/**
 * Ein Teil einer Tabelle für die Edge Function: erste Zeile die Anzahl, danach die Zeilen als JSON, mit Komma
 * getrennt. Als Text, damit die Edge Function die Zeilen nicht auslesen und neu schreiben muss (Rechenzeit).
 */
create or replace function public.sicherung_teil(p_tabelle text, p_ab bigint, p_anzahl int)
returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ordnung text := intern.sicherung_ordnung(p_tabelle);
  v text;
begin
  execute format(
    'select count(*)::text || chr(10) || coalesce(string_agg(to_jsonb(t)::text, '','' order by %2$s), '''')
       from (select * from public.%1$I order by %2$s limit %3$s offset %4$s) t',
    p_tabelle, v_ordnung, greatest(coalesce(p_anzahl, 1), 1), greatest(coalesce(p_ab, 0), 0))
    into v;
  return v;
end
$$;
revoke execute on function public.sicherung_tabelle(text, bigint, int) from public, anon, authenticated;
grant execute on function public.sicherung_tabelle(text, bigint, int) to service_role;
revoke execute on function public.sicherung_teil(text, bigint, int) from public, anon, authenticated;
grant execute on function public.sicherung_teil(text, bigint, int) to service_role;

/** Wie bisher (12:00/16:00 wie V233), aber ein fehlgeschlagener Termin erst nach `wiederholen_minuten` nochmals. */
create or replace function public.sicherung_faellig(p_jetzt timestamptz default now())
returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_e jsonb := coalesce((select wert from public.einstellungen where schluessel = 'sicherung'), '{}');
  v_stunden int[];
  v_ortszeit timestamp := p_jetzt at time zone 'Europe/Zurich';
  v_vorbei int[];
  v_slot text;
begin
  v_stunden := array(select jsonb_array_elements_text(coalesce(v_e -> 'stunden', '[12,16]'))::int order by 1);
  v_stunden := coalesce(nullif(v_stunden, '{}'), array[12, 16]);
  v_vorbei := array(select h from unnest(v_stunden) h where h <= extract(hour from v_ortszeit));
  if cardinality(v_vorbei) > 0 then
    v_slot := to_char(v_ortszeit, 'YYYY-MM-DD') || '-' || lpad(v_vorbei[cardinality(v_vorbei)]::text, 2, '0');
  else
    v_slot := to_char(v_ortszeit - interval '1 day', 'YYYY-MM-DD') || '-' || lpad(v_stunden[cardinality(v_stunden)]::text, 2, '0');
  end if;
  if exists (select 1 from public.sicherungen s
              where s.slot = v_slot
                and (s.status = 'ok'
                     or (s.status = 'laeuft' and s.begonnen_am > now() - interval '15 minutes')
                     or (s.status = 'fehler' and s.fertig_am > p_jetzt
                           - make_interval(mins => coalesce((v_e ->> 'wiederholen_minuten')::int, 30))))) then
    return null;
  end if;
  return v_slot;
end
$$;

/** Eine Glocke pro Störung der Datensicherung und Grund (ohne Uhrzeit im Text, sonst läutete jeder Versuch). */
create or replace function intern.sicherung_fehler_melden(p_fehler text) returns int
language sql security definer set search_path = '' as $$
  select intern.waechter_melden('sicherung',
    array(select p.id from public.personen p left join public.rollen r on r.schluessel = p.rolle
           where p.aktiv and p.geloescht_am is null
             and ('admin' = any (p.rechte) or 'admin' = any (coalesce(r.rechte, '{}')))),
    'Datensicherung fehlgeschlagen', 'Sauvegarde échouée',
    'Die automatische Sicherung hat nicht geklappt (' || coalesce(left(p_fehler, 200), '–')
      || '). Sie wird von selbst wieder versucht; diese Meldung kommt nur einmal.',
    'La sauvegarde automatique a échoué (' || coalesce(left(p_fehler, 200), '–')
      || '). Elle sera relancée automatiquement ; ce message n''apparaît qu''une fois.',
    '/settings?reiter=sicherung')
$$;
revoke execute on function intern.sicherung_fehler_melden(text) from public, anon, authenticated;

/** Ergebnis festhalten. Misslingt eine automatische Sicherung, läutet es einmal pro Störung; Erfolg setzt zurück. */
create or replace function public.sicherung_abschliessen(
  p_id uuid, p_ok boolean, p_anzahl jsonb default '{}', p_bytes bigint default null, p_pfad text default null,
  p_fehler text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.sicherungen;
begin
  update public.sicherungen
     set status = case when p_ok then 'ok' else 'fehler' end, fertig_am = now(), anzahl = coalesce(p_anzahl, '{}'),
         bytes = p_bytes, pfad = p_pfad, fehler = left(p_fehler, 300)
   where id = p_id
  returning * into v;
  if v.art = 'automatisch' and not p_ok then
    perform intern.sicherung_fehler_melden(p_fehler);
  elsif v.art = 'automatisch' then
    delete from intern.dienst_meldungen where schluessel in ('sicherung', 'sicherung_alt', 'job:datensicherung');
  end if;
end
$$;

/**
 * Dienst-Wächter. `p_extern` kommt vom Zeitplan: {"sms": {"ok": true, "credits": 250}, "abaninja": {"ok": false,
 * "meldung": "…"}}; fehlt ein Dienst, bleibt sein Stand unberührt (Aufruf aus pg_cron ohne Angaben).
 * Behobenes löscht die Meldung, damit ein neuer Ausfall wieder läutet. Gibt die Zahl neuer Meldungen zurück.
 */
create or replace function public.dienste_pruefen(p_extern jsonb default '{}') returns int
language plpgsql security definer set search_path = '' as $$
declare
  w jsonb := coalesce((select wert from public.einstellungen where schluessel = 'waechter'), '{}');
  admins uuid[] := intern.automation_empfaenger('["rolle:admin"]'::jsonb, '{}'::jsonb);
  n int := 0;
  v record;
  s public.sicherungen;
  credits int;
begin
  -- Microsoft je Person: abgelaufene Anmeldung an die Person selbst und an die Administration
  for v in select m.person_id, p.name, m.fehler is not null and m.token is not null as kaputt
             from intern.microsoft_verbindungen m join public.personen p on p.id = m.person_id
            where p.aktiv and p.geloescht_am is null and m.getrennt_am is null loop
    if v.kaputt then
      n := n + intern.waechter_melden('microsoft:' || v.person_id, array[v.person_id],
        'Microsoft neu verbinden', 'Reconnecter Microsoft',
        'Die Anmeldung ist abgelaufen. Unter Mein Konto › Microsoft neu verbinden, sonst kommen Mails und Kalender nicht mehr.',
        'La connexion a expiré. Reconnecter sous Mon compte › Microsoft, sinon e-mails et agenda ne suivent plus.', '/konto');
      n := n + intern.waechter_melden('microsoft_admin:' || v.person_id, admins,
        'Microsoft getrennt: ' || v.name, 'Microsoft déconnecté : ' || v.name,
        'Mails, Kalender und Posteingang dieser Person laufen nicht. Die Ablage nimmt die nächste verbundene Person.',
        'E-mails, agenda et boîte de réception de cette personne ne suivent plus. Le classement passe par la prochaine personne connectée.',
        '/settings?reiter=verbindungen');
    else
      delete from intern.dienst_meldungen where schluessel in ('microsoft:' || v.person_id, 'microsoft_admin:' || v.person_id);
    end if;
  end loop;

  -- Zeitplan: einzelne Jobs mit Fehler und ein stehender Zeitplan
  -- «datensicherung» meldet der Abschnitt Datensicherung unten, sonst käme dieselbe Störung zweimal.
  for v in select job, ok, meldung from intern.zeitplan_laeufe where job not in ('waechter', 'datensicherung') loop
    if v.ok is false then
      n := n + intern.waechter_melden('job:' || v.job, admins, 'Zeitplan: «' || v.job || '» schlägt fehl',
        'Planificateur : «' || v.job || '» échoue', 'Meldung: ' || coalesce(v.meldung, '–'),
        'Message : ' || coalesce(v.meldung, '–'), '/settings?reiter=betrieb');
    else
      delete from intern.dienst_meldungen where schluessel = 'job:' || v.job;
    end if;
  end loop;
  if (select max(zuletzt_am) from intern.zeitplan_laeufe)
       < now() - make_interval(mins => coalesce((w ->> 'zeitplan_still_minuten')::int, 30)) then
    n := n + intern.waechter_melden('zeitplan_still', admins, 'Zeitplan steht', 'Planificateur arrêté',
      'Seit über einer halben Stunde lief kein Job: keine Mails, SMS, Automationen und Sicherungen.',
      'Aucune tâche depuis plus d’une demi-heure : pas d’e-mails, SMS, automatisations ni sauvegardes.', '/settings?reiter=betrieb');
  else
    delete from intern.dienst_meldungen where schluessel = 'zeitplan_still';
  end if;

  -- Datensicherung: letzte automatische fehlgeschlagen (eine Glocke pro Grund, ohne Uhrzeit im Text, damit jeder
  -- neue Versuch mit demselben Fehler still bleibt) oder zu lange keine erfolgreiche
  select * into s from public.sicherungen where art = 'automatisch' and status in ('ok', 'fehler', 'abgelaufen')
   order by begonnen_am desc limit 1;
  if found and s.status = 'fehler' then
    n := n + intern.sicherung_fehler_melden(s.fehler);
  elsif found and s.status = 'ok' then
    delete from intern.dienst_meldungen where schluessel = 'sicherung';
  end if;
  if found and (select max(begonnen_am) from public.sicherungen where status = 'ok')
                 < now() - make_interval(hours => coalesce((w ->> 'sicherung_stunden')::int, 30)) then
    n := n + intern.waechter_melden('sicherung_alt', admins, 'Keine aktuelle Datensicherung', 'Pas de sauvegarde récente',
      'Die letzte erfolgreiche Sicherung ist älter als ' || coalesce((w ->> 'sicherung_stunden')::int, 30) || ' Stunden.',
      'La dernière sauvegarde réussie date de plus de ' || coalesce((w ->> 'sicherung_stunden')::int, 30) || ' heures.',
      '/settings?reiter=sicherung');
  else
    delete from intern.dienst_meldungen where schluessel = 'sicherung_alt';
  end if;

  -- SMS (ASPSMS): Verbindung und Guthaben, nur wenn der Zeitplan gemessen hat
  if p_extern ? 'sms' then
    perform public.integration_geprueft('sms', coalesce((p_extern #>> '{sms,ok}')::boolean, false),
      coalesce(p_extern #>> '{sms,meldung}', 'credits:' || coalesce(p_extern #>> '{sms,credits}', '?')));
    credits := (p_extern #>> '{sms,credits}')::int;
    if (p_extern #>> '{sms,ok}')::boolean is false then
      n := n + intern.waechter_melden('sms', admins, 'SMS-Versand gestört', 'Envoi SMS perturbé',
        'ASPSMS antwortet nicht: ' || coalesce(p_extern #>> '{sms,meldung}', '–'),
        'ASPSMS ne répond pas : ' || coalesce(p_extern #>> '{sms,meldung}', '–'), '/settings?reiter=verbindungen');
    else
      delete from intern.dienst_meldungen where schluessel = 'sms';
    end if;
    if credits is not null and credits < coalesce((w ->> 'sms_mindestens')::int, 100) then
      n := n + intern.waechter_melden('sms_guthaben', admins, 'SMS-Guthaben fast leer: ' || credits,
        'Crédit SMS presque épuisé : ' || credits, 'Bei ASPSMS Guthaben nachkaufen, sonst gehen Erinnerungen nicht mehr raus.',
        'Racheter du crédit chez ASPSMS, sinon les rappels ne partent plus.', '/settings?reiter=verbindungen');
    elsif credits is not null then
      delete from intern.dienst_meldungen where schluessel = 'sms_guthaben';
    end if;
  end if;

  -- AbaNinja
  if p_extern ? 'abaninja' then
    perform public.integration_geprueft('abaninja', coalesce((p_extern #>> '{abaninja,ok}')::boolean, false),
      coalesce(p_extern #>> '{abaninja,meldung}', 'ok'));
    if (p_extern #>> '{abaninja,ok}')::boolean is false then
      n := n + intern.waechter_melden('abaninja', admins, 'AbaNinja nicht erreichbar', 'AbaNinja injoignable',
        'Rechnungen und Abgleich warten: ' || coalesce(p_extern #>> '{abaninja,meldung}', '–'),
        'Factures et rapprochement en attente : ' || coalesce(p_extern #>> '{abaninja,meldung}', '–'), '/settings?reiter=verbindungen');
    else
      delete from intern.dienst_meldungen where schluessel = 'abaninja';
    end if;
  end if;

  n := n + public.personal_checklisten() + public.handbuch_pruefen();
  return n;
end
$$;
-- Flut von heute: je Person nur die neueste Meldung «Datensicherung fehlgeschlagen» stehen lassen.
update public.benachrichtigungen b
   set ausgeblendet_am = now(), gelesen_am = coalesce(b.gelesen_am, now())
 where b.titel_de = 'Datensicherung fehlgeschlagen' and b.ausgeblendet_am is null
   and b.erstellt_am > now() - interval '7 days'
   and exists (select 1 from public.benachrichtigungen n
                where n.person_id = b.person_id and n.titel_de = b.titel_de and n.erstellt_am > b.erstellt_am);
