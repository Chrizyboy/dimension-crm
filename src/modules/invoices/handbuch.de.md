---
stand: 2027-01-02
rollen: buchhaltung, projektleitung, geschaeftsleitung
---

# Rechnungen

Rechnungen aus dem Zahlungsplan eines Projekts (Anzahlung, Montage, Schlussrechnung mit Nachträgen), aus Service-Rapporten, aus Wartungsverträgen oder frei. Hier wird gestellt, an AbaNinja übergeben oder per Mail mit QR-Zahlteil gesendet, Zahlungen erfasst und gemahnt.

## Wer arbeitet hier {#wer}

- **Buchhaltung (Recht Finanzen)**: stellen, Zahlungen, Mahnungen, Abgleich mit AbaNinja; Firmenangaben nur lesen.
- **Projektleitung**: sieht im Reiter **Zu verrechnen**, welche Tranche fällig ist, und legt Entwürfe an. Gibt das Erstvisum für Entwürfe ihrer Projekte.
- **Geschäftsleitung**: Übersicht über Offenes und Überfälliges.
- **Projektleitung und Verkauf**: sehen im Reiter **Meine Projekte** den Zahlungsstand ihrer Projekte (nur lesen). Die Projektleitung löst bei erreichtem Meilenstein **Verrechnen auslösen** aus und gibt das Erstvisum für Eingangsrechnungen.
- **Freigabe-Person Mahnlauf (Chris)**: gibt Erinnerungen und Mahnungen frei. Sonst geht nichts hinaus.

## So geht's {#so}

### Eine fällige Tranche verrechnen

1. Reiter **Zu verrechnen**. Oben stehen die **Tranchen aus dem Zahlungsplan**, fällige zuerst, darunter kostenpflichtige **Service-Rapporte**.
2. Bei der Zeile **Rechnung erstellen**. Der Entwurf übernimmt Kunde, Projekt, Betrag und Text.
3. Positionen prüfen, dann weiter wie unten «Eine Rechnung stellen und senden».

### Eine neue Rechnung von Hand

1. Reiter **Aus dem CRM**, **Neue Rechnung**, Kunde wählen.
2. **Vorlage** wählen: **Anzahlung (30 %)**, **Montage (60 %)**, **Schlussrechnung (Rest mit Nachträgen)**, **Gesamtbetrag (100 %)**, **Wartungsvertrag** oder **Freie Rechnung**.
3. **Entwurf anlegen**. Im Entwurf lassen sich Zeilen ändern und ergänzen.

### Das Erstvisum geben (Projektleitung)

1. Auf [Mein Tag](kapitel:today) die Karte **Rechnungen zum Visum** öffnen.
2. Rechnung anklicken: Positionen, Menge und Betrag prüfen.
3. Stimmt alles: **Erstvisum geben**. Sonst unter **Korrektur für die Buchhaltung** schreiben, was nicht stimmt, und **Korrektur melden**.
4. Die Buchhaltung bekommt eine Glocke und sieht im Entwurf, wer visiert hat.

### Eine Rechnung stellen und senden

1. Entwurf öffnen, **Stellen**. Eine Rückfrage zeigt, was auffällt (Betrag weicht vom Zahlungsplan ab, noch ohne Erstvisum, keine IBAN oder MWST-Nummer). Erst jetzt bekommt sie die Nummer (R2026-001 …) und das Fälligkeitsdatum. Danach ist sie fest. Eine Rechnung mit negativem Total lässt sich nicht stellen.
2. Normaler Weg: **An AbaNinja**. Die Rechnung liegt dort als Entwurf mit QR-Rechnung, versendet wird aus AbaNinja.
3. Rückfall: **Per Mail**. Das PDF mit QR-Zahlteil liegt mit der Mail im [Ausgangskorb](kapitel:outbox) und geht erst nach Freigabe raus. Fehlen in Einstellungen › Firmen & Bank die IBAN oder die MWST-Nummer, ist **Per Mail** gesperrt.

### Eine Zahlung erfassen

1. Meistens nichts zu tun: **Abgleich AbaNinja** holt die Zahlungen und setzt den Stand.
2. Von Hand: Rechnung öffnen, **Zahlung erfassen**, Betrag und **Eingang am** (nicht in der Zukunft, Betrag über 0). Mehr als offen geht nur mit Häkchen; die Akte zeigt dann **Überzahlt**. Eine falsche Zahlung über den Papierkorb daneben entfernen; das steht im Verlauf.
3. Teilzahlung? Der Rest bleibt offen, Stand **Teilbezahlt**.

### Mahnen

1. Filter **Überfällig**, Rechnung öffnen, **Mahnen**.
2. Stufe und neue Frist prüfen, **Vorschau** ansehen, **… Mahnung setzen**.
3. Die Mahnung als PDF per Mail über den Ausgangskorb schicken.

### Verrechnen auslösen (Projektleitung)

1. Reiter **Meine Projekte**. Bei jeder Tranche steht, ob der Meilenstein erreicht ist.
2. Bei **Meilenstein erreicht** auf **Verrechnen auslösen** klicken. Erst jetzt entsteht der Entwurf.
3. Die Buchhaltung bekommt eine Glocke, prüft und stellt die Rechnung.

### Den Mahnlauf freigeben (montags)

1. Jeden Montag bereitet Halora Work den Reiter **Mahnlauf** vor: Erinnerung, 1. bis 3. Mahnung oder übersprungen mit Grund (Mahnsperre, Zusage, schon im Ausgangskorb, Reklamation).
2. Die Freigabe-Person wählt die Zeilen (**Alle wählen**) und klickt **… freigeben**.
3. Mails gehen über den Ausgangskorb, für die Post öffnet sich das PDF zum Drucken.

### Eingangsrechnungen visieren

1. Reiter **Eingangsrechnungen**. Sie kommen mit dem **Abgleich AbaNinja** oder über **Rechnung erfassen**.
2. Die Projektleitung prüft gegen die Bestellung und klickt **Visum geben** oder **Ablehnen** mit Grund.
3. Ab CHF 5'000 oder ohne Bestellung braucht es zusätzlich das Visum der Geschäftsleitung. Danach steht sie auf **Zur Zahlung bereit**; bezahlt wird in AbaNinja.

### Eine Lieferantenrechnung hochladen (alle)

1. Reiter **Eingangsrechnungen**. Das PDF (Scan vom Brief oder aus der Mail) oder ein Foto in das Feld **Rechnung hierher ziehen oder auswählen** ziehen. Mehrere gehen nacheinander.
2. Halora Work liest die Rechnung: Rechnungssteller, Rechnungsnummer, Datum, Grund, Betrag, MWST, Fälligkeit, Skonto, IBAN, Referenz und die Leistungsperiode. Alles prüfen, bei Bedarf korrigieren, **PDF ansehen** zum Vergleichen.
3. Unten stehen der Dateiname (z. B. «20261106_Strassenverkehrsamt Kanton Aargau_2026-1511295_KIA EV9.pdf»), der Ablageort in SharePoint und, falls nötig, der Hinweis **Abgrenzung** mit dem Betrag je Jahr.
4. **Zur Freigabe**. Erich und Chris bekommen eine Glocke.

### Eine hochgeladene Rechnung freigeben (Erich oder Chris)

1. Glocke oder Reiter **Eingangsrechnungen**, Filter **Meine Visa**. Rechnung öffnen, mit **Beleg öffnen** vergleichen, bei Bedarf **Ändern**.
2. **Freigeben**, oder **Ablehnen** mit Grund (die Person, die hochgeladen hat, bekommt eine Glocke). Eine Freigabe reicht, aber nie von der Person, die hochgeladen hat.
3. Danach steht sie auf **Zur Zahlung bereit**; bezahlt wird in AbaNinja.

### Rechnungsadresse, Mahnsperre, Zusage, Ausbuchen

1. Rechnung öffnen, **Angaben ändern**: abweichende Rechnungsadresse, Mail für Rechnungen, Referenz des Kunden, Versand.
2. Hat der Kunde in der [Kundenakte](kapitel:customers) eine Rechnungsadresse, Rechnungs-Mail oder Zahlungsfrist, übernimmt jede neue Rechnung sie automatisch.
3. **Mahnsperre** (mit Grund) oder **Zahlungszusage** halten den Mahnlauf an. **Ausbuchen** schliesst einen kleinen Rest (Rundung, Skonto, Kulanz, Verlust).

### Eine Rechnung stornieren

1. Gestellte Rechnung öffnen, **Stornieren**, Grund angeben. Sie bleibt mit dem Grund sichtbar.
2. Ein Entwurf wird mit **Entwurf löschen** in den Papierkorb gelegt.

### Firmenangaben pflegen

1. Reiter **Firmen & Einstellungen**: Adresse, MWST-Nr., IBAN, Bank und Zahlungsfrist je Standort (Muri GmbH, Bulle Sàrl).
2. Dort auch **Mahnfrist (Tage)** und **Stundensatz Service** für Rechnungen aus dem Rapport.

## Stände {#staende}

- **Entwurf**: noch änderbar, ohne Nummer.
- **Gestellt**: Nummer und Fälligkeit stehen, Inhalt ist fest.
- **Teilbezahlt**: ein Teil ist bezahlt.
- **Bezahlt**: vollständig bezahlt. Die Tranche im Zahlungsplan gilt als bezahlt.
- **Storniert**: fällt weg, der Grund steht dabei.
- **Überfällig** und **1. bis 3. Mahnung** stehen zusätzlich als Hinweis.

## Läuft automatisch {#automatisch}

- Mit der Zahlung setzt Halora Work den Zahlungsplan und den Fahrplan im [Projekt](kapitel:projects).
- Jahresrechnungen der [Wartungsverträge](kapitel:contracts) entstehen 30 Tage vorher als Entwurf.
- Die Anzahlungsrechnung kann direkt am [Werkvertrag](kapitel:workcontracts) entstehen.

- Jeden Montag bereitet Halora Work den Mahnlauf vor; hinaus geht er erst nach der Freigabe.
- Neue Rechnungen übernehmen Rechnungsadresse, Rechnungs-Mail und Zahlungsfrist des Kunden.
- Hochgeladene Rechnungen legt Halora Work innert Minuten in SharePoint ab, bei Dimension Solaire in **Administration › Compta › factures <Jahr>**, bei einem anderen Mandat nur, wenn dafür ein eigener Ordner eingetragen ist (sonst steht in der Akte «wird nicht in SharePoint abgelegt»), Jahr der Leistungsperiode (Verkehrssteuer 2027 kommt zu 2027, auch wenn die Rechnung von 2026 ist). Wird der Name oder das Jahr später korrigiert, benennt es die Datei um oder verschiebt sie.
- Nach der Freigabe geht das PDF an AbaNinja, sobald unter Einstellungen › **Firmen & Bank** im Feld **Beleg-Adresse AbaNinja (DeepBox)** eine Adresse steht. Kommt die Rechnung mit dem Abgleich zurück, verknüpft Halora Work sie über Nummer und Betrag statt sie doppelt anzulegen.
- **Abgleich AbaNinja** (jede Nacht und auf Klick) übernimmt auch Rechnungen, die direkt in AbaNinja gestellt wurden, mit Nummer, Betrag und Zahlungsstand von dort. Der Kunde wird über die Verknüpfung mit AbaNinja oder die gleiche Kundennummer gefunden, das Projekt über die Projektnummer im Titel. Entwürfe aus AbaNinja kommen nicht. Für diese Rechnungen startet keine Automation; gemahnt wird weiter in AbaNinja.

## Regeln {#regeln}

- Nummer, Fälligkeit, Zahlungsstand, Mahnstufen und Storno setzt nur Halora Work, nie von Hand.
- Eine gestellte Rechnung wird nicht geändert, sondern storniert und neu erstellt.
- Gesendet wird nur über AbaNinja oder den Ausgangskorb mit Freigabe.
- Firmenangaben und Einstellungen ändert nur die Administration, auch unter Einstellungen › **Firmen & Bank**. Die Buchhaltung sieht sie zum Lesen.
- Erinnerungen und Mahnungen gibt nur die Freigabe-Person frei.
- Halora mit Kundenportal: Der Kunde sieht dort seinen Zahlungsplan und jede gestellte Rechnung mit «offen» oder «bezahlt». Entwürfe, Stornos und Mahnstufen sieht er nie. Bezahlt steht bei ihm erst, wenn die Zahlung hier verbucht ist, darum den Abgleich aktuell halten.
- Hochgeladene Lieferantenrechnungen gibt Erich oder Chris frei (eine Freigabe reicht, nie die Person, die hochgeladen hat). Wird eine freigegebene Rechnung geändert, braucht sie wieder die Freigabe.
- Eingangsrechnungen: Erstvisum Projektleitung, Zweitvisum Geschäftsleitung ab CHF 5'000 oder ohne Bestellung.
- Verrechnen auslösen darf nur der zuständige Projektleiter, und erst wenn der Meilenstein erreicht ist.

## Häufige Fragen {#fragen}

### Der Kunde hat bezahlt, die Rechnung ist trotzdem offen.

**Abgleich AbaNinja** ausführen. Kommt nichts, die Zahlung von Hand erfassen.

### Eine Rechnung aus AbaNinja fehlt.

**Abgleich AbaNinja** ausführen. Meldet er Rechnungen ohne passenden Kunden, in der Kundenakte **In AbaNinja suchen** wählen und den Kunden verknüpfen, dann nochmals abgleichen. Entwürfe aus AbaNinja erscheinen erst, wenn sie dort gestellt sind.

### Die IBAN wird nicht angenommen.

Die Prüfziffer stimmt nicht. IBAN Ziffer für Ziffer mit dem Bankauszug vergleichen.

### Wie komme ich zu einer Liste für den Treuhänder?

Filter setzen und **Liste exportieren** (CSV).

## Neu {#neu}

- 02.01.2027: Lieferantenrechnungen von Halora kommen nicht mehr in den Ordner von Dimension Solaire. Sie bleiben in Halora Work und gehen wie bisher an AbaNinja; in SharePoint erst, wenn für Halora ein Ordner eingetragen ist. Die Akte zeigt den richtigen Ordner.
- 02.01.2027: Die Aufgabe «… prüfen und stellen» erledigt sich von selbst, sobald die Rechnung gestellt ist und kein weiterer Entwurf des Projekts offen ist.
- 01.01.2027: Wer Halora-Rechnungen freigibt, steht jetzt mit Namen da (auch bei Lieferantenrechnungen, Zweitvisum und Mahnlauf). Wer nicht freigeben darf, drückt im Dialog **Zur Freigabe geben**; die Freigebenden bekommen eine Glocke. Eine gestellte Halora-Rechnung stornieren nur die Freigebenden. Ist niemand eingetragen, geben die Personen der Geschäftsleitung frei. Zahlungserinnerung, Mahnung und Rechnungs-Mail beginnen mit dem Namen des Kunden und enden mit Ihrem Namen und der Firma; eine Mail mit einem leeren Platzhalter lässt sich nicht mehr freigeben.
- 01.01.2027: Halora, sobald das Kundenportal eingeschaltet ist: Eine Rechnung steht im Portal erst, wenn sie **versendet** ist (an AbaNinja übergeben oder per Mail aus dem Ausgangskorb gesendet). Nur **Stellen** genügt nicht: Bis dahin heisst die Rate beim Kunden «Wird später verrechnet».
- 01.01.2027: Halora, sobald das Kundenportal eingeschaltet ist: Der Kunde sieht unter **Zahlungen und Rechnungen** seinen Zahlungsplan (jede Rate mit «folgt», «offen, zahlbar bis» oder «bezahlt am») und seine übrigen Rechnungen. **Rechnung öffnen** gibt es dort, wenn das PDF hier abgelegt ist (nach **Per Mail** oder bei der Anzahlungsrechnung zum Werkvertrag). Das Portal mahnt nicht, Mahnungen laufen weiter über den Mahnlauf.
- 01.01.2027: **Stellen** fragt nach und zeigt Abweichungen; ist der Meilenstein der Rate (z. B. «nach IBN») noch nicht erreicht, geht es nur mit dem Häkchen **Trotzdem stellen**. Die Rate im Zahlungsplan übernimmt danach die Zahlungsfrist der Rechnung. Ohne Bankname steht im PDF nur die IBAN, die MWST-Nummer ohne doppeltes «MWST». Keine negativen Rechnungen und nichts aus einem stornierten Werkvertrag. Zahlungen von Hand nur über 0 und nicht in der Zukunft; zu viel nur mit Häkchen, sichtbar als **Überzahlt**. **Zahlung entfernen** mit Rückfrage, Entfernen und Storno stehen im Verlauf. **Per Mail** ist ohne IBAN oder MWST-Nummer gesperrt. Entwürfe aus dem Zahlungsplan heissen nach der Reihenfolge der Raten (letzte = Schlussrechnung). Ist die Liste leer, öffnet ein Knopf **Zu verrechnen**. **Neue Rechnung** warnt, wenn das Projekt noch offene Raten im Zahlungsplan hat. Im PDF steht die Kundennummer wie überall (K0010), die MWST-Zeile heisst «MWST 8.1 %» und der Titel steht nicht mehr doppelt. Oben stehen **Zu verrechnen** und **Mahnlauf** mit Anzahl, ein Klick öffnet den Reiter. Die nächste Mahnstufe geht erst, wenn die Frist der letzten abgelaufen ist (nach der Zahlungserinnerung 10 Tage). **Stellen** geht erst, wenn geänderte Positionen gespeichert sind. Die Rechnungs-Mail endet mit Ihrem Namen und der Firma und spricht vom «QR-Zahlteil». Eine Zahlung mehr als ein Jahr vor dem Rechnungsdatum wird abgewiesen. Im Mandat Halora geben nur Chris oder Andy Rechnungen frei (**Freigeben und stellen**); danach liegt das PDF im Halora-Stil bei der Rechnung und sie geht von selbst an das AbaNinja von Halora. Hochgeladene Lieferantenrechnungen geben ebenfalls Chris oder Andy frei, dann gehen sie an die Beleg-Adresse von Halora (Reiter **Firmen & Einstellungen**). Die Rechnung zwischen Anzahlung und Schluss heisst neu **Zwischenrechnung**; bei vier Raten sind es zwei, «1. Zwischenrechnung» und «2. Zwischenrechnung». Beim Stellen der Schlussrechnung steht, wie viele Mängel im Projekt noch offen sind.
- 01.01.2027: Im Mandat Halora ist der Filter **Bulle** ausgeblendet.
- 30.12.2026: Im Mandat Halora heisst die Firma auf Rechnungen **Halora Energie AG**, und das PDF (**PDF**, **Per Mail**, Mahnung) steht auf dem Halora-Briefblatt wie die Akontorechnung für Hünenberg: Schriftzug oben links, Kasten **Rechnung an**, Positionen als Tabelle, QR-Zahlteil unten. **Abgleich AbaNinja** übernimmt bei Rechnungen, die direkt in AbaNinja gestellt wurden, jetzt auch die Positionen, wenn sie auf den Rappen zum Total passen; sonst bleibt wie bisher eine Zeile mit dem Total. So erscheint auch eine AbaNinja-Rechnung über **PDF** im Halora-Format. Schon übernommene Rechnungen ändern sich nicht. Bei Dimension Solaire bleibt das PDF gleich.
- 29.12.2026: Im Mandat Halora tragen neue Rechnungen die Firma Halora Energie. Rechnungen, die vor dem Umzug von Dimension Solaire gestellt wurden, erscheinen wieder in der Liste und behalten ihre Firma. Entwürfe wurden auf Halora Energie umgestellt.
- 03.12.2026: Neues Feld **Beleg-Adresse AbaNinja (DeepBox)** unter Einstellungen › Firmen & Bank. Freigegebene Lieferantenrechnungen gehen als PDF dorthin.
- 03.12.2026: Reiter wie im alten CRM: **Aus dem CRM** und **AbaNinja**, dahinter **Eingangsrechnungen**. Filter wie V234: **Alle · Muri · Bulle** und **Geplant · Gestellt · Überfällig · Bezahlt** (nochmals klicken zeigt wieder alle). Finanzen ist wieder ein eigener Punkt in der Leiste, Spesen stehen unter Mein Tag.
- 02.12.2026: Oben in der Akte steht die Kette **Kunde › Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service**. Jeder Teil öffnet seine Akte mit einem Klick, noch fehlende Schritte stehen gestrichelt dahinter.
- 27.11.2026: Lieferantenrechnungen als PDF hineinziehen: Halora Work liest sie, benennt die Datei, legt sie in Compta ab, zeigt Abgrenzungen und schickt sie zur Freigabe an Erich oder Chris.
- 04.11.2026: **Abgleich AbaNinja** übernimmt auch Rechnungen, die direkt in AbaNinja gestellt wurden; die Meldung zeigt, wie viele gelesen und übernommen wurden und welche keinen Kunden haben.
- 03.11.2026: Rechnungsadresse, Rechnungs-Mail und Zahlungsfrist aus der Kundenakte gelten für neue Rechnungen.
- 03.11.2026: Übersicht, Mahnlauf mit Freigabe, Meine Projekte mit Verrechnen auslösen, Eingangsrechnungen mit Visum, Mahnsperre, Zusage und Ausbuchen.
- 03.11.2026: Von Hand erfasste Lieferantenrechnungen (noch nicht bezahlt) «In den Papierkorb», mit Rückfrage und «Rückgängig»; gestellte Rechnungen werden storniert. Zurückholen unter Papierkorb (Menü oben rechts).
- 03.11.2026: Erstvisum der Projektleitung vor dem Stellen.
- 03.11.2026: Firmenangaben und Einstellungen der Rechnungen ändert nur noch die Administration; auch unter Einstellungen › Firmen & Bank.
- 31.10.2026: Das Rechnungs-PDF wird auch für die Anzahlungsrechnung am Werkvertrag gebraucht.
- 31.10.2026: Suche und Detailfenster einheitlich wie in allen Bereichen.
- 22.10.2026: Rechnungen mit Zu verrechnen, Mahnen, Zahlungen und PDF mit QR-Zahlteil.
