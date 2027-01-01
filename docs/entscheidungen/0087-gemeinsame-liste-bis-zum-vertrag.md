# 0087 Eine gemeinsame Liste vom Termin bis zum Vertrag

Datum: 01.01.2027

## Ausgangslage

Die unabhängige Prüfung von Verkauf und Offerten (Runde 4, M7 und S5) fand fünf Listen auf einem Weg: Vor Ort
(35–37 Punkte), «Besichtigung vor Ort 3/7» in der Lead-Akte mit eigenen Feldern und eigenem Knopf «Abschliessen ·
Offerte bestellen», «Unterlagen 0 von 8» in der Offerte (blieb nach der Annahme offen), die Checkliste der Richtofferte
(«PDF angesehen» liess sich ohne Ansehen abhaken) und «Vor dem Versand prüfen» beim Werkvertrag. «Offertbereit» im
Vor-Ort-Modus änderte den Stand erst nach einem dritten Dialog. Chris wählte auf der Karte «Eine gemeinsame Liste».

## Entscheid

- **Eine Liste «Bis zum Vertrag»** mit drei Schritten: Termin vor Ort, Offerte, Vertrag. Sie steht gleich in der
  Lead-Akte, der Offert-Akte und (bis zur Unterschrift) in der Vertrags-Akte. Aufgeklappt ist der Schritt, in dem man
  gerade ist, und er zeigt nur, was dort noch fehlt.
- **Nichts wird von Hand abgehakt.** Die Datenbank liefert die Tatsachen in einer Abfrage (`weg_zum_vertrag()`,
  SECURITY INVOKER, RLS und aktives Mandat gelten), die App rechnet die Punkte in `src/lib/wegZumVertrag.ts`. Was im
  Vor-Ort-Modus erfasst ist, gilt auch für Offerte und Vertrag.
- **Eine Besichtigung, ein Abschluss.** Die Felder und der Knopf der alten Besichtigung in der Lead-Akte sind weg; dort
  steht die Übergabe aus dem Vor-Ort-Modus (auch für ältere Besichtigungen, sie haben dieselben Felder). «Offertbereit»
  setzt den Lead gleich auf «Offerte», ohne weiteren Dialog. Der Vor-Ort-Modus selbst bleibt unverändert (PR #220).
- **Offerte:** die «Unterlagen» zum Ankreuzen sind ersetzt; die Werte in `offerten.unterlagen` und
  `einstellungen.offerten.unterlagen` bleiben gespeichert. **Richtofferte:** die Punkte sind Hinweise, anlegen geht,
  sobald das PDF einmal angesehen wurde. **Werkvertrag:** «Vor dem Versand prüfen» zeigt, was fehlt, ohne Häkchen;
  ohne Mail-Adresse geht das Senden weiter nicht.

## Folgen

- Neue Punkte kommen als Tatsache in `weg_zum_vertrag()` und als Punkt in `wegZumVertrag.ts`, nie als Häkchen.
- Der Hinweis «Ausrichtung aus dem Luftbild übernehmen» der alten Besichtigung entfällt; die Luftbild-Analyse steht
  weiter im Terminblatt.
