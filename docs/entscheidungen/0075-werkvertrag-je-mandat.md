# 0075 Werkvertrag und Rechnung je Mandat: Halora Energie AG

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
- **Stil Hünenberg (Chris 30.12.2026, 12:24 und 12:27).** Der erste Entwurf (Vorlage Muri mit Halora-Logo) wurde
  abgelehnt: «in dem style wie wir ihn schon rausgeschickt haben für das projekt in hünenberg», «auch rechnungen genau
  in dem style». Halora bekommt darum ein eigenes Briefblatt (`src/services/haloraPdf/`: Schriftzug links, Firmenblock
  rechts, goldene Linie, Schrift Outfit, Kästen, Tabellen, Fusszeile mit Seitenzahl). Darauf stehen der Werkvertrag
  (`workcontracts/services/vertragPdfHalora.ts`, Inhalt aus `lib/vertragBlatt.ts`) und die Rechnung
  (`src/services/rechnungPdfHalora.ts`). Die Zahlen, Texte der AGB und der QR-Zahlteil sind dieselben wie bisher;
  geändert hat nur das Blatt. Dimension behält die Vorlage Muri und das bisherige Rechnungs-PDF.
- **Eine Unterschrift.** Wie in Hünenberg unterschreibt der Kunde einmal; der Abschnitt «Weitere Bestimmungen» sagt,
  dass er damit die AGB gelesen und akzeptiert hat. Die Vorlage Muri hat dafür ein zweites Unterschriftsfeld.
- **Schrift.** Outfit (SIL Open Font License) liegt in `public/halora/schrift/` und wird mit `@pdf-lib/fontkit` erst
  beim Erstellen geladen und eingebettet. Fehlen die Dateien (offline, Tests), entsteht das PDF mit Helvetica.
- **Firma.** `firmen` im Mandat Halora heisst «Halora Energie AG» (Karte «Ja, überall mit AG»), mit Mail und Telefon
  für den Briefkopf. Die Marke im Absender von Mails bleibt «Halora Energie».
- **Rechnungen aus AbaNinja.** Der Abgleich übernimmt bei Rechnungen, die direkt in AbaNinja gestellt wurden, auch
  die Positionen (`positionenLesen` in `_shared/abaninja.ts`, `intern.abaninja_positionen`), aber nur, wenn alle
  lesbar sind und ihre Summe auf den Rappen zum Total von AbaNinja passt. Sonst bleibt die eine Zeile mit dem Total.
  So erscheint auch eine AbaNinja-Rechnung über «PDF» auf dem Halora-Blatt. Bereits übernommene oder gestellte
  Rechnungen ändert der Abgleich nicht («fest nach dem Stellen»).
- **Unterzeichner.** Standard ist Chris Rosenberg. Wer mit eigener abgelegter Unterschrift sendet, unterschreibt
  selbst (wie bisher im Sende-Fenster); so unterschreibt auch Andreas Meyer.
- **UID.** Noch nicht bekannt. Sie erscheint im Kopf, im Kasten der Unternehmerin und auf der Rechnung, sobald sie
  unter Einstellungen › Firmen & Bank (`firmen.mwst_nr`) steht. Neue Verträge stellt Halora erst aus, wenn die AG
  eingetragen ist (Chris 30.12.2026).

## Offen

- Telefon (+41 56 675 87 45) und Mail (info@halora.ch) stammen von halora.ch; Chris bestätigt sie mit dem Beispiel-PDF.
- Der Wortlaut der AGB ist derselbe wie bei Dimension, mit einer Ausnahme: Ziffer 12.3 lautet im Halora-Vertrag
  «Die Gewährleistung für das Werk beträgt 5 Jahre ab Abnahme. Es gelten die Bestimmungen von Ziffer 15.»
  (Chris 30.12.2026, `AGB_EIGEN` in `lib/vertragspartei.ts`, Deutsch und Französisch). Bei Dimension bleibt
  «2 Jahre Werkgarantie». Die Prüfung der AGB durch den Anwalt (Baumängelrecht seit 1.1.2026, auch Ziffer 15.4
  und 15.5) bleibt für beide Mandate offen.
- Die Antwort von AbaNinja mit Positionen konnte nicht am echten Dienst geprüft werden (in der Cloud-Sandbox
  gesperrt). Gelesen werden dieselben Feldnamen wie beim Anlegen (`positions`, `productDescription`, `quantity`,
  `singlePrice`, `vat.percentage`, `pricesIncludeVat`). Liefert AbaNinja sie in der Liste nicht oder anders, bleibt
  es bei der einen Zeile; das zeigt der erste echte Abgleich.
- Eine in AbaNinja gestellte Rechnung trägt dort eine QR-Referenz. Das PDF aus Halora Work hat wie bisher IBAN und
  Mitteilung «Rechnung <Nummer>», keine Referenz. An Kunden geht weiterhin das Original aus AbaNinja.
