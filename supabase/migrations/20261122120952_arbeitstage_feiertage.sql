-- Prüfrunde 5 (K5-12): Am Neujahr (Freitag, 1.1.2027) lief die Uhr «seit 60 Arbeitsminuten ohne Anruf», und die
-- Aufgabe «Erstkontakt innert 24 h» war am Samstag fällig. Die Uhr kannte nur die (leere) Liste
-- einstellungen.verkauf.feiertage, die Aufgaben der Automationen gar keine freien Tage. Jetzt zählen überall dieselben
-- Feiertage wie in der Zeiterfassung (intern.feiertage je Standort, Standard Muri), und eine Aufgabe wird nie auf
-- ein Wochenende oder einen Feiertag fällig.

-- Nächster Arbeitstag ab p_tag (p_tag selbst, wenn er einer ist): ohne Samstag, Sonntag und Feiertage des Standorts.
create or replace function intern.naechster_arbeitstag(p_tag date, p_standort text default 'muri')
 returns date
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
declare
  t date := p_tag;
  frei date[];
begin
  if p_tag is null then return null; end if;
  select coalesce(array_agg(f.tag), '{}') into frei from intern.feiertage(p_standort, p_tag, p_tag + 20) f;
  for i in 1..20 loop
    exit when extract(isodow from t)::int < 6 and not (t = any (frei));
    t := t + 1;
  end loop;
  return t;
end
$function$;

revoke all on function intern.naechster_arbeitstag(date, text) from public;

-- Arbeitsminuten wie bisher, zusätzlich ohne die Feiertage des Standorts (p_cfg ->> 'standort', Standard Muri).
create or replace function intern.pe_arbeitsminuten(p_von timestamp with time zone, p_bis timestamp with time zone, p_cfg jsonb)
 returns integer
 language plpgsql
 stable
 set search_path to ''
as $function$
declare
  tz constant text := 'Europe/Zurich';
  von time := coalesce(p_cfg -> 'arbeitszeit' ->> 'von', '07:30')::time;
  bis time := coalesce(p_cfg -> 'arbeitszeit' ->> 'bis', '17:30')::time;
  tage int[] := coalesce((select array_agg(x::int) from jsonb_array_elements_text(p_cfg -> 'arbeitszeit' -> 'tage') x),
                         '{1,2,3,4,5}');
  frei date[] := coalesce((select array_agg(x::date) from jsonb_array_elements_text(p_cfg -> 'feiertage') x), '{}');
  a timestamp := p_von at time zone tz;
  b timestamp := p_bis at time zone tz;
  tag date;
  summe numeric := 0;
begin
  if p_von is null or p_bis is null or p_bis <= p_von then return 0; end if;
  -- «arbeitszeit.feiertage: false» schaltet die Feiertage des Standorts aus (z. B. ein Team, das rund um die Uhr
  -- arbeitet, und Tests, die an einem Feiertag laufen).
  if coalesce((p_cfg -> 'arbeitszeit' ->> 'feiertage')::boolean, true) then
  frei := frei || coalesce((select array_agg(f.tag)
                              from intern.feiertage(coalesce(p_cfg ->> 'standort', 'muri'), a::date, least(b::date, a::date + 120)) f),
                           '{}');
  end if;
  tag := a::date;
  while tag <= b::date and tag <= a::date + 120 loop
    if extract(isodow from tag)::int = any (tage) and not (tag = any (frei)) then
      summe := summe + greatest(0, extract(epoch from least(b, tag + bis) - greatest(a, tag + von)) / 60);
    end if;
    tag := tag + 1;
  end loop;
  return round(summe)::int;
end
$function$;

-- Feiertage für die Uhr in der App (gleiche Rechnung wie oben, damit Liste und Glocke übereinstimmen).
create or replace function public.verkauf_feiertage(p_von date, p_bis date)
 returns setof date
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  select f.tag from intern.feiertage('muri', p_von, least(p_bis, p_von + 400)) f order by 1
$function$;

revoke all on function public.verkauf_feiertage(date, date) from public, anon;
grant execute on function public.verkauf_feiertage(date, date) to authenticated;

-- Aufgaben der Automationen: fällig nie am Wochenende oder Feiertag, sondern am nächsten Arbeitstag.
create or replace function intern.automation_aktion(a public.automationen, l public.automation_laeufe, nr integer, x jsonb, ctx jsonb, p_als uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  art text := x ->> 'art';
  ids uuid[];
  n int;
  v_heute date := (now() at time zone 'Europe/Zurich')::date;
  v_id uuid;
  v_plz text;
  v_std uuid;
begin
  if art in ('aufgabe', 'benachrichtigung', 'dubletten', 'zielgruppe') then
    ids := intern.automation_empfaenger(coalesce(x -> 'an', '["zustaendig"]'), ctx);
    if coalesce(cardinality(ids), 0) = 0 then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'kein_empfaenger');
    end if;
  end if;

  if art = 'aufgabe' then
    insert into public.aufgaben (titel, text, faellig_am, person_id, bezug_tabelle, bezug_id, lauf_id)
    select intern.automation_text(intern.zweisprachig(x -> 'titel', coalesce(p.sprache, 'de')), ctx),
           nullif(intern.automation_text(intern.zweisprachig(x -> 'text', coalesce(p.sprache, 'de')), ctx), ''),
           intern.naechster_arbeitstag(v_heute + coalesce((x ->> 'faellig_tage')::int, 0)), p.id, l.tabelle, l.bezug_id, l.id
      from public.personen p where p.id = any (ids);
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'aufgabe',
                              'werte', jsonb_build_object('an', intern.personen_namen(ids)), 'ziel', '/tasks');

  elsif art = 'benachrichtigung' then
    n := intern.automation_melden(ids, x ->> 'stufe', x -> 'titel', x -> 'text', ctx, ctx ->> 'ziel', l.id);
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'benachrichtigt',
                              'werte', jsonb_build_object('an', intern.personen_namen(ids)));

  elsif art in ('mail', 'sms', 'zahlungserinnerung') then
    return intern.automation_nach_aussen(a, l, nr, x, ctx, p_als);

  elsif art = 'dubletten' then
    select count(*) into n from public.moegliche_dubletten(ctx #>> '{kontakt,name}', ctx #>> '{kontakt,email}',
                                                          ctx #>> '{kontakt,telefon}', (ctx #>> '{kontakt,id}')::uuid);
    if n = 0 then return jsonb_build_object('ergebnis', 'ok', 'meldung', 'keine_dublette'); end if;
    perform intern.automation_melden(ids, 'warnung',
      jsonb_build_object('de', 'Mögliche Dublette: {Name}', 'fr', 'Doublon possible : {Name}'),
      jsonb_build_object('de', n || ' ähnliche Kontakte gefunden. Bitte prüfen und zusammenführen.',
                         'fr', n || ' contacts similaires trouvés. Merci de vérifier et fusionner.'),
      ctx, intern.automation_ziel('kontakte', (ctx #>> '{kontakt,id}')::uuid), l.id);
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'dublette', 'werte', jsonb_build_object('anzahl', n),
                              'ziel', intern.automation_ziel('kontakte', (ctx #>> '{kontakt,id}')::uuid));

  elsif art = 'zuteilen' then
    if l.tabelle <> 'verkaufschancen' then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'nur_leads');
    end if;
    if nullif(ctx #>> '{standort,id}', '') is not null then
      return jsonb_build_object('ergebnis', 'ok', 'meldung', 'schon_zugeteilt', 'werte', jsonb_build_object('standort', ctx #>> '{standort,name}'));
    end if;
    v_plz := ctx #>> '{lead,plz}';
    select s.id into v_std from public.standorte s where s.kuerzel = public.standort_fuer_plz(v_plz) and s.geloescht_am is null;
    if v_std is null then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'keine_plz');
    end if;
    update public.verkaufschancen set standort_id = v_std where id = l.bezug_id;
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'zugeteilt',
                              'werte', jsonb_build_object('standort', (select name from public.standorte where id = v_std)));

  elsif art = 'rechnung_entwurf' and l.tabelle in ('rapporte', 'wartungsvertraege') then
    if l.tabelle = 'rapporte' and coalesce(ctx #>> '{rapport,verrechnung}', '') <> 'kostenpflichtig' then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'nicht_verrechenbar');
    end if;
    begin
      v_id := public.rechnung_entwurf(case when l.tabelle = 'rapporte' then jsonb_build_object('rapport_id', l.bezug_id)
                                           else jsonb_build_object('wartungsvertrag_id', l.bezug_id) end);
    exception when others then
      if sqlerrm in ('finanzen.schon_verrechnet', 'finanzen.rapport_nicht_verrechenbar') then
        return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', replace(sqlerrm, 'finanzen.', ''));
      end if;
      raise;
    end;
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'rechnung_entwurf',
                              'ziel', intern.automation_ziel('rechnungen', v_id));

  elsif art = 'rechnung_entwurf' then
    select z.id into v_id from public.zahlungsplan z
     where z.projekt_id = coalesce(case when l.tabelle = 'projekte' then l.bezug_id end,
                                   (select r.projekt_id from public.rechnungen r where r.id = l.bezug_id))
       and z.geloescht_am is null
       and not exists (select 1 from public.rechnungen r where r.zahlungsplan_id = z.id and r.geloescht_am is null
                                                         and r.status <> 'storniert')
       -- «nicht_letzte»: Rate bei Montage; die letzte Tranche bleibt für die Schlussrechnung nach der IBN.
       and (x ->> 'tranche' is distinct from 'nicht_letzte'
            or z.id <> (select z2.id from public.zahlungsplan z2 where z2.projekt_id = z.projekt_id and z2.geloescht_am is null
                         order by z2.faellig_am desc nulls first, z2.betrag_rappen, z2.reihenfolge desc limit 1))
     order by case when x ->> 'tranche' = 'letzte' then 0 end,
              case when x ->> 'tranche' = 'letzte' then z.faellig_am end desc nulls first,
              case when x ->> 'tranche' = 'letzte' then z.betrag_rappen end,
              case when x ->> 'tranche' = 'letzte' then z.reihenfolge end desc,
              z.faellig_am nulls last, z.betrag_rappen desc, z.reihenfolge
     limit 1;
    if v_id is null then
      return jsonb_build_object('ergebnis', 'uebersprungen', 'meldung', 'keine_tranche');
    end if;
    v_id := public.rechnung_entwurf(jsonb_build_object('zahlungsplan_id', v_id));
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'rechnung_entwurf',
                              'ziel', intern.automation_ziel('rechnungen', v_id));

  elsif art = 'zielgruppe' then
    select count(*) into n from public.marketing_zielgruppe z
     where z.gruppe = 'kunde' and not z.werbesperre
       and case x ->> 'merkmal'
             when 'ohne_batterie' then not coalesce(z.batterie, false)
             when 'ohne_wallbox' then not coalesce(z.wallbox, false)
             when 'ohne_waermepumpe' then not coalesce(z.waermepumpe, false)
             when 'alt' then z.anlage_seit <= v_heute - interval '3 years'
             else false end;
    if n = 0 then return jsonb_build_object('ergebnis', 'ok', 'meldung', 'zielgruppe_leer'); end if;
    perform intern.automation_melden(ids, 'info', x -> 'titel',
      jsonb_build_object('de', n || ' Kunden passen. Zielgruppe öffnen und anschreiben.',
                         'fr', n || ' clients correspondent. Ouvrir le groupe cible et écrire.'),
      ctx, '/marketing?ansicht=anschreiben&anlage=' || (x ->> 'merkmal'), l.id);
    return jsonb_build_object('ergebnis', 'ok', 'meldung', 'zielgruppe',
                              'werte', jsonb_build_object('anzahl', n, 'an', intern.personen_namen(ids)),
                              'ziel', '/marketing?ansicht=anschreiben&anlage=' || (x ->> 'merkmal'));
  end if;
  raise exception using errcode = 'P0001', message = 'automation.aktion_unbekannt';
end
$function$

;

select intern.mandatslogik_einrichten();
