# 0092 – Schweizer Zeit in der Datenbank

Stand: 02.01.2027. Befund der Prüfrunde 6: Um 00:52 Uhr am 02.01. zeigte Halora Work «Erstellt am 01.01.2027».

## Ursache

Die Datenbank lief in Weltzeit (`show timezone` = UTC). `current_date`, `now()::date` und jede Umwandlung eines
Zeitpunkts in ein Datum lieferten darum bis 01:00 Uhr (Sommer 02:00 Uhr) Schweizer Zeit den Vortag. Das betraf
Standardwerte von Datumsspalten, Fälligkeiten, Fristen, Mahnungen und Glocken. In der App rechneten einzelne Stellen
«heute» mit `new Date().toISOString().slice(0, 10)`, was ebenfalls Weltzeit ist.

## Entscheid

- **Eine Stelle:** Die Datenbank hat `timezone = Europe/Zurich` (Migration `zeitzone_schweiz`, `alter database`).
  Jede neue Verbindung (App über PostgREST, Edge Functions, Zeitplan) rechnet damit. Keine Funktion wird einzeln
  umgeschrieben. Zeitpunkte (`timestamptz`) bleiben gleich gespeichert. Stellen mit ausdrücklichem
  `at time zone 'UTC'` (Schlüssel der Automationen) rechnen wie bisher. Die Uhrzeiten der Zeitplan-Jobs folgen weiter
  `cron.timezone`.
- **In der App** gibt es für «heute» nur `heuteIso()` aus `src/lib/format.ts`. In Edge Functions gibt es
  `tagInZuerich()` aus `_shared/webanfrage.ts`.
- Der pgTAP-Test `zeitzone_schweiz` prüft die Einstellung und den Tageswechsel im Winter und im Sommer.
