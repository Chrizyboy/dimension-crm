# 0081 Kundenportal: Anlage, Garantie und Service aus der Anlagenakte

Datum: 01.01.2027

## Ausgangslage

Chris hat am 29.12.2026 in der Auswahl zum Kundenportal «Ertrag und Anlagenüberwachung», «Service-Einsätze und
Reparaturen», «Garantie, Mängel, Fristen» und «Wartungsverträge» mit Ja angekreuzt, zur Überwachung «Anzeigen: Links
und verfügbare Messdaten». Am 31.12.2026: «nein alles gleich machen».

## Entscheid

- **Die Anlagenakte des CRM ist die Quelle.** Der Bereich «Anlage» zeigt je Anlage am Gebäude des Kunden Leistung,
  Inbetriebnahme, Komponenten (Hersteller, Modell, Stückzahl, Seriennummer), Garantie-Fristen, den Monitoring-Link,
  den Wartungsvertrag und die Service-Fälle. Alles aus `anlagen`, `wartungsvertraege` und `service_faelle`, nichts
  wird fürs Portal doppelt gepflegt.
- **Garantie: nur was eingetragen ist.** Eine Frist steht nur da, wenn in der Akte ein Datum steht (gesamt oder je
  Komponente). Das Portal leitet keine Frist ab und erklärt keine Garantiebedingungen; ein fester Satz verweist auf
  Werkvertrag und Herstellerbedingungen. So kann das Portal nichts zusagen, was Halora nicht zugesagt hat.
- **Service-Fälle ohne interne Texte.** Der Kunde sieht Nummer, Art, Stand (gemeldet, in Arbeit, Termin vereinbart,
  erledigt), Einsatztermin und «Garantiefall». Titel, Beschreibung, Verlauf, Checkliste, Fehlercode, Priorität,
  Zuständige und Reaktionsfristen bleiben intern, weil sie für das Team geschrieben sind.
- **Überwachung in zwei Schritten.** Jetzt: der Link zum Portal des Herstellers, wenn er in der Akte steht (nur
  `https`, die Kennung beim Hersteller geht nie hinaus). Messwerte im Portal selbst folgen, sobald Chris die
  Hersteller-Zugänge (Fronius, Huawei, Sigenergy) geliefert und den ersten Hersteller gewählt hat; ohne Zugang gibt es
  keine echten Werte, und erfundene zeigen wir nicht.
- **Wer sieht es:** jede Person mit gültiger Rolle am Gebäude, auch «Technik» (es stehen keine Beträge darin). Der
  Preis des Wartungsvertrags erscheint hier nicht, er steht auf der Rechnung.
- Der Bereich «Anlage» erscheint, sobald eine Anlage erfasst ist (entsteht mit der Inbetriebnahme).

## Folgen

- Was in der Anlagenakte steht, sieht der Kunde: Seriennummern, Garantie-Daten und Monitoring-Link sauber erfassen.
- «Störung melden» führt auf «Hilfe» zum bestehenden Meldeweg (Service-Fall mit Nummer und Rückmeldetag).
- Störungen, die das Team direkt im CRM erfasst (Telefon, Mail), sieht der Kunde jetzt auch im Portal.
