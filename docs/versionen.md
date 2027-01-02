# Versionen

Was in jeder Version neu ist. Der Abschnitt der aktuellen Version (`version` in `package.json`) erscheint in der
Desktop-App im Fenster «Neue Version». Kurz und für das Team geschrieben, nicht für Entwickler.
Neue Version: Abschnitt oben ergänzen und `version` in `package.json` erhöhen; beim Merge auf main startet die
Veröffentlichung von selbst. Die Vorschau ist nur zum Anschauen; Chris gibt im Chat frei, dann übernimmt Claude
die Änderung mit Version und Abschnitt hier (docs/installation.md).

## 1.3.81

- Halora: Einen vom Kunden **unterschriebenen Werkvertrag** ändern nur noch Andreas Meyer und Chris Rosenberg (Preis, Zahlungsbedingung, Datum der Unterschrift). Das Fenster «Auftrag ändern» sagt es oben; alle anderen speichern weiterhin alles Übrige.
- Kundenportal (Halora, noch aus), Korrekturen aus der Nachprüfung: Vor der Unterschrift stehen Gegenstand und Raten da, die Leistung der Anlage stimmt («10 kWp»), ein alter Beratungstermin verschwindet nach dem Auftrag, «Störung melden» gibt es erst, wenn gebaut wird, und ein Richtpreis steht genau wie im PDF.
- Halora, Projekte: Bei **Mängel und Restarbeiten** gibt es neu das Häkchen **Für Kunde sichtbar**. Nur mit Häkchen sieht der Kunde einen von Hand erfassten Punkt später im Kundenportal (noch aus); ohne Häkchen bleibt er intern wie bisher.
- Am Handy: Die Bestätigung bei «Weitere Person einladen» steht im Bild, und bei einem abgelehnten Foto nennt die Meldung die Datei.

## 1.3.80

- Wartungsverträge zeigen den Preis inkl. MWST jetzt genau wie die Jahresrechnung (ohne Rundung auf 5 Rappen).
- Lieferantenrechnungen von Halora kommen nicht mehr in den SharePoint-Ordner von Dimension Solaire; sie bleiben in Halora Work und gehen wie bisher an AbaNinja.

## 1.3.79

- Projektleitung im Mandat Halora ist nur noch, wer das Recht dazu hat; sonst übernimmt die zuständige Projektleitung oder die Geschäftsleitung.
- Aufgaben «… stellen» erledigen sich, sobald die Rechnung gestellt ist. Übergabe «nicht nötig» geht erst ohne offene Mängel.
- Bautermin warnt bei Wochenende, offenen Bewilligungen und unvollständigem Auftrag. Fahrplan-Karte zeigt «Offen: …», Teamzeit zeigt Namen, das Cockpit zählt freigegebene Eingangsrechnungen mit.

## 1.3.78

- Kurz nach Mitternacht zeigt Halora Work jetzt das richtige Datum. Bisher rechnete die Datenbank in Weltzeit, darum stand bis 01:00 Uhr (im Sommer bis 02:00 Uhr) noch das Datum von gestern, zum Beispiel bei «Erstellt am», Fälligkeiten und Fristen.

## 1.3.77

- Kundenportal (Halora, noch aus): Die Mails, die das Portal von selbst schickt, kommen im **Halora-Design** wie alle Kundenmails: Anmeldecode, Bestätigungscode zum Werkvertrag und die Empfangsbelege (Unterschrift, Frage, Störungsmeldung). Mit Logo, zuständiger Person samt Foto und Handynummer und den Firmenangaben.
- Der Text dieser Mails bleibt gleich, und es steht weiterhin kein Link darin. Fehlt einmal eine Angabe, geht die Mail sofort in der bisherigen schlichten Form hinaus.

## 1.3.76

- **Halora nur noch Deutsch** auch bei den Kundenmails: Offerte, Nachfassen, Richtofferte, Rechnung, Mahnung, Werkvertrag, Rapport, Automationen, Wartung und Termin-Link gehen bei Halora immer deutsch raus, auch wenn am Kunden Französisch steht. Dimension Solaire bleibt unverändert.
- Werkvertrag (Halora): Die AGB stehen jetzt genau wie auf halora.ch (Ziffern 8.2, 15.3 und 20.1).

## 1.3.75

- Vor Ort am Handy: Der Foto-Knopf dreht nicht mehr endlos, wenn man die Kamera abbricht.
- Fotos lassen sich auch aus der Mediathek wählen, die Rechnung auch als PDF; das Feld «Bis wann» passt wieder in die Karte.
- Neu oben: «Fotos: 3 von 15» mit Stand je Bereich, antippen springt hin. Dazu Fotos von Elektroverteilung (auch Klima), Dachstuhl, Warmwasserspeicher und Zähler mit Rundsteuerempfänger.

## 1.3.74

- **Halora nur noch Deutsch:** Das Kundenportal von Halora gibt es nur auf Deutsch (Anmeldeseite ohne Umschalter, Codes, Belege, Einladung). Neue Offerten, Werkverträge, Rechnungen und Wartungsverträge von Halora sind deutsch.
- Im Mandat Halora ist Halora Work deutsch, die Wahl **Sprache** fällt dort weg (oben im Menü, in Mein Konto, am Lead, am Kunden, am Auftrag). Die Monteure behalten ihre Sprache. Dimension Solaire bleibt bei Deutsch und Französisch.
- Französisch ist nur ausgeblendet und lässt sich über eine Einstellung wieder einschalten.

## 1.3.73

- Kundenmails im Mandat Halora kommen im **Halora-Design**: Logo, Karte der zuständigen Person mit Foto, Handynummer und Mail, Firmenangaben, und mit dem Knopf **Zum Kundenportal**, sobald der Kunde dort Zugang hat. Gilt für alle Mails an Kunden (Offerte, Nachfassen, Termin, Vertrag, Rechnung, Service, Wartung, Portal).
- Offerten: neue Mail-Texte; die **Richtofferte-Mail** nennt Investition, Bandbreite und Termin vor Ort ab wie im PDF.
- Offerten: an einer Richtofferte **«Verbindliche Offerte erstellen»** (mit dem Eturnity-PDF wird dieselbe Offerte verbindlich). Bei einer Richtpreis-Anfrage legt «Bearbeiten» keine gewöhnliche Offerte mehr an. Die Richtofferte nimmt Dachfläche und Verbrauch aus der Besichtigung; Varianten und neue Version melden falsche Beträge und nicht erkannte PDFs.
- Werkvertrag: nennt alle Anlagen (z. B. Solaranlage und Wärmepumpe), hakt die Optionen der gewählten Variante an und zeigt die Fälligkeit der gestellten Rechnung.
- Leads: die Uhr «ohne Anruf» ruht an Feiertagen und am Wochenende; ein Termin bleibt auch bei einem Lead, der schon bei der Offerte ist; ans Grossprojekt nur noch bei gleicher Firma oder Adresse.

## 1.3.72

- Rechnungen (Halora): Wer freigibt, steht mit Namen da. Wer nicht freigeben darf, drückt **Zur Freigabe geben**, die Freigebenden bekommen eine Glocke. Eine gestellte Halora-Rechnung stornieren nur die Freigebenden.
- Zahlungserinnerung und Mahnung beginnen mit dem Namen des Kunden und enden mit Absender und Firma. Eine Mail mit leerem Platzhalter lässt sich nicht mehr freigeben.
- Projekte: Nach der Inbetriebnahme steht das Projekt auf **In Betrieb**, abgeschlossen ist es erst, wenn Fahrplan, Mängel und Raten erledigt sind. Fahrplan-Schritte in Klartext.
- Monteur: Auf der Startseite gibt es die Karte **Baustelle & Rapporte**. Eine Rechnung ohne Mengenangabe öffnet wieder.

## 1.3.71

- Kundenportal (Halora, noch aus): Das Portal hat **Bilder** (Offerte, Varianten, Anlage, Weitere Leistungen), bei der Anlage die Live-Ansicht **Jetzt gerade** (sobald die Anlage beim Hersteller angebunden ist) und neben der Ansprechperson ihr **Foto**. Das Foto lädt jede Person selbst hoch: Mein Konto › **Mein Foto**.
- Kundenportal (Halora, noch aus): Jede **Variante** und jede **Option** hat ihr eigenes Bild, keines steht zweimal: Die Varianten zeigen dasselbe Haus je anders ausgestattet (am PC nebeneinander), die Optionen auch Notstrom, Lastmanagement und den Speicher in seinen Grössen. Beim Zusammenstellen zeigt das grosse Hausbild, was gewählt ist. Das gilt auch für **Wärmepumpe, Klima und Dach**: Die Varianten zeigen ihre Bauart (zum Beispiel aussen aufgestellt, innen aufgestellt, mit Erdsonde; Wandgerät, Multi-Split, Truhengerät; neue Ziegel, Dämmung, Dachfenster), die Optionen ihr eigenes Bild (Warmwasserspeicher, Pufferspeicher, Rückbau, Raumregler, Dachrinnen, Gerüst).
- Kundenportal (Halora, noch aus), nach der unabhängigen Prüfung: Der **Werklohn** steht vor der Unterschrift immer auf der Seite. Nach der Wahl einer Variante steht da, wie es weitergeht. Ist der Termin schon bald, bittet die Seite beim Verschieben um einen Anruf. Als **Ansprechperson** steht schon vor der ersten Offerte, wer die Anfrage hat.
- Kundenportal (Halora, noch aus): Ein **Termin** steht auch im Portal, wenn er abgemacht wird, während die Offerte schon in Arbeit ist. In der Kopfzeile heisst es bei mehreren Antworten richtig «2 neue Antworten».
- Kundenportal (Halora, noch aus): Eine **Richtofferte** steht im Portal als **Richtpreis**: nicht bestellbar, der Kunde kann **Termin anfragen**. Bestehende Kunden können **Weitere Leistungen** anfragen. Beim Freigeben fürs Portal geht auf Wunsch eine kurze Hinweis-Mail mit (Häkchen **Kunde per E-Mail informieren**).
- Kundenportal (Halora, noch aus): Hat eine Offerte mehrere **Varianten**, vergleicht der Kunde sie mit Preis und PDF und wählt eine. Danach stellt er genau diese Variante zusammen. In der Offert-Akte steht **Varianten im Portal** mit dem Stand der Wahl.
- Kundenportal (Halora, noch aus): Der Kunde kann seine hochgeladenen Dateien **ansehen und zurückziehen**, einer Störungsmeldung **Fotos** anhängen und auf unsere Antwort eine **Rückfrage** stellen. Er findet das **Inbetriebnahme-Protokoll** (nach **Fürs Kundenportal freigeben** in der Rapport-Akte) und unter «Projekt» die **offenen Punkte** nach der Abnahme.
- Werkverträge (Halora): **Freigeben und unterschreiben** können nur Chris und Andreas. Alle anderen klicken **Freigabe anfragen**. Wird ein freigegebener Vertrag geändert, gilt die Freigabe nicht mehr; hat eine zeichnende Person ihn zurückgegeben, sieht das auch die andere. Auch **Stornieren** und **In den Papierkorb** gibt es bei Halora nur für die beiden.
- Kundenportal (Halora, noch aus): Beim Vertrag aus der Auswahl stehen dieselben **Zahlungsbedingungen** wie beim Auftrag zur Wahl, auch eigene Raten. Im Portal heisst jede Zahlung überall gleich: Anzahlung, Zwischenrechnung, Schlussrechnung.
- Kundenportal (Halora, noch aus): Unter «Das haben wir bereits für Sie erledigt» steht neu **Ihre Anlage ist beim Netzbetreiber angemeldet.** statt «Wir haben … angemeldet».
- Automationen: Eine Aufgabe «an eine Rolle» geht nur noch an Personen, die das Mandat des Datensatzes haben.
- Anfragen von halora.ch bringen Gebäudeart und Batterie aus dem Rechner in den Lead. Eine Gemeinde wird nie ein Grossprojekt.

## 1.3.70

- Leads, Offerten und Verträge: **eine gemeinsame Liste «Bis zum Vertrag»** ersetzt die fünf Checklisten (Vor Ort, Besichtigung, Unterlagen, Richtofferte, Vertragsversand). Sie steht in jeder Akte gleich und zeigt, was bis zum Vertrag noch fehlt.
- Richtofferte: erstellen erst nach «PDF ansehen»; beim Senden zeigt die Liste, was noch offen ist.

## 1.3.69

- Offerten: **Varianten** sind wieder da, bis drei je Offerte (A Solar, B mit Speicher, C mit Ladestation). Die Richtofferte rechnet sie selbst und zeigt sie auf Seite 2 unter den Optionen; **Eturnity-PDF als Variante** legt eine weitere Variante in dieselbe Offerte. Angenommen wird erst mit gewählter Variante.
- Richtofferte: auch **Wärmepumpe** und **Dach** mit Richtpreis im goldenen Kasten, das PDF folgt wieder genau der Vorlage «Richtofferten Halora». Eine Richtofferte ist unverbindlich und lässt sich nicht annehmen.
- Werkvertrag: **Auftrag erstellen** bereitet den Vertrag nur vor; Projekt, Datum und Raten entstehen mit der Unterschrift. Zahlung 50 / 30 / 20 automatisch, 70 / 30 zur Auswahl, sonst eigene Raten bis vier.

## 1.3.68

- Ausschreibungen laufen jetzt im Mandat Halora: Treffer, Anschreiben mit Halora-Signatur, Nachweise der Halora Energie AG. Gebiet nur noch um Muri.
- Ein Zuschlag an uns wird nie mehr als Absage eingetragen, sondern kommt als Aufgabe «Zuschlag erfassen». Zuschlag und Absage tragen nur Andy, seine Vertretung oder die verantwortliche Person ein.
- Ein Lead je Dossier, bei Andy. Baugesuche von Firmen laufen über Grossprojekte.
- Mein Tag zeigt «Nachweise fehlen» und «Fristen überfällig» getrennt. Alle Reiter der Ausschreibungen sind immer sichtbar.

## 1.3.67

- Kundenportal (Halora, noch aus): **vierte unabhängige Prüfung**. Meilensteine gelten erst als abgeschlossen, wenn wirklich gebaut wurde. Unterschreiben zwei Personen, sieht jede ihren Vertrag und liest, wessen Unterschrift noch fehlt; Halora Work warnt, wenn der zweiten Person die Handynummer für den Code fehlt. Ein abgelaufener Code führt zurück zu «Code anfordern». Wer die Offerte betreut, steht schon vor dem Vertrag als Ansprechperson da.
- Kundenportal (Halora, noch aus): **dritte unabhängige Prüfung**. Vor der Unterschrift stehen Werklohn, Auswahl und Raten da und wohin der Code geht; die Meldung zum falschen Code steht beim Feld; Neuladen verliert den Schritt nicht. Nach der Unterschrift nennt das Portal die erste Rate mit Betrag. Eine Rechnung erscheint beim Kunden erst, wenn sie **versendet** ist, nicht schon beim Stellen. Die SMS nennt den Code vor der Vertragsnummer. Eine Störung aus dem Portal hängt gleich an der Anlage, und ihre Frist endet nie später als die Zusage an den Kunden.
- Kundenportal (Halora, noch aus): **zweite unabhängige Prüfung**. Nach der Unterschrift steht «So geht es weiter», der Nachweis liegt auch unter «Unterlagen», Abmelden gilt in jedem Fenster, bei einer Störung steht eine eigene Seite mit «Noch einmal versuchen». Fragen tragen den Bezug zu genau dem Projekt oder der Rechnung. Hochladen nimmt mehrere Dateien und fragt bei einer doppelten Datei nach. Es gibt eine Druckansicht.
- Kundenportal (Halora, noch aus): Nach einer Frage, Nachricht oder Störungsmeldung bekommt der Kunde von selbst eine kurze **Eingangsbestätigung per E-Mail**: Nummer, bis wann wir uns melden, Telefon für Dringendes. Ohne seinen Text und ohne Link.
- Offerten und Werkverträge: Der **Wunsch des Kunden aus dem Portal** steht in der Offert-Akte. **… muss nicht unterschreiben** fragt zuerst nach, und **Fürs Portal freigeben** sagt gleich, wer freigeben darf.
- Kundenportal (Halora, noch aus): neuer Bereich **Projekt**. Der Kunde sieht den Weg vom Auftrag bis zur Übergabe als sechs Meilensteine mit den Schritten in seiner Sprache. Der Stand kommt direkt aus dem Fahrplan der Projekt-Akte: Was du dort erledigst oder als eingereicht setzt, sieht er sofort, mit Datum. Notizen, Fristen und interne Schritte sieht er nie.
- Kundenportal (Halora, noch aus): **Zahlungen und Rechnungen**. Der Kunde sieht seinen Zahlungsplan mit jeder Rate (folgt, offen mit Zahlbar-bis, bezahlt am) und seine übrigen Rechnungen, mit denselben Zahlen wie hier. Das PDF kann er öffnen, wenn es hier abgelegt ist. Entwürfe, Stornos und Mahnstufen sieht er nie, und das Portal mahnt nicht.
- Kundenportal (Halora, noch aus): **Anlage**. Der Kunde sieht seine Anlage aus der Anlage-Akte: Komponenten mit Seriennummer, Garantie-Daten, Link zum Monitoring des Herstellers, Wartungsvertrag und jeden Service-Fall mit Stand und Termin. Interne Texte eines Falls sieht er nie.
- Kundenportal (Halora, noch aus): **Telefon und E-Mail von Halora** stehen jetzt auf der Anmeldeseite und unter «Hilfe», zum Antippen. Es ist dieselbe Nummer wie im Werkvertrag.
- Kundenportal (Halora, noch aus), nach einer unabhängigen Prüfung Klick für Klick: Die Startseite zeigt dieselben Meilensteine wie «Projekt» und zuoberst, was für den Kunden ansteht (offene Zahlung, Service-Einsatz). Der Code aus der Mail lässt sich einfügen, ein Link auf eine Seite des Portals führt nach der Anmeldung dorthin, unten stehen Impressum und Datenschutz.
- Werkverträge (Halora, Kundenportal noch aus): **Fürs Portal freigeben** fragt neu, wer für uns unterschreibt. Ohne hinterlegte und fürs Portal freigegebene Unterschrift geht die Freigabe nicht. So gilt ein Vertrag nie als abgeschlossen, ohne dass unsere Unterschrift darin steht.
- Kundenportal (Halora, noch aus): Nach der Unterschrift bekommt der Kunde von selbst eine kurze E-Mail als **Empfangsbeleg** (Vertrag, Tag, Uhrzeit, wo Vertrag und Nachweis liegen). Ohne Link und ohne Preis.
- Aufgaben und Aftersales (Halora, Kundenportal noch aus): Eine Frage aus dem Kundenportal beantwortest du direkt in der Aufgabe oder im Service-Fall (**Nachricht aus dem Kundenportal**, **Antworten**). Die Aufgabe ist mit der Antwort erledigt; ohne Antwort lässt sie sich nicht abhaken. Sie geht an die Person, die den Lead oder die Offerte des Kunden betreut.
- Projekte: Der Schritt **Anzahlung** im Fahrplan wird jetzt sicher erledigt, sobald die erste Rate bezahlt ist. Vorher konnte er offen bleiben, wenn die Raten kein Fälligkeitsdatum hatten.

## 1.3.66

- Richtofferte: «Termin vor Ort ab» schlägt den ersten freien Termin aus dem Kalender von Chris und Loris vor (Outlook, Abwesenheiten, gebuchte Besichtigungen, über beide Mandate).
- Richtofferte: das Titelbild passt zur Auswahl (Solar, Wärmepumpe, Ladestation und Kombinationen), dieselben Bilder wie der Rechner auf halora.ch.

## 1.3.65

- Halora: Kundenrechnungen (Anzahlung, Zwischenrechnung, Schlussrechnung) geben nur Chris oder Andy frei, mit **Freigeben und stellen**. Danach liegt das PDF im Halora-Stil bei der Rechnung und sie geht als Entwurf ins eigene AbaNinja von Halora (sobald der Zugang eingetragen ist).
- Halora: Hochgeladene Lieferantenrechnungen gehen nach der Freigabe von Chris oder Andy an die Beleg-Adresse von Halora (Rechnungen › Firmen & Einstellungen).
- Mängel an einem Ort: Vorbehalte der Abnahme und Mängel aus dem Portal stehen im Projekt mit ihrer Herkunft; beim Stellen der Schlussrechnung steht, wie viele noch offen sind.
- Ein Wort je Zahlung: «Zwischenrechnung» statt «Teilrechnung», bei vier Raten «1. Zwischenrechnung» und «2. Zwischenrechnung»; das PDF heisst «Anzahlungsrechnung».

## 1.3.64

- Grossprojekte sind jetzt ein Magnet für grosse PV-Aufträge: In die Liste kommen nur Dächer ab 75 kWp von Firmen, die selbst entscheiden und viel Strom brauchen (ohne viel Verbrauch kein Treffer; ob der Verbrauch gemessen oder geschätzt ist, steht am Fund). Gemeinden, Kantone und reine Heizungen fallen heraus (die laufen über Ausschreibungen).
- **Übernehmen** legt keinen Lead mehr an. Leads, Kunden und Kennzahlen bleiben sauber, bis du in der Akte **An Verkauf übergeben** drückst.
- Reiter **Diese Woche**, **In Arbeit**, **Später**. Jede Karte zeigt den möglichen Auftrag in CHF, die Gründe in Worten, wer entscheidet und wen man anruft.
- Weniger Glocken: eine für alle neuen Treffer und eine für fällige Schritte. Die Karte auf Mein Tag erscheint nur, wenn du dort etwas tun musst.
- Ein Geschäft liegt immer bei einer Person: Grossprojekt und Lead haben dieselbe verantwortliche Person. Später und Nein entscheidet wer übernimmt.

## 1.3.63

- Verkauf und Offerten geprüft (01.01.): Kontakt erfassen speichert keinen leeren Eintrag, Rückruf-Daten gelten wie vereinbart, Termin ohne Datum sagt, was fehlt; ein Doppelklick gibt nur einen Eintrag.
- Offert-Mail nur mit PDF; ist sie gesendet, steht die Offerte von selbst auf «Versendet». «Neue Version» nimmt keine unsinnigen Werte an. Beträge in Listen mit «exkl. MWST».
- Richtofferte-PDF: Ertrag aus der eingegebenen Dachfläche, Batterie als nutzbare Kapazität, vereinbarter Termin steht drin, ohne Hinweis auf Dimension Solaire.

## 1.3.62

- Zeiterfassung geprüft (01.01.): Unmögliche oder überlappende Zeiten werden abgelehnt, es läuft immer nur eine Uhr. Kalenderwochen und die Woche über Neujahr stimmen, «Rückgängig» bei Zeiten, Aufgaben und Fahrzeugen.
- Recht «Personal» sieht alle Zeiten, ändert aber nichts für andere. Bewilligt die Zeit-Leitung den eigenen Antrag oder Ferien ins Minus, fragt die App zuerst nach.
- Service-Fälle nur an Personen, die Aftersales öffnen können. Mail-Fenster sagt, ob die Mail wirklich rausging, und warnt ohne Outlook-Verbindung. Mein Tag zeigt nur, was die Person sehen darf.

## 1.3.61

- Rechnungen und Projekte geprüft (01.01.): Ohne IBAN der Firma gibt es keine Anzahlungsrechnung und keine Rechnungs-Mail. Vertrag, Projekt und Rechnung nennen dieselbe Zahlungsfrist; gemahnt wird erst nach Ablauf der Frist. Zahlungen in der Zukunft, mit Minus oder Jahre vor der Rechnung werden abgewiesen.
- Inbetriebnahme erst nach der Montage und mit gültigen Pflicht-Messwerten; der Sicherheits-Check lässt sich nicht mehr umgehen. Bautermin und Zeitplan überspringen die Feiertage des Standorts.
- Rechnungs-Mail mit Name und Firma, «QR-Zahlteil»; oben in Rechnungen Sprünge zu «Zu verrechnen» und «Mahnlauf». Falsche Daten im Fahrplan und beim Wartungsvertrag werden abgewiesen, MWST im Wartungsvertrag auf den Rappen genau.

## 1.3.60

- Aufgeräumt (Chris 31.12./01.01.): Die App heisst überall **Halora Work**. Im Mandat Halora tragen alle Ausdrucke (Etiketten, Bestellungen, Listen, Rapporte, Spesen, Briefe, Berichte, Preisliste, Wartungsvertrag, Potenzialanalyse) Name, Adresse und Logo der Halora Energie AG, und die Kunden-Mails zu Offerte, Nachfassen, Werkvertrag, Auftragsbestätigung und Rapport lauten auf Halora Energie AG, ebenso die automatischen Mails und SMS (Absender «Halora», Halora-Nummer). Den Termin-Link gibt es in Halora erst, wenn halora.ch eine Termin-Seite hat.
- Offert- und Nachfass-Mail grüssen mit Namen. Ein Lead ist immer bei einer Person; fragt ein Kunde nach «Kein Interesse» wieder an, ist der Lead wieder offen (mit Aufgabe und Glocke).
- Website- und Mail-Anfragen: Die Telefonnummer allein hängt eine Anfrage nicht mehr an eine fremde Person. Fragt ein Kunde mit erledigtem Auftrag neu an (z. B. Wärmepumpe), entsteht ein neuer Lead bei ihm. Werkvertrag-, Auftragsbestätigungs- und Rapport-Mail grüssen mit Namen.
- Lager je Mandat: Halora hat nur das **Zwischenlager Sprinter Logistik** in Muri, Dimension behält Lager Bulle.
- Leads: Übergabe nimmt die offenen Aufgaben mit und meldet sich per Glocke; eine erneute Anfrage eines bekannten Kunden gibt Glocke und Aufgabe; Doppelklick auf **Speichern** legt keinen zweiten Lead mehr an.
- Im Mandat Halora sind die Knöpfe und Filter **Bulle** ausgeblendet (Offerten, Rechnungen, Leads, Marketing, Kennzahlen-Übersicht). Das Lager heisst in beiden Mandaten nur noch **Lager**, weil es das Lager Bulle nicht mehr gibt.

## 1.3.58

- Offerten (Halora, sobald das Kundenportal eingeschaltet ist): neuer Abschnitt **Auswahl im Portal** in der Offert-Akte. Der Kunde kann die optionalen Komponenten der Eturnity-Offerte im Portal selbst dazu wählen und sieht den neuen Preis. Du kreuzt an, was zusammengehört, und klickst **Auswahl freischalten**.
- Wählt der Kunde etwas, bekommst du die Aufgabe **Wunsch zur Offerte … (Kundenportal)** mit Glocke. Bestellt ist damit nichts: verbindlich wird erst die angepasste Offerte.
- Neu kann der Kunde gleich bestellen (Halora, noch aus): Mit **Kunde kann den Werkvertrag gleich unterschreiben** im selben Abschnitt entsteht aus seiner Auswahl sofort der Werkvertrag, den er im Portal unterschreibt. Du wählst dazu die Zahlungsbedingung und wer für uns unterschreibt. Danach ist der Auftrag angelegt und der unterschriebene Vertrag liegt in der Vertrags-Akte.
- Mein Konto: Wer für Werkverträge aus dem Kundenportal unterschreibt, gibt seine hinterlegte Unterschrift dafür selbst mit einem Häkchen frei.
- Werkverträge (Halora, Unterschrift im Kundenportal, noch aus): Der Kunde unterschreibt den Werkvertrag von Hand mit dem Finger oder der Maus und bestätigt mit einem Code per SMS. Die Unterschrift siehst du in der Vertrags-Akte neben dem Namen, der Kunde auf seinem Nachweis als PDF.
- Zeiterfassung: In der Woche über Neujahr gilt ab dem 1. Januar das neue Jahr (Ferienkonto, Abwesenheiten). Vorher blieb die Ansicht bis zum ersten Montag im alten Jahr.

## 1.3.57

- Preise: neuer Knopf **Artikel und Preise aus Eturnity**. Export der Eturnity-Bibliothek hineinziehen, Hersteller und Produktgruppen anhaken (vorgewählt ist, was Halora in der Regel anbietet), vergleichen und übernehmen.
- Lager ausgeblendet: Die Seite **Lager** und der Lagerbestand in den Preisen sind weg (das Lager Bulle gibt es nicht mehr). Die Daten bleiben.

## 1.3.56

- Halora Vor Ort: Die Checkliste denkt mit (nur was zutrifft), mehr Angaben für Wärmepumpe, Dach, Klima, Mehrfamilienhaus und Gewerbe, Asbest- und Sicherheitshinweise, Fotofreigabe des Kunden und «Geht nicht» mit Grund.
- Arbeiten ohne Netz: Eingaben und Fotos liegen zuerst im Tablet und gehen von selbst hoch. Abschluss mit Ergebnis (nur «Offertbereit» geht an die Offerte) und Übergabe an den Innendienst mit «Für Eturnity kopieren».

## 1.3.55

- Halora: Kundentermin vor Ort mit dem Tablet. Die Kachel «Vor Ort» unter Apps zeigt die Termine von heute, «Vor Ort starten» öffnet eine grosse Checkliste für Solar, Wärmepumpe, Klima und Dach mit Pflichtfotos direkt aus der Kamera.
- Alles speichert von selbst; «Besichtigung abschliessen» gibt den Lead an die Offerte, bei fehlenden Punkten nur mit Grund.

## 1.3.53

- Halora: Anfragen aus dem Energierechner für einen Neubau tragen «Neubau: ja» in der internen Notiz des Leads.
- Kundenportal Halora (noch aus): In der Vertrags-Akte lässt sich eine weitere Person eintragen, die den Werkvertrag unterzeichnet.
- Halora-Werkvertrag: Ziffer 12.3 der AGB nennt 5 Jahre Gewährleistung ab Abnahme (Deutsch und Französisch). Dimension Solaire unverändert.

## 1.3.52

- Halora: Werkvertrag und Rechnung lauten im Mandat Halora auf die Halora Energie AG, Aarauerstrasse 7, 5630 Muri, und sehen aus wie die Unterlagen für Hünenberg (Halora-Briefblatt, Kästen, Tabellen, AGB zweispaltig, QR-Zahlteil). Bei Dimension Solaire bleibt alles gleich.
- Halora: «Abgleich AbaNinja» übernimmt bei Rechnungen, die direkt in AbaNinja gestellt wurden, auch die Positionen. Über «PDF» erscheinen sie im Halora-Format.
- Kundenportal Halora, Fundament: In der Kundenakte gibt es den Abschnitt «Kundenportal» mit «Ins Portal einladen», «So sieht es der Kunde», «Zugang sperren» und «Protokoll». Er erscheint erst, wenn das Portal eingeschaltet ist; bis dahin ändert sich nichts.
- Die Einladung geht wie jede Mail über den Ausgangskorb und braucht eine Freigabe.
- Was im Portal unter «Bisher erledigt» steht, füllt sich von selbst aus Halora Work (Termin, Offerte, Werkvertrag, Gesuche, Material, Montage, Inbetriebnahme).
- Offerte und Werkvertrag lassen sich in ihrer Akte «Fürs Portal freigeben»: Jede Freigabe ist eine feste Fassung, die sich nur zurückziehen lässt. Auch das erscheint erst mit eingeschaltetem Portal.
- Vorbereitet und noch ausgeschaltet: Der Kunde kann den Werkvertrag im Portal mit einem Code per SMS verbindlich bestätigen. Die Vertrags-Akte zeigt dann, wer unterzeichnet hat.
- «So sieht es der Kunde» zeigt neu «Ihre Vorhaben»: an welcher der sechs Stationen jedes Vorhaben steht, den Satz dazu, wann wir uns sehen oder melden und wer zuständig ist. Halora Work rechnet das aus Anfrage, Offerte, Werkvertrag und Projekt.

## 1.3.51

- Grossprojekte (Halora): Jedes bewilligte Projekt hat einen nächsten Schritt mit Datum. Dimension Work schlägt ihn bei jedem Wechsel der Stufe vor und erinnert, wenn er überfällig ist. «Mein Tag» zeigt zuerst, was heute fällig ist.
- Schreibt eine Firma über die Website, die schon als Grossprojekt läuft, entsteht kein zweiter Lead mehr: Die Anfrage hängt am Projekt und die Glocke läutet.
- Fragt ein Betrieb auf halora.ch über «Kauf prüfen» oder «Contracting prüfen» an, erscheint die Anfrage zusätzlich als Grossprojekt «zu prüfen», mit Dach und Verbrauch aus dem Rechner.
- Anfragen über den Rechner von halora.ch bringen die Werte des Kunden mit: Anlage, Verbrauch, Wärmepumpe oder Elektroauto «kommt dazu» und das Ergebnis stehen in der Notiz des Leads, Verbrauch und Dach am Gebäude.
- Nach dem Dossier an Youdera erinnert Dimension Work ans Nachfragen. Das Dossier geht nur mit dem Einverständnis des Kunden raus.
- Die Leistung in der Pipeline nennt, woher die Zahl kommt (Vertrag, Rechner, auf den Verbrauch ausgelegt, Schätzung vom Dach).

## 1.3.50

- Werbung (Halora): neue Karte «Rechner auf halora.ch». Rechner-Berechnungen ohne Kontakt schicken keine Mail mehr, sie werden nur gezählt: geöffnet, Ergebnis, Bericht, Anfrage und wo abgebrochen wird, je Quelle.

## 1.3.49

- Halora: Nachrichten und SMS aus dem CRM nennen jetzt Halora Energie statt Dimension Solaire. Neue Aufträge und Rechnungen laufen auf Halora Energie; früher gestellte Rechnungen erscheinen wieder in der Liste.
- Empfehlungen: Die Gutschrift von CHF 200 wird beim Erstellen des Auftrags vorgemerkt (bisher blieb sie aus).
- Leads: Die Aufgabe «Erstkontakt» erledigt sich mit dem ersten Anruf von selbst. Kein SMS-Entwurf mehr an Festnetznummern.
- Kundenakte: «Mail gesendet» steht nur noch, wenn die Mail wirklich draussen ist; sonst «wartet auf Freigabe».

## 1.3.48

- Social Media Halora: Facebook und Instagram posten direkt aus dem CRM, ohne Metricool. Einmal unter «Verbindungen» mit Meta verbinden und die Seite von Halora wählen; LinkedIn bleibt von Hand.

## 1.3.46

- Richtofferte: das PDF sieht jetzt aus wie die Halora-Offerten, mit Foto, Kosten als Tabelle, «Ihr Haus kann mehr» und einem klaren Aufruf «Termin vor Ort vereinbaren» mit Telefon.

## 1.3.45

- Social Media Halora: LinkedIn geht nicht über Metricool. Nach der Freigabe zeigt der Beitrag Text und Bild zum Kopieren, «Auf LinkedIn öffnen» und «Gepostet». Facebook läuft weiter über Metricool.

## 1.3.44

- Social Media: das Bild oder Video eines Beitrags erscheint gross, in der Liste mit Bildchen. Videos (bis 50 MB) lassen sich anhängen und abspielen; über Metricool gehen sie raus, auf Instagram als Reel.

## 1.3.43

- Marketing › Werbung (Halora): was jede Werbung kostet und bringt, nach Bereich, Kampagne, Kanal, Suchbegriff, Anzeige und Zielseite. Google Ads kommt jeden Morgen automatisch, andere Kanäle einmal im Monat von Hand.
- Marketing › Plan (Halora): Marketingplan 2027 mit Zielen, Ampel «Solarguide senken?», Aufgaben nach Monat (Chris und Loris auch in ihren Aufgaben), Kanälen, Budget und Herkunft je Lead.
- Monatsprüfung mit Vorschlag nach fester Regel, Entscheid mit Grund und Verlauf je Kampagne. Aufträge gehen mit dem Deckungsbeitrag an Google zurück.
- Marketing › Social Media (Halora): vorbereitete Beiträge per Datei einspielen, Loris plant und gibt frei (Andreas seine eigenen), Ablehnen mit Grund, Sperre bei [Platzhaltern]. Versand über Metricool, ausgeschaltet bis die Kanäle verbunden sind.

## 1.3.42

- Leads: gewählte Leads lassen sich unten in der Auswahl-Leiste mit «In den Papierkorb» auf einmal löschen (mit Rückfrage und «Rückgängig»).

## 1.3.41

- Neue Offerten: **Richtofferte erstellen** rechnet die Richtofferte aus Dach, Verbrauch und den Preisen aus Eturnity (Preisliste und neuste Offerten) und macht das PDF in zwei Seiten. Prüfen, Checkliste abhaken, **Offerte anlegen**, dann wie gewohnt per Mail senden.
- Schon in Eturnity geplant: das PDF direkt auf die Anfrage ziehen, die Offerte entsteht dort.

## 1.3.39

- Hell oder Dunkel gilt jetzt pro Person: einmal gewählt (Mein Konto › Darstellung oder Menü beim Bild oben rechts), bleibt es auf PC und Handy gleich.

## 1.3.38

- Am Handy steht beim Umschalter oben jetzt «Halora» oder «Dimension», nicht nur ein Symbol.
- Fahrzeuge gehören einem Mandat: Bei Halora Energie stehen nur Kia EV9 und Cupra Tavascan, alle anderen bei Dimension Solaire.

## 1.3.37

- Die App heisst jetzt «Halora Work»: im Fenster, in der Taskleiste, im Startmenü und auf dem Desktop.
- Das Halora-Logo in der Seitenleiste sieht genau aus wie auf halora.ch.
- Ist das KI-Guthaben aufgebraucht, sagt die App das jetzt deutlich.

## 1.3.36

- Neues App-Symbol für alle: das Halora-«h» mit goldenem Punkt wie auf der Halora-Website, in Taskleiste, Desktop, Browser-Tab und Handy-App.

## 1.3.35

- Zweites Mandat Halora Energie: oben rechts zwischen Dimension Solaire und Halora umschalten. Halora startet leer, im eigenen Logo und in eigenen Farben.
- Jede Akte (Kunde, Lead, Offerte, Projekt, Service-Fall) lässt sich mit «Zu Halora Energie verschieben» übernehmen; der ganze Auftrag kommt mit.
- Zeiterfassung und Ferien gelten in beiden Mandaten gleich. Die Apps unten in der Leiste zeigen bei Halora auf Halora.

## 1.3.34

- Ruhiger und überall gleich im Glas-Design: keine Tastenkürzel-Zeichen mehr auf Knöpfen, Tabellenköpfe in normaler Schrift, Kacheln und Kästen mit derselben Glaskante.
- Leads und Marketing: über der Liste nur noch die Hauptfilter, der Rest unter «Filter». «Nach Stand · Tabelle» und ähnliche Umschalter sehen überall gleich aus.
- Erklärungen hinter dem «i» bei jedem Titel in einem einfachen Satz.
- Alle Seiten gleich breit und gleich ausgerichtet; Zahlen-Kacheln überall gleich, Kacheln mit 0 verschwinden. Leads heissen überall «Leads», Wartungsverträge hängen in der Auftragskette.
- Handy: weniger Knöpfe oben (Assistent im Konto-Menü), Reiter blenden am Rand weich aus, Ausgangskorb passt in die Breite.
- Lager: das Lager Bulle in 3D direkt auf der Seite (Kleinteile-Gestelle K1–K7, Regal R1/R2, Kabelwand R3, Schienen S1–S7). Klick aufs Fach zeigt, was drin ist; die Suche versteht Tippfehler, Masse und Platz-Codes. Die Liste ist eine Tabelle wie in SAP, Klick öffnet die Artikel-Akte mit Einlagern, Entnehmen, Inventur und Etikett.
- Neue Register: «Artikel» (Artikelstamm: jeder Artikel einmal, Preisliste und Lager zusammen, andere Lieferanten-Nummern grau darunter), «Verlauf» (alle Lagerbewegungen) und «Bestellliste» (abhaken Bestellt/Eingetroffen).
- Greiferzettel aus der Eturnity-Offerte und beim Auftrag: «Aus dem Lager» mit Platz und «Zu bestellen» getrennt, K2-Base-Bericht übernehmen, Artikel von Hand dazu, Drucken als PDF-Vorschau. Bei 10 oder weniger kurz zählen und bestätigen.
- Bauplanung: angenommene Offerten ohne Auftrag per Klick «Als Auftrag übernehmen» oder «Schon gebaut».
- Am Handy: «Scannen» (QR am Fach oder Strichcode der Packung) zeigt, wo der Artikel liegt oder was im Fach ist.
- Rechnungen › Einstellungen: «Beleg-Adresse AbaNinja (DeepBox)». Freigegebene Lieferantenrechnungen gehen danach von selbst an AbaNinja.

## 1.3.33

- Reiter auf allen Seiten wie im alten CRM: zum Beispiel Offerten «Neue Offerten · Offerten Bulle · Offerten Muri · Nachfassen», Rechnungen «Aus dem CRM · AbaNinja», Einstellungen «Mein Konto · Änderungsprotokoll · Backup · Helpdesk · Papierkorb».
- Finanzen ist wieder ein eigener Punkt in der Leiste (Übersicht, Zahlungen, Material, Fixkosten, Eingänge, Bank), Spesen stehen bei Mein Tag.
- Nichts gelöscht: übrige Ansichten sind nur ausgeblendet und öffnen sich weiter über Glocke und Kacheln.
- Inhalt wie im alten CRM: Aftersales als Liste mit Filtern nach Stand, Kategorie und Person; Rechnungen mit Alle/Muri/Bulle und Geplant/Gestellt/Überfällig/Bezahlt; Spesen nur «Meine Spesen» und «Alle Spesen».
- Ausschreibungen als Tagesliste des Monitors mit Offen/Ja/Entschieden/Alle; Social Media mit «Beitrag erstellen» direkt auf der Seite und Geplant/Entwürfe/Vergangene; Newsletter mit Kennzahlen, Zu erledigen und Segmenten (Batterie, ohne Batterie, ohne Wallbox …).

## 1.3.32

- Leads: Reiter wieder wie im alten CRM: Leads, Route, Kalender, Monatsbericht.
- Über der Liste Knöpfe mit Anzahl: Muri/Bulle, Gekauft/Gefunden und jede Person. Ein Klick filtert.

## 1.3.31

- Zeiterfassung: Start je Person (**Zeiterfassung ab** in der Personal-Akte), Abwesenheit **Berufsschule** (zählt als gearbeitet).
- Plan zeigt auch vorläufig geplante Einsätze der Bauplanung (gestrichelt).
- **Zeit nachtragen** mit Knöpfen (Heute/Gestern, Pause, Wofür); nachgetragene und später geänderte Zeiten stehen mit alter Zeit, wann und wer in der Woche.
- Woche zeigt je Tag Kommen – Gehen und Pause.

## 1.3.30

- Preise: öffnet jetzt immer zuerst «Für Kunden» (Reiter ganz vorne) mit nur Verkaufspreisen, damit vor dem Kunden kein Einkauf und keine Marge zu sehen ist. Interne Preise mit einem Klick auf «Preisliste».

## 1.3.29

- Zeiterfassung: Stempeluhr mit «Kommen», «Pause», «Weiter arbeiten» und «Gehen». Pausen rechnet Dimension Work selbst und zeigt sie mit Uhrzeit; oben steht in der Pause «Pause 0:12» in Orange.
- Fehlt an einem Tag die Pause nach Arbeitsgesetz, steht in der Woche «Pause fehlt» (nur Hinweis, nichts wird abgezogen).
- Neuer Reiter «Plan»: die Woche fürs ganze Team mit Projekten, Service, Büro/Lager, Abwesenheiten und Feiertagen. Zeit-Leitung und Projektleitung teilen per Klick ein; es landet direkt im Projekt bzw. im Service-Fall.

## 1.3.28

- Lager: neuer Reiter «Altes Lager» mit der gezählten Liste des alten Lagers (Typ, Hersteller, Nummer, Zustand, Menge). Sie ist bewusst nicht im neuen Lager gebucht; Zeilen ändern oder Gezähltes ergänzen geht direkt dort.

## 1.3.27

- Oben in Lead, Offerte, Werkvertrag, Projekt, Rechnung und Service-Fall steht die Kette Kunde › Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service. Jeder Teil öffnet seine Akte mit einem Klick.
- Kundenakte: Werkverträge stehen unter «Geschäfte», «Aufträge total» zählt den unterschriebenen Werkvertrag.
- Lager hat dieselbe Seitenbreite wie die übrigen Bereiche.

## 1.3.26

- Glocken und Aufgaben zu Bestellungen, Rapporten, Grossprojekten, Anlagen und Werkverträgen öffnen jetzt den Eintrag.
- Offerte: Bei unterschriebenen Offerten ohne Termin steht «Termin» nicht mehr als offen da.

## 1.3.25

- Datensicherung repariert: grosse Tabellen werden in Teilen gelesen, die Meldung «statement timeout» ist weg.
- Schlägt eine Sicherung fehl, kommt nur noch eine Glocke statt alle 5 Minuten; neuer Versuch nach 30 Minuten.

## 1.3.24

- Fahrzeuge: oben in der Akte «Fahrer zuteilen», «Angaben ändern» und «Archivieren»; unter dem Namen steht, wer fährt.
- Archivierte Fahrzeuge stehen unter dem Filter «Archiviert», «Wieder in Betrieb» holt sie zurück.

## 1.3.23

- Die App nennt sich in allen Texten und im Handbuch «Dimension Work» statt «das CRM» (DE/FR).
- Hinweise auf das «alte CRM» bleiben so stehen.

## 1.3.22

- Finanzen › Fixkosten: jede Position hat jetzt ein **Konto (AbaNinja)** aus dem Kontenplan von AbaNinja; der Finanzplan vom 19.11. ist übernommen.
- Spesen buchen auf die Konten, die es in AbaNinja gibt (Treibstoff 4691, Parkieren 5820, Sonstiges 6740).

## 1.3.21

- Zeiterfassung oben in der Leiste zwischen Glocke und Kurzzeichen, für alle: Start/Stopp mit einem Klick, laufende Zeit im Knopf.
- Posteingang ausgeblendet (Mails in Outlook); es werden keine Mails mehr abgeholt und keine Erinnerungen gesendet. Braucht das Cloud-Update.
- Preise: Chris und Loris sehen wieder Einkauf und Marge (Preisliste), nicht nur «Für Kunden». Finanzen bleiben bei Chris, Erich, Andy und Loris. Braucht das Cloud-Update.

## 1.3.20

- Zeiterfassung: Der Kalender zeigt die gesetzlichen Feiertage je Standort (grün «FT») in jedem Monat und Jahr, getrennt von Ferien (blau); Abwesenheiten des nächsten Jahres erscheinen direkt im Kalender.

## 1.3.19

- Lager: Artikelnummer beim Einbuchen und in der Liste; Drucksymbol beim Lagerplatz druckt das Etikett.
- Stückliste beim Auftrag («Ausbuchen») mit Lagerbestand, Entnahme und «Gezählt»; stimmt der Bestand nicht, direkt «Bestand anpassen».

## 1.3.18

- **Lager** hat einen eigenen Eintrag in der Seitenleiste: Artikel suchen, «Lager buchen», Liste nach Bereich.
- Beim Buchen zeigt eine 3D-Vorschau des Lagers Bulle, wohin der Artikel kommt (mit Code wie «U3» die genaue Ebene).

## 1.3.17

- Lager Bulle: beim Einräumen Bereich wählen und Platz frei eintragen, neue Artikel direkt erfassen, EKP und Lagerwert.
- «Import» übernimmt die Inventur-Zählliste (Bereich, Artikel, Platz, Menge, Einheit, EKP) und zeigt vorher, was passiert.
- Neue Materialzeile: du siehst, was frei ist, und reservierst gleich. Beim Abschluss «Ausbuchen». Braucht das Cloud-Update.

## 1.3.16

- Lieferantenrechnungen einfach ins CRM ziehen (Rechnungen › Eingangsrechnungen): das CRM liest Rechnungssteller, Nummer, Betrag, MWST, Fälligkeit, Skonto, IBAN und Leistungsperiode.
- Die Datei heisst danach wie in Compta («20261106_Strassenverkehrsamt Kanton Aargau_2026-1511295_KIA EV9.pdf») und liegt in Administration › Compta › factures im Jahr der Leistung; Abgrenzungen werden angezeigt.
- Erich oder Chris geben frei (nie wer hochgeladen hat). Braucht das Cloud-Update.

## 1.3.15

- Kündigung erfassen: unter Einstellungen › Personen den letzten Arbeitstag und die Nachfolge eintragen. Danach erlischt der Zugang von selbst, die Daten bleiben, die Nachfolge übernimmt das Offene. Braucht das Cloud-Update.

## 1.3.14

- Wer was sieht, pro Person: alles sieht nur die Administration (Chris, Loris), alle anderen nur, was unter Einstellungen › Personen › «Bereiche je Person» angehakt ist.
- Rollen vom 2.11. eingetragen (Andy und José Projektleitung, Filipe Verkauf, Erich Buchhaltung, Davis Innendienst). Braucht das Cloud-Update.
- Dashboard startet wie im alten CRM: Person, Muri/Bulle, Zeitraum, fünf Zahlen, Offerten pro Tag, Tabellen «Muri · Bulle» und «Pro Person». Die Reiter bleiben dahinter.

## 1.3.13

- «Mein Tag» wie im alten CRM: alle Karten in einem Raster ohne Zwischentitel, leere Listen als Häkchen in «Nichts offen».
- Knöpfe oben «Aufgabe», «Dashboard», «Per E-Mail senden»; Systemstatus nur noch ohne Anmeldung.

## 1.3.12

- Die Seitenleiste ist wieder aufgebaut wie im alten CRM: Übersicht, Verkauf, Abwicklung mit den bekannten Namen (Leads, Dashboard, Bauplanung, Verträge, Aftersales), dazu «Team» mit Zeiterfassung, Fahrzeugen und Team & Ausweise.
- Aufgaben, Grossprojekte, Adressbuch, Spesen und Finanzen findest du oben im passenden Bereich. Der Ausgangskorb ist der Knopf neben der Glocke.
- Die Geschäftsleitung sieht in «Preise» wieder die internen Preise.

## 1.3.11

- Werkverträge: Das Dokument übernimmt die Positionen 1:1 aus der Offerte; bei Optionen kreuzt man an, was bestellt ist.
- Neu wählbar: Auftragsbestätigung ohne Unterschrift des Kunden. Dazu Kundenziele, Montagetermin und Bemerkungen.
- Vor dem Versand eine kurze Prüfliste, in der Akte der Stand des Auftrags bis zur Schlussrechnung.

## 1.3.10

- Einfacher und ruhiger: Oben stehen nur noch Suche, Assistent, Glocke und dein Kürzel. Sprache, Hilfe, Aktualisieren, Vollbild und PC/Handy findest du im Menü hinter deinem Kürzel.
- Der Posteingang zeigt nur noch den Arbeitsplatz; Absender-Regeln stehen unter Einstellungen.
- Mein Tag zeigt keine leeren Karten mehr, nur was wirklich ansteht.

## 1.3.8

- Nur noch, was wir besprochen haben: Funktionen, die nie abgesprochen waren, sind ausgeblendet (Daten bleiben erhalten).
- Finanzen ohne Zahllauf, Kontoauszug, MWST-Schätzung und Monatsabschluss; die Kontostände stehen unter Liquidität.
- Ausgangskorb ohne Serien und Brief-Rücklauf; Aufgaben wie im alten CRM (ohne Wiederholung, Teilschritte, Kommentare, Team-Sicht).
- Mein Tag ohne die Karten «Kunden warten auf Antwort» und «Wartet auf deine Freigabe».
- Offerten ohne Varianten, Rabatt-/Marge-Freigabe und automatische Chance; Einkauf ohne Lagerplatz, Inventur, Rüstliste, Rückgabe und Reklamationen.

## 1.3.7

- Jeder Knopf tut etwas Sichtbares: Das «i» neben dem Seitentitel zeigt die Erklärung jetzt auch beim Klick (auch am Handy).
- Wartungsverträge: Die Kacheln oben zeigen, welcher Filter gewählt ist; «Alle gelesen» erscheint nur, wenn es Ungelesenes gibt.
- «Filter» lässt sich auch zuklappen, wenn ein Filter gesetzt ist; Marketing springt direkt zu «Kosten zuordnen».

## 1.3.6

- Übersichtlicher: Seltene Filter liegen hinter «Filter» (Anfragen, Nachfassen, Kennzahlen, Projekte, Zeitplan); Kacheln mit 0 sind weg.
- Ruhiger: Hintergrund und Schatten gedämpft; «Mein Tag» zeigt volle Karten zuerst, überfällig zeigt das rote Datum.
- Weniger Klicks wie V234: Nachfassen direkt auf «Mein Tag», Rechtsklick-Schritte bei Leads, + Aufgabe und Änderungsverlauf in den Akten.
- Dateien und PDFs in der App ansehen, per Mail senden oder als ZIP laden; ganzer Outlook-Mailverlauf beim Kunden.
- Liquidität mit Nulllinie, Achse und tiefstem Stand.

## 1.3.5

- Fehler behoben: Nach «Mehr › …» mit einem Fenster liess sich die App manchmal nicht mehr anklicken.
- Am Handy: «nur» im Personen-Filter und Löschen in Glocke und Teilschritten sind jetzt erreichbar.
- Kurzzeichen statt technischer Namen in Zeiten, Baustelle heute, Planung und Pipeline; Ctrl K findet «Fehler melden» zuerst.
- Schneller: Kundenliste, Leads, Preisliste, Zeiterfassung und Marketing-Zielgruppe laden bis zu zehnmal schneller (nach dem Cloud-Update).

## 1.3.4

- Zuteilung wieder wie im alten CRM: Leads nach PLZ (Bulle Filipe, Muri Loris), Offerten an wer vor Ort war, Richtofferten an Andy.
- Service-Fälle gehen zuerst an Andy; er wählt in der Akte bei «Mitarbeiter wählen», wer übernimmt.
- Ausschreibungen: «Kontakt suchen» an Andy statt Loris; falsch Zugeteilte korrigiert (rückgängig in Einstellungen › Zuständigkeiten).

## 1.3.3

- Projekte: Leitstand neu mit Spalten Muri | Bulle (wie die Bauplanung), nach dem nächsten Bautag.
- Werk- und Wartungsverträge sind ein Eintrag «Verträge» mit Umschalter oben.
- Einstellungen › Personen: «Bereiche je Person» zeigt alle Personen mit Häkchen je Bereich.
- Leads und Offerten öffnen dort, wo man zuletzt war; Seitenleiste ruhiger (dunkle Bildlaufleiste, Apps als Reihe).

## 1.3.2

- Grossprojekte: nur noch Projekte, die für Kunde, Youdera und uns passen; Dächer mit bestehender Solaranlage fallen weg.
- Grossprojekte: neuer Block «Warum und wie» mit Verkaufsblatt, Grundbuch-Link und Youdera-Prüfung (Ampel).
- Grossprojekte: Ladefehler werden angezeigt statt «Nichts zu prüfen».

## 1.3.1

- Rechtsklick in den Listen (am Handy lange drücken): Google Maps, Anrufen, E-Mail, Kundenakte, bei Leads auch Terminblatt.
- Abgeschnittene Texte zeigen beim Darüberfahren den ganzen Text; neuer Knopf PC/Handy oben.
- Outlook-Mails (.msg) lassen sich bei «Anfragen holen» einlesen.

## 1.3.0

- Neues Aussehen wie V234: Glasoptik, Seitenleiste mit Apps (Website, Eturnity, AbaNinja, Leads, Akquise, Messe).
- Neue Knöpfe oben: Vollbild (F11) und Aktualisieren.

## 1.2.1

- Automationen: die Übersicht öffnet wieder, auch wenn schon Automationen gelaufen sind.

## 1.2.0

- Neu: Zeiterfassung und Abwesenheiten (Stempeln, Saldo, Ferienkonto, Antrag und Bewilligung).
- Rechnungen aus AbaNinja erscheinen im CRM, der «Abgleich AbaNinja» übernimmt sie.
- Assistent kennt mehr Bereiche: Posteingang nach Dringlichkeit, Lager, Fahrzeuge, Geräte, Kampagnen und Nachträge.
- Anhänge aus dem alten CRM hängen richtig beim Kunden.
- Übersichtlicher: leere Felder in allen Akten erst nach «+ weitere Angaben».
- SMS-Wächter prüft nach abgelehnten Zugangsdaten nur noch einmal pro Tag.

## 1.1.1

- Fenster scrollt nicht mehr unter die App ins Leere, auch nicht in der Desktop-App.
- Download-Seite work.dimension-solaire.ch/download öffnet sich immer, auch ohne Anmeldung.
- Neues App-Symbol erscheint auch im Browser-Tab.
- Baustelle: jede Zeit hat ein Ziel (Projekt, Service-Fall oder intern), das Team stempelt gemeinsam, ein Rapport pro Team, Foto des Tages mit Erinnerung.
- Baustelle am Handy einfacher: weniger Reiter für die Montage.
- Übersichtlicher: Seitenleiste in kleinen Gruppen, höchstens sechs Reiter, Knöpfe unter «Mehr», Filter und Kacheln ohne Nullen, leere Felder erst beim Bearbeiten.
- Dienst-Wächter: neue Glocke bei anderem Grund, klarer Text bei abgelehnten SMS-Zugangsdaten.

## 1.1.0

- Desktop-App: startet automatisch mit Windows (ausschalten unter «Mein Konto»), kein Leer-Scrollen mehr, neues App-Symbol in Fenster, Taskleiste, Browser-Tab und auf dem Handy.
- Anmeldung: Sprachwahl DE/FR wirkt auch auf der Anmeldeseite; Rollen mit Zusätzen Geschäftsleitung und Administration, Registrier-Link für neue Mitarbeitende.
- Mein Tag: verschieben mit Grund, Freigaben, Team heute, Wochenziele und Wetter auf den Baustellen.
- Anfragen & Leads: «Zu tun» mit 15-Minuten-Uhr, 6 Schritte, Lead-Akte als ganze Seite, Website-Anfragen kommen direkt als Lead, Termin-Link für Kunden.
- Kunden: Kundenakte als ganze Seite mit Betreuer, Rechnungsangaben und Ansprechpersonen; Doppelte zusammenführen.
- Offerten: Arbeitsvorrat nach Phase, Offert-Akte als ganze Seite, Nachfassen nach Plan, Freigabe bei Rabatt oder Marge, Stückliste aus Eturnity, Auswertung.
- Preise: Preislisten einlesen, Kalkulation mit Freigabe.
- Projekte: Leitstand, «Meine Woche», Projekt-Akte als ganze Seite, Mängel und Beteiligte.
- Baustelle & Rapporte: Teamzeit, Pflichtfotos, Sicherheits-Check, Meldungen, «Baustellen heute» und Auswertung für die Leitung.
- Service & Garantie: Einsatz mit Team, Anlage-Akte und Ablauf am Handy; Wartung: Inspektionen planen, auch für Kunden ohne Vertrag.
- Einkauf: Leitstand, Sammelbestellung, Freigabegrenze, Auftragsbestätigung, Rechnungsabgleich, Lagerplatz, Rüstliste, Rückgabe und Inventur.
- Rechnungen: Übersicht für alle Rollen, Mahnlauf mit Freigabe, Eingangsrechnungen mit Visum, Kundenangaben werden übernommen.
- Finanzen für GL und Buchhaltung: Cockpit, Zahllauf, Konten, MWST, Marge und Monatsabschluss.
- Spesen: Prüfen, Rückfrage, Kilometer, Auszahlungsläufe und Abgleich der Firmenkarte.
- Aufgaben: nach Fälligkeit gruppiert, Schnelleingabe («morgen @LP !»), Teilschritte, Kommentare, Vertretung.
- Posteingang als Arbeitsplatz: Zurückstellen, Warten auf Kunde, Notizen mit @, Absender-Regeln, ältere Mails nachgeholt.
- Ausgangskorb als Werkbank mit Erinnerung; Marketing mit Übersicht, Kalender, Kampagnen und Öffnungen/Klicks; Social Media je Sprache.
- Ausschreibungen von der Submission bis zum Zuschlag mit Fristen und Nachweisen; Grossprojekte mit Pipeline bis zum Vertrag, Potenzialanalyse und Besichtigung am Handy.
- Kennzahlen je Rolle mit Zielen, Vergleich, Prognose und Monatsbericht.
- Team & Ausweise: «Heute», Kurse mit Antrag und Bewilligung, Pflicht-Ausweise je Tätigkeit; Personal-Akte mit Privatadresse, Notfall und Pensum.
- Fahrzeuge & Geräte: Zu erledigen, Fahrzeug-Akte, Belegung von Hand, Schäden, Kosten, QR-Etiketten.
- Adressbuch für Geschäftspartner mit UID-Suche und Netzbetreiber-Verzeichnis.
- Einstellungen an einem Ort, Firmen-Einstellungen nur Administration.
- Überall löschen: Einträge gehen in den Papierkorb und lassen sich wiederherstellen.
- Kurzzeichen je Person (z. B. CR, LP) in allen Bereichen; Filter mit Häkchen und Spaltenwahl.
- Assistent: Fragen ans CRM, Aufträge und Dokumente lesen, mit Verlauf (Ctrl+J).
- Handbuch: ein Kapitel pro Bereich, Hilfe mit F1; «Fehler melden» jetzt mit Fotos und Screenshots.
- Automationen: Schutz für Kunden (Versandfenster, Pause), Übersicht, Geplant und Probelauf.

## 1.0.0

- Start von Dimension Work für das ganze Team: Kunden, Anfragen, Offerten, Projekte, Baustelle, Rechnungen und alles Weitere an einem Ort, am PC und am Handy.
- Neu dabei: Posteingang mit Antwortfristen, Dateiablage in SharePoint, Werkvertrag nach Vorlage Muri und feste Zuständigkeiten für Leads.
- Anmeldung mit dem Microsoft-Firmenkonto oder mit einem Code per Mail (von noreply@dimension-solaire.ch).
- Etwas stimmt nicht? Oben rechts «?» › «Fehler melden».

## 0.17.0

- Neu «Fahrzeuge & Geräte»: MFK, Service und Kilometer der Fahrzeuge, Prüftermine von Absturzsicherungen, Leitern und Messgeräten, wer was hat. Am Handy: Eintrag erfassen und «An mich» übergeben.
- Neu «Team & Ausweise»: wer darf was (Kurse und Ausweise, Pflicht je Rolle) und die eigene Personal-Akte mit Notfallkontakt.
- Fristen melden sich rechtzeitig als Aufgabe und in der Glocke (30 Tage vorher, Ausweise 60 Tage); auf «Mein Tag» gibt es die Karte «Fristen».

## 0.16.0

- Desktop-App für Windows mit automatischen Updates: Neue Versionen erscheinen oben als «Update», installiert wird erst nach deinem Klick.
- Datensicherung wie bisher um 12:00 und 16:00, mit Kopie in SharePoint, herunterladen und wiederherstellen (Administration).
- «Erste Schritte» im Handbuch: Installieren, Anmelden und die wichtigsten Abläufe auf einer Seite, zum Ausdrucken.
