# 0074 Kundenportal «Mein Halora»: Fundament (Stufe 0)

Datum: 30.12.2026

## Ausgangslage

Chris will für Halora ein Kundenportal ab dem ersten Termin (29.12.2026): Link aus dem CRM, Stand von Offerte und
Projekt, Offerte und Werkvertrag digital bestätigen, später Anlagendokumentation, Empfehlung und Bewertung. Das
Konzept wurde mit ChatGPT ausdiskutiert, Chris hat die Auswahl (47 von 48 Paketen) und das Aussehen festgelegt.
Gebaut wird in Stufen. Stufe 0 ist das Fundament in der Datenbank, noch ohne sichtbare Änderung in Halora Work.

## Entscheid

- **Eigene Web-App, gleiche Datenbank.** Das Portal läuft unter `mein.halora.ch` (Handy, Tablet, PC). Der Browser
  der Kundin spricht nie mit Supabase. Der Portal-Server ruft die Edge Function `portal` von Server zu Server
  (`PORTAL_SCHLUESSEL`), sie ruft nur Datenbank-Funktionen `portal_*` (service_role). Das Mandat folgt aus dem
  Schlüssel (Entscheid 0068).
- **Schalter.** `einstellungen.portal` (`aktiv`, `mandate`). Start: aus, nur Halora. Dimension bleibt unberührt.
- **Zugang je Person, Rolle je Gebäude.** `portal_zugaenge` (ein Zugang je Kontakt, eine Mail-Adresse meldet genau
  eine Person an) und `portal_rollen` (Gebäude oder Grossprojekt, Rolle aus der Auswahlliste `portal_rolle` mit den
  Eigenschaften `unterschreiben` und `preise`, `gueltig_bis`). Ein Eigentümerwechsel beendet die alte Rolle und gibt
  der neuen Person ihre eigene.
- **Anmeldung ohne Passwort.** Code per Mail (sechs Ziffern, zehn Minuten, einmal, fünf Versuche, fünf Codes pro
  Stunde). Gespeichert sind nur Prüfsummen von Code und Sitzung. Unbekannte und gesperrte Adressen bekommen dieselbe
  Antwort wie bekannte. Die Code-Mail enthält keinen Link.
- **Einladung über den Ausgangskorb.** `portal_einladen` legt Zugang, Rolle und die Mail an; sie geht erst nach der
  Freigabe hinaus (Regel 6). Absender und Text je Mandat aus den Einstellungen. Der Anmeldecode geht ohne Freigabe
  sofort hinaus, wie der Code für die Anmeldung des Teams: er hat keinen Inhalt zum Freigeben.
- **Sperren.** `portal_sperren` (Grund Pflicht) beendet alle Sitzungen und Codes sofort, `portal_entsperren` hebt auf.
- **Eine Stelle rechnet die Kundensicht.** `intern.portal_sicht_fuer` liefert, was die Person sieht, für das Portal
  (`portal_sicht`) und für die Vorschau «So sieht es der Kunde» in Halora Work (`portal_vorschau`). Nie Marge,
  Einkauf oder interne Notizen.
- **Feste Ereignisse.** «Das haben wir bereits für Sie erledigt» kennt nur die Arten aus
  `einstellungen.portal.ereignisse`, je mit einem einmal freigegebenen Satz (DE/FR), nie freien Text aus Notizen und
  nie KI. `intern.portal_ereignis` wirkt je Schlüssel genau einmal.
- **Unveränderliche Fassungen.** `dokument_fassungen` (Offerte, Werkvertrag, Bedingungen, Beilage, Beleg) mit Datei
  und SHA-256. Freigegeben heisst fest; danach nur noch zurückziehen mit Grund. Grundlage der Unterschrift in Stufe 1.
- **Protokoll.** `intern.portal_protokoll` hält fest, wer wann eingeladen, sich angemeldet oder gesperrt wurde, ohne
  IP-Adresse und ohne Gerätekennung. Lesen in Halora Work über `portal_protokoll`.

## Nachtrag 30.12.2026: Ereignisse von selbst

Die festen Ereignisse entstehen über Trigger aus den Abläufen (Termin, Offerte, Werkvertrag, Gesuch, Netzanmeldung,
Material, Montage, Inbetriebnahme), nur im Mandat mit eingeschaltetem Portal. Das Portal hält nie einen Ablauf auf
(Fehler beim Vermerken werden nur gewarnt), und ein zurückgenommener Schritt nimmt auch den Satz beim Kunden zurück.
«Werkvertrag unterzeichnet» folgt dem Stand des Werkvertrags, nicht `projekte.unterzeichnet_am`, weil der Auftrag
dieses Datum schon vor der Unterschrift setzt. Tabelle der Auslöser: `docs/kundenportal.md`.

## Noch nicht in dieser Stufe

Die Portal-App selbst, die Knöpfe in Halora Work (einladen, Vorschau), das Auslösen der Ereignisse aus den
Abläufen, Offerte und Werkvertrag im Portal (Stufe 1). Vor dem Einschalten braucht es: `PORTAL_SCHLUESSEL`,
`PORTAL_ABSENDER` (Postfach bei Halora), die Adresse `mein.halora.ch` und Chris' Ja.

## Folgen

Neue Fachtabellen mit eigenen Datensätzen stehen in `intern.mandatstabellen()`. Die Migration endet mit
`intern.mandatslogik_einrichten()`. Test: `supabase/tests/portal_fundament.test.sql`, `_shared/portal.test.ts`.

## Nachtrag 30.12.2026: Offerte und Werkvertrag als feste Fassung

Der Kunde soll im Portal genau das lesen und später unterschreiben, was Halora freigegeben hat. Darum ist jede
Freigabe eine unveränderliche Fassung (Datei im Speicher `portal`, Prüfsumme, Zeit, Person, Annahmefrist). Eine
Korrektur ist immer eine neue Fassung; die alte bleibt als «zurückgezogen» nachweisbar. Schreiben geht nur über
`portal_fassung_freigeben` und `portal_fassung_zurueckziehen` (die Tabelle hat keine Schreib-Regeln mehr für die App).
Werkverträge gibt nur die Administration frei oder wer in `einstellungen.portal.vertrag_freigabe` steht, weil der
Vertrag bindet. Die Datei verlässt den Speicher nur über einen Link von einer Minute, den der Portal-Server nach
geprüfter Sitzung holt; jedes Öffnen steht im Protokoll. Verworfen: das PDF bei jedem Öffnen neu erzeugen (dann wäre
nicht belegbar, was der Kunde gesehen hat) und ein öffentlicher Link in der Mail (jeder mit dem Link sähe die Preise).

## Nachtrag 30.12.2026: Unterschrift mit Code

Der Kunde bestätigt den freigegebenen Werkvertrag im Portal in zwei Schritten: Erklärungen anhaken, dann ein Code über
einen zweiten Weg (SMS, weil die Anmeldung schon über die Mail läuft). Kein gemaltes Unterschriftsbild: Es belegt
nichts, der Code an die hinterlegte Nummer schon. Abgeschlossen ist erst, wenn alle eingetragenen Personen bestätigt
haben; dann setzt die Datenbank den Werkvertrag auf «unterschrieben», genau einmal. Papier bleibt gleichwertig: Wer im
CRM «Unterschrieben» erfasst, schliesst die offenen Zeilen mit Weg «papier». Die Unterschrift hat einen eigenen
Schalter und ist aus, bis die rechtlichen Punkte (Schriftform-Vorbehalt in den AGB, Widerruf, Vertretung) geklärt
sind. Die Offerte wird im Portal vorerst nur gezeigt; annehmen bleibt beim Werkvertrag, weil «Angenommen» im CRM
weitere Abläufe auslöst. Verworfen: der Abschluss schon bei der ersten von mehreren Unterschriften und ein Code, der
für jede Fassung gilt.

## Nachtrag 30.12.2026: Startseite aus dem CRM gerechnet

- Wo ein Vorhaben steht, rechnet eine Stelle in der Datenbank (`intern.portal_vorgaenge_fuer`), nicht die Portal-App
  und nicht der Verlauf «Bisher erledigt». So zeigen Portal und «So sieht es der Kunde» immer dasselbe, und ein
  zurückgenommener Schritt im CRM stellt auch die Startseite zurück.
- Sechs Stationen für alle Gewerke (Beratung, Offerte, Vertrag, Vorbereitung, Montage, Übergabe). Der feinere Fahrplan
  je Gewerk folgt mit Stufe 2.
- Wortlaut der Sätze als Daten in `einstellungen.portal.phasen` (Deutsch und Französisch), nie mit garantierten
  Prozentwerten oder Zusagen, die das CRM nicht kennt.
- Rückmeldetag: nur aus Daten des CRM (Termin, nächstes Nachfassen, Baubeginn). Der Tag für die Offerte
  (Termin + `offerten.ziel_arbeitstage`) ist ein Versprechen an den Kunden und darum abschaltbar; überfällig wird
  ehrlich gesagt.
- Zuständig ist für den Kunden die Person, die er kennt: Projektleitung im Auftrag, davor die Betreuung des Kunden.

## Nachtrag 30.12.2026: Fragen und Meldungen

- Der Kunde schreibt im Portal, nicht per Mail: So steht jede Frage beim Kunden in Halora Work, hat eine zuständige
  Person, einen zugesagten Tag und eine Antwort, die alle sehen.
- Kein neues Postfach und kein neuer Ablauf im CRM. Frage und Nachricht sind eine gewöhnliche Aufgabe, Störung und
  Mangel ein gewöhnlicher Service-Fall. Die Tabelle `portal_anliegen` hält nur fest, was die Kundin schrieb, was daraus
  wurde und was wir geantwortet haben.
- Die Kennung der Meldung kommt vom Gerät. Damit ist «zweimal gesendet» für die Datenbank dieselbe Meldung; das Portal
  muss nichts über Verbindungsabbrüche wissen.
- Zusage «Antwort in zwei Arbeitstagen» und Bremse «zehn Meldungen pro Tag» sind Werte in
  `einstellungen.portal.anliegen` (Annahme, mit Chris zu bestätigen).
- Eine Antwort ist endgültig. Korrigieren hiesse, dem Kunden nachträglich etwas anderes zu zeigen, als er gelesen hat.
- Die Benachrichtigungs-Mail enthält die Antwort nicht (Inhalte bleiben im Portal) und ist mit dem Klick freigegeben,
  weil die Person die Antwort eben selbst geschrieben hat.

## Nachtrag 30.12.2026: Mein Zugang und weitere Personen

- Die Kundin sieht, wer an ihrem Gebäude Zugang hat (Name und Rolle). Das schafft Vertrauen und zeigt ihr sofort, wenn
  jemand nach einem Auszug noch drin ist.
- Einladen bleibt bei Halora: Eine Einladung ist eine Mail nach aussen und gibt Einsicht in Verträge. Das Portal nimmt
  nur den Wunsch entgegen; ein Mensch prüft und gibt frei.
- Die weitere Person ist ein eigener Kontakt mit eigener Mail-Adresse und eigener Rolle je Gebäude, nie ein geteiltes
  Login. Nur so ist nachweisbar, wer was gesehen und bestätigt hat.
- «Auf allen Geräten abmelden» statt einer Geräteliste: Das Portal speichert keine Angaben zum Gerät.

## Nachtrag 30.12.2026: Unterlagen vom Kunden

- Die Kundin lädt Stromrechnung, Fotos und andere Dokumente im Portal hoch. Sie liegen im selben Speicher und in
  derselben Tabelle wie alle Dokumente der Kundenakte (`dokumente`, Ordner `kundenportal`), nicht in einer eigenen
  Ablage: So gelten Öffnen, Papierkorb und Sichern in SharePoint ohne neue Wege.
- Die Datei geht nie durch die Edge Function und nie vom Browser zu Supabase. Der Portal-Server prüft sie und legt
  sie über einen Link ab, der nur für einen Ablageort gilt. Erst wenn sie dort liegt, entsteht das Dokument
  (zwei wiederholbare Schritte mit ID vom Gerät).
- Nur PDF und Fotos, höchstens 15 MB, höchstens 20 Dateien je Person und Tag (Werte in
  `einstellungen.portal.upload`). Keine Virenprüfung, darum keine anderen Dateitypen.
- Nicht gewählt: Hochladen direkt aus dem Browser in den Speicher (bräuchte eine offene Adresse von Supabase im
  Browser und eine gelockerte Inhalts-Richtlinie).

## Nachtrag 30.12.2026: Termin vor der Offerte

- Das Portal zeigt den Termin aus dem CRM (Anfrage im Stand «Termin vereinbart»), mit Dauer, Adresse und Person.
  Die Kundin kann ihn bestätigen und in ihren Kalender eintragen.
- «Passt nicht» ist ein Wunsch an Halora und bucht nichts um: Nachricht mit Rückmeldetag, Aufgabe und Glocke für
  die Person, die zum Termin kommt. Der Termin bleibt, bis er im CRM geändert wird; dann ist der Wunsch von selbst
  beantwortet und die Aufgabe erledigt. So bleibt der Kalender im CRM die einzige Wahrheit.
- Bestätigung und Wunsch nennen den Zeitpunkt, den die Kundin gesehen hat. Ein inzwischen verschobener Termin lässt
  sich nicht mehr bestätigen (eigene Tabelle `portal_termine`, eindeutig je Anfrage und Zeitpunkt).
- Die Bestätigung löst keine Glocke aus (sie verlangt nichts von uns), sie steht im Verlauf der Anfrage.
- Texte «So läuft der Termin ab» und die Vorbereitung je Bereich sind Daten in `einstellungen.portal.termin`.
- Nicht gewählt: Selbst-Umbuchen mit freien Zeiten im Portal. Es gäbe zwei Wege neben dem Termin-Link (0052), und
  die Tourenplanung (Route, wer vor Ort ist) entscheidet heute ein Mensch.

## Nachtrag 30.12.2026: Beleg zur Bestätigung

- Wer den Werkvertrag bestätigt hat, kann im Portal einen Beleg als PDF herunterladen: Vertrag, Fassung, Prüfsumme
  der Datei, wer wann über welchen Weg bestätigt hat, der bestätigte Wortlaut.
- Der Beleg wird bei jedem Abruf aus `portal_unterschriften` gezeichnet und nicht abgelegt. Gleiche Tatsachen
  ergeben dieselbe Datei (auch das Datum der Datei ist das der letzten Bestätigung). So bleibt die Tabelle die
  einzige Wahrheit, und ein Beleg kann nie etwas anderes sagen als das CRM.
- Nicht gewählt: den Beleg als eigene Fassung im Speicher ablegen. Dafür müsste die Datenbank oder die Edge Function
  PDFs erzeugen, und es gäbe eine zweite Stelle, die bei einer weiteren Bestätigung nachgeführt werden muss.
- Der Beleg ist ein Nachweis für die Kundin, kein Vertrag: massgebend bleibt die genannte Fassung. Rechtliche
  Aussagen (Widerruf, Fristen) stehen bewusst nicht darauf, bis die Punkte für den Anwalt geklärt sind.
