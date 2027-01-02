-- Zeitzone der Datenbank: Schweizer Zeit statt Weltzeit (Prüfrunde 6).
--
-- Warum: Die Datenbank lief in UTC. `current_date`, `now()::date` und jede Umwandlung von Zeitpunkt zu Datum lieferten
-- darum zwischen 00:00 und 01:00 (Sommer 02:00) Schweizer Zeit noch das Datum von gestern («Erstellt am 01.01.2027»
-- um 00:52 am 02.01.). Statt Hunderte Stellen einzeln umzuschreiben, gilt die Zeitzone für die ganze Datenbank:
-- jede neue Verbindung (App über PostgREST, Edge Functions, Zeitplan) rechnet in Europe/Zurich.
--
-- Was sich nicht ändert: Zeitpunkte (timestamptz) bleiben gleich gespeichert; Stellen mit ausdrücklichem
-- `at time zone 'UTC'` oder `'Europe/Zurich'` rechnen wie bisher; die Uhrzeiten der Zeitplan-Jobs (pg_cron) folgen
-- weiter `cron.timezone` und verschieben sich nicht.
do $$
begin
  execute format('alter database %I set timezone to %L', current_database(), 'Europe/Zurich');
end
$$;

-- Diese Verbindung gleich mit, damit der Rest der Migration (und Tests im selben Lauf) schon so rechnet.
set timezone to 'Europe/Zurich';

select intern.mandatslogik_einrichten();
