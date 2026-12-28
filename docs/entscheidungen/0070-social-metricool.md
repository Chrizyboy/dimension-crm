# 0070 Social Media über Metricool (Halora)

Stand: 27.12.2026, Chris

## Entscheid

- Alle vorbereiteten Halora-Beiträge kommen ins CRM («alle im CRM einspielen»), Loris entscheidet, was wann gepostet wird. Alles ist im CRM machbar: planen, Texte ändern, verschieben, freigeben, ablehnen, zurückholen.
- Freigabe im Mandat Halora nur durch die Administration (Loris, Chris); Andreas gibt seine eigenen LinkedIn-Beiträge frei (Marke «andreas», eingetragen unter Metricool › Freigebende).
- Solange im Text etwas in [eckigen Klammern] steht, ist Freigeben gesperrt. Ablehnen nur mit Grund.
- Gepostet wird über Metricool (API, ein Post je Kanal, Metricool-ID am Beitrag). Freigegebene Beiträge gehen sofort zu Metricool, Metricool veröffentlicht zur geplanten Zeit. Zurückholen löscht den Post in Metricool.
- Der Schalter «an Metricool senden» bleibt aus, bis Chris die Kanäle in Metricool verbunden hat und den Plan Advanced (API) bestätigt. Nie «Beitrag bewerben» ohne Chris' Ja.

## Warum

Metricool plant und veröffentlicht für Facebook, Instagram und LinkedIn (auch das persönliche Profil von Andreas) mit einer Verbindung je Kanal. Das CRM bleibt die Stelle, an der entschieden und freigegeben wird; Metricool ist nur der Bote.

## Folgen

- Schlüssel nur als Supabase-Secret `METRICOOL_SCHLUESSEL`, nie in der App.
- Bilder gehen als signierte Links (7 Tage) an Metricool.
- Später: Kalender Woche/Monat mit Ziehen, Bildablage mit Einverständnis, Zahlen aus Metricool, Status «veröffentlicht» aus Metricool abholen.

## Nachtrag 28.12.2026: LinkedIn von Hand

Chris: LinkedIn läuft nicht über Metricool. Bis LinkedIn den Zugang zur Community Management API bewilligt, gibt Loris den Beitrag im CRM frei und postet von Hand (Text kopieren, Bild herunterladen, «Auf LinkedIn öffnen», «Gepostet»). Danach postet das CRM selbst, Anmeldung einmal im CRM, Erneuerung etwa alle zwei Monate. Facebook bleibt bei Metricool.
