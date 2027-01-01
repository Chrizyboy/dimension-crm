# 0078 Kundenportal: Werkvertrag von Hand unterschreiben

Datum: 31.12.2026

## Ausgangslage

Im Portal bestätigte der Kunde den Werkvertrag bisher mit zwei Erklärungen und einem Code per SMS. Chris am
31.12.2026: «online unterschrift geht das?» und «aber sie sollen den werkvertrag unterschreiben». Der Kunde soll
sehen und spüren, dass er unterschreibt, nicht nur einen Code eintippt.

## Entscheid

- **Unterschrift von Hand und Code.** Vor dem Code unterschreibt die Person im Feld auf der Seite, mit Finger, Stift
  oder Maus. Der Code per SMS bleibt: Er belegt, dass die Person das eingetragene Handy in der Hand hat. Die Zeichnung
  allein würde das nicht belegen.
- **Striche statt Bild.** Gespeichert sind die Striche als ganze Zahlen im Feld 1000 × 400. Das ist klein, in jeder
  Grösse scharf (Beleg als PDF, Akte im CRM) und lässt über dieses Feld nichts anderes in die Datenbank. Seite, Edge
  Function und Datenbank prüfen dieselben Grenzen.
- **Der Code gilt für genau diese Unterschrift.** Wer nach dem Anfordern neu unterschreibt, fordert einen neuen Code
  an. So gehört zur Bestätigung immer die Zeichnung, die die Person zuletzt gesehen hat.
- **Wer sie sieht.** Im Portal nur die Person selbst, auf dem Beleg alle, die den Beleg bekommen, im CRM, wer den
  Vertrag sieht. Auf dem Papierweg gibt es keine Zeichnung.
- **Schalter.** `einstellungen.portal.unterschrift.zeichnung` (Standard an). Aus heisst wie bisher: Erklärungen und Code.

## Was das rechtlich ist (Verständnis von Claude, keine Rechtsberatung)

Der Werkvertrag braucht nach Schweizer Recht keine besondere Form. Eine einfache elektronische Unterschrift genügt;
eine qualifizierte (zum Beispiel über Skribble) ist dafür nicht nötig. Die Fragen für den Anwalt vor dem Einschalten
bleiben dieselben (`portal-konzept-werkvertrag`).

## Nicht gebaut

Tastatur-Ersatz für die Zeichnung: Wer nicht zeichnen kann oder will, nimmt den Papierweg, der auf der Seite steht.
