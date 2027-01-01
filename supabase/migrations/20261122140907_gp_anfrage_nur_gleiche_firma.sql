-- Prüfrunde 5 (S6): Eine Website-Anfrage der «Metallbau Muster AG» (Wohlen, Wärmepumpe) hing still am Grossprojekt
-- «Kühllager Reusstal AG», nur weil die Telefonnummer gleich war wie die einer Ansprechperson. Ein Lead gehört jetzt
-- nur noch ans Grossprojekt, wenn Adresse oder Firma stimmen. Mail oder Telefon allein reichen nur, wenn die Anfrage
-- keine andere Firma nennt; das Telefon zusätzlich nur mit derselben PLZ (Zentralen teilen sich Nummern).

create or replace function intern.gp_fuer_anfrage(p jsonb)
 returns uuid
 language sql
 stable security definer
 set search_path to ''
as $function$
  with a as (
    select lower(nullif(trim(p -> 'kontakt' ->> 'email'), '')) as email,
           intern.telefon_ziffern(p -> 'kontakt' ->> 'telefon') as tel,
           intern.gp_norm_name(p -> 'kontakt' ->> 'firma') as firma,
           intern.gp_norm_strasse(p -> 'objekt' ->> 'strasse') as strasse,
           nullif(trim(p -> 'objekt' ->> 'plz'), '') as plz)
  select g.id
    from public.grossprojekte g, a
   where g.geloescht_am is null and g.stand in ('pruefen', 'beobachten', 'bewilligt')
     and (g.ausschluss is null or g.stand = 'bewilligt')
     and coalesce(g.stufe, '') not in ('vertrag', 'verloren')
     and g.mandant = intern.mandant()
     and ((a.plz is not null and a.strasse is not null and g.plz = a.plz and intern.gp_norm_strasse(g.strasse) = a.strasse)
       or (a.firma is not null and length(a.firma) >= 4 and intern.gp_norm_name(g.bauherr) = a.firma)
       or ((a.firma is null or length(a.firma) < 4 or intern.gp_norm_name(g.bauherr) = a.firma)
           and exists (select 1
                         from jsonb_array_elements(g.kontakte || case when g.ansprechperson is null then '[]'::jsonb
                                                                      else jsonb_build_array(g.ansprechperson) end) k
                        where (a.email is not null and lower(k ->> 'email') = a.email)
                           or (length(a.tel) >= 9 and intern.telefon_ziffern(k ->> 'telefon') = a.tel
                               and a.plz is not null and g.plz = a.plz))))
   order by (g.stand = 'bewilligt') desc, g.punkte desc
   limit 1
$function$;

revoke all on function intern.gp_fuer_anfrage(jsonb) from public;

select intern.mandatslogik_einrichten();
