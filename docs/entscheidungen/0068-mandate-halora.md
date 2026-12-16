# 0068 – Zwei Mandate: Dimension Solaire und Halora Energie

Stand: 15.12.2026, Chris

## Ausgangslage

Neue Firma Halora Energie (Muri AG, CI schwarz/gold wie halora.ch). Dimension Work soll beide Mandate haben. Halora
startet leer mit den identischen Funktionen; Kunden wie die Komanis wandern einzeln hinüber. Dimension Solaire fällt
später weg. In Halora arbeiten Chris, Andy, Loris und Davis; kein Standort Westschweiz.

## Entscheid

- **Eine Datenbank** (Chris: «es wird die gleiche bleiben»), Mandat je Datensatz in Spalte `mandant`
  (`mandanten`: `dimension`, `halora`). Bewegungsdaten haben ein Mandat (Liste `intern.mandatstabellen()`),
  Konfiguration bleibt gemeinsam (Einstellungen, Preise, Abläufe, Automationen, Auswahllisten, Lager).
- **Ein Login, oben umschalten** (Chris, Karte 15.12.): `personen.mandate` (erlaubt) und `personen.mandant_aktiv`.
  Umschalter `MandatKnopf` erscheint nur mit mehr als einem Mandat; Wechsel über `mandant_wechseln`, danach lädt die
  App neu. Die neue Halora-Mail wird später einfach die Anmelde-Mail.
- **Sichtbarkeit in der Datenbank:** RESTRICTIVE-Regel `mandat` je Mandatstabelle (`mandant = intern.mandant()`).
  Neue Datensätze erben das Mandat vom übergeordneten Datensatz (Trigger `aa_mandant`, `intern.mandant_eltern()`),
  sonst vom aktiven Mandat.
- **Server-Funktionen:** Alle SECURITY-DEFINER-Funktionen gehören der Rolle `mandatslogik` (ohne BYPASSRLS, Mitglied
  von service_role nur für Schema-Rechte). Dafür gilt Regel `logik` (alles) plus `mandat_logik`
  (`intern.im_mandat`). Ohne Person (Zeitplan) sehen sie beide Mandate. Neue Funktionen: am Ende der Migration
  `select intern.mandatslogik_einrichten();`, sonst scheitert `mandate.test.sql`. Ausnahmen (Tresor, pg_net, cron,
  Speicher, DDL) in `intern.mandatslogik_ausnahme`.
- **Verschieben:** `kunde_mandant_setzen` (nur Administration in beiden Mandaten) nimmt alles mit, was über
  Fremdschlüssel oder Bezug am Kunden hängt. In der Kundenakte im Menü «Zu Halora verschieben».
- **Website:** Jede Website hat ihren Schlüssel; `HALORA_WEBSITE_SCHLUESSEL` führt Anfragen, Störungen und Termin-Links
  ins Mandat Halora (`websiteMandant`). Ein Mandat im Inhalt der Anfrage zählt nie.
- **Aussehen:** `<html data-mandant="halora">` wechselt die Marken-Tokens (index.css), Logo «hal◉ra» und Titel
  «Halora Work».

## Offen

- Zuständigkeiten in Halora (heute gemeinsame Regeln; Bulle-Leads gingen an Filipe, der nicht in Halora ist).
- Halora-Firmenangaben (Rechtsform, UID, MWST), Absender-Mail, Werkvertrag/Rechnungs-Layout im Halora-CI.
- Website halora.ch braucht einen Server (wie dimension-solaire.ch), der mit dem Halora-Schlüssel aufruft.

## Nachtrag 16.12.2026: jede Akte verschieben, Zeiterfassung, Apps

- Chris: «jeden Kunden, jeden Auftrag, jeden Lead manuell von Dimension nach Halora». `mandat_verschieben(tabelle, id,
mandant, probe)` nimmt die ganze Auftrags-Kette (nach oben bis zum Lead, nach unten alles mit Fremdschlüssel oder
  Bezug). Kunde und Gebäude ziehen mit, wenn im alten Mandat nichts mehr daran hängt; sonst bleiben sie dort und das
  neue Mandat bekommt eine Kopie mit neuer Kundennummer. Die Rückfrage zeigt vorher, was mitkommt (`probe`).
  Knopf in Kunde, Lead, Offerte, Projekt (Menü ⋯) und Service-Fall (`src/components/shared/mandat/`).
- Zeiterfassung und Abwesenheiten gehören der Person, nicht dem Mandat: Zeiten, Saldo und Ferien sind in beiden
  Mandaten dieselben (Test `mandat_verschieben.test.sql`). Im Team sieht jedes Mandat nur seine Personen.
- Apps in der Seitenleiste je Mandat (`appsFuer` in `src/lib/apps.ts`): Halora mit eigener Website; Leads, Akquise,
  Messe folgen als Halora-Fassung.
