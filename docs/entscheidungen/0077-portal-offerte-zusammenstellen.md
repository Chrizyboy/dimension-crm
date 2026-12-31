# 0077 Kundenportal: Offerte zum Zusammenstellen

Datum: 31.12.2026

## Ausgangslage

Im Entwurf «Neu: Hell» stand die Offerte als vier fertige Varianten. Chris dazu am 31.12.2026: «was ist wenn er hier
mehrere sachen auswählen will die zusammen gehen?» und «es darf aber nicht sein dass er sachen auswählt die nicht
zusammen gehen». Auf die Frage, woher das Portal nimmt, was wählbar ist, wählte er «Optionen aus Eturnity».
Offerten entstehen in Eturnity; ihre optionalen Komponenten stehen mit Preis in `offerten.stueckliste`. Was
zusammengehört, steht nirgends.

## Entscheid

- **Wählbar ist, was Eturnity als Option liefert.** Jede optionale Position mit Preis ist ein Baustein. Das Portal
  erfindet keine Bausteine und keine Preise; Preise inkl. MWST rechnet die Datenbank.
- **Der Berater sagt, was zusammengeht.** Zwei Regeln genügen: «geht nur mit» (mindestens eines davon) und «geht
  nicht zusammen mit». Dazu «empfehlen». Angekreuzt in der Offert-Akte, gespeichert an der Offerte
  (`portal_wahl`), nur über `offerte_portal_wahl_setzen`.
- **Ohne Freischalten keine Auswahl.** Eine vergessene Regel darf nie dazu führen, dass der Kunde etwas wählt, das
  nicht zusammengeht. Darum sieht er die Bausteine erst, wenn der Berater die Auswahl für die freigegebene Fassung
  freigeschaltet hat. Ändern sich Komponenten oder Preise mit einer neuen Fassung, ist die Auswahl wieder aus.
- **Die Datenbank prüft zweimal.** Beim Freischalten: Regeln, mit denen sich etwas gar nie wählen liesse, werden
  abgelehnt. Beim Senden: die Auswahl wird gegen die Regeln geprüft, auch wenn die Seite sie schon anwendet.
- **Die Auswahl ist ein Wunsch** (Annahme von Claude, Chris am 31.12.2026 so mitgeteilt). Sie geht als Aufgabe an
  die Person, die die Offerte betreut. Verbindlich ist erst die angepasste Offerte aus Eturnity als neue Fassung.
  Ein offener Wunsch je Fassung; ein zweiter ändert den ersten.
- **Die Seite zählt zusammen.** Ausnahme von «die Seite rechnet nichts»: Damit der Preis sofort mitzählt, addiert
  die Seite die gelieferten Preise der gewählten Bausteine. Gültig ist die Summe, die die Datenbank beim Senden
  rechnet und in Aufgabe und Nachricht schreibt.

## Bewusst nicht gebaut

- Bausteine, die nicht in der Eturnity-Offerte stehen (eigene Pakete, Erweiterungen später).
- Bestellen oder Annehmen der Auswahl im Portal. Die Offerte selbst nimmt der Kunde weiterhin nicht im Portal an.
- Mengen ändern, Rabatte, Förderbeiträge, Ersparnis oder Amortisation zur Auswahl.

## Folgen

- Migration `portal_offerte_wahl` (Spalten `offerten.portal_wahl`, `portal_anliegen.wunsch`, Funktionen
  `offerte_portal_wahl`, `offerte_portal_wahl_setzen`, `portal_offerte_wunsch`, Trigger `zz_wahl`).
- Edge Function `portal`: Aktion `offerte_wunsch`. Portal-Server: `/api/offerte-wunsch`.
- Portal: Seite `offerte.js` mit `offerteWahl.js`, Bereich «Offerte» nur solange es etwas zu wählen gibt.
- CRM: Abschnitt «Auswahl im Portal» in der Offert-Akte (`PortalWahl`), nur wenn das Portal an ist.
- Ablauf und Vertrag: `docs/kundenportal.md`, Abschnitt «Offerte zum Zusammenstellen».
