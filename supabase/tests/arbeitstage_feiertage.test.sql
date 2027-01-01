-- Prüft, dass die Uhr «ohne Anruf» an Feiertagen und Wochenenden ruht und Aufgaben der Automationen nie auf einen
-- freien Tag fällig werden (Prüfrunde 5, K5-12).
-- Ausführen: npm run db:test
begin;
select plan(6);

select is(intern.pe_arbeitsminuten('2027-01-01 10:00+01', '2027-01-01 11:00+01', '{}'), 0,
  'Neujahr zählt keine Arbeitsminuten');
select is(intern.pe_arbeitsminuten('2027-01-01 10:00+01', '2027-01-04 08:30+01', '{}'), 60,
  'Anfrage am Neujahr: die Uhr beginnt am Montag um 07:30');
select is(intern.pe_arbeitsminuten('2026-12-23 09:00+01', '2026-12-23 10:00+01', '{}'), 60,
  'gewöhnlicher Arbeitstag zählt weiter');
select is(intern.naechster_arbeitstag('2027-01-02'), '2027-01-04'::date, 'Samstag → Montag');
select is(intern.naechster_arbeitstag('2026-12-25'), '2026-12-28'::date, 'Weihnachten und Wochenende übersprungen');
select ok('2027-01-01'::date = any (array(select public.verkauf_feiertage('2026-12-01', '2027-01-31'))),
  'die App bekommt dieselben Feiertage');

select * from finish();
rollback;
