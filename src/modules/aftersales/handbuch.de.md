---
stand: 2027-01-01
rollen: projektleitung, innendienst, montage, geschaeftsleitung
---

# Aftersales

Alles nach dem Bau: Störungen, Reklamationen, Garantiefälle beim Hersteller und Kontrollen. Der **Leitstand** zeigt jeden offenen Fall nach Arbeitsschritt und wie viel Zeit bis zur Reaktion bleibt. Im Reiter **Anlagen** stehen die Daten jeder gebauten Anlage mit Garantie und Komponenten.

## Wer arbeitet hier {#wer}

- **Innendienst**: nimmt Anrufe und Mails auf, erfasst den Fall, plant den Termin.
- **Andy (teilt zu)**: bekommt jeden neuen Fall und wählt den Mitarbeiter, der ihn übernimmt.
- **Projektleitung und Service-Verantwortliche**: Diagnose, Garantiefall beim Hersteller, Abschluss und Verrechnung.
- **Montage**: sieht den Einsatz am Handy und schreibt den [Rapport](kapitel:fieldwork).

## So geht's {#so}

### Einen neuen Fall erfassen

1. **Neuer Fall**, bei **Woher?** die Quelle wählen (Anruf, Mail …).
2. Kunde und Anlage wählen. Halora Work zeigt sofort, ob noch **Garantie** läuft.
3. **Wie schlimm?** setzen (zum Beispiel «Anlage steht»), dazu **Komponente**, **Fehlercode**, **Vor Ort**, **Zugang** und Fotos.
4. **Speichern**. Nummer (S001 …), Priorität, Reaktionszeit und Checkliste setzt Halora Work. Der Fall geht zuerst an Andy zum Zuteilen.

### Einen Fall zuteilen

1. Im Leitstand **Zuzuteilen** wählen. Diese Karten tragen das Schild **Zuteilen**.
2. Karte öffnen. Oben steht «Wer übernimmt den Fall?»: bei **Mitarbeiter wählen** die Person wählen.
3. Sie bekommt eine Glocke, der Verlauf zeigt «Zugeteilt an …». Später umteilen geht oben rechts mit **Zuteilen an**.

### Einen Fall durcharbeiten

1. Im Leitstand die Karte anklicken. Die Fall-Akte öffnet als ganze Seite.
2. Oben die **Arbeitsschritte**: Eingang, Diagnose, Termin, Vor Ort, Teile / RMA, Erledigt, Verrechnet.
3. Unter **Verlauf** festhalten, was passiert: **Notiz**, **Anruf**, **Mail** oder **SMS**, dann **Festhalten**.
4. Die **Checkliste** abhaken; fehlt ein Punkt, **Eigenen Schritt hinzufügen**.
5. Im Leitstand lässt sich eine Karte auch per **Stand ändern** in die nächste Spalte schieben.

### Einen Garantiefall beim Hersteller führen

1. In der Fall-Akte **Garantiefall erfassen**: Hersteller, Komponente, Seriennummer, **RMA-Nummer**.
2. Den Stand nachführen, bis das Ersatzteil da ist; eine **Gutschrift** eintragen, wenn der Hersteller zahlt.

### Abschliessen und verrechnen

1. Ist der Einsatz vorbei, steht der Rapport unter **Rapporte und Verrechnung**.
2. Kostenpflichtig? **Rechnung erstellen** legt einen Entwurf in [Rechnungen](kapitel:invoices) an.
3. **Erledigt** und eintragen, was gemacht wurde (kommt in den Verlauf). Offene Punkte der Checkliste und ein Einsatz, der erst noch kommt, stehen als Hinweis da. Kommt der Kunde wieder: **Wieder öffnen**.

### Eine Meldung von der Website bearbeiten

1. Schnellfilter **Website**. Halora Work hat Kunde und Anlage über Projektnummer, Adresse, Mail oder Telefon gesucht.
2. Nicht gefunden: Filter **Ohne Kunde**, Fall öffnen und Kunde wählen oder **Als neuen Kunden anlegen**.

### Anlagen pflegen

1. Reiter **Anlagen**, Filter **Kontrolle fällig** oder **Garantie läuft ab**.
2. Anlage öffnen: Inbetriebnahme, **Garantie bis**, **Nächste Kontrolle**, Monitoring-Link und Komponenten mit Seriennummer (**Komponente hinzufügen**).

## Stände {#staende}

- **Eingang**: neu, noch niemand dran.
- **In Arbeit**: Diagnose läuft.
- **Geplant**: Termin vor Ort steht.
- **Wartet auf Teile**: Ersatzteil oder RMA beim Hersteller.
- **Erledigt**: abgeschlossen; im Board 14 Tage sichtbar.
- Die Karte zeigt die Reaktionszeit: **noch …** oder **… zu spät**.

## Läuft automatisch {#automatisch}

- Jeder neue Fall, auch von der Website oder aus einer Mail, geht zuerst an Andy (bei Abwesenheit an die Stellvertretung). Er bekommt eine Glocke.
- Projekt, Ort, Priorität, Reaktionszeit, Checkliste und Garantie ergänzt Halora Work beim Speichern.
- Meldungen aus dem Störungsformular der Website werden zum Fall; der Kunde bekommt eine Bestätigung über den [Ausgangskorb](kapitel:outbox), Zuständige eine Glocke.
- Ein Fall kann direkt aus einer Mail im [Posteingang](kapitel:inbox) entstehen.
- Anlagen entstehen mit der Inbetriebnahme im [Projekt](kapitel:projects).
- Dringende und offene Fälle sowie Kontrollen in 30 Tagen stehen auf [Mein Tag](kapitel:today).

## Regeln {#regeln}

- Reaktionszeiten, Checklisten, Verantwortliche und Bestätigungstexte stellt nur die Administration ein.
- Was an den Kunden geht, läuft über den Ausgangskorb.
- Halora mit Kundenportal: Der Kunde sieht dort seine Anlage so, wie sie in der Anlage-Akte steht (Komponenten, Seriennummern, Garantie-Daten, Monitoring-Link, Wartungsvertrag), und jeden Service-Fall mit Nummer, Art, Stand und Termin. Titel, Beschreibung, Verlauf und Checkliste eines Falls sieht er nie.

## Häufige Fragen {#fragen}

### Wie schnell müssen wir reagieren?

Das hängt von **Wie schlimm?** ab und steht auf der Karte als «Termin spätestens …». Die Zeiten legt die Administration fest.

### Der Kunde hat zwei Anlagen.

Beim Fall die richtige Anlage wählen. **Frühere Fälle** zeigt, was an dieser Anlage schon war.

## Neu {#neu}

- 01.01.2027: Kundenportal (Halora, noch aus): Zu einer **Störung** oder einem **Mangel** kann der Kunde bis zu drei Fotos mitschicken. Sie liegen bei den Dateien des Falls, im Verlauf steht «Foto aus dem Kundenportal». Fragt der Kunde auf eine Antwort zurück, steht die **Rückfrage** in der Fall-Akte unter der ersten Meldung, und wer geantwortet hat, bekommt eine Aufgabe.
- 01.01.2027: Meldet ein Kunde im Kundenportal (Halora, noch aus) eine **Störung** oder einen **Mangel**, hängt der Fall gleich an seiner Anlage, wenn auf dem Gebäude genau eine steht. So stehen Projekt und Garantie schon da. Der Titel beginnt mit dem Text des Kunden. Die Frist für die Reaktion endet nie später als der Tag, der dem Kunden im Portal zugesagt ist.
- 01.01.2027: Kommt ein Fall aus dem Kundenportal (Halora), steht in der Fall-Akte über dem Verlauf die **Nachricht aus dem Kundenportal**. Mit **Antworten** schreibst du dem Kunden direkt ins Portal, ohne die Kundenakte zu öffnen. Die Antwort steht auch im Verlauf des Falls.
- 01.01.2027: Halora, sobald das Kundenportal eingeschaltet ist: Der Kunde hat einen Bereich **Anlage**. Dort stehen Leistung, Inbetriebnahme, die Komponenten mit Hersteller, Modell und Seriennummer, die Garantie-Daten aus der Anlage-Akte, der Link zum Monitoring des Herstellers, der Wartungsvertrag mit der nächsten Wartung und alle Service-Fälle mit Stand (gemeldet, in Arbeit, Termin vereinbart, erledigt). Eine Garantie-Frist erscheint nur, wenn hier ein Datum eingetragen ist. Auch Fälle, die ihr am Telefon erfasst, sieht der Kunde dort.
- 01.01.2027: Bei **Mitarbeiter wählen**, **Zuteilen an** und **Zuständig** stehen nur noch Personen, die Aftersales öffnen können. Fehlt jemand, zuerst unter Einstellungen › Personen den Bereich Aftersales freigeben.
- 01.01.2027: **Erledigt** fragt nach, was gemacht wurde, und zeigt offene Checklisten-Punkte und einen späteren Einsatz. Ein Einsatz vor dem Eingang des Falls wird abgewiesen, im Verlauf stehen die Namen des Teams. **Einsatz planen** warnt, wenn der Termin in der Vergangenheit liegt; vor dem Eingang des Falls nimmt die Datenbank ihn nicht an.
- 16.12.2026: In der Fall-Akte **Zu Halora Energie verschieben**: der ganze Auftrag (Lead, Offerte, Werkvertrag, Projekt, Rechnungen, Service) mit Aufgaben, Dokumenten und Verlauf wechselt ins Mandat Halora. Vorher steht, was mitkommt. Hat der Kunde bei Dimension noch andere Aufträge, bleibt er dort und Halora bekommt eine Kopie.
- 03.12.2026: Wie im alten CRM ohne Reiter: nur die Liste der Fälle mit Spalten Nr., Kunde, Thema, Kategorie, Priorität, Zuständig, Termin, Stand. Filtern nach Stand, Kategorie und Person (oben rechts **Alle Personen**). Anlagen öffnest du aus dem Fall oder von Mein Tag.
- 02.12.2026: Oben in der Akte steht die Kette **Kunde › Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service**. Jeder Teil öffnet seine Akte mit einem Klick, noch fehlende Schritte stehen gestrichelt dahinter.
- 27.11.2026: «Service & Garantie» heisst wieder **Aftersales** und steht unter Abwicklung, wie im alten CRM.
- 19.11.2026: **Anhänge** des Falls öffnen in der App (Foto mit Vergrössern und Kopieren, PDF), ✉ schickt eine Datei dem Kunden, **Alle als ZIP** z. B. für den Hersteller.
- 19.11.2026: In der Fall-Akte **Änderungsverlauf**: wer hat wann was am Fall geändert.
- 19.11.2026: Alle neuen Fälle gehen zuerst an Andy; er wählt mit **Mitarbeiter wählen** in der Akte, wer übernimmt. Neuer Filter **Zuzuteilen**.
- 04.11.2026: Die Akte zeigt leere Felder erst nach **+ weitere Angaben**; ausgefüllte stehen wie bisher da.
- 04.11.2026: Im Leitstand stehen nur Zahlen, die nicht 0 sind; «offene Fälle» steht immer da.
- 03.11.2026: «In den Papierkorb» für Service-Fälle, Anlagen und Garantiefälle, mit Rückfrage und «Rückgängig». Zurückholen unter Papierkorb (Menü oben rechts).
- 02.11.2026: Leitstand als Board mit Reaktionszeit, Fall-Akte als ganze Seite mit Arbeitsschritten, Checkliste und Kosten; Meldungen aus dem Störungsformular der Website.
- 31.10.2026: Service-Fall direkt aus einer Mail im Posteingang.
- 22.10.2026: Garantiefall beim Hersteller im Service-Fall.
