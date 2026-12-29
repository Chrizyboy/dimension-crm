# 0072 Halora-Korrekturen: Firma, Absender und Abläufe je Mandat

Datum: 29.12.2026

## Ausgangslage

Ein Probelauf mit erfundenen Fällen im Mandat Halora (Anfrage bis Service, zusammen mit ChatGPT ausgewertet) zeigte
sechs klare Fehler. Chris hat am 29.12.2026 per Karte entschieden: «Ja, alle sechs beheben».

## Entscheid

- **Firma je Mandat.** Neue Aufträge und Rechnungen nehmen die Firma des Mandats (`intern.firma_im_mandat`, in
  `auftrag_erstellen` und `intern.firma_fuer`). Der Standort Muri gehört weiter zu Dimension Solaire.
- **Altes bleibt, wie es ist.** Gestellte und bezahlte Rechnungen sowie versandte und unterschriebene Werkverträge
  behalten ihre Firma, auch wenn sie im Mandat Halora liegen. Lesbar sind deren Firmenangaben nur über
  `firma_fuer_beleg` (Listen `rechnungen_liste`, `werkvertraege_liste` und das Rechnungs-PDF). Die Tabelle `firmen`
  bleibt je Mandat getrennt: Halora sieht in Auswahllisten weiterhin nur die eigene Firma. Nur Entwürfe wurden umgestellt.
- **Absender in Vorlagen.** Automations-Vorlagen sind gemeinsame Konfiguration und nennen Dimension Solaire. Für einen
  Datensatz eines anderen Mandats tauscht `intern.marke_im_text` Name, Mail und Website in der Vorlage, bevor die
  Platzhalter gefüllt werden. Was Menschen schreiben, wird nie umgeschrieben. Unterseiten einer Website bleiben stehen.
- **Empfehlung.** Die Gutschrift wird vorgemerkt, sobald ein Projekt mit Unterschrift entsteht (auch beim Anlegen durch
  «Auftrag erstellen»), nie für Übernommenes (`alt_id`).
- **Erstkontakt.** Der erste ausgehende Kontakt erledigt die Aufgabe aus der Automation «Neuer Lead».
- **SMS.** Keine SMS an sichere Schweizer Festnetznummern (`intern.nur_festnetz`); Ausland und Unlesbares wie bisher.
- **Filter.** Im Mandat Halora fehlt der Standort-Knopf «Bulle», solange es dort kein Geschäft gibt.

## Folgen

- Vorlagen in den Einstellungen (SMS-Erinnerung, Wartung, Marketing, Ausschreibungen) nennen weiterhin Dimension
  Solaire; sie werden an vielen Stellen gefüllt und folgen in einem eigenen Schritt.
- `firma_fuer_beleg` liest über die Mandate hinweg und ist darum Ausnahme in `intern.mandatslogik_ausnahme`.
- Die Firmenangaben von Halora Energie (MWST-Nummer, IBAN, Telefon, Mail) müssen unter Einstellungen › Firmen & Bank
  stehen, sonst fehlen sie auf Werkvertrag und Rechnung.
