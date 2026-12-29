# 0069 – Werbe-Kontrolle: was jede Werbung kostet und bringt

Stand: 27.12.2026, Chris

## Ausgangslage

Halora startet Google Ads (Fokus Photovoltaik, dann Wärmepumpe, Klima, Dach). Chris will je Werbefranken sehen, was
an Deckungsbeitrag zurückkommt, und das Budget einmal im Monat nach fester Regel anpassen. Chris (Karte 27.12.):
«Ein Reiter, alle Kanäle», also Google automatisch, übrige Kanäle (Meta, Solarguide, Flyer, Zeitung, Brief, Messe)
monatlich von Hand, je Bereich Solar/Wärmepumpe/Klima/Dach.

## Entscheid

- **Reiter «Werbung» in Marketing**, nur mit Recht `preise` oder `finanzen` (wie die übrigen Marketing-Kosten).
- **Herkunft je Anfrage** in `verkaufschancen.herkunft` (gclid, gbraid, wbraid, fbclid, utm_*, einstieg, referrer),
  leere Werte werden nicht gespeichert. Kanal rechnet `intern.herkunft_code` (Code von Hand, Klick-IDs, utm, Quelle);
  dieselben Codes nutzt später der Marketingplan.
- **Stufen** Anfrage → Besichtigung → Offerte → Auftrag (oder verloren) in `anfrage_stufen`, je Stufe das erste Datum,
  gesetzt von Triggern auf Leads, Offerten und Projekten. Auftragssumme aus dem Auftrag, Deckungsbeitrag von Hand
  (`werbung_auftrag_setzen`).
- **Kosten** in `werbe_kosten` (Tag, Ebene Kampagne/Keyword/Anzeige, IDs, Zielseite, Impressionen, Klicks, Kosten,
  Conversions; eindeutig, Neusenden überschreibt). Google über Edge Function `werbung` (POST, Bearer
  `WERBUNG_SCHLUESSEL`, ≥ 24 Zeichen) aus dem Skript `scripts/google-ads/werbekosten.js` (täglich, letzte 7 Tage, liest
  nur). Andere Kanäle monatlich über `werbe_kosten_erfassen`; Kanäle mit Preis je Lead (Solarguide CHF 85) rechnet
  die Datenbank aus der Zahl der Leads.
- **Monatsprüfung** je Kampagne mit Zielwert (Vorschlag DB je Auftrag × Abschlussquote × 0,5). Regel in
  `lib/werbung.ts`: unter Ziel und schon Offerte/Auftrag → +20 bis 30 %; stimmt ohne Auftrag → gleich; über Ziel →
  erst umbauen, danach kürzen; nie verdoppeln (Datenbank prüft); Saison (Klima Mai–Aug). Entscheid mit Grund in
  `werbe_entscheide` (je Kampagne und Monat einer), das neue Budget trägt Chris selbst in Google ein.
- **Rückmeldung an Google**: CSV «Conversions aus Klicks» (`GET …/werbung/<name>.csv`, HTTP-Basic, Benutzer = Mandat,
  Passwort `WERBUNG_CSV_PASSWORT`): Aufträge mit gclid der letzten 90 Tage, Deckungsbeitrag als Wert, CHF, keine Namen.
- Dimension Work schaltet in Google nichts ein und ändert dort kein Budget.

## Folgen

- Neue Tabellen haben ein Mandat; Konfiguration in `einstellungen.werbung` (Bereiche, Kanäle, Regel).
- Einrichten: `docs/werbung.md`.

## Nachtrag 29.12.2026: Rechner-Zahlen von halora.ch

Chris hat in der Rechner-Prüfung (Punkt 13) entschieden: Berechnungen ohne Kontakt lösen keine interne Mail und keinen
Lead mehr aus, die Website zählt sie nur. Der Zeitplan holt stündlich `GET https://www.halora.ch/api/zahlen/?von=…&bis=…`
(Bearer = `HALORA_WEBSITE_SCHLUESSEL`, derselbe Schlüssel wie der Webhook) für die letzten 35 Tage und schreibt sie über
`website_zahlen_einlesen` in `website_zahlen` (Mandat Halora; der Zeitraum der Antwort ersetzt die Tage darin). Solange die
Abfrage noch nicht live ist (404/405), meldet der Lauf das ohne Fehler. Die App liest nur `website_zahlen()` (Recht wie
Werbekosten) und rechnet in `lib/rechnerZahlen.ts` den Weg (geöffnet → gestartet → Ergebnis → PDF → Bericht → Beratung →
Anfrage), die Abbruch-Schritte und die Quellen; Karte «Rechner auf halora.ch» im Reiter Werbung, nur im Mandat Halora.
Anfragen mit `annahmen_version` merken diese in der Herkunft und in der Notiz.
