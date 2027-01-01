# Modul: Grossprojekte (Contracting-Monitor)

**Zweck:** Magnet für grosse PV-Aufträge (Entscheid 0082): findet Dächer ab 75 kWp mit viel Verbrauch von Firmen, die selbst
entscheiden und viel Strom brauchen, bewertet sie mit 0 bis 100 Punkten (nur PV), schätzt Grösse, Investition und
Contracting-Preis und führt sie bis zum Vertrag, getrennt vom Tagesgeschäft. Alles bleibt im CRM, keine Mail.

Wunsch von Chris am 30.10.2026. Entscheid: `docs/entscheidungen/0029-grossprojekte-contracting.md`.

**Stand:** gebaut in Phase **8c**.

## So läuft es

1. Jede Meldung von simap und dem Amtsblatt (Ausschreibungs-Monitor) wird auch hier geprüft; dazu von Hand erfasst.
   Dazu die **Dachsuche**: stündlich einige Gebiete um Muri und Bulle, grosse Gebäude mit viel Verbrauch aus dem
   Gebäuderegister, Dach von sonnendach.ch; aufgenommen wird nur, was genug Punkte hat (Nachtrag in Entscheid 0029).
2. Der Server holt mit Adresse oder Parzelle Dach (sonnendach.ch) und Heizung (Gebäuderegister), sofort nach dem
   Erfassen und sonst stündlich.
3. Die Datenbank rechnet Punkte und Schätzung bei jedem Speichern neu (`intern.gp_bewerten`), dazu die
   Youdera-Prüfung (`intern.gp_eignung`: Anlage passend zum Verbrauch, Weg, Ersparnis, Ampel von drei Seiten). Dächer
   mit schon gebauter PV (Bundesregister, `_shared/pv_register.ts`) fallen heraus (Nachtrag 19.11.2026).
   Die Akte zeigt «Warum und wie» mit Verkaufsblatt der Recherche und Link zum Grundbuch des Kantons.
4. Starke Treffer meldet die Glocke einmal; die Karte auf «Mein Tag» zeigt die besten.
5. Andy übernimmt (ohne Lead, Entscheid 0082), legt auf später (Wiedervorlage) oder sagt Nein (mit Grund); schnell
   im Reiter «Diese Woche» mit den Tasten J/B/N. Lead und Kunde entstehen erst mit «An Verkauf übergeben».
6. Bewilligte bleiben bis zum Vertrag hier (Pipeline, Nachtrag 2.11.2026): Stufen, nächster Schritt, wer entscheidet,
   Verlauf, Rechner, Unterlagen und Stand bei Youdera in der Projekt-Akte (ganze Seite).

## Daten

- Besitzt: `grossprojekte`, Einstellung `grossprojekte` (mit `suche`), Fortschritt der Dachsuche in
  `intern.gp_suchkacheln`, Vorrat in `intern.gp_suchvorrat` (pro Woche nur die besten), Recherche und Ansprechperson in
  `grossprojekte.recherche`/`ansprechperson`, verantwortlich in `grossprojekte.verantwortlich_id`, Verlauf in `aktivitaeten.grossprojekt_id`.
- Schreibt über Datenbank-Funktionen in: `verkaufschancen` und `kontakte` (`lead_anlegen`, nur über
  `grossprojekt_an_verkauf`), `benachrichtigungen` (gebündelt).
- Liest: `standorte`, `plz_verzeichnis`, `ausschreibungen` (Verknüpfung zum Dossier).

## Abhängigkeiten

- `src/services/supabase.ts` (Daten), `src/services/integrationen.ts` (`rufeFunktion('grossprojekte', 'anreichern')`),
  `src/services/fachfehler.ts`, `src/services/meldungen.ts`.
- Andere Module werden nicht importiert: Lead und Glocke entstehen in der Datenbank.

## Ereignisse

- **sendet:** keine. **hört auf:** keine (Treffer kommen über `ausschreibung_einlesen` in der Datenbank).

## Ordner

- `components/` – Seite, Liste, Akte, Punkte und Schätzung, Erfassen, Entscheid, Annahmen, Stand der Dachsuche,
  Suchgebiet, Recherche (Eigentümer, Ansprechperson, Schritte), verantwortlich,
  Karte für «Mein Tag»
- `hooks/` – Daten laden (`useGrossprojekte`), Änderungen mit Fehlermeldung (`useAktion`)
- `services/` – Zugriff auf Supabase und die Server-Funktion
- `lib/` – Anzeige-Hilfen (Stufen, Grösse, Adresse, Kartenlink)
- `types.ts`, `schema.ts`, `index.ts`
