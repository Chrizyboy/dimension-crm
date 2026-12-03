# 0060 – Glasoptik wie V234 (19.11.2026)

## Ausgangslage

Chris hat die Vorlage als «V234» weiterentwickelt (V233 plus neue Glasoptik) und möchte, dass Dimension Work alle
Funktionen daraus hat, gleich funktioniert und genauso aussieht. Ein Abgleich zeigte: fast jede Funktion ist schon da,
der grösste Unterschied ist das Aussehen. Darum kommt zuerst die Optik (Etappe 1), danach Startansichten und Namen
(Etappe 2), Bedienung wie Rechtsklick und PC/Handy-Umschalter (Etappe 3) und Rechte pro Bereich und Person (Etappe 4).

## Entscheid

- **Wand und Glas:** Hintergrund ist ein weicher Farbverlauf (`--wand`), Flächen sind Milchglas (`--glas`,
  `--glas-unschaerfe`, `--glas-rand`, `--glas-schatten`). Die Tokens `surface`, `muted` und `border` sind halb
  durchsichtig, damit alle bestehenden Ansichten ohne Umbau mitziehen.
- **Unschärfe nur auf grossen Flächen** (Klasse `glas`: Karten, Reiterleiste, Seitenleiste, Kopf-Knöpfe, schwebende
  Fenster und Menüs). Listen (`liste-glas`) und Zeilen bekommen helles Glas ohne Unschärfe, sonst ruckelt das Scrollen
  langer Listen in der Windows-App. Schwebendes (`bg-surface` mit `shadow-pop` oder `fixed`) wird fast deckend.
- **Seitenleiste schwebend** mit 14 px Abstand und runden Ecken, Marineblau-Glas, aktiver Bereich als helle Pille mit
  orangem Icon. Unten die **Apps** aus V234 (Website, Eturnity, AbaNinja, Leads-Landingpage, Akquise, Messe) in
  `src/lib/apps.ts`.
- **Kopf ohne Fläche:** Suche als Glas-Pille, runde Glas-Knöpfe für Hilfe, **Vollbild** (F11, in der Windows-App
  über das Tauri-Fenster) und **Aktualisieren** (lädt alle Daten der Ansicht neu, Eingaben bleiben), Glocke und ein
  oranger Kreis mit dem Kurzzeichen.
- **Reiter als Segment-Pille**, Hauptknopf orange mit Verlauf. Abweichung von V234: Schrift auf Orange ist fast
  schwarz statt weiss, weil Weiss auf Orange nur rund 3:1 Kontrast hat (Regel: mindestens 6:1).
- **Schrift:** Systemschrift wie V234 (Segoe UI Variable unter Windows, SF Pro am Mac), Public Sans bleibt Rückfall.
  Titel 28 px, sehr fett. Rundungen 12/16/20 px.

## Folgen

Neue Ansichten nehmen weiter nur Tokens und Bausteine; wer eine grosse Fläche baut, nimmt `Karte` (Glas) statt eigener
Rahmen. Glas nie auf Elemente legen, die pro Zeile vorkommen.

## Nachtrag 19.11.2026: Bedienung wie V234, besser

Chris: «besser als V234, aber alles davon». Darum keine 1:1-Gliederung, sondern die fehlenden Bedienwege:

- **Rechtsklick-Menü** (`src/components/ui/kontextmenue.tsx`, Radix ContextMenu; am Handy lange drücken, Tastatur
  Shift F10). Jede `Datentabelle` mit `onOeffnen` hat es von selbst mit «Öffnen»; weitere Einträge über die Prop
  `aktionen`, gemeinsame Kontakt-Einträge (Google Maps, Anrufen, E-Mail) aus `kontaktAktionen` in
  `src/lib/zeilenAktionen.ts`. Ein Menü pro Tabelle, nicht pro Zeile (lange Listen). Leads zusätzlich Terminblatt
  und Kundenakte, Offerten Kundenakte.
- **Ganzer Text beim Darüberfahren** für abgeschnittene Texte (`truncate`, `line-clamp-*`) in der ganzen App über
  `useVolltext` (setzt ein `title`).
- **PC/Handy-Umschalter**: Windows-App verkleinert das Fenster auf 430×900 und zurück, Handy zeigt die PC-Ansicht
  (Viewport 1280, gemerkt), Browser am PC öffnet ein Fenster in Handy-Grösse.
- **Outlook-Mails (.msg)**: werden im Browser mit `@kenjiuno/msgreader` (erst bei Bedarf geladen) in eine .eml
  umgebaut (`src/lib/mailDatei.ts`); Server und KI lesen weiter nur .eml. `iconv-lite` ist im Browser durch
  `src/lib/iconvErsatz.ts` ersetzt (sonst fehlt Node-«Buffer»).

## Nachtrag 19.11.2026: Startansichten und Namen aus V234

- **Letzte Ansicht gemerkt** (`src/hooks/useLetzteAnsicht.ts`, je Person über den Filter-Speicher): Anfragen & Leads
  und Offerten öffnen ohne `?ansicht=` dort, wo die Person zuletzt war. Beim ersten Mal wie V234: Leads mit der
  **Liste**, Offerten mit **Neue Offerten**. «Zu tun» und «Arbeitsvorrat» bleiben einen Klick entfernt. Besser als
  V234, weil wer mit «Zu tun» arbeitet, nicht jedes Mal umschalten muss. Die Adresse trägt die Ansicht jetzt immer.
- **Alte Namen in der Suche** (`ModulMeta.auchGenannt`): «Bauplanung» findet Projekte & Montage, «Verträge»
  Werk- und Wartungsverträge, «Aftersales» Service & Garantie, «Dashboard» Kennzahlen, «Leads» Anfragen & Leads.
  Die Seitenleiste behält die heutigen Namen (eindeutig, Entscheid 0008).
- **Spesen auf «Mein Tag»**: die Spesen-Karte hat «Spese erfassen» (`#/expenses?neu=beleg` öffnet das Erfassen).
- **Bauplanung Muri | Bulle**: Der Leitstand der Projekte hat die Darstellung «Muri · Bulle» (eine Spalte je
  Standort, nach nächstem Bautag, Phase auf der Karte; `nachStandort` in `lib/leitstand.ts`). Beim ersten Mal diese,
  danach die gemerkte (Nach Phase, Liste).
- **Verträge als ein Bereich**: `ModulMeta.teilVon`/`sammeltitel`. Wartungsverträge sind Teil von «Verträge»
  (Werkverträge); die Seitenleiste zeigt einen Eintrag, beide Seiten oben den `Bereichsumschalter`
  (`src/layouts/`). Module bleiben getrennt (Regel 2), nur die Navigation fasst zusammen. Wer nur einen Teil sehen
  darf, sieht ihn unter seinem eigenen Namen.

## Nachtrag 19.11.2026: Bereiche pro Person

V234 hatte in der Nutzerverwaltung Häkchen je Register und Person. Dimension Work konnte das schon (eigene Auswahl
an `personen.bereiche`, sonst die Rolle, mit «gl» alles; `meine_anmeldung`), aber nur Person für Person. Neu:
**Einstellungen › Personen › Bereiche je Person** (`BereicheMatrix.tsx`), Zeile je aktive Person, Spalte je
wählbarer Bereich, speichert sofort; blasse Häkchen = von der Rolle, «Wie Rolle» setzt zurück. Die Regel steht in
`lib/sichtbareBereiche.ts` gleich wie in der Datenbank. Keine Migration nötig. Daten schützt weiter RLS.

## Nachtrag 3.12.2026: ganzes CRM einheitlich, kinderleicht (Etappe 1)

Chris: «das gesamte CRM im Glas-Design, so simpel wie möglich, kinderleicht und selbsterklärend». Reiter und
Funktionen bleiben wie V234 (Entscheid 0067), geändert wird nur die Optik:

- **Keine Tastenkürzel-Zeichen** auf Knöpfen und in Suchfeldern; die Kürzel gehen weiter und stehen beim
  Darüberfahren und in der Übersicht «?».
- **Tabellenköpfe** in normaler Schrift statt GROSSBUCHSTABEN (leichter lesbar).
- **Selbst gebaute Kästen** (`bg-surface` + `border` + `rounded-lg/xl`) bekommen per CSS dieselbe Glaskante wie
  Listen, ohne Unschärfe. Kennzahl-Kacheln runder.
- **Darstellung umschalten** (Nach Stand · Tabelle, Muri · Bulle · Nach Phase · Liste …) nur noch mit
  `Darstellungswahl` aus `src/components/shared/`, nicht mit Filterchips oder losen Knöpfen.
- **Nur Hauptfilter offen** (Chris per Pop-up): Leads zeigen Suche und Muri/Bulle, Marketing Suche und Gruppe; der
  Rest liegt in `FilterBereich` hinter «Filter» und klappt auf, solange etwas gesetzt ist.
- Erklärung bleibt hinter dem «i» (Chris per Pop-up), die Texte sind auf einen einfachen Satz gekürzt.
