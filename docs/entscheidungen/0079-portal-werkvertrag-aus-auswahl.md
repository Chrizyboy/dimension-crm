# 0079 Kundenportal: Werkvertrag entsteht aus der Auswahl und wird direkt unterschrieben

Datum: 31.12.2026

## Ausgangslage

Nach Entscheid 0077 war die Auswahl des Kunden im Portal ein Wunsch an den Berater. Chris am 31.12.2026: «passt aber
gleich so bestellen können nicht nur wunsch», «aber sie sollen den werkvertrag unterschreiben», auf der Karte «Sofort,
automatisch», zu den ersten Bildern «wird nicht direkt der werkvertrag unterschrieben?» und zur Unterschrift von
Halora «kann man unsere unterschriften hinterlegen?», «einer von beiden je nach dem».

## Entscheid

- **Sofort, automatisch.** Schaltet der Berater es ein, erstellt das Portal aus der Offerte und der Auswahl des Kunden
  den Werkvertrag selbst, und der Kunde unterschreibt ihn gleich (Unterschrift von Hand und Code per SMS, Entscheid
  0078). Ohne diesen Schalter bleibt die Auswahl ein Wunsch wie in 0077.
- **Beim Freischalten legt der Berater fest:** die Zahlungsbedingung (Auswahlliste `zahlungskondition`, Vorschlag wie
  beim Auftrag im CRM; «Eigene Raten» gibt es hier nicht, solche Verträge entstehen von Hand) und wer für Halora
  unterschreibt. Einstellen darf das, wer Werkverträge fürs Portal freigeben darf (`einstellungen.portal.vertrag_freigabe`
  oder Administration).
- **Genau eine Person unterschreibt für uns,** mit ihrer selbst hinterlegten Unterschrift. Wer in Frage kommt, steht
  in `einstellungen.portal.vertrag.unterzeichner` (Kürzel, Standard Chris und Andreas). Die Person gibt ihre
  Unterschrift dafür selbst frei (Häkchen in «Mein Konto», `unterschrift_portal_setzen`); nur sie kann das setzen und
  zurücknehmen. Ohne hinterlegte und freigegebene Unterschrift lässt sich nicht freischalten, und der Grund steht da.
  Die Unterschrift kommt erst in den Vertrag, wenn der Kunde unterschrieben hat; die Person bekommt beim Freischalten
  und bei der Unterschrift eine Glocke.
- **Die Datenbank prüft und rechnet,** nicht die Seite: Auswahl gegen die Regeln, Preis, Rechte
  (`portal_vertrag_vorbereiten`). Der Portal-Server zeichnet nur das PDF, mit demselben Code wie das CRM
  (`vertragPdfAusDaten`), legt es über einen signierten Link ab und gibt es als feste Fassung frei
  (`portal_vertrag_freigeben`). Ändert der Kunde vor der Unterschrift die Auswahl, entsteht eine neue Fassung, die
  alte ist zurückgezogen.
- **Unterschrieben wird der Werkvertrag selbst.** Die gelesene Fassung bleibt unverändert (Prüfsumme). Danach entsteht
  einmal der «unterschriebene Werkvertrag»: eine Kopie der Fassung mit den Strichen des Kunden und der Unterschrift
  von Halora im Unterschriftsfeld (Positionen der Felder stehen als Stichworte im PDF, `unterschriftFelder.ts`).
  Kunde (Portal) und Halora (Vertragsakte) laden dieselbe Datei. Der «Nachweis der Unterschrift» mit Datum, Uhrzeit
  und Code bleibt daneben bestehen.
- **Nach der letzten Unterschrift** setzt die Datenbank die Offerte auf angenommen und legt den Auftrag über
  `auftrag_erstellen` an. Ein Fehler dort verhindert die Unterschrift nie; dann sagt es die Aufgabe.
- **Die Bemerkung des Kunden steht nie im Vertrag.** Sie geht als Aufgabe an den Berater. Sonst stünde freier Text
  des Kunden über einer Unterschrift von Halora, die niemand von uns gelesen hat.
- **Ein Werkvertrag aus dem Bereich Verträge hat Vorrang:** Gibt es zur Offerte schon einen, erstellt das Portal
  keinen zweiten. Offerten ohne optionale Komponenten gehen weiter den Weg über den freigegebenen Vertrag.

## Offen und Vorbehalte

- Das PDF im Portal-Server (Cloudflare Worker) braucht Rechenzeit über der Gratis-Stufe (Workers Paid). Im lokalen
  Lauf dauerte das Erstellen rund 0,8 Sekunden.
- Wortlaut der Erklärungen, Standard der Zahlungsbedingung und die Online-Unterschrift prüft der Anwalt vor dem
  Einschalten. Neue Verträge erst, wenn die Halora Energie AG eingetragen ist (Chris 30.12.2026); die Schalter
  bleiben bis dahin aus.
- Echte Unterschriften liegen nur im privaten Speicher `unterschriften`, nie im Repository, in Tests oder Bildern.
