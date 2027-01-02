---
stand: 2027-01-02
rollen: innendienst, verkauf, geschaeftsleitung
---

# Offerten

Hier wird aus einem Lead eine Offerte: der Innendienst arbeitet sie aus, der Aussendienst prüft, der Kunde erhält sie, und danach wird nachgefasst, bis er zu- oder absagt. Bei Zusage geht es mit **Auftrag erstellen** zum Werkvertrag. Geplant wird in Eturnity, die Werte kommen per PDF in Halora Work.

## Wer arbeitet hier {#wer}

- **Innendienst**: arbeitet neue Offerten aus (Standard Andy, Chris unterstützt).
- **Verkauf**: prüft, fasst nach und hält den Entscheid fest.
- **Geschäftsleitung**: Übersicht Muri und Bulle.

## So geht's {#so}

### Den Arbeitsvorrat lesen

1. **Arbeitsvorrat** zeigt jede Offerte als Karte in ihrer Phase, von «Zu offerieren» bis «Gewonnen». **Offerten** öffnet beim ersten Mal mit **Neue Offerten** (wie im alten CRM), danach mit der Ansicht, in der du zuletzt warst.
2. Rote und orange Hinweise zuerst: überfällig (Termin länger als 5 Arbeitstage her), Nachfassen fällig, Rückfrage.
3. Karte anklicken: die Offerte öffnet als ganze Seite mit Schritten, der Liste **Bis zum Vertrag** und dem nächsten Schritt.

### Eine neue Offerte ausarbeiten

1. Reiter **Neue Offerten** öffnen. Dort stehen alle Leads mit Stand «Offerte in Arbeit».
2. Zeile anklicken und **Bearbeiten** wählen. Die anderen sehen jetzt «In Bearbeitung von …».
3. Anlage in Eturnity planen und das PDF unter **PDF-Werte übernehmen** hineinziehen. Datum, Betrag, kWp, Batterie und die **Stückliste** (alle Positionen der Detailkosten) füllen sich selbst. Richtofferten ohne Eturnity: im Eintrag **Richtofferte erstellen**. Halora Work rechnet aus Dachfläche (sonnendach.ch), Verbrauch und den Preisen aus Eturnity (Preisliste, sonst jüngste Offerte) Module, Wechselrichter, Speicher, Zeilen mit «Warum», Förderung und Bandbreite. Angaben anpassen, **PDF ansehen**, Checkliste abhaken, **Offerte anlegen**: die Offerte entsteht bei diesem Lead mit dem PDF und öffnet sich zum Senden. Schon in Eturnity geplant? Das PDF unter **Richtofferte schnell** ablegen. Fasst Eturnity die Unterkonstruktion zu «K2 Systems» zusammen, danach den **K2-Base-Bericht** hineinziehen und **Auf den Greiferzettel übernehmen**.
4. Fehlt eine Angabe vom Aussendienst: **Rückfrage** mit der Frage unter **Was fehlt noch?**.
5. Fertig: **Zur Prüfung** an den Aussendienst.

### Die Offerte senden

1. Nach dem Okay die Offerte öffnen und **Per Mail senden** wählen. Der Text ist in der Sprache des Kunden, das PDF der Offerte ist angehängt. Ohne angekreuztes PDF geht die Mail nicht weg.
2. Die Mail liegt im [Ausgangskorb](kapitel:outbox) und geht nach deiner Freigabe raus. Sobald sie gesendet ist, steht die Offerte von selbst auf «Versendet» und das Nachfassen läuft.
3. Wurde sie anders verschickt (Post, persönlich): **Versendet** setzen.

### Nachfassen

1. Reiter **Nachfassen** oder Karte mit «Nachfassen fällig»: oben steht, was heute fällig ist.
2. Kunde anrufen. Nicht erreicht: **Nicht erreicht**, in 2 Arbeitstagen kommt die Offerte wieder.
3. Erreicht: **Ergebnis** wählen (vergleicht, interessiert, neue Version, später, Ja, Nein). Das nächste Nachfassen setzt Halora Work nach Plan (Tag 3, 10, 21, 30 nach dem Senden). Bei **Ja** geht es direkt zum Werkvertrag.
4. Mit **Mit KI schreiben** entsteht bei Bedarf eine Nachfass-Mail, die du prüfst und freigibst.

### Die Nachfass-Liste filtern

1. Oben stehen Fällig, Heute, In 14 Tagen, Offen, **Ø fällig seit** und **Über 180 Tage**.
2. Filtern nach Standort, **Fällig seit** (auch **Bald fällig**), **Betrag** ab 10'000, 25'000 oder 50'000; die Suche oben gilt für alle Reiter.
3. Darunter die Personen mit Anzahl: ein Klick zeigt nur ihre Offerten, **Meine** nur deine.
4. Unter **⋯** je Zeile: **Nicht erreicht**, **Nachfass-Mail** (fertiger Text in der Sprache des Kunden, das nächste Nachfassen rückt 5 Arbeitstage nach hinten), **Bereits verbaut**, **Zurück zur Offerte**.

### Den Entscheid festhalten

1. Offerte öffnen, **Entscheid**.
2. **Gewonnen**: weiter mit **Auftrag erstellen** im Kapitel [Werkverträge](kapitel:workcontracts).
3. **Verloren**: Grund der Absage wählen. **Vertagt**: Grund und neues Datum.

### Eine überarbeitete Version erfassen

1. Offerte öffnen, **Neue Version**, neues PDF hineinziehen und kurz notieren, was geändert wurde.
2. Betrag und kWp müssen grösser als 0 sein, sonst steht am Feld, was fehlt.
3. **Als aktuelle Offerte übernehmen** übernimmt die Werte. Als gesendet gilt die Offerte damit nicht, das tut nur **Versendet**. Ist sie schon versendet, beginnt das Nachfassen am ersten Tag des Plans neu.
4. Alle Versionen bleiben unter **Versionen** sichtbar.

### Die Offerte fürs Kundenportal freigeben (Halora)

Der Abschnitt **Kundenportal** in der Offert-Akte erscheint erst, wenn das Portal für Halora eingeschaltet ist.

1. Offerte öffnen, rechts im Abschnitt **Kundenportal** auf **Fürs Portal freigeben**.
2. Das PDF wählen, genau so, wie der Kunde es sehen soll (die Offerte aus Eturnity), und bestätigen.
3. Der Kunde sieht diese Fassung in seinem Portal, annehmbar bis zum Datum **Gültig bis** der Offerte.
4. Ändert sich etwas: **Neue Fassung freigeben**. Die bisherige Fassung wird dabei von selbst zurückgezogen.
5. Soll der Kunde die Offerte nicht mehr sehen: **Zurückziehen** und den Grund eintragen.

### Den Kunden im Portal Optionen wählen lassen (Halora)

Hat die Eturnity-Offerte **optionale Komponenten** (zum Beispiel einen grösseren Speicher oder eine Ladestation), kann der Kunde sie im Portal selbst dazu wählen. Er sieht sofort den neuen Preis. Seine Auswahl ist ein Wunsch, keine Bestellung.

1. Zuerst die Offerte **Fürs Portal freigeben** (oben).
2. Darunter im Abschnitt **Auswahl im Portal** stehen die optionalen Komponenten mit dem Kundenpreis.
3. Bei einer Komponente **Regeln ändern** aufklappen und ankreuzen: **Der Kunde kann das nur wählen, wenn er auch eines davon wählt**, zum Beispiel Notstrom nur mit einem Speicher. **Der Kunde kann das nie zusammen wählen mit**, zum Beispiel Ladestation und Lastmanagement eines anderen Herstellers. Die Häkchen sind Regeln, gewählt ist damit nichts. **Dem Kunden empfehlen** setzt im Portal die Marke «Empfohlen». Unter jeder Komponente steht in einem Satz, was gilt (**Regel: …**). Zwei Varianten derselben Art (zwei Speicher, zwei Wechselrichter, zwei Modul-Typen, zwei Unterkonstruktionen) schliessen sich von selbst aus, auch wenn du nichts ankreuzt. Sollen ausnahmsweise beide wählbar sein, nimm das Häkchen bei **nie zusammen** weg; darunter steht dann **Von dir erlaubt**.
4. **Auswahl freischalten**. Erst jetzt sieht der Kunde die Bausteine. Ohne Freischalten sieht er nur das PDF.
5. Wählt der Kunde etwas, bekommst du die Aufgabe **Wunsch zur Offerte … (Kundenportal)** mit Glocke: darin steht, was er möchte und der neue Preis. Antworte ihm in der Kundenakte unter **Kundenportal** bei den Meldungen, passe die Offerte in Eturnity an und gib sie als **Neue Fassung** frei.

### Den Kunden im Portal gleich den Werkvertrag unterschreiben lassen (Halora)

Soll der Kunde nicht nur wünschen, sondern gleich bestellen, schaltest du im selben Abschnitt **Kunde kann den Werkvertrag gleich unterschreiben** ein. Das geht erst, wenn die Unterschrift im Portal für Halora eingeschaltet ist, und nur für Personen, die Werkverträge fürs Portal freigeben dürfen (im Mandat Halora Andreas Meyer und Chris Rosenberg; alle anderen sehen, wer es einstellt).

1. Im Abschnitt **Auswahl im Portal** das Häkchen **Kunde kann den Werkvertrag gleich unterschreiben** setzen.
2. **Zahlungsbedingung im Vertrag** wählen. Vorgeschlagen ist die übliche für diese Offerte. Zur Auswahl steht dasselbe wie beim Auftrag im Bereich Verträge. Bei **Eigene Raten** trägst du je Rate die Bezeichnung und die Prozent ein (zusammen 100 %, die Höchstzahl der Raten steht im Titel); die Bezeichnungen stehen so im Vertrag. Bei **Eigene Anzahlung (CHF)** den Betrag eintragen.
3. Unter **Für uns unterschreibt** eine Person wählen. Es unterschreibt immer genau eine Person. Ihre Unterschrift muss in **Mein Konto** hinterlegt und dort fürs Kundenportal freigegeben sein, sonst steht der Grund da und **Auswahl freischalten** bleibt gesperrt.
4. **Auswahl freischalten**. Der Kunde wählt im Portal, klickt **Werkvertrag erstellen und unterschreiben** und unterschreibt von Hand mit Code per SMS.
5. Danach ist die Offerte angenommen, der Auftrag angelegt, und du bekommst eine Aufgabe mit Glocke. Den unterschriebenen Vertrag findest du in der Vertrags-Akte im Abschnitt **Kundenportal** unter **Unterschriebener Vertrag (PDF)**.

### Auswerten

1. Reiter **Auswertung**: Zeitraum 30, 90 oder 365 Tage wählen.
2. Oben offeriert, gewonnen, verloren, Abschlussquote und Ø Dauer bis zum Entscheid.
3. Darunter je Person, **Warum verloren** und **Gegen wen** (aus dem Nachfassen).

### Eturnity-Meldungen zuordnen

1. Reiter **PDF-Import**: PDFs und Meldungen aus Eturnity, die noch keiner Offerte zugeordnet sind.
2. Offerte wählen und zuordnen.

## Stände {#staende}

- **Neu**: zur Offerte freigegeben, noch niemand dran.
- **In Bearbeitung**: jemand im Innendienst arbeitet daran.
- **Rückfrage**: es fehlt eine Angabe vom Aussendienst.
- **Zur Prüfung**: fertig, der Aussendienst schaut drüber.
- **Offeriert**: beim Kunden. Die Offerte wandert nach Muri bzw. Bulle, das erste Nachfassen ist 3 Tage nach dem Senden.

## Läuft automatisch {#automatisch}

- Wer die Offerte bekommt, regelt Einstellungen › Zuständigkeiten.
- Der Ordner in SharePoint wird angelegt und bei Zusage oder Absage verschoben.
- Fällige Nachfass-Termine erscheinen auf Mein Tag.
- Wird die Offerte zum Auftrag, schlägt der Einkauf die Materialliste aus der **Stückliste** vor (nur Material, ohne Montage und Optionen).

## Regeln {#regeln}

- Die **Chance** setzt du von Hand; leer heisst: keine Chance eingetragen.

- Der Betrag der Offerte ist **exkl. MWST**. Werkvertrag und Vertragswert sind inkl.
- Einkaufspreise, Marge und Kalkulation sieht nur, wer das Recht **Preise** hat.
- Eine **Richtofferte** ist unverbindlich (Bandbreite, Annahmen). Anlegen geht erst, wenn du das PDF mit **PDF ansehen** angeschaut hast; die Punkte unter **Vor dem Anlegen prüfen** sind Hinweise. Sie geht über **Per Mail senden** an den Kunden.
- Eine Offerte hat **bis zu drei Varianten**. Die Richtofferte rechnet sie selbst (A Solaranlage, B mit Batteriespeicher, C mit Ladestation, so wie angekreuzt; **Varianten A/B/C zeigen** schaltet das aus). Eine weitere Eturnity-Variante kommt mit **Eturnity-PDF als Variante** in dieselbe Offerte. **Wählen** übernimmt Betrag, Leistung, Batterie und Stückliste der Variante in die Offerte, daraus entsteht der Werkvertrag. Mit mehreren Varianten lässt sich eine Offerte erst annehmen, wenn eine gewählt ist.
- **Wärmepumpe** und **Dach** stehen in der Richtofferte als Richtpreis mit Spanne, nie im Total (wie die Klimaanlage). Die Spannen legt die Administration unter `einstellungen.richtofferte.preise` fest.
- Im Portal wählen kann der Kunde nur optionale Komponenten aus der Eturnity-Offerte, und erst nach **Auswahl freischalten**. Mit einer neuen Fassung mit anderen Komponenten oder Preisen ist die Auswahl wieder aus, bis du sie neu freischaltest.
- Hat die Offerte mehrere **Varianten**, sieht der Kunde im Portal alle mit Preis und PDF und wählt eine. Seine Wahl setzt Betrag, Leistung und Stückliste der Offerte, genau wie wenn du hier die Variante wählst. **Zusammenstellen** erscheint im Portal erst nach der Wahl und zeigt nur die Komponenten dieser Variante. Ist in einer Variante etwas fest dabei (zum Beispiel der Speicher), gilt «nur wählbar mit» dafür als erfüllt, und was damit nie zusammengeht, fällt dort weg. Bei einer Richtofferte sind die Varianten Richtpreise zum Vergleichen, ohne Wahl.
- Mit **Kunde kann den Werkvertrag gleich unterschreiben** bestellt der Kunde verbindlich. Die Unterschrift von uns kommt erst in den Vertrag, wenn der Kunde unterschrieben hat. Eine Bemerkung des Kunden steht nie im Vertrag, sie kommt als Aufgabe zu dir.
- Fürs Kundenportal freigegebene Fassungen lassen sich **nicht ändern**, nur zurückziehen (mit Grund). Der Kunde sieht immer nur die gültige Fassung.

## Häufige Fragen {#fragen}

### Das Eturnity-PDF füllt nichts aus.

Nur PDFs aus Eturnity werden ganz gelesen. Beim Devis aus dem alten Bulle-Werkzeug füllen sich nur die Eckwerte, eine Stückliste gibt es dort nicht. Fehlendes von Hand eintragen.

### Wie komme ich zur Kalkulation?

In der Offerte **Kalkulation** wählen. Sie öffnet sich im Kapitel [Preise](kapitel:pricing).

## Neu {#neu}

- 02.01.2027: Das Richtofferten-PDF zeigt auf Seite 2 neue, eigene Bilder zu Solaranlage, Wärmepumpe, Klimaanlage und Dach, etwas grösser. Hast du in **Mein Konto** ein Foto hinterlegt, steht es rund bei «Ihr Ansprechpartner» auf Seite 1 und im dunklen Kasten auf Seite 2.
- 02.01.2027: **Verbindliche Offerte erstellen** räumt die Richtofferte auf: Die Richtpreis-Varianten, die Vorauswahl und die Wahl im Kundenportal fallen weg, die Richtofferte verschwindet aus dem Portal, bis du die verbindliche Fassung freigibst, und der Titel «Richtofferte» wird z. B. «Photovoltaik 10.8 kWp mit Batterie». Eine angenommene Offerte ist nur noch zum Ansehen: **Neue Version**, **Per Mail senden**, **Eturnity-PDF als Variante** und **Varianten erfassen** sind weg, das automatische Nachfassen endet. Das Richtofferten-PDF schreibt ohne bekannte Dachfläche keine «0 m²» und nennt sonnendach.ch nur, wenn es Dachdaten gab. Eine Batterie ohne Einheit bekommt «kWh».
- 01.01.2027: Halora nur noch Deutsch: Mails und SMS an Kunden im Mandat Halora sind immer deutsch, auch wenn am Kunden Französisch steht (Offerte, Nachfassen, Richtofferte, Rechnung, Mahnung, Werkvertrag, Rapport, Automationen, Wartung, Termin-Link). Die Sprache am Kunden bleibt stehen. Dimension Solaire bleibt unverändert.
- 01.01.2027: **Per Mail senden** hat neue Texte: Die Offerte nennt ihre Nummer und bietet an, sie gemeinsam durchzugehen. Die Richtofferte folgt der Vorlage «Richtofferten Halora»: Dank, Satz zu Halora, Investition nach Förderung und Bandbreite wie im PDF, Termin vor Ort ab Datum. Beim Senden kommt der Halora-Rahmen mit deinem Foto und, wenn der Kunde Zugang hat, dem Kundenportal dazu.
- 01.01.2027: An einer Richtofferte führt **Verbindliche Offerte erstellen** zur verbindlichen Offerte: Eturnity-PDF ablegen, Betrag prüfen, dieselbe Offerte wird verbindlich und lässt sich dann annehmen. Bei einer Richtpreis-Anfrage steht **Richtofferte erstellen** oben; **Bearbeiten** legt keine gewöhnliche Offerte mehr an. Die Richtofferte nimmt Dachfläche und Verbrauch aus der Besichtigung. **Varianten** und **Neue Version** sagen, wenn ein Betrag keine Zahl ist oder das PDF nicht erkannt wurde.
- 01.01.2027: Kundenportal (Halora, noch aus): **Fürs Portal freigeben** sagt schon im Dialog, wenn der Kunde noch keinen Zugang zum Portal hat. Dann geht keine Hinweis-Mail; lade ihn zuerst in der Kundenakte ein (**Ins Portal einladen**).
- 01.01.2027: **Kunde kann den Werkvertrag gleich unterschreiben** (Halora, noch aus): Die Zahlungsbedingungen sind dieselben wie beim Auftrag, neu auch **Eigene Raten** mit Bezeichnung und Prozent. Einschalten können es im Mandat Halora nur Andreas Meyer und Chris Rosenberg, weil nur sie Werkverträge freigeben und für die Firma unterschreiben.
- 01.01.2027: Kundenportal (Halora, noch aus): **Varianten** im Portal. Im Abschnitt **Kundenportal** der Offert-Akte steht **3 Varianten im Portal** mit dem Stand **Noch keine gewählt** oder **Gewählt: Variante B**. Der Kunde vergleicht die Varianten mit Preis und PDF und wählt eine; du bekommst die Glocke «Variante im Kundenportal gewählt», und es steht im Verlauf des Kunden. Danach stellt er genau diese Variante zusammen. Unter jeder Komponente steht **In Variante …**; wo der Kunde sie nicht wählen kann, steht ein Hinweis.
- 01.01.2027: Kundenportal (Halora, noch aus): Eine **Richtofferte** erscheint im Portal als **Richtpreis**: ohne Frist, nicht bestellbar, ohne «Auswahl im Portal». Der Kunde kann dort **Termin anfragen**; das kommt als Aufgabe «Terminanfrage zur Richtofferte …» zu der Person, die die Anfrage führt. Je Richtofferte läuft nur eine Anfrage.
- 01.01.2027: Kundenportal (Halora, noch aus): Im Fenster **Fürs Portal freigeben** steht das Häkchen **Kunde per E-Mail informieren** (vorgewählt). Damit geht eine kurze E-Mail ohne Preis mit dem Link zur Anmeldung raus, je Person und Fassung nur einmal. Hat der Kunde noch keinen Zugang, sagt die Meldung das; **Kunde informieren** holt es später nach.
- 01.01.2027: **Bis zum Vertrag** ersetzt die «Unterlagen» zum Ankreuzen. Die Richtofferte hat keine Häkchen mehr, anlegen geht nach **PDF ansehen**.
- 01.01.2027: Kundenportal (Halora, noch aus): Wer die Offerte betreut, ist für den Kunden schon vor dem Vertrag die **Ansprechperson** im Portal und bekommt seine Nachrichten als Aufgabe. Ist die Offerte angenommen oder ein im Büro erstellter Werkvertrag dazu unterschrieben, kann der Kunde sie im Portal nicht mehr zusammenstellen.
- 01.01.2027: Kundenportal (Halora, noch aus): Der **Wunsch des Kunden aus dem Portal** steht jetzt direkt in der Offert-Akte unter «Auswahl im Portal»: was er gewählt und geschrieben hat, ob schon geantwortet ist, und der Weg **Zur Aufgabe mit der Antwort**. Die Glocke geht zusätzlich an die Person, die den Lead betreut. Sobald eine Offerte im Portal liegt, liest der Kunde «Ihre Offerte ist bereit». Geht eine Offerte verloren, verschwindet sie im Portal von selbst. Preise im Portal sind wie im Vertrag auf 5 Rappen gerundet.
- 01.01.2027: «Termin vor Ort ab» in der Richtofferte füllt sich selbst mit dem ersten freien Besichtigungstermin aus dem Kalender von Chris und Loris (Outlook, Abwesenheiten, gebuchte Besichtigungen). Darunter steht, wer wann frei ist; das Datum lässt sich ändern. Das Titelbild passt zur Auswahl: dieselben 7 Bilder wie der Rechner auf halora.ch (Solar, Wärmepumpe, Ladestation und jede Kombination).
- 01.01.2027: **Varianten** sind wieder da, bis drei je Offerte. Die Richtofferte rechnet A, B und C selbst und zeigt sie im PDF nebeneinander; **Eturnity-PDF als Variante** legt eine weitere Eturnity-Variante in dieselbe Offerte. Die Richtofferte kann jetzt auch **Wärmepumpe** (Luft-Wasser oder Erdsonde) und **Dach** (neu eindecken, mit Dämmung) als Richtpreis; nur Wärmepumpe, Klima oder Dach gewünscht geht auch ohne Solaranlage. Eine Zusatzposition zählt sofort mit. **Kalkulation** erscheint nur noch mit Recht «Preise» und führt mit **Zurück zur Offerte** wieder zurück. Das Richtofferte-PDF folgt wieder genau der Vorlage «Richtofferten Halora»: Hinweis «Übernimmt das Deutschschweizer Geschäft von Dimension Solaire», Jahresertrag nach sonnendach.ch, «Antwort in 1 Arbeitstag»; die Varianten stehen auf Seite 2 unter den Optionen, «Ihr Haus kann mehr» bleibt.
- 01.01.2027: **Neue Version** nimmt keine unsinnigen Werte mehr an und stellt eine noch nicht versendete Offerte nicht mehr auf «Gesendet». **Per Mail senden** geht nur mit angehängtem PDF. Die Richtofferte meldet, wenn die Module auf der Dachfläche keinen Platz haben. Im Richtofferte-PDF steht die Batterie steht als nutzbare Kapazität, die Klima-Fussnote nur bei einer Klimaanlage, und ein schon vereinbarter Termin steht als «Ihr Termin vor Ort». Beträge in Listen tragen «exkl. MWST». Ist die Offert-Mail gesendet, steht die Offerte von selbst auf «Versendet»; **Versendet** nimmt kein Datum in der Zukunft mehr an. Eine Richtofferte trägt das Zeichen «Richtofferte (unverbindlich)», hat kein «annehmbar bis» und lässt sich nicht annehmen; daraus entsteht auch kein Werkvertrag.
- 01.01.2027: Im Mandat Halora sind die Knöpfe **Bulle** ausgeblendet (Reiter und Filter), weil Halora nur in Muri arbeitet. Die Mails zu Offerte und Nachfassen lauten im Mandat Halora auf **Halora Energie AG**.
- 31.12.2026: **Kunde kann den Werkvertrag gleich unterschreiben** im Abschnitt **Auswahl im Portal** (Halora, noch aus): Aus der Auswahl des Kunden entsteht sofort der Werkvertrag, den er im Portal unterschreibt. Du wählst die Zahlungsbedingung und wer für uns unterschreibt.
- 31.12.2026: **Auswahl im Portal** in der Offert-Akte (Halora, sobald das Portal eingeschaltet ist): Der Kunde kann optionale Komponenten der Eturnity-Offerte selbst dazu wählen. Du kreuzt unter **Regeln ändern** an, was zusammengehört, und klickst **Auswahl freischalten**. Zwei Speicher (oder zwei Wechselrichter) kann der Kunde nie zusammen wählen, ausser du erlaubst es ausdrücklich. Sein Wunsch kommt als Aufgabe zu dir.
- 30.12.2026: Abschnitt **Kundenportal** in der Offert-Akte (Halora, sobald das Portal eingeschaltet ist): **Fürs Portal freigeben**, **Ansehen**, **Zurückziehen**. Jede Freigabe ist eine feste Fassung.
- 28.12.2026: Das PDF der Richtofferte sieht jetzt aus wie die Halora-Offerten aus Eturnity: Titel links, Logo rechts, Kosten als Tabelle mit Rahmen, schwarzer Tabellenkopf, Datum und Nummer unten. Dazu ein Foto oben, «Ihr Haus kann mehr» mit Bildern und ein klarer Aufruf «Termin vor Ort vereinbaren» mit Telefon.
- 27.12.2026: In «Neue Offerten» hat jeder Eintrag ohne Offerte **Richtofferte schnell**: **Richtofferte erstellen** rechnet die Richtofferte mit echten Eturnity-Preisen und macht das PDF (Halora- oder Dimension-Stil, zwei Seiten). Oder das fertige Eturnity-PDF direkt ablegen.
- 16.12.2026: In der Offert-Akte **Zu Halora Energie verschieben** (unter **Mehr**): der ganze Auftrag (Lead, Offerte, Werkvertrag, Projekt, Rechnungen, Service) mit Aufgaben, Dokumenten und Verlauf wechselt ins Mandat Halora. Vorher steht, was mitkommt. Hat der Kunde bei Dimension noch andere Aufträge, bleibt er dort und Halora bekommt eine Kopie.
- 08.12.2026: Den **K2-Base-Bericht** (PDF aus K2) unter **PDF-Werte übernehmen** hineinziehen: die Artikelliste ersetzt die Zeile «K2 Systems» der Stückliste, mit **Auf den Greiferzettel übernehmen** kommt jedes K2-Teil einzeln auf den Greiferzettel (auch beim Auftrag, dort neu reserviert). Montage und Anschluss zählen nicht mehr als Material.
- 08.12.2026: Beim Hineinziehen der Eturnity-PDFs lässt sich ohne passenden Lead **Kunde wählen …**; die Offerte entsteht dann direkt beim Kunden. Nach **Ausführen** und in der Stückliste der Akte öffnet **Greiferzettel** im Lager, was an welchem Platz liegt und was zu bestellen ist.
- 03.12.2026: Reiter wie im alten CRM: **Neue Offerten**, **Offerten Bulle**, **Offerten Muri**, **Nachfassen**. PDFs liest **Offerten-PDFs einlesen** bei Bulle/Muri ein; Arbeitsvorrat und Auswertung sind ausgeblendet.
- 02.12.2026: Oben in der Akte steht die Kette **Kunde › Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service**. Jeder Teil öffnet seine Akte mit einem Klick, noch fehlende Schritte stehen gestrichelt dahinter.
- 27.11.2026: Varianten, Rabatt-/Marge-Freigabe und die automatische Chance sind ausgeblendet (nie so besprochen). Die Chance trägst du von Hand ein.
- 20.11.2026: Nachfassen: seltene Filter (Fällig seit, Betrag, Person) unter **Filter**, Kacheln mit 0 bleiben weg. Dokumente der Offerte öffnen in der Vorschau mit ← → und **Per Mail senden**.
- 19.11.2026: Nachfassen wie V234 und besser: Personen mit Anzahl, Betrag ab 10'000/25'000/50'000, Kennzahlen **Ø fällig seit** und **Über 180 Tage**, je Zeile **Nachfass-Mail** und **Zurück zur Offerte**. **Rechtsklick** auf eine versendete Offerte: **Ergebnis**, **Angenommen**, **Abgelehnt**, **Vertagt**, **Bereits verbaut**, **Nachfass-Mail**. In der Offert-Akte **+ Aufgabe** und **Änderungsverlauf** (wer hat wann was geändert, auch am Lead).
- 19.11.2026: **Offerten** öffnet beim ersten Mal mit **Neue Offerten**, danach mit der Ansicht, in der du zuletzt warst (je Person gemerkt).
- 19.11.2026: **Rechtsklick** auf eine Offerte in den Listen Muri und Bulle (am Handy lange drücken): Öffnen, Kundenakte öffnen, In Google Maps öffnen, Anrufen, E-Mail schreiben.
- 04.11.2026: Höchstens sechs Ansichten, **PDF-Import** steht unter **Mehr**. In «Chance und Angaben» stehen nur ausgefüllte Felder, die leeren nach **+ weitere Angaben**.
- 03.11.2026: «In den Papierkorb» für Offerten (Kopf der Offert-Akte), mit Rückfrage und «Rückgängig». Zurückholen unter Papierkorb (Menü oben rechts).
- 03.11.2026: Stückliste aus dem Eturnity-PDF in der Offerte, daraus die Materialliste im Einkauf; Offerten ohne CRM-Nummer werden über das Eturnity-Projekt («hyd-…») zugeordnet.
- 03.11.2026: Reiter Auswertung (Quote, je Person, Verlustgründe, Konkurrenz).
- 03.11.2026: Arbeitsvorrat als Startansicht, Offerte als ganze Seite, Nachfassen mit Ergebnis nach Plan, Varianten, Freigabe und Chance.

- 31.10.2026: Offerten-Ordner in SharePoint werden selbst angelegt und verschoben.
