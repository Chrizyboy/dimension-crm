# 0082 Kundenportal: was die unabhängige Prüfung geändert hat (Runde 1)

Datum: 01.01.2027

## Ausgangslage

Chris am 01.01.2027: Alle drei Werkzeuge (halora.ch, Halora Work, Kundenportal) sollen von einem unabhängigen,
strengen Prüfer Klick für Klick durchgespielt werden, «immer und immer wieder bis es perfekt ist». Sechs Prüfer ohne
Kenntnis des Codes haben eine Test-Umgebung mit erfundenen Daten bedient. Alle sechs sagten «nicht freigeben». Die
Berichte liegen im Projektordner (`kundenportal/unabhaengige-pruefung/runde-1/`). Dieser Entscheid hält fest, was am
Portal und an seinem Anschluss in Halora Work daraufhin gilt. Befunde nur zu Halora Work, zu den Grossprojekten und zu
halora.ch gingen an die zuständigen Threads.

## Entscheid

- **Ein Stand, überall gleich.** Start und «Projekt» zeigen dieselben Meilensteine aus demselben Fahrplan
  (`portal_fahrplan`). Die frühere zweite Leiter mit sechs festen Stationen gibt es nur noch, solange kein Projekt
  besteht. Meilensteine mit `folge: true` in `einstellungen.portal.meilensteine` (Vorbereitung, Montage) gelten als
  abgeschlossen, sobald ein späterer Meilenstein läuft: Wer die Inbetriebnahme erfasst, hat die Montage hinter sich,
  auch wenn im Fahrplan ein Haken fehlt. Das ist ein Vorschlag von Claude; Chris kann ihn in den Einstellungen
  abschalten.
- **Was ansteht, steht zuoberst.** Die Startseite zeigt offene Zahlungen mit Betrag und Tag und den nächsten
  Service-Einsatz, mit dem Weg zur Seite dahinter. Das Portal mahnt weiterhin nicht.
- **Fusszeile mit Firma, Adresse, Impressum, Datenschutz.** Die Links stehen in `einstellungen.portal.kontakt.<mandat>`
  (nur `https`) und zeigen auf die Seiten von halora.ch. Ob dort «Halora Energie AG» richtig steht und ob es AGB
  braucht, entscheidet Chris mit dem Anwalt.
- **Eine Ansprechperson.** Der Kunde sieht, wer seinen laufenden Lead oder seine Offerte betreut
  (`portal_zustaendig`); dieselbe Person bekommt seine Fragen als Aufgabe. Vorher nannte das Portal eine Person und die
  Aufgabe ging an niemanden.
- **Werkvertrag aus Halora Work: unsere Unterschrift steht fest.** Beim Freigeben eines Werkvertrags fürs Portal wählt
  man, wer für uns unterschreibt (`dokument_fassungen.unterzeichner_id`), nach derselben Regel wie beim Vertrag aus der
  Auswahl (Entscheid 0079): eingetragen in `einstellungen.portal.vertrag.unterzeichner`, Unterschrift selbst hinterlegt
  und fürs Portal erlaubt. Ohne das gibt es keine Freigabe, solange der Kunde im Portal unterschreiben kann. Portal und
  Nachweis sagen nur dann, dass beide Seiten unterschrieben haben, wenn es stimmt.
- **Antwort vor «Erledigt».** Eine Frage oder Nachricht aus dem Portal beantwortet man dort, wo man sie bearbeitet: in
  der Aufgabe, im Service-Fall oder wie bisher in der Kundenakte (`PortalAntwort`, gemeinsamer Baustein). Die Aufgabe zu
  einer Frage lässt sich nicht ohne Antwort erledigen (Trigger `portal_antwort`), weil die Meldung im Portal sonst für
  immer «offen» bliebe. Wünsche aus der Auswahl und Störungen sind davon nicht betroffen.
- **Empfangsbeleg nach der Unterschrift.** Wer im Portal unterschreibt, bekommt gleich eine kurze E-Mail (Vertrag, Tag,
  Uhrzeit, wo Vertrag und Nachweis liegen), ohne Link und ohne Preis. Sie geht von selbst hinaus: Chris hat am
  29.12.2026 «Nur Anmelde-Codes und Empfangsbelege» dafür freigegeben. Die Datenbank gibt den Auftrag genau einmal je
  Person und Fassung (`portal_unterschrift_empfang`); scheitert der Versand, gilt die Unterschrift trotzdem.
- **Anmeldung.** Der Code lässt sich mit Abstand einfügen, die Seite merkt sich nach dem Neuladen den Schritt, leere
  und unvollständige Adressen bekommen einen eigenen Satz, und ein Link auf eine Seite des Portals führt nach der
  Anmeldung dorthin.
- **Dateien öffnen in einem neuen Fenster.** Das Portal bleibt offen, und «Zurück» führt nie auf einen erloschenen
  Link.
- **Absender «Halora Energie AG».** Code-Mails, SMS und Nachweis nennen die Firma wie im Werkvertrag (Chris: «Ja,
  überall mit AG»).

## Nicht entschieden

Neue Mitteilungen an Kunden (Vertrag liegt bereit, Montagetermin, Zahlung eingegangen), das Inbetriebnahme-Protokoll
unter «Unterlagen» und die Rechnung als PDF zu jeder gestellten Rechnung sind neue Funktionen oder hängen an AbaNinja:
Sie gehen als Fragen an Chris.
