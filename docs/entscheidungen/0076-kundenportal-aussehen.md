# 0076 Kundenportal «Mein Halora»: hell, weiss und zum Bedienen wie eine App

Datum: 31.12.2026

## Ausgangslage

Das Portal sah bisher aus wie halora.ch: links ein dunkelblaues Foto mit Logo, Reitern und Gruss, rechts die Karten,
Knöpfe als Kapseln, Titel in Inter. Chris fand am 31.12.2026: «kundenportal hat luft nach oben», «es soll ein wenig
mehr digital sein». Von drei Entwürfen (Kino, Plakat, Magazin) gefiel ihm Kino am besten, «aber dunkel gefällt mir
nicht und das oben ist zu viel», es solle «dennoch professionell sein». «Mehr digital» heisst für ihn: wie eine App,
mehr Technik zeigen, mehr Bewegung. Zum vierten Entwurf «Neu: Hell» sagte er «neu hell ist die richtige rixhtung»,
dazu «hintergrund weiss nicht creme». Website und CRM bleiben, wie sie sind.

## Entscheid

- **Weisser Grund, weisse Karten mit feiner Linie.** Keine Schatten, keine Verläufe, kein Leuchten. Gold nur für den
  nächsten Schritt und die aktuelle Station. Tokens in `portal/oeffentlich/stil/grund.css`.
- **Eine Schrift.** Outfit, grosse Titel leicht (300), Kartentitel 500. Inter fällt weg.
- **Rahmen wie eine App.** Kopfzeile mit Logo, den Bereichen und rechts dem runden Knopf zu «Ihr Zugang»
  (Anfangsbuchstaben der Person). Am Handy liegen die Bereiche als Leiste unten, mit goldenem Strich über dem
  aktuellen Bereich. Das Foto über die ganze Höhe gibt es nicht mehr.
- **Gruss mit Hausbild nur auf Start und Anmeldung.** Das Bild ist ein mit KI erzeugtes Beispielbild und so
  beschriftet («Beispielbild»). Echte Fotos kommen erst, wenn Halora eigene Referenzen hat (Chris 31.12.2026).
- **Stationen mit Namen.** Die sechs Stationen zeigen Nummer oder Haken und immer den Namen, am Handy untereinander.
  Wie weit die dunkle Linie reicht, sagt `data-jetzt`; gerechnet wird weiterhin nur in der Datenbank.
- **Zwei Spalten am PC** (`spalten()` in `bausteine.js`): links, was die Person tut, rechts, was sie nachschaut.
- **Ruhige Bewegung.** Inhalte steigen nur beim Seitenwechsel kurz auf, die Linie der Stationen läuft einmal ein. Wer
  im Gerät Bewegung abgestellt hat, sieht keine. Die Browser-Tests laufen ohne Bewegung, damit die Barriere-Prüfung
  die stehende Seite misst.

## Was sich nicht ändert

Keine Funktion, kein Text und keine Regel des Portals: Anmelden mit Code, Start, Unterlagen, Werkvertrag bestätigen,
Beleg, Hilfe, Fragen und Meldungen, Zugang, Hochladen, Termin, Deutsch und Französisch. Die strenge
Inhalts-Richtlinie bleibt (keine Stile oder Skripte im HTML, alles über `h()`).

## Noch offen

Die Ansichten aus dem Entwurf, die es im Portal noch nicht gibt, sind eigene Schritte und brauchen Daten aus dem CRM:
Offerte zum Zusammenstellen (was wählbar ist, Preise und was zusammengehört, kommt aus der Offerte, nie aus dem
Portal), Projekt-Fahrplan, Anlage mit Werten aus der Hersteller-Cloud (nur für angeschlossene Anlagen, mit
Einverständnis des Kunden), Erweiterungen.
