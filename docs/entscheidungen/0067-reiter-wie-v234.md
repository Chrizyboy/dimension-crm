# 0067 – Reiter aller Seiten wie das alte CRM

Stand: 03.12.2026

## Ausgangslage

Chris (03.12.2026): «Alle bestehenden Register im alten CRM waren bereits geprüft und haben Sinn gemacht, im neuen
nicht mehr. Übernimm es wie im alten!!» Nach Entscheid 0063 (Seitenleiste wie V234) hatten viele Seiten mehr Reiter
als V234 (Marketing zehn, Rechnungen acht, Einstellungen eine lange Liste) oder andere Namen.

## Entscheid

Reiter je Seite wie in V234, danach nur die besprochenen Zusätze:

| Seite                      | Reiter (V234)                                                    | Besprochene Zusätze dahinter                                                |
| -------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Mein Tag                   | Mein Tag · Spesen                                                | (Aufgaben über den Knopf «Aufgabe», wie V234 als Fenster)                   |
| Dashboard                  | keine                                                            |                                                                             |
| Marketing                  | Kunden anschreiben · Social Media · Newsletter                   |                                                                             |
| Ausschreibungen            | keine (Leitstand)                                                | Grossprojekte (oben umschalten)                                             |
| Offerten                   | Neue Offerten · Offerten Bulle · Offerten Muri · Nachfassen      | Knopf «Offerten-PDFs einlesen» in Bulle/Muri                                |
| Preise                     | Kundenansicht · Preisberechnung (darin Aktuell/Archiv)           |                                                                             |
| Kunden                     | keine                                                            | Adressbuch (oben umschalten)                                                |
| Bauplanung                 | Bauplanung · Zeitplanung · Bewilligungen                         | Baustelle, Einkauf (oben umschalten)                                        |
| Verträge                   | Werkverträge · Wartungsverträge                                  | Knopf «Inspektionen»                                                        |
| Rechnungen                 | Aus dem CRM · AbaNinja                                           | Eingangsrechnungen                                                          |
| Finanzen (eigener Eintrag) | Übersicht · Zahlungen · Material · Fixkosten · Eingänge · Bank   | Projekte & Marge                                                            |
| Aftersales                 | keine (Leitstand)                                                |                                                                             |
| Einstellungen              | Mein Konto · Änderungsprotokoll · Backup · Helpdesk · Papierkorb | Firmen-Einstellungen in der Liste unter Mein Konto (V234: Nutzerverwaltung) |

- Die übrigen Ansichten sind nur ausgeblendet, nicht gelöscht. Öffnet ein Link (Glocke, Kachel, Lesezeichen) eine
  davon, steht sie hinten in der Leiste (`reiterWieAlt` in `src/components/ui/reiter.tsx`), damit man zurückfindet.
- Leads macht ein eigener Thread (PR #194).
- Neue Reiter nur mit Ja von Chris (wie Entscheid 0061).

## Folgen

- Spesen sind ein Teil von Mein Tag (`teilVon: 'today'`), Finanzen hat wieder einen eigenen Eintrag unter Abwicklung,
  Aufgaben und Automationen haben keinen Eintrag (`ohneEintrag`). Adressen bleiben gleich.
- Alte Finanz-Adressen (`?reiter=cockpit`, `lieferanten`, `liquiditaet`) führen auf die neuen Reiter.
