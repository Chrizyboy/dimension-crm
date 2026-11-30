# 0066 – Lager Muri, Lagerplätze, EKP und Import der Lagertabelle

Stand: 30.11.2026

## Ausgangslage

Chris hat die Lagerplanung für das Lager Muri (7 × 4 m, Kanton Aargau) übergeben: feste Lagerplätze, Erstinventur,
laufende Entnahmen je Auftrag und eine Tabelle mit den Blättern Artikel, Lagerplätze, Bewegungen und Reservierungen.
Im CRM soll man beim Planen eines Auftrags Artikel wählen, Verfügbarkeit und EKP sehen und reservieren, beim
Abschluss ausbuchen, und es soll vor dem Mindestbestand warnen. Bestand, Reservierung, Inventur, Lagerplatz und
Rüstliste gab es im Einkauf schon (Entscheid 0019, 0041), nur für Bulle.

## Entscheid

- Kein neues Modul: das Lager bleibt der Reiter **Lager** im Einkauf, oben umschaltbar zwischen Lager Bulle und Muri.
- **Lager Muri** ist ein zweiter Lagerort (`ware_hierhin = false`): Bestellungen für Muri-Projekte gehen weiter direkt
  auf die Baustelle (`intern.projekt_lagerort`), reserviert und ausgebucht wird aber im Lager am Standort des Projekts
  (`intern.projekt_lager`, auch `bestellvorschlag` und `lager_buchen` ohne Lagerort).
- **Lagerplätze** sind Daten (`lagerplaetze`: Code, Bereich, Beschreibung, Hubwagen). Muri startet mit K1–K5, S1–S7,
  M1–M2, E1–E2, U1-A1 bis U3-B6 (Regal UK + WR: Tablar 1–3, Seite A/B, Platz 1–6), T1–T4. `lagerbestand.lagerplatz` hält den Code.
- **EKP** liegt am Artikel (`artikel.lager_ekp_rappen`, nur Recht «preise» lesbar), Lagerwert = Bestand × EKP in
  `lager_uebersicht`.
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
