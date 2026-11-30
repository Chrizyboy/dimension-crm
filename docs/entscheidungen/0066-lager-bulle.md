# 0066 – Lager Bulle: Lagerplätze, EKP und Import der Lagertabelle

Stand: 30.11.2026

## Ausgangslage

Chris hat die Lagerplanung für das Lager übergeben (in der Übergabe «Lager Muri»; Chris 30.11.2026: «das Lager ist in
Bulle»): feste Lagerplätze, Erstinventur,
laufende Entnahmen je Auftrag und eine Tabelle mit den Blättern Artikel, Lagerplätze, Bewegungen und Reservierungen.
Im CRM soll man beim Planen eines Auftrags Artikel wählen, Verfügbarkeit und EKP sehen und reservieren, beim
Abschluss ausbuchen, und es soll vor dem Mindestbestand warnen. Bestand, Reservierung, Inventur, Lagerplatz und
Rüstliste gab es im Einkauf schon (Entscheid 0019, 0041).

## Entscheid

- Kein neues Modul und kein zweites Lager: das Lager bleibt der Reiter **Lager** im Einkauf, Lagerort ist das
  bestehende **Lager Bulle**. Bestellungen, Reservieren und Ausbuchen wie bisher (`intern.projekt_lagerort`,
  `lager_buchen` ohne Lagerort nimmt das Lager des Projekts, sonst das erste Lager).
- **Lagerplätze** sind Daten (`lagerplaetze`: Code, Bereich, Beschreibung, Hubwagen). Bulle startet mit K1–K5, S1–S7,
  M1–M2, E1–E2, U1-A1 bis U3-B6 (Regal UK + WR: Tablar 1–3, Seite A/B, Platz 1–6), T1–T4. `lagerbestand.lagerplatz` hält den Code.
- **EKP** liegt am Artikel (`artikel.lager_ekp_rappen`, nur Recht «preise» lesbar), Lagerwert = Bestand × EKP in
  `lager_uebersicht`.
- **Inventur-Zählliste** (PDF zum Drucken, Excel mit Platz, Artikel, Menge, Einheit, EKP, Mindestbestand) für die
  Erstinventur beim Einräumen; der Import liest «Menge» als Inventur-Menge. Danach fortlaufend im CRM (Buchungen,
  «Inventur» zählt nach, nur Abweichungen).
- **Import** über `lager_import(lagerort, daten, probe)`: zuerst Probelauf mit Zahlen und Problemzeilen, dann
  übernehmen. Wiederholbar: Inventur-Menge nur beim ersten Mal, Bewegungen mit `import_schluessel` nur einmal,
  Reservierungen nur bis zur Menge der Tabelle. «Auftrag» ist die Projektnummer. Berechnete Spalten (Bestand,
  Verfügbar, Lagerwert, Status) liest das CRM nicht, es rechnet sie selbst.
- **Reservieren** beim Erfassen einer Materialzeile (Menge vorgeschlagen, Warnung unter Mindestbestand), **Ausbuchen**
  per Klick beim Abschluss (Pop-up 30.11.2026 «Per Klick beim Abschluss») über die bisherige Rüstliste.
- Lagerplatz, Inventur und Ausbuchen sind wieder sichtbar (`LAGER_PLANUNG`), Rückgabe und Reklamationen bleiben
  ausgeblendet (`EINKAUF_ZUSAETZE`, Entscheid 0061).

## Nicht im CRM

Raumplanung, Regalmasse und die offenen Punkte zu Traversen, Schienenarmen und Deckenhöhe. Seriennummern der Module
und Wechselrichter laufen weiter über den Wareneingang.
