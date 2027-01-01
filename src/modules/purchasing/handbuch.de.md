---
stand: 2027-01-01
rollen: projektleitung, innendienst, geschaeftsleitung
---

# Einkauf & Material

Material je Projekt erfassen, bei den Lieferanten bestellen (Krannich, Solarmarkt, Tritec, PM Green und andere), Liefertermine überwachen und den Wareneingang buchen. Das eigene Lager ist in Bulle: Bestand je Lagerplatz, Reservierung je Auftrag, Mindestbestand, EKP und Lagerwert.

## Wer arbeitet hier {#wer}

- **Projektleitung**: Materialliste je Projekt, Bestellvorschlag, Wareneingang.
- **Mit Recht Preise**: sieht Einkaufspreise, gibt Bestellungen frei.
- **Lager Bulle**: bucht Eingänge und Entnahmen, zählt die Inventur und korrigiert den Bestand.

## So geht's {#so}

### Der Leitstand

Startansicht des Einkaufs. Oben die Kopfzahlen (zu bestellen, wartet auf Freigabe, ohne Auftragsbestätigung, Montagen in Gefahr), darunter jede Bestellung in ihrem Schritt: Freigabe, Bestätigung offen, unterwegs, teilweise da, Rechnung prüfen. **Rot** heisst: die Ware kommt nach der Montage oder ist noch nicht bestellt. Ein Klick auf eine Karte öffnet die Bestellung.

### Die Materialliste eines Projekts erstellen

1. Reiter **Materialplan**, Projekt wählen. Der Materialplan zeigt je Baustelle die Deckung in Prozent und «bestellen bis».
2. **Vorschlagen** übernimmt die Liste aus der Kalkulation oder der Offerte. Zeilen anpassen oder ergänzen.
3. Je Zeile zeigt Halora Work, was **Da**, **Unterwegs** oder **Fehlt** ist.

### Bestellen

1. Reiter **Bestellen**: alles, was Baustellen und Lager brauchen, je Lieferant, mit «bestellen bis» (Baubeginn minus Lieferzeit und Puffer, in Arbeitstagen), Frachtfrei-Grenze und Mindestbestellwert.
2. **Entwurf anlegen** (oder für alle Lieferanten): Freies im Lager wird zuerst reserviert, der Rest kommt in einen Entwurf, auf Verpackungseinheiten gerundet. Liegen mehrere Entwürfe eines Lieferanten ans Lager, fasst **Entwürfe zusammenfassen** sie zu einer Sammelbestellung zusammen.
3. Bestellung öffnen, Positionen prüfen, **Freigeben** (Recht Preise). Über der Freigabegrenze: **Zur Freigabe vorlegen**, die Geschäftsleitung bekommt eine Glocke und gibt frei.
4. **Per Mail bestellen**: Bestell-PDF und Mail liegen im [Ausgangskorb](kapitel:outbox). Mit dem Senden gilt die Bestellung als bestellt.
5. Telefonisch oder im Webshop bestellt: **Ohne Mail bestellt**. Bei Lieferanten mit Webshop öffnet **Webshop öffnen** die Seite.

### Auftragsbestätigung prüfen

1. Bestellung öffnen, Abschnitt **Bestätigung und Lieferung**, **AB erfassen**.
2. Die KI liest die AB aus einer Mail im Posteingang oder aus einem PDF vor (**PDF lesen**). Nummer, Termin, Mengen und Preise prüfen, **Speichern**.
3. Abweichungen bei Menge oder Preis sind markiert. Der bestätigte Termin wird zum Liefertermin.
4. Nur kurz bestätigt, ohne Details: **AB erhalten** bei den Angaben. Kommt nichts: **Nachgefragt** vermerken.
5. Tracking, Hinweis zur Anlieferung und Kontakt vor Ort im selben Abschnitt.

### Wareneingang buchen

1. Bestellung öffnen, **Wareneingang**, gelieferte Menge, Datum und Lieferschein-Nr. eintragen. Seriennummern auf Wunsch mit **Seriennummern erfassen**.
2. **Wareneingang buchen**. Ware fürs Lager wird für das Projekt reserviert; Ware direkt auf die Baustelle zählt beim Projekt.

### Lieferantenrechnung prüfen

1. Nach der Lieferung in der Bestellung, Abschnitt **Lieferantenrechnung**: Halora Work schlägt passende Rechnungen aus AbaNinja vor, mit dem erwarteten Betrag.
2. Rechnung wählen, **Als geprüft markieren**. Weicht sie deutlich ab (mehr als CHF 50 oder 1 %), braucht es eine Notiz (z. B. Fracht). Die Rechnung gilt dann auch in den Finanzen als geprüft.

### Material für einen Auftrag reservieren

1. In der Materialliste des Auftrags **Zeile**, Artikel suchen und wählen.
2. Halora Work zeigt, was im Lager frei ist, mit Lagerplatz und EKP.
3. Bei **Aus dem Lager reservieren** die Menge eintragen (vorgeschlagen ist, was frei ist), **Speichern**. Reserviert wird im Lager Bulle. Fällt das Lager danach unter den Mindestbestand, steht eine Warnung.
4. Bei bestehenden Zeilen geht es über das Menü der Zeile: **… aus dem Lager reservieren** oder **Reservierung aufheben**.

### Beim Abschluss ausbuchen

1. In der Materialliste **Ausbuchen**: Liste nach Lagerplatz mit Artikelnummer, **Lagerbestand** und Menge je Position (vorgeschlagen). Die Spalte **Im Lager frei** in der Materialliste zeigt schon vorher, was da ist.
2. Menge anpassen, wenn weniger gebraucht wurde (der Rest bleibt im Lager), auf Wunsch **Drucken**: die Stückliste zeigt Lagerbestand, Entnahme, was danach bleiben muss, und ein Feld «Gezählt».
3. Stimmt der Bestand nicht: Symbol **Bestand anpassen** neben der Zeile, gezählte Menge eintragen, **Speichern** (gebucht wird nur die Abweichung).
4. **… Positionen ausbuchen**: die Reservierung gilt als geliefert, Halora Work bucht die Entnahme (Minus).

### Artikel einräumen

**Lager** hat einen eigenen Eintrag in der Seitenleiste (unter Bauplanung): Artikel suchen, **Lager buchen**, die Liste nach Bereich und daneben das Lager Bulle in 3D. Alle Plätze sind im Bild beschriftet. Ein **Gestell anklicken** fährt hin und zeigt daneben den Regalplan von vorne mit dem Inhalt jedes Fachs; ein **Fach anklicken** (im Bild oder als Knopf) zeigt in der Liste, was drin ist, **← K7** geht zurück zum Gestell; bei einem leeren Fach **Hier einlagern**. Die **Suche** lässt die Fächer der Treffer leuchten, der **Platz** vorne in der Liste zeigt das Fach im Bild, **Alle zeigen** hebt die Auswahl auf. Die **Suche** versteht Tippfehler, Mehrzahl, Masse («6x80» findet «6,0 x 80 mm») und Kürzel («wr», «tk»). Oben stehen **Lagerwert**, **Unter Mindestmenge**, **Für Projekte reserviert** und **Ohne EKP** (Klick filtert die Liste), daneben **Inventur** und **Nachbestellen**. Klick auf einen Artikel öffnet seine **Artikel-Akte** (Bestand, Fach im 3D-Bild, Stammdaten, letzte Bewegungen); dort **Einlagern**, **Entnehmen** oder **Inventur**, in dieser Maske trägt man auch EKP und Mindestmenge ein. Der Reiter **Verlauf** zeigt alle Bewegungen nach Tag; das Uhr-Symbol beim Artikel zeigt nur seine.

1. **Lager** (Seitenleiste), **Lager buchen**, Artikel suchen. Gibt es ihn noch nicht: **Neuen Artikel erfassen**, Einheit eintragen.
2. Menge, **Bereich** (Kabel, Schienen, Paletten, UK / WR, Kleinteile) und **Lagerplatz** frei eintragen (am besten mit dem Code vom Schild: «R1A1», bei den Kleinteilen Gestell + Ebene + Fach wie «K5E1» = Gestell K5, Ebene E von oben, Fach 1 von links), mit Recht «Preise» auch den EKP. **Speichern**.
3. Die Liste zeigt je Artikel Platz und Bereich, Bestand, Reserviert, Frei, Mindestmenge, EKP und Lagerwert, oben den Lagerwert total. Artikel anklicken, um zu buchen oder Platz, Bereich, Mindestmenge, EKP und Bemerkung zu ändern.
4. **Artikelnummer** eintragen (steht auf Stückliste und Etikett). Das **Drucksymbol** neben dem Lagerplatz (auch in der Liste) druckt das Etikett zum Anschreiben des Platzes.
5. Rechts zeigt die **3D-Vorschau** des Lagers Bulle, wohin der Artikel kommt: mit Code wie «R1A1» die genaue Ebene, sonst leuchtet der ganze Bereich. Ziehen dreht, Rad oder zwei Finger zoomen.
6. **Inventur**: gezählten Bestand eintragen, gebucht werden nur Abweichungen.

### Altes Lager

Was im alten Lager gezählt wurde, steht im Reiter **Altes Lager** auf der Seite **Lager**, getrennt vom neuen Lager: ohne Lagerplatz, ohne Reservierung, Bestellvorschlag und Bestand des neuen Lagers zählen es nicht.

1. **Lager** (Seitenleiste), Reiter **Altes Lager**: Liste nach Typ mit Hersteller, Nummer, Zustand und Menge («?» = Menge noch unklar).
2. Zeile anklicken, um Menge, Zustand, **Verkaufen?** oder die Notiz zu ändern; **Gezähltes erfassen** für Neues aus dem alten Lager.
3. Kommt ein Artikel ins neue Lager: im Reiter **Neues Lager** mit **Lager buchen** einräumen und die Zeile im alten Lager anpassen oder **In den Papierkorb**.

### Lagertabelle importieren

1. **Lager** (Seitenleiste), **Import**.
2. Excel mit dem Blatt **Artikel** wählen (Bereich, Artikel, Platz, Menge, Einheit, EKP), z. B. die ausgefüllte Inventur-Zählliste. Blätter **Bewegungen** und **Reservierungen** liest Halora Work auch.
3. Halora Work zeigt zuerst, was neu ist, was gebucht wird und welche Zeilen nicht passen (z. B. unbekannter Auftrag). **Übernehmen**.

### Ohne Auftrag buchen

**Lager** (Seitenleiste), **Lager buchen** mit Eingang, Entnahme, Korrektur oder Inventur.

### Nachbestellen fürs Lager

1. **Lager** (Seitenleiste), Filter **Unter Mindestmenge**.
2. **Nachbestellen** erstellt die Bestellungen.

### Lieferanten pflegen

1. Reiter **Lieferanten**: Bestell-Adresse, Kontakt und Konditionen (Lieferzeit, Fracht, frachtfrei ab, Mindestbestellwert, Zahlungsziel, Skonto, Bestellweg).
2. Die Liste zeigt je Lieferant den Einkauf der letzten 12 Monate, die Pünktlichkeit und die tatsächliche Lieferzeit.

## Stände {#staende}

- **Entwurf**: Bestellung wird zusammengestellt.
- **Freigegeben**: darf bestellt werden.
- **Bestellt**: Mail ist gesendet oder ohne Mail bestellt.
- **Teilweise geliefert / Geliefert**: Wareneingang gebucht.
- **Lieferung überfällig**: der Liefertermin ist vorbei.
- **Storniert**: fällt weg.

## Läuft automatisch {#automatisch}

- Mit «Bestellt» und dem Wareneingang setzt Halora Work den Material-Stand im Projekt-Fahrplan.
- Der Bestand ändert sich nur über Wareneingang und Lagerbuchungen, nie direkt.
- Stündlich eine Glocke, wenn eine Auftragsbestätigung ausbleibt, eine Montage in Gefahr ist oder «bestellen bis» erreicht ist.

## Regeln {#regeln}

- Bestellungen, Einkaufspreise, EKP, Lagerwert und der Import nur mit Recht **Preise**.
- Berechnet wird immer in Halora Work: Bestand = Inventur + Bewegungen, Frei = Bestand − Reserviert, Lagerwert = Bestand × EKP.
- Die Bestell-Mail geht nur für freigegebene Bestellungen.
- Über der Freigabegrenze (Standard CHF 5'000) geben nur die eingestellten Personen frei. Grenze und Personen ändert nur die Administration.

## Häufige Fragen {#fragen}

### Beim Lieferanten fehlt die Bestell-Adresse.

Unter **Lieferanten** eintragen oder in der Mail von Hand eingeben.

### Der Bestand stimmt nicht.

Artikel anklicken, **Bestand prüfen**, gezählte Menge eingeben, **Bestätigen**; die Korrektur bleibt in den Lagerbewegungen sichtbar. Bei 10 oder weniger steht das Feld schon offen.

### Ich importiere die Lagertabelle ein zweites Mal.

Das geht. Artikel, Bereich und Platz werden nachgeführt, Bewegungen und Reservierungen nicht doppelt gebucht. Die Inventur-Menge zählt nur beim ersten Mal; danach zählt die **Inventur** in Halora Work.

### Wo steht der Auftrag in der Tabelle?

Spalte **Auftrag** in Bewegungen und Reservierungen ist die Projektnummer in Halora Work. Ohne passendes Projekt wird die Reservierung übersprungen.

## Neu {#neu}

- 01.01.2027: Im Mandat Halora gibt es kein Lager Bulle mehr: Texte sagen nur noch **Lager**, das Zwischenlager heisst **Zwischenlager Sprinter Logistik Muri**. Etiketten und Bestellungen tragen die Firma des aktiven Mandats. Dimension bleibt unverändert.
- 01.01.2027: Im Mandat Halora gibt es nur das Zwischenlager Sprinter Logistik in Muri. Lager Bulle gehört zu Dimension Solaire.
- 30.12.2026: Die Seite **Lager** hat keinen Eintrag mehr in der Seitenleiste: Das Lager Bulle gibt es nicht mehr, Material geht direkt auf die Baustelle. Greiferzettel aus Offerte und Auftrag öffnen sie weiterhin, die Daten bleiben erhalten.
- 09.12.2026: Das Lager ist nur noch über **Lager** in der Seitenleiste erreichbar; der Reiter **Lager** unter Einkauf & Material ist weg (alte Links führen auf die Seite **Lager**). Inventur, Nachbestellen, Import und Altes Lager stehen dort.
- 09.12.2026: Neues Register **Artikel** auf der Seite **Lager**: der Artikelstamm, jeder Artikel einmal, Preisliste und Lager zusammen (Artikel-Nr., Bezeichnung, Lieferant, Platz, Bestand, Mindest, EK, VK). Filter **Im Lager**, **Nur Preisliste**, **Ohne Preis**. Gleiche Ware von verschiedenen Lieferanten ist **ein** Artikel: die anderen Nummern (z. B. K2, Solarstand) stehen grau unter der Artikel-Nr. und finden den Artikel in der Suche und auf dem Greiferzettel. Klick öffnet die Artikel-Akte, ohne Bestand den Artikel in den Preisen. Ohne geschätzten EKP gilt der EK der Preisliste. Klick auf ein Fach im 3D-Bild (Regal R, Kabelwand, Schienen) zeigt daneben, was darin liegt. Die Kabelwand heisst **R3** (A rot, B grüngelb, C schwarz).
- 08.12.2026: **Greiferzettel** in zwei Teilen: **Aus dem Lager** (Platz, Menge zum Greifen, im Lager) und **Zu bestellen**. **Drucken** steht oben. **N auf die Bestellliste** setzt alles zu Bestellende auf das neue Register **Bestellliste** (nach Auftrag, abhaken **Bestellt** und **Eingetroffen**); auf dem Zettel hakt man **Eingetroffen** ab. Zurück vom Greiferzettel führt einen Schritt zurück, nicht ins Lager. Neue Regel: Zeigt der Bestand **10 oder weniger**, kurz zählen und **Bestätigen**; stimmt die Zahl nicht, wird der Bestand gleich angepasst. Danach fragt der Zettel **Nachbestellen?** (**Auf die Bestellliste**), entscheiden tut der Mitarbeiter.
- 08.12.2026: Ruhigere Seite **Lager**: Kennzahlen als eine Zeile (Zahlen mit Handlungsbedarf filtern per Klick), **Inventur** und **Nachbestellen** oben neben **Lager buchen**, Plätze neutral statt gelb. Im 3D-Bild ist jeder Platz so voll, wie Ware darin liegt; leere Plätze bleiben leer, und das Bild ändert sich mit jeder Buchung. **Drucken** (Greiferzettel, Stückliste, Etikett) öffnet zuerst eine PDF-Vorschau mit **Drucken** und **PDF speichern**. Auf dem Greiferzettel zeigen nur Vorschläge Knöpfe; **Bestand stimmt nicht** und **Anderer Artikel** erscheinen am PC beim Darüberfahren.
- 08.12.2026: **Greiferzettel beim Auftrag** (Projekt-Akte › **Greiferzettel**): zeigt die Materialliste des Auftrags mit Platz, Reserviertem und was zu bestellen ist. Was nicht auf der Offerte steht: **Artikel aus dem Lager hinzufügen**, Artikel suchen, Menge, **Hinzufügen**; Freies wird gleich reserviert. Von Hand Dazugesetztes trägt **Von Hand** und lässt sich mit dem Papierkorb-Knopf wieder wegnehmen. Hat eine Offerte schon einen Auftrag, öffnet ihr Greiferzettel den des Auftrags.
- 08.12.2026: **Greiferzettel** aus der Eturnity-Offerte: zeigt nach Lagerplatz, was im Lager liegt und was zu bestellen ist, mit **Drucken**. Ist ein Artikel nur ein **Vorschlag**, einmal **Stimmt** oder **Anderer Artikel** wählen, danach findet der Zettel ihn bei jeder Offerte. Reserviert wird, sobald der Auftrag da ist; ausgebucht wird weiter beim Greifen. Neu für alle: **Bestand stimmt nicht** beim Artikel, am Handy und auf dem Zettel melden (gezählte Menge freiwillig); die Administration bekommt eine Glocke und erledigt es mit **Inventur** oder **Stimmt doch**.
- 08.12.2026: Das Regal für Unterkonstruktion und Wechselrichter heisst **R**: zwei Seiten R1 (vorne beim Tor) und R2 (hinten), je Ebene A (oben) bis D, Platz-Code wie bei den Kleinteilen «R1A1», «R2D1». Bisherige Plätze «U1»–«U5» zeigen im Bild noch die gleiche Höhe.
- 08.12.2026: Lager am Handy: oben **Scannen** und Suche. QR-Code am Fach scannen zeigt, was darin liegt, mit **Hier einlagern**; Strichcode der Packung oder Artikelnummer scannen zeigt gross, in welchem Fach der Artikel liegt, mit dem Fach im 3D-Bild und **Einlagern**, **Entnehmen**, **Zählen**. Kennt das Lager den Code noch nicht, einmal den Artikel antippen, danach wird er erkannt. Das Etikett am Lagerplatz hat jetzt einen QR-Code (geht auch mit der Handy-Kamera).
- 07.12.2026: Lager Bulle in 3D direkt auf der Seite **Lager** mit den Kleinteile-Gestellen K1–K7: alle Plätze beschriftet, erst Gestell, dann Fach anklicken zeigt den Inhalt, daneben Regalplan von vorne mit dem Inhalt jedes Fachs und Übersicht der Lagerplätze (Bereich anklicken filtert), Liste als Tabelle (Platz, Artikel-Nr., Bezeichnung, Bestand, Reserviert, Frei, Mindest, EKP, Wert, Status; Spaltentitel sortiert, Bereich-Knöpfe filtern), Klick auf einen Artikel öffnet die Artikel-Akte (Bestand, Fach im 3D-Bild, Stammdaten, letzte Bewegungen, **Einlagern**, **Entnehmen**, **Inventur**), Suche mit Tippfehlern und Massen, Kennzahlen (Lagerwert, unter Mindestmenge) mit **Inventur** und **Nachbestellen**, Reiter **Verlauf** mit allen Bewegungen, Suche lässt die Fächer leuchten, **Hier einlagern**. Die Kabelwand heisst jetzt KW1–KW5.
- 02.12.2026: Reiter **Altes Lager** auf der Seite Lager: die gezählte Liste des alten Lagers, getrennt vom neuen Lager.
- 01.12.2026: Artikelnummer beim Einbuchen und in der Liste, **Drucksymbol** für das Etikett am Lagerplatz, Stückliste beim Auftrag mit Lagerbestand und Entnahme, **Bestand anpassen** direkt dort.
- 01.12.2026: **Lager** mit eigenem Eintrag in der Seitenleiste: suchen, **Lager buchen**, Liste nach Bereich. Beim Buchen zeigt eine 3D-Vorschau, wohin der Artikel kommt.
- 30.11.2026: Lager Bulle: beim Einräumen Bereich wählen und Platz frei eintragen, neue Artikel direkt erfassen, EKP und Lagerwert, Import der Lagertabelle und der Inventur-Zählliste. Beim Erfassen einer Materialzeile siehst du, was frei ist, und reservierst gleich; **Ausbuchen** beim Abschluss. Lagerplatz und Inventur sind wieder sichtbar.

- 27.11.2026: Einkauf & Material steht unter **Bauplanung** (oben umschalten).
- 27.11.2026: Lagerplatz, Inventur in einem Durchgang, Rüstliste, Rückgabe von der Baustelle und Reklamationen sind ausgeblendet (nie so besprochen).
- 03.11.2026: «In den Papierkorb» für Lieferanten und Bestellungen im Entwurf; Bestellungen ab freigegeben werden storniert, mit Rückfrage und «Rückgängig». Zurückholen unter Papierkorb (Menü oben rechts).
- 03.11.2026: Lagerplatz, Rüstliste mit Druck, Rückgabe von der Baustelle, Inventur in einem Durchgang, Reklamationen beim Lieferanten.
- 02.11.2026: Leitstand, Bestellen je Lieferant mit Sammelbestellung, Materialplan, Freigabegrenze, Auftragsbestätigung mit KI, Lieferantenrechnung prüfen, Konditionen der Lieferanten.
- 31.10.2026: Suche und Detailfenster einheitlich wie in allen Bereichen.
