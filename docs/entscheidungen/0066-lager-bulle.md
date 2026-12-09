# 0066 – Lager Bulle: Bereich und Platz, EKP und Import der Zählliste

Stand: 30.11.2026

## Ausgangslage

Chris hat die Lagerplanung für das Lager übergeben (in der Übergabe «Lager Muri»; Chris 30.11.2026: «das Lager ist in
Bulle»): Lagerplätze, Erstinventur,
laufende Entnahmen je Auftrag und eine Tabelle mit den Blättern Artikel, Lagerplätze, Bewegungen und Reservierungen.
Im CRM soll man beim Planen eines Auftrags Artikel wählen, Verfügbarkeit und EKP sehen und reservieren, beim
Abschluss ausbuchen, und es soll vor dem Mindestbestand warnen. Bestand, Reservierung, Inventur, Lagerplatz und
Rüstliste gab es im Einkauf schon (Entscheid 0019, 0041).

## Entscheid

- Kein neues Modul und kein zweites Lager: das Lager bleibt der Reiter **Lager** im Einkauf, Lagerort ist das
  bestehende **Lager Bulle**. Bestellungen, Reservieren und Ausbuchen wie bisher (`intern.projekt_lagerort`,
  `lager_buchen` ohne Lagerort nimmt das Lager des Projekts, sonst das erste Lager).
- **Keine festen Lagerplätze** (Chris 30.11.2026: «so einfach wie möglich, die Lagerplätze sind noch nicht fix»): wer
  einen Artikel einräumt, wählt den **Bereich** (Auswahlliste `lagerbereich`: Kabel, Schienen, Paletten, UK / WR,
  Kleinteile; `lagerbestand.bereich`) und schreibt den **Platz** frei dazu (`lagerbestand.lagerplatz`). Gibt es den
  Artikel noch nicht, wird er im Dialog «Lager buchen» erfasst (über `lager_import` mit einer Zeile).
- **EKP** liegt am Artikel (`artikel.lager_ekp_rappen`, nur Recht «preise» lesbar), Lagerwert = Bestand × EKP in
  `lager_uebersicht`.
- **Inventur-Zählliste** (PDF zum Drucken, Excel nach Bereich mit Artikel, Platz, Menge, Einheit, EKP) für die
  Erstinventur beim Einräumen; der Import liest «Menge» als Inventur-Menge. Danach fortlaufend im CRM (Buchungen,
  «Inventur» zählt nach, nur Abweichungen).
- **Import** über `lager_import(lagerort, daten, probe)`: zuerst Probelauf mit Zahlen und Problemzeilen, dann
  übernehmen. Wiederholbar: Inventur-Menge nur beim ersten Mal, Bewegungen mit `import_schluessel` nur einmal,
  Reservierungen nur bis zur Menge der Tabelle. «Auftrag» ist die Projektnummer. Berechnete Spalten (Bestand,
  Verfügbar, Lagerwert, Status) liest das CRM nicht, es rechnet sie selbst.
- **Reservieren** beim Erfassen einer Materialzeile (Menge vorgeschlagen, Warnung unter Mindestbestand), **Ausbuchen**
  per Klick beim Abschluss (Pop-up 30.11.2026 «Per Klick beim Abschluss») über die bisherige Rüstliste.
- Lagerplatz, Inventur und Ausbuchen sind wieder sichtbar (`LAGER_PLANUNG`), Rückgabe und Reklamationen bleiben
  ausgeblendet (`EINKAUF_ZUSAETZE`, Entscheid 0061).

## Nicht im CRM

Raumplanung, Regalmasse und die offenen Punkte zu Traversen, Schienenarmen und Deckenhöhe. Seriennummern der Module
und Wechselrichter laufen weiter über den Wareneingang.

## Nachtrag 01.12.2026: eigene Seite und 3D-Vorschau

Chris nach dem Update: «das ist zu kompliziert und zu versteckt» und «beim Einbuchen ins Lagersystem direkt eine
3D-Vorschau». Darum hat **Lager** einen eigenen Eintrag in der Seitenleiste (`#/stock`, `lagerMeta` im Modul
`purchasing`, sichtbar für alle mit Einkauf & Material über `sichtbarWie`). Die Seite zeigt nur Suche, «Lager buchen»
und die Liste nach Bereich; Nachbestellen, Inventur, Mindestmengen und EKP bleiben im Reiter «Lager» des Einkaufs.
Der Dialog «Lager buchen» zeigt daneben das Lager Bulle in 3D (three.js, erst beim Öffnen geladen). Der Platz bleibt
freier Text: beginnt er mit einem Code vom Schild (K1–K5, S1–S7, M1–M2, E1–E2, U1–U5, T1–T4), leuchtet genau diese
Zone, sonst der ganze Bereich. Masse aus der Übergabe vom 30.11.2026, teils geschätzt (`lib/lagerRaum.ts`). Keine
Datenbank-Änderung.

## Nachtrag 01.12.2026 (2): Artikelnummer, Stückliste, Etikett

Chris: Artikelnummer beim Lager, Stückliste beim Auftrag mit Lagerbestand und Entnahme zum Kontrollieren, Bestand
anpassen, wenn es nicht stimmt, und ein Drucksymbol für die Beschriftung des Lagerplatzes. Umsetzung ohne
Datenbank-Änderung: Artikelnummer über `artikel.artikelnummer` (neu im Dialog, bestehend mit Recht «preise»), Stückliste
ist die bisherige Rüstliste («Ausbuchen») mit Lagerbestand aus `lager_uebersicht`, «Bestand anpassen» bucht eine
Inventur (nur die Abweichung), Etikett 90 × 50 mm über den Druckbereich der App.

## Nachtrag 07.12.2026: 3D auf der Seite, Kleinteile-Gestelle K1–K7

Chris: «Bau im CRM die 3D-Visualisierung im Lager ein. Mach ein richtiges Lagersystem mit sinnvoller Liste und
Ansicht.» Die Seite «Lager» zeigt das Lager Bulle in 3D neben der Liste: Fach anklicken filtert die Liste auf dieses
Fach (leeres Fach: «Hier einlagern» mit Platz und Bereich vorbelegt), die Suche lässt die Fächer der Treffer leuchten,
der Platz in der Liste zeigt das Fach im Bild. Belegte Fächer bekommen Packungen, leere bleiben leer.
Die Kleinteile-Gestelle sind nach dem Foto vom 07.12.2026 nachgebaut (`lib/lagerGestelle.ts`): K1–K4 Spalten des
Würfelregals (A–D), K5–K7 rote Gestelle mit Brettern, Schubladen und Schrank; Platz-Code Gestell + Ebene (von oben) +
Fach (von links), z. B. «K5E1». Das bisherige Regal «T1–T4» entfällt, die Kabelwand heisst «KW1–KW5» (K war doppelt);
im Betrieb war noch kein Platz mit K oder T vergeben. Masse aus dem Foto geschätzt, die Steinpaletten E1/E2 stehen
jetzt vor den Gestellen. Keine Datenbank-Änderung.
Chris 07.12. 21:05: K1–K4 und K5–K7 je als Gruppe (`gestellGruppe`, Regalplan nebeneinander); Schienen S1 oben,
S7 unten, bis vorne im Raum; Kabelwand KW1–KW5 auf einer Holzwand an der Stirnseite des Regals UK + WR (Richtung Tor).
Noch am 07.12.2026 (Chris): alle Plätze im Bild beschriftet (`lib/lager3dEtiketten.ts`), Klick erst aufs Gestell
(Kamera fährt hin, Fächer als Knöpfe), dann aufs Fach; getroffen wird die sichtbare Geometrie, die Zone ist die kleinste
Hülle um den Punkt. Chris «das geht besser» → «Alles drei»: neben dem Bild ein Seitenteil, ohne Wahl Übersicht
(`LagerUebersicht`: Gestelle und Bereiche, Bereich filtert und leuchtet), mit Gestell der Regalplan von vorne
(`LagerRegalplan`, Würfelregal K1–K4 als ein Möbel). Paletten E1/E2 und Modulpaletten M1/M2 verschwinden beim Blick
aufs Gestell; grosse Auswahl bleibt in der Übersicht. 3D heller (ACES, Frontlicht), Liste als Tabelle wie in SAP (Chris 07.12.: «orientiere dich an SAP»), Status nur bei Problemen. Klick auf einen Artikel öffnet die Artikel-Akte (Seitenblatt `LagerArtikelAkte`, mit 3D, Chris: «das 3D-Modell soll bleiben»); gebucht wird aus der Akte in «Lager buchen».
Chris 07.12. abends: intelligente Suche (`lib/lagerSuche.ts`: normalisierte Masse, Stamm, Tippfehler-Abstand,
Kürzel, Platz/Nummer zählen mehr), Reiter «Verlauf» aus `lagerbewegungen` (`services/lagerVerlauf.ts`, Inventur =
Korrektur mit Vermerk), Kennzahlen mit Inventur/Nachbestellen auf der Seite (`LagerKennzahlen`), EKP und Mindestmenge
im Dialog auch auf der Seite. EKP der Kleinteile geschätzt (Internet und Packungspreise, nur wo leer):
`/mnt/project-files/sql-heute/lager-ekp-schaetzung-2026-12-07.sql`. Keine Datenbank-Änderung.
Chris 08.12.2026: «mobile Variante, mit dem Handy scannen und sehen, wo was ist, wenn man was sucht oder nicht weiss,
wo was hinkommt beim Verräumen». Am Handy (schmal, `useSchmal`) zeigt die Seite Lager statt Tabelle und 3D die
Ansicht `LagerHandy`: Suche und «Scannen» (`LagerScanner`, Kamera; eingebauter `BarcodeDetector`, sonst zxing als
WebAssembly aus dem Paket `barcode-detector`, ohne fremden Dienst). Gedeutet wird in `lib/lagerCode.ts`: Platz-Etikett
(QR-Code mit Link `#/stock?platz=…`, öffnet auch aus der Handy-Kamera die Seite beim Fach), dann Artikelnummer oder
gemerkter Code, sonst unbekannt → Artikel antippen, `artikel_code_merken` hängt den Code an `artikel.lager_codes`
(vereinheitlicht, ein Code nur bei einem Artikel). Das Etikett trägt den QR-Code. Datenbank: Migration `lager_codes`
(fürs nächste gesammelte Cloud-Update).
Chris 08.12.2026: Regal UK + WR heisst «R», zwei Seiten R1 (vorne beim Tor) und R2 (hinten), Ebenen A (oben) bis D,
vorerst ein Fach je Ebene («R1A1» … «R2D1»; «falls A2 kommt, sag ich es dir» → `R_FAECHER` in `lib/lagerRaum.ts`).
Alte Codes «U1»–«U5» (U1 unten) zeigen die gleiche Höhe in R1 und R2. Keine Datenbank-Änderung.
Greiferzettel (Chris 08.12.2026): «Offerte aus Eturnity hineinziehen, Kunde anfügen, daraus ein Greiferzettel: was muss
bestellt werden, was haben wir wo, und der Bestand rechnet sich selbst.» `offerte_greiferzettel(offerte)` nimmt das
Material der Eturnity-Stückliste (ohne Leistungen und Optionen) und findet den Artikel über
`intern.artikel_fuer_position`: gemerkte Bezeichnung (`artikel.eturnity_namen`, nur über `artikel_eturnity_merken`),
gleicher Name oder Artikelnummer im Text (sicher), sonst ähnlichster Name (nur Vorschlag). Dazu Platz, frei,
für den Auftrag reserviert und «zu bestellen». Läuft als Eigentümer mit Recht «basis», weil Artikel sonst nur mit
«preise» lesbar sind; der Zettel zeigt keine Preise. Reserviert wird erst beim Auftrag (Chris 08.12.2026, Auswahl 1):
`intern.material_bei_auftrag` reserviert nach dem Vorschlag der Materialliste, was frei ist
(`intern.material_reservieren`); ausgebucht wird weiter per Klick. Die Seite Lager öffnet den Zettel mit
`#/stock?offerte=…` (Knopf in der Stückliste der Offerte und nach dem PDF-Import). Beim Import kann ohne passenden Lead
ein Kunde gewählt werden; die Offerte entsteht dann direkt beim Kunden (`offerte_anlegen` mit `kontakt_id`).
«Bestand stimmt nicht» (Chris 08.12.2026): jede angemeldete Person meldet über `lager_bestand_melden` (gezählte Menge
freiwillig), vermerkt am `lagerbestand` (`gemeldet_*`), Glocke an alle mit Recht «admin». Erledigt durch eine
Korrektur/Inventur (Trigger auf `lagerbewegungen`) oder `lager_meldung_erledigt`. Migration `lager_greiferzettel`
fürs nächste gesammelte Cloud-Update.

## Aufträge aus Offerten und Greiferzettel beim Auftrag (08.12.2026)

Chris: «bestehende offerten müssen übernommen werden in aufträge. offene und dann später abgeschlossene. die aufträge dann in die bauplanung. bei den aufträgen soll man die greiferzettel rauslassen können. auf der offerte ist nicht alles drauf. man muss noch die möglichkeit haben, manuell artikel aus dem lager hinzuzufügen.»

- Angenommene Offerten ohne Projekt zeigt die Bauplanung als Hinweis; übernommen wird per Häkchen über `auftraege_uebernehmen`. Laufende kommen als «Auftrag» (Materialliste aus der Offerte, Reservierung), schon gebaute als «Abgeschlossen» ohne Reservierung. Kein Zahlungsplan und kein Werkvertrag, weil das bei bestehenden Aufträgen erledigt ist und alte Raten sonst als offen erschienen.
- Der Greiferzettel eines Auftrags ist die Materialliste des Projekts (`projekt_greiferzettel`); fehlt sie, wird sie beim Öffnen aus der Offerte vorgeschlagen. Artikel aus dem Lager kommen von Hand dazu (`quelle = 'hand'`) und werden gleich reserviert; nur diese lassen sich wieder entfernen (Reservierung zurück).
- Bewusst über eine Liste zum Anhaken statt automatisch im Cloud-Update: welche alten Aufträge noch laufen, weiss nur das Team.

## K2-Stückliste auf den Greiferzettel (08.12.2026)

Chris: «da k2 auf der offerte zusammen steht, es aber eigentlich viele einzelne artikel sind. hier sieht man die stückliste von k2 die auf den greifer muss.» (K2-Base-Bericht 200018 Rindlisbacher)

- Der K2-Base-Bericht wird unter «PDF-Werte übernehmen» erkannt; gezählt wird nur die letzte Artikelliste (Gesamtliste), die Listen je Dachfläche davor nicht.
- `k2_liste_uebernehmen` ersetzt in der Stückliste die K2-Zeilen (Typ Unterkonstruktion, «K2 Systems …», «Article Number») durch je eine Zeile pro Teil mit K2-Nummer, damit der Greiferzettel den Lagerartikel über die Nummer sicher findet. Beim laufenden Auftrag wird dessen K2-Material ebenso ersetzt (Reservierung frei, Entnommenes bleibt, neu reserviert); von Hand Dazugefügtes bleibt. Ein neuer Bericht ersetzt den alten.
- Leistungen aus Eturnity (Gruppen Montage, Elektrischer Anschluss, Baustelleneinrichtung) zählen nicht als Material, sie gehören nicht auf den Greiferzettel.

## Ruhigere Gestaltung, PDF-Vorschau, Füllstand im 3D (08.12.2026)

Chris: «Mach alles strukturierter und ordentlicher, es ist zu wild. Beim Drucken soll eine PDF-Vorschau aufgehen. Jeder
befüllte Lagerplatz soll im 3D befüllt dargestellt werden, je nachdem wie viele Artikel darin sind; 0 = leer; muss sich im
Tagesgeschäft automatisch ändern.»

- Kennzahlen als eine Zeile statt Kacheln, Inventur/Nachbestellen in den Seitenkopf, Platz-Codes und Schilder neutral.
  Greiferzettel: Zahlen als Satz, Zusätze als ruhiger Text statt Abzeichen, Knöpfe nur bei Vorschlägen.
- Füllstand: `lib/lagerFuellung.ts` (Menge je Zone, im Vergleich zum vollsten Platz derselben Art, logarithmisch),
  Inhalt zeichnet `lib/lager3dInhalt.ts`. Es gibt keine Fach-Kapazität, darum relativ. Quelle ist dieselbe Abfrage wie
  die Liste (`useLager`, auch `useLagerFuellung` für Buchen-Dialog und Akte), jede Buchung lädt sie neu.
- Drucken: PDF mit pdf-lib (`services/listePdf.ts`, `services/etikettPdf.ts` 90 × 50 mm), Vorschau als Bilder über
  pdf.js (`components/PdfVorschau.tsx`), weil der eingebettete PDF-Viewer nicht in jedem Fenster erscheint. Drucken aus
  einem unsichtbaren Rahmen, sonst neues Fenster.

## Greiferzettel getrennt, Bestellliste, Bestand prüfen ab 10 (08.12.2026)

Chris: «Alles, was zu bestellen ist, nicht zusammen auf dem Greifer, sondern getrennt. Daraus eine Bestellliste (neues
Register). Auf dem Greifer abhaken, wenn es eingetroffen ist. Zeigt der Bestand 10 oder weniger, zählt der Mitarbeiter
kurz und passt an, wenn es falsch ist.» Auf die Frage «wenns stimmt, nachbestellen?» wählte er «Nur fragen».

- Zettel in zwei Teilen (`lib/greifer.ts`), gleiche Spalten für Kopf und Zeilen (`GREIFER_SPALTEN`), Drucken im Kopf
  des Fensters (`DialogInhalt aktionen`). Zurück vom Greiferzettel geht mit `history.back()` einen Schritt zurück.
- Tabelle `lager_bestellliste` (Quelle offerte/projekt/lager, Schlüssel Artikel oder Bezeichnung), nur über
  `bestellliste_erstellen` (per Klick, nicht automatisch), `bestellliste_setzen` (Bestellt/Eingetroffen),
  `bestellliste_nachbestellen`; gelesen über `bestellliste()`. Wird aus der Offerte ein Auftrag, wandern die Zeilen mit.
  «Eingetroffen» bucht keinen Bestand; Wareneingang bleibt `lager_buchen`/`wareneingang_buchen`.
- Bestand prüfen: Grenze `einstellungen.lager.pruefen_bis` (Standard 10), offen, solange `lagerbestand.geprueft_menge`
  nicht der Menge entspricht (`lager_pruefen_offen`, Spalte `pruefen` in `lager_uebersicht`). Zählen nur über
  `lager_bestand_pruefen` (bucht Inventur nur bei Abweichung, erledigt eine Meldung). Nachbestellen nur auf Klick.
  Der Knopf «Bestand stimmt nicht» ist in der Oberfläche durch «Bestand prüfen» ersetzt; `lager_bestand_melden` bleibt.

## Artikelstamm (09.12.2026)

Chris: «Zeige pro Fach, was drin ist, wenn man draufklickt. Verknüpfe die Artikel mit unseren Preislisten. Mach einen
richtigen Artikelstamm daraus, damit wir unsere Artikel bewirtschaften können.» Er wählte das neue Register «Artikel»
auf der Seite Lager. Regel (08.12.): technisch gleiche Artikel verschiedener Lieferanten sind EIN Artikel.

- Sicht `artikel_stamm` (Preisliste + Bestand je Artikel), EK = Preisliste, sonst `lager_ekp_rappen`.
- Die Nummer der Preisliste bleibt Hauptnummer (Preis-Import und Eturnity finden sie weiter); weitere Nummern sind
  Zeilen in `lieferantenpreise` (`intern.artikel_nummern`). `intern.artikel_fuer_position` und die Suche finden sie.
- Zusammenlegen nur über `artikel_zusammenfuehren` (Recht `preise`/`admin`): Preise, Bestand, Codes, Eturnity-Namen
  und alle Verweise wandern mit, der andere Artikel geht in den Papierkorb (`artikel.zusammengefuehrt_in`);
  `p_doppelt` = Bestand war doppelt erfasst, zählt nur einmal.
- `lager_uebersicht.ekp_rappen` fällt auf den EK der Preisliste zurück; neue Spalte `weitere_nummern`.
- Welche Lagerartikel zu welchen Preislisten-Artikeln gehören, legt Chris fest (Liste
  `lager/artikelstamm/zuordnung-preisliste.md`); die Daten-SQL läuft erst nach seinem OK im grossen Update.
- Kabelwand heisst R3 (Spalten A rot, B grüngelb, C schwarz), alte KW1–KW5 zeigen dorthin.
