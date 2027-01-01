# 0091 – Sprachen je Mandat: Halora nur noch Deutsch

Stand: 01.01.2027

## Anlass

Chris am 1.1.2027: «es gibt kein französisch mehr». Auf der Karte «Wähle, was 'es gibt kein französisch mehr' für
Halora heisst» hat er **«Halora nur noch Deutsch»** gewählt: Kundenportal, Kundenmails und Halora Work zeigen bei
Halora kein Französisch, und es lässt sich wieder einschalten. Dimension Solaire und die französischsprachigen
Monteure bleiben wie heute. Halora hat keinen Standort in der Westschweiz.

## Entschieden

- **Ausblenden, nicht löschen.** Die französischen Texte bleiben in App, Portal und Vorlagen. Welche Sprachen ein
  Mandat anbietet, ist eine Einstellung: `einstellungen.sprachen = { "mandate": { "halora": ["de"] },
"frei_rollen": ["montage", "monteur"] }`. Ohne Eintrag gilt wie bisher Deutsch und Französisch (Dimension Solaire).
  Wieder einschalten: bei `halora` `["de", "fr"]` eintragen, mehr braucht es nicht.
- **Eine Stelle in der Datenbank:** `intern.mandat_sprachen(mandant)` gibt die angebotenen Sprachen,
  `intern.mandat_sprache(sprache, mandant)` die Sprache, in der das Mandat schreibt. Alles, was an Kunden geht,
  fragt dort (Kundenmails: Thread «Fehler bei Offerten beheben» stellt `ausgang_rahmen` darauf um).
- **Neue Unterlagen** (Offerte, Werkvertrag, Rechnung, Wartungsvertrag) und Portal-Zugänge entstehen nur in einer
  angebotenen Sprache: Trigger `ab_sprache` (nach `aa_mandant`) auf diesen Tabellen. Bestehende Unterlagen werden
  nicht angefasst, sie sind so verschickt.
- **Die Sprache am Kunden bleibt stehen** (`kontakte.sprache`). Sie ist eine Angabe über die Person, keine
  Unterlage; so geht beim Wiedereinschalten nichts verloren.
- **Kundenportal:** Die Anmeldeseite erfährt die angebotenen Sprachen mit Telefon und E-Mail (`portal_sprachen`,
  Antwort `sprachen` der Aktion `kontakt`) und merkt sie im Gerät. Mit nur einer Sprache gibt es keinen Umschalter
  auf der Anmeldeseite und keine Sprachwahl unter «Ihr Zugang»; ein Gerät, das auf Französisch steht oder sich
  Französisch gemerkt hat, sieht Deutsch. `portal_sprache_setzen` lehnt eine nicht angebotene Sprache ab,
  Einladung und Werkvertrag aus dem Portal nehmen die Sprache des Mandats.
- **Halora Work:** `meine_sprachen()` sagt der App, was die angemeldete Person sieht. `oberflaeche` sind die
  Sprachen der App (im Mandat Halora nur Deutsch, Rollen aus `frei_rollen` behalten beide), `kunden` die Sprachen
  für Kundinnen und Kunden des aktiven Mandats. Mit nur einer Sprache fallen weg: die Sprachwahl im Menü oben, in
  «Mein Konto», in der Befehlspalette und auf der Anmeldeseite des Geräts sowie das Feld «Sprache» an Lead, Kunde,
  Auftrag, Wartungsvertrag und im KI-Assistenten. Die App zeigt dann Deutsch, im Profil der Person bleibt ihre
  Sprache stehen (`AnmeldeTor`): Im Mandat Dimension gilt sie wieder.

## Bewusst nicht

- Keine französischen Texte, Vorlagen oder Übersetzungen entfernt; Handbuch-Kapitel bleiben zweisprachig.
- Die Sprache am Kunden wird nicht auf Deutsch umgeschrieben.
- Sprache von Partnern (Adressbuch, Subunternehmer), Referenzen, Videos und neuen Mitarbeitenden bleibt wählbar:
  Das sind keine Kundinnen und Kunden von Halora.

## Prüfung

`supabase/tests/sprachen_je_mandat.test.sql` (28), `src/lib/sprachen.test.ts`, `src/layouts/AnmeldeTor.test.tsx`,
`e2e/portalSprachen.ts` (PC und Handy). Fünf Portal-Tests, die die französische Fassung prüfen, schalten
Französisch für sich ein.
