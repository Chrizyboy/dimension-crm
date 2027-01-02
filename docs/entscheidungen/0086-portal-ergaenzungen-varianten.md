# 0086 – Kundenportal: sechs Ergänzungen, Richtpreis, Varianten, Freigabe des Werkvertrags

Stand: 01.01.2027

## Anlass

Nach der vierten unabhängigen Prüfung hat Chris am 1.1.2027 entschieden (Karten und Chat): alle sechs vorgeschlagenen
Ergänzungen bauen, Hinweis-Mail «beim Freigeben, mit Häkchen», Rechnungs-PDF im Portal zeigen, Richtofferte «als
Richtpreis, nicht bestellbar, aber Termin-Anfrage machbar», Anzahlung als «Aufgabe mit Entwurf». Dazu: Werkverträge
gibt nur frei, wer zeichnet («werkverträge unterschreiben nur andy und ich», Einzelunterschrift), Zahlungsbedingungen
50/30/20, 70/30 oder eigene Raten bis vier, und Richtofferten wie definitive Offerten «mit Optionen/verschiedenen
Varianten». Das Portal bleibt für Kunden ausgeschaltet.

## Entschieden

- **Richtofferte = Richtpreis.** Im Portal ohne Frist, nicht bestellbar, ohne «Zusammenstellen». Der Kunde kann
  **Termin anfragen** (`portal_anfrage_erfassen`, eine offene Anfrage je Richtofferte, Aufgabe an die Person, die
  die Anfrage führt).
- **Weitere Leistungen** anfragen (Batterie, Ladestation, Wärmepumpe, Wartung): kommt als Aufgabe, es entsteht kein
  Lead von selbst.
- **Hinweis-Mail beim Freigeben:** Häkchen «Kunde per E-Mail informieren» im Fenster «Fürs Portal freigeben». Der
  Klick ist die Freigabe. Kurz, ohne Preis, mit Link zur Anmeldung, je Person und Fassung einmal
  (`portal_fassung_hinweis`).
- **Werkvertrag freigeben nur die Zeichnenden.** Je Mandat in `einstellungen.werkvertrag.mandate.<m>.zeichner`
  (Halora: Chris, Andreas). Auch die Administration darf nicht. Alle anderen fragen die Freigabe an
  (`werkvertrag_freigabe_anfragen`), Zeichnende geben mit Grund zurück (`werkvertrag_freigabe_zurueck`). Trigger auf
  Ausgangskorb, Fassungen und Werkverträgen setzen es durch. Seit dem Abend des 01.01.2027 (Chris: «Nur du und
  Andreas») gilt dasselbe für **Stornieren und Papierkorb**: `intern.vertrag_status_pruefen` (Ziel `storniert`),
  Trigger `vertrag_papierkorb` und der Zweig `werkvertraege` in `intern.papierkorb_sperre`; auch ein Entwurf, auch
  die Administration nicht. Ohne Zeichnende im Mandat (Dimension) bleibt die alte Regel. Wiederherstellen und
  «Storniert → Erstellt» sind nicht eingeschränkt (danach nicht gefragt).
- **Zahlungsbedingungen** bei «Vertrag aus der Auswahl» aus derselben Liste wie beim Auftrag
  (`einstellungen.werkvertrag.konditionen`, `max_raten`), eigene Raten mit Text und Prozent.
- **Ein Wort je Zahlung:** Anzahlung, Anzahlungsrechnung, Zwischenrechnung, Schlussrechnung (FR: Acompte, Facture
  d’acompte, Facture intermédiaire, Facture finale).
- **Anzahlung nach Unterschrift:** kein zweiter Ablauf. Die bestehende Automation «Offerte angenommen: Auftrag
  vorbereiten» legt Entwurf und Aufgabe an. Neu zählt `intern.automation_empfaenger` bei «Rolle» und «Standort» nur
  Personen mit dem Mandat des Datensatzes.
- **Eigene Uploads** ansehen und zurückziehen (Zurückziehen = Papierkorb in Halora Work).
- **Foto zur Störungs- oder Mangelmeldung**, höchstens drei je Meldung; die Dateien hängen am Service-Fall.
- **Rückfrage auf eine Antwort:** eine offene Rückfrage aufs Mal, gleiche Aufgabe, gleiche Zusage.
- **Inbetriebnahme-Protokoll** unter «Unterlagen» und bei der Anlage: das PDF des abgeschlossenen IBN-Rapports, erst
  nach «Fürs Kundenportal freigeben» in der Rapport-Akte (`rapport_portal_freigeben`), verschwindet beim Wiederöffnen.
- **Offene Punkte nach der Abnahme** im Bereich «Projekt» (`intern.portal_maengel_fuer`): Vorbehalte aus dem
  Abnahme-Rapport, eigene Meldungen und Reklamationen. Von Hand erfasste interne Punkte nie. Wortlaut nur bei
  Abnahme und eigener Meldung. Erledigtes bleibt 30 Tage stehen. Gibt es die Anlage schon, steht ein Punkt mit
  Service-Fall nur dort. **Nachtrag 02.01.2027** (Chris, Karte «Nur mit Häkchen 'für Kunde'»): Einen von Hand
  erfassten Punkt sieht der Kunde, wenn die erfassende Person das Häkchen «Für Kunde sichtbar» setzt
  (`projekt_maengel.fuer_kunde`, beim Erfassen über `projekt_mangel_speichern`, später über
  `projekt_mangel_fuer_kunde`), dann mit ihrem Wortlaut, ohne Ort, Frist und Notiz. Das Häkchen ist die Freigabe;
  es geht keine Mail hinaus. Ohne Häkchen bleibt alles wie vorher.
- **Varianten A/B/C** (`offerten.varianten`, `offerten.variante`, gepflegt vom Bereich Offerten): Der Kunde sieht sie
  unter «Unterlagen» mit Preis inkl. MWST und PDF. Bei einer Offerte wählt er eine (`portal_variante_waehlen`):
  gleiche Wirkung wie die Wahl im CRM, Verlauf und Glocke. Fest ist die Variante, sobald ein Wunsch offen, ein
  Werkvertrag da, die Offerte entschieden oder die Frist vorbei ist. Bei einer Richtofferte sind es Richtpreise zum
  Vergleichen.
- **«Zusammenstellen» gilt für die gewählte Variante.** Der Berater prüft die Regeln einmal für die Komponenten aller
  Varianten (`portal_wahl.regeln`). Wechselt die Variante, im Portal oder im CRM, leitet der Trigger `portal_variante`
  daraus ab, was für die neue Stückliste gilt (`intern.portal_wahl_ableiten`). Was in der Variante fest dabei ist,
  erfüllt «nur wählbar mit» und schliesst aus, was nie dazu passt. Ohne Regeln für alle Varianten wird die Auswahl
  beim Wechsel ausgeschaltet, bis jemand sie neu prüft.

## Verworfen

- Richtofferte im Portal bestellbar machen: Sie ist eine Spanne mit Annahmen, kein Angebot.
- Der Kunde stellt zusammen, bevor er eine Variante gewählt hat: Er wüsste nicht, wofür.
- Regeln beim Wechsel der Variante stillschweigend weiter gelten lassen: Sie waren für eine andere Stückliste geprüft.
- Ein eigener Ablauf für die Anzahlungsrechnung neben der bestehenden Automation.

## Offen (Fragen an Chris)

- «Weitere Leistungen»: Aufgabe (so gebaut) oder gleich ein Lead.
- PDF für Rechnungen, die direkt in AbaNinja entstehen.
- Die oben genannten Grenzen (30 Tage, drei Fotos, eine Rückfrage, wer das Protokoll freigibt) sind Vorschläge und
  lassen sich ändern.
