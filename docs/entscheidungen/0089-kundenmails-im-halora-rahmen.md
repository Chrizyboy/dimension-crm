# 0089 Alle Kundenmails im Halora-Rahmen, mit zuständiger Person und Kundenportal

Datum: 01.01.2027

## Ausgangslage

Chris (1.1.2027): «die offerten die wir aus dem crm schicken müssen sinnvoll geschickt werden und immer auf das
kundenportal verweisen», «natürlich auch mit schönem design», «bilder des zuständigen beraters usw es muss einfach
perfekt sein», «in allen mails die wir an die kunden schicken». Bisher gingen alle Mails als schlichter Text (Aptos
11 pt) aus dem Outlook der Person; die Richtofferte-Mail war die allgemeine Offert-Mail, obwohl die Vorlage
«Richtofferten Halora» (Abschnitt 8) ihren Inhalt festlegt. Die Liste aller Kundenmails steht in
`/mnt/project-files/verkauf/kundenmails/liste-aller-kundenmails.md` (Projektablage, nicht im Repository).

## Entscheid

- **Ein Rahmen, an einer Stelle.** Der Versand aus dem Ausgangskorb (`_shared/versand.ts`, `mitRahmen`) fragt je Mail
  `ausgang_rahmen(id)` und setzt `kundenRahmen()` aus `_shared/kundenmail.ts` um den Text: Logo, Text, Hinweis aufs
  Kundenportal, Karte der zuständigen Person, Firmenangaben. So bekommt ihn jede Kundenmail, auch eine neue, ohne dass
  ein Modul daran denken muss. Aussehen wie die freigegebene Richtofferte (weiss, Gold `#e8a317`, Grau `#6e6e73`).
- **Wer ihn bekommt** entscheidet die Datenbank: Kanal Mail, Kontakt gesetzt, Mandat in `einstellungen.kundenmail.mandate`
  (heute nur Halora; Dimension Solaire läuft aus), Art nicht in `einstellungen.kundenmail.ohne_rahmen` (Lieferanten,
  Subunternehmer, Ausschreibungen, intern, Newsletter und Serien-Mails mit eigenem Layout), Kontakt ohne Rolle im
  Adressbuch (Geschäftspartner). Die Anmeldemail von Halora Work ans Team geht nicht über den Ausgangskorb und bleibt
  schlicht; die Codes des Kundenportals siehe «Folgen».
- **Zuständige Person wie im Portal** (`intern.portal_zustaendig`), sonst wer sendet. Nummer: `profil.mobil`, sonst
  `profil.telefon`; Funktion `profil.position`; Foto `personen.portrait` (setzt nur die Person selbst, Kundenportal
  Entscheid 0086). Ohne Foto der Anfangsbuchstabe, nie ein fremdes oder erfundenes Bild. Logo und Foto gehen als
  Inline-Anhang (cid), weil Outlook fremde Bilder oft sperrt.
- **Kundenportal nur, wenn es trägt:** Portal an (`intern.portal_an`), Adresse in `einstellungen.portal.url.<mandat>`
  und ein Zugang (aktiv oder eingeladen) mit genau der Empfänger-Adresse. Sonst kein Verweis, damit kein Link ins Leere
  führt. Kein Code und kein Schlüssel in der Mail; angemeldet wird mit der Mail-Adresse und einem Code per Mail.
- **Richtofferte-Mail nach Vorgabe Abschnitt 8:** Dank, Satz zu Halora, Investition nach Förderung und Bandbreite
  wie im PDF, nächster Schritt Termin vor Ort ab Datum. Die Zahlen hält `offerten.richtwerte` beim Anlegen fest. Das
  PDF selbst bleibt unverändert.
- **Der Rahmen verhindert nie den Versand:** scheitert die Abfrage, geht die Mail schlicht raus.

## Folgen

- Die Portal-Mails (Einladung, Antwort, Hinweis) bekommen den Rahmen über den Ausgangskorb; die Empfangsbelege des
  Portals (direkt versendet) rufen `kundenRahmen()` selbst auf. Das Portal baut keinen eigenen Rahmen.
- Nachtrag 01.01.2027 (Kundenportal): Auch **Anmeldecode, Bestätigungscode und beide Empfangsbelege** des Portals
  tragen den Rahmen (`imRahmen` in `_shared/portal.ts`, Angaben aus `portal_code_rahmen` bzw. `portal_mail_rahmen`,
  dieselbe Person und Firma wie `ausgang_rahmen`, Sprache über `intern.mandat_sprache`). In diesen Mails steht
  weiterhin **kein Link ins Web**: kein Knopf zum Portal, kein Impressum-Link, nur Telefon und Mail. Kennt die
  Datenbank den Rahmen nicht oder scheitert die Abfrage, geht die schlichte Fassung: ein Code wartet nie.
- Offen, nach PR 233 (`portal_zugang_anlegen`): Beim Senden einer Offerte legt Halora Work den Portal-Zugang an, die
  Offert-Mail ist dann zugleich die Einladung, mit Schlüssel `portal_hinweis:<fassung>:<zugang>` gegen doppelte Mails.
- Texte im Mail-Fenster bleiben Text; wer den Rahmen sehen will, findet Bilder je Art in der Projektablage.
