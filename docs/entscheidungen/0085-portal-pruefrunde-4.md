# 0085 – Kundenportal: Befunde der vierten unabhängigen Prüfung

Stand: 01.01.2027

## Anlass

Vierte Runde mit vier frischen Prüfern auf dem gemeinsamen Stand aller offenen Änderungen. Urteil: weiter «nicht
freigeben», im Portal aber kein Blocker mehr (Anmeldung 9, Sicherheit 9, Handy 9, Beträge auf den Rappen gleich wie in
Halora Work). Die schweren Befunde betrafen Verträge mit zwei Unterschriften, entwertete Codes und Meilensteine, die
zu früh als abgeschlossen galten.

## Entschieden

- **Ein Meilenstein ist erst abgeschlossen, wenn gebaut wurde.** Die Regel «Späteres läuft, also ist Früheres fertig»
  (`intern.portal_fahrplan`) gilt nur noch für den Baustand (Montage begonnen, Inbetriebnahme), nicht mehr für von
  Hand abgehakte spätere Schritte. Schritte, die nur durch diese Regel als erledigt gelten, stehen beim Kunden nicht
  in der Liste der bestätigten Schritte. Der Stand «so weit sind wir» reicht nie über einen offenen Bau-Meilenstein
  hinaus.
- **Zwei Unterschriften:** Wer nur mitunterzeichnet und kein eigenes Vorhaben hat, sieht auf der Startseite «Ein
  Werkvertrag wartet auf Ihre Unterschrift». Wer schon unterschrieben hat, liest, wessen Unterschrift noch fehlt,
  statt «Ihr Werkvertrag ist bereit». Fehlt der Person die Handynummer für den Code, zeigt die Seite kein Formular,
  sondern Telefon, E-Mail und den Papierweg. Halora Work warnt schon beim Eintragen (`portal_personen.sms_fehlt`,
  nur die Auskunft, keine Nummer); eintragen bleibt möglich, weil die Person auf Papier unterschreiben kann.
- **Entwerteter Code:** `portal_unterschreiben` meldet `code_weg`, wenn kein gültiger Code mehr da ist oder der
  letzte Versuch ihn sperrt. Die Seite geht dann zurück zu «Code anfordern» und sagt warum.
- **Unter dem gesperrten Knopf steht, was fehlt** («die beiden Bestätigungen und Ihre Unterschrift im Feld»), auch
  für Tastatur und Vorleseprogramme. Ist der Code unterwegs, gibt es nur noch einen Hauptknopf.
- **Offerte zusammenstellen endet mit dem Auftrag:** Ist die Offerte angenommen oder ein im Büro erstellter
  Werkvertrag dazu unterschrieben, liefert `intern.portal_wahl_fuer` sie nicht mehr. Vorher stand Gewähltes als
  «nicht bestellt» neben dem unterschriebenen Vertrag.
- **Ansprechperson schon vor dem Vertrag:** `intern.portal_zustaendig` nimmt nach Projektleitung und Betreuer neu
  die Person, die die Offerte betreut, dann erst die Anfrage. Ist niemand zugeteilt, steht auf der Startseite die
  Firma mit Telefon und E-Mail. Folge im Haus: Nachrichten aus dem Portal gehen als Aufgabe und Glocke an diese
  Person statt an alle mit Recht «admin».
- **Kleines:** Satz in «Das haben wir bereits für Sie erledigt» heisst «Wir haben Ihre Offerte erstellt.» (stimmt
  auch, wenn die Offerte per Mail kam; nur der unberührte Standard wird ersetzt). «Auf allen Geräten abmelden» fragt
  ohne Fehler-Rot nach und bietet «Abbrechen». Nach einer fremden Abmeldung heisst es «Sie sind nicht mehr
  angemeldet.» Zähler bei der Bemerkung zur Auswahl. «Keine Rechnung offen» statt «Noch keine …». Kreise der
  Meilensteine bleiben bei zweizeiliger Beschriftung auf der Linie. Französisch: «Signer définitivement», «Votre
  interlocuteur», «Session ouverte».

## Bewusst nicht geändert

- **Offener Wunsch bleibt offen**, auch wenn das Büro danach einen Vertrag ohne den gewünschten Zusatz erstellt: Die
  Kundin hat eine Antwort zugut, die Aufgabe dazu bleibt bis zur Antwort bestehen.
- **«(Administration)»** in den Zahlungsbedingungen bleibt Wortlaut der Vorlage (siehe 0084). Das Portal setzt die
  Rate nur nicht mehr in eine zweite Klammer.

## Von Chris am 01.01.2027 entschieden (folgt in eigenen Schritten)

Sechs Ergänzungen (eigene Uploads ansehen und zurückziehen, Mängel im Bereich Projekt, Inbetriebnahme-Protokoll unter
Unterlagen, Foto zur Störung, Rückfrage auf eine Antwort, «Weitere Leistungen»), Hinweis-Mail beim Freigeben mit
Häkchen, Rechnungs-PDF zu jeder versendeten Rechnung, Richtofferte als Richtpreis mit «Termin anfragen», Aufgabe mit
Rechnungsentwurf für die Anzahlung nach der Unterschrift.
