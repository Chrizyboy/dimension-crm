# 0075 Werkvertrag je Mandat: Halora Energie AG

Datum: 30.12.2026

## Ausgangslage

Der Werkvertrag (PDF nach Vorlage Muri, Entscheid 0034) nannte «Dimension Solaire» fest als Vertragspartei: in den
Parteien, im Vertragsgegenstand, im Unterschriftsfeld, in den AGB und im Logo. Im Mandat Halora wäre ein Kunde damit
einen Vertrag mit der falschen Firma eingegangen. Chris hat am 30.12.2026 per Karte entschieden «Halora, Angaben
schicke ich» und geliefert: Halora Energie AG, Aarauerstrasse 7, 5630 Muri, UID noch nicht bekannt, es unterschreiben
Andreas Meyer oder Chris Rosenberg.

## Entscheid

- **Angaben je Mandat als Daten.** `einstellungen.werkvertrag.mandate.<mandat>` überschreibt Vertragspartei (`firma`),
  Logo (`marke`), Adresse, Telefon, Mail, Ansprechperson und Unterzeichner. Zahlungsbedingungen bleiben gemeinsam.
  `einstellungFuerMandat` liest, `einstellungZumSpeichern` schreibt zurück in den Block des aktiven Mandats.
- **Dimension bleibt unverändert.** Ohne `firma` heisst die Vertragspartei wie bisher «Dimension Solaire», mit dem
  Bild-Logo je Sprache.
- **Halora nennt Dimension nirgends.** Die AGB werden mit dem Firmennamen des Mandats gesetzt (`agbFuer`), Telefon
  und Mail fallen nie auf die Firma am Auftrag zurück. Das Logo ist der Halora-Schriftzug als Vektor.
- **Unterzeichner.** Standard ist Chris Rosenberg. Wer mit eigener abgelegter Unterschrift sendet, unterschreibt
  selbst (wie bisher im Sende-Fenster); so unterschreibt auch Andreas Meyer.
- **UID.** Steht nicht im Vertrag (auch bei Dimension nicht), bis Chris sie nennt.

## Offen

- Telefon (+41 56 675 87 45) und Mail (info@halora.ch) stammen von halora.ch; Chris bestätigt sie mit dem Beispiel-PDF.
- Der Wortlaut der AGB ist derselbe wie bei Dimension. Ziffer 12.3 («2 Jahre Werkgarantie») gehört wegen des
  Baumängelrechts seit 1.1.2026 zum Anwalt, für beide Mandate.
- Der Eintrag in `firmen` heisst im Mandat Halora noch «Halora Energie» (ohne AG); er steht auf Rechnungen.
