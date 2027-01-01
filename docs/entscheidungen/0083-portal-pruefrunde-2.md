# 0083 – Kundenportal: Befunde der zweiten unabhängigen Prüfung

Stand: 01.01.2027

## Anlass

Vier frische Prüfer (als Kundin, im Verkauf, in der Abwicklung und im Portal allein) haben die Kette Website, Halora
Work und Kundenportal ein zweites Mal Klick für Klick durchgespielt, mit erfundenen Daten in einer eigenen
Test-Umgebung. Urteil: weiter «nicht freigeben». Sicherheit, Tastatur und Unterschrift mit Code waren in Ordnung. Was
das Portal betrifft und ohne Chris entschieden werden kann, ist hier behoben.

## Entschieden

- **Vertrag gilt, wenn die letzte nötige Unterschrift da ist.** Fällt eine zweite Person weg, nachdem der Kunde
  unterschrieben hat, prüft die Datenbank den Abschluss sofort (`portal_unterzeichner_entfernen`). Entfernen darf nur,
  wer Werkverträge fürs Portal freigibt; die App fragt vorher nach.
- **Freigabe sagt vorher, wer darf.** `portal_fassung_zeichner` nennt `darf` und `freigeber`. Niemand füllt den Dialog
  aus und scheitert am Ende.
- **«Ihre Offerte ist bereit», sobald sie im Portal liegt.** Die Phase richtet sich nach der freigegebenen Fassung,
  nicht nach dem Stand im Verkauf. Eine verlorene Offerte wird im Portal von selbst zurückgezogen.
- **Preise wie im Vertrag.** `intern.portal_inkl` rundet auf 5 Rappen.
- **Wunsch des Kunden ist in der Offert-Akte sichtbar** (`offerte_portal_wahl.wunsch`), die Glocke geht auch an die
  Person, die den Lead betreut. Die Aufgabe bleibt bei der verantwortlichen Person der Offerte.
- **Eingangsbestätigung per E-Mail** für Frage, Nachricht, Störung und Mangel (`portal_anliegen_empfang`, einmal je
  Meldung): Nummer, bis wann wir uns melden, Telefon für Dringendes. Ohne den Text des Kunden und ohne Link. Gedeckt
  durch Chris' Auswahl vom 29.12.2026 («Nur Anmelde-Codes und Empfangsbelege» dürfen von selbst hinaus).
- **Nach der Unterschrift steht der nächste Schritt da.** Der Satz und der Tag kommen aus dem Stand des Vorhabens in
  der Datenbank; das Portal verspricht nichts Eigenes.
- **Ein Link auf eine ersetzte Fassung** zeigt die Fassung, die gilt, mit einem Satz dazu. Unterschreiben lässt sich
  immer nur die geltende Fassung; das prüft weiter der Server.
- **Abmelden gilt in jedem Fenster**, eine Störung des Servers ist keine Abmeldung (eigene Seite mit «Noch einmal
  versuchen»).
- **Fragen tragen ihren Bezug**: «Frage zur Rechnung RE-…», «Frage zum Projekt: …», sichtbar im Formular und in der
  Aufgabe.
- **Hochladen**: mehrere Dateien für jede Art, kein «Noch einmal versuchen» bei Dateien, die der Server nie annimmt,
  Rückfrage bei einer doppelten Datei, lange Namen behalten ihre Endung.
- **Ansprechperson**: zuerst «Nachricht schreiben» im Portal, daneben das Telefon der Firma und die E-Mail-Adresse
  ausgeschrieben.
- **Einladen**: die eigene Adresse wird abgelehnt; die Bestätigung sagt, dass wir den Wunsch erst prüfen.
- **Dieselben Wörter**: «unterschrieben» statt «unterzeichnet», «Überwachung», «E-Mail-Adresse»; Uhrzeit überall
  «14.32 Uhr» (Portal, Mail, Nachweis, Vertrag), französisch «14 h 32»; französische Doppelpunkte mit Abstand.
- **Druckansicht** ohne Leiste und Knöpfe, Zugeklapptes ist beim Drucken offen.

## Nicht entschieden

Das geht als Frage an Chris, weil es neue Funktionen sind oder an anderen Diensten hängt: Rechnung als PDF mit
Zahlungsangaben zu jeder gestellten Rechnung, Mitteilungen an Kunden (Offerte oder Vertrag liegt bereit, Termin
verschoben), Antwort auf eine Antwort, Foto direkt in der Störungsmeldung, eigene Uploads ansehen und zurückziehen,
Mängel im Bereich «Projekt», Protokoll der Inbetriebnahme und auf Papier unterschriebene Verträge unter «Unterlagen»,
das Beispielbild, Mobilnummer für eine zweite unterschreibende Person, und der Datenschutz-Text auf halora.ch.
