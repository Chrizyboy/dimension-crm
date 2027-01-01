-- Prüft, dass eine Website-Anfrage nur bei gleicher Adresse oder Firma an ein Grossprojekt geht, nie nur wegen einer
-- gleichen Telefonnummer (Prüfrunde 5, S6).
-- Ausführen: npm run db:test
begin;
select plan(5);
select set_config('app.mandant', 'halora', true);

insert into public.grossprojekte (id, titel, quell_url, strasse, plz, gemeinde, bauherr, bauherr_art, mandant, ansprechperson)
  values ('00000000-0000-0000-0000-0000000096c1', 'Kühllager Test', 'Test', 'Lagerweg 5', '5612', 'Villmergen',
          'Kühllager Reusstal Test AG', 'gewerbe', 'halora',
          '{"name": "Karl Kühl", "telefon": "+41 56 999 00 11", "email": "karl@kuehllager.test"}');

select is(intern.gp_fuer_anfrage('{"kontakt": {"firma": "Metallbau Muster Test AG", "telefon": "056 999 00 11"},
    "objekt": {"strasse": "Industriestrasse 12", "plz": "5610"}}'),
  null, 'andere Firma, andere Adresse, gleiches Telefon: kein Grossprojekt');
select is(intern.gp_fuer_anfrage('{"kontakt": {"firma": "Metallbau Muster Test AG", "email": "karl@kuehllager.test"},
    "objekt": {"plz": "5610"}}'),
  null, 'andere Firma mit gleicher Mail: kein Grossprojekt');
select is(intern.gp_fuer_anfrage('{"kontakt": {"firma": "Kühllager Reusstal Test AG"}, "objekt": {"plz": "5610"}}'),
  '00000000-0000-0000-0000-0000000096c1'::uuid, 'gleiche Firma: gehört dazu');
select is(intern.gp_fuer_anfrage('{"kontakt": {"email": "karl@kuehllager.test"}}'),
  '00000000-0000-0000-0000-0000000096c1'::uuid, 'Mail der Ansprechperson ohne andere Firma: gehört dazu');
select is(intern.gp_fuer_anfrage('{"kontakt": {"telefon": "056 999 00 11"}, "objekt": {"plz": "5612"}}'),
  '00000000-0000-0000-0000-0000000096c1'::uuid, 'Telefon nur mit derselben PLZ');

select * from finish();
rollback;
