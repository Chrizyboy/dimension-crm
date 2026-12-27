# 0071 Marketingplan Halora im CRM

Datum: 27.12.2026

## Ausgangslage

Chris hat für Halora einen Marketingplan 2027 vorbereitet (57 Aufgaben, 28 Kanäle, Budget, Ziele für eigene Anfragen).
Bisher lag er als Datei und Übergangsseite auf der Website.

## Entscheid

- Reiter «Plan» in Marketing, nur im Mandat Halora, mit Übersicht, Aufgaben und Kanälen/Budget.
- Der Plan ist Daten (`marketing_plaene`, `marketing_plan_aufgaben`, `marketing_plan_kosten`) und wird aus der JSON-Datei eingespielt. Erneutes Einspielen ändert offene Aufgaben, Ziele und Budget, lässt Erledigtes und den Stand der Kanäle.
- Chris (Karte 27.12.): eigene Liste nach Monat im Marketing, Aufgaben von Chris und Loris zusätzlich als echte Aufgaben (Mein Tag, Glocke). Abhaken an einer Stelle hakt an beiden ab.
- Herkunft je Lead als Code (`herkunft_code`), automatisch aus den Website-Angaben, von Hand änderbar.
- Ist-Zahlen kommen aus Leads, Stufen und Werbekosten; Solarguide = Leads × CHF 85. Die Ampel «Solarguide senken?» ist nur ein Hinweis.

## Folgen

- Inhaltliche Änderungen am Plan zeigt Claude zuerst Chris.
- Die Reserve gibt nur Chris frei; Dimension Work schaltet nichts ein.
