# Kundenportal «Mein Halora»

Stand 30.12.2026, Stufe 0 (Fundament). Entscheid: `docs/entscheidungen/0074-kundenportal-fundament.md`.

## Weg einer Anfrage

```
Browser der Kundin → Portal-Server (mein.halora.ch) → Edge Function «portal» → Datenbank-Funktionen portal_*
```

Der Portal-Server hält die Sitzung in einem Cookie (HttpOnly, Secure, SameSite=Lax) und schickt sie bei jedem Aufruf
mit. Im Browser liegt nie ein Schlüssel.

## Vertrag der Edge Function

`POST https://<projekt>.supabase.co/functions/v1/portal`, Kopf `Authorization: Bearer <PORTAL_SCHLUESSEL>`,
Körper JSON, höchstens 12 KB.

| `aktion`              | Felder                                                                                                                                         | Antwort                                                                                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`                | `email`                                                                                                                                        | immer `{ "ok": true }`, ob es die Adresse gibt oder nicht                                                                                                                                                             |
| `kontakt`             | wahlweise `sprache` (`de` oder `fr`), keine Sitzung                                                                                            | `{ "ok": true, "kontakt": { firma?, telefon?, email? } }`, die öffentlichen Angaben der Firma für die Anmeldeseite                                                                                                    |
| `anmelden`            | `email`, `code` (sechs Ziffern)                                                                                                                | `{ "ok": true, "token", "gueltig_bis" }` oder 401 `code`                                                                                                                                                              |
| `sicht`               | `token`                                                                                                                                        | `{ "ok": true, "sicht": { person, absender, ansprechperson, gebaeude[], erledigt[], dokumente[], vorgaenge[], anliegen[], melden[], zugang, personen[], uploads[], upload, termine[], kontakt } }` oder 401 `sitzung` |
| `abmelden`            | `token`                                                                                                                                        | `{ "ok": true }`                                                                                                                                                                                                      |
| `dokument`            | `token`, `fassung` (UUID)                                                                                                                      | `{ "ok": true, "titel", "url" }` (Link gilt eine Minute) oder 404 `dokument`                                                                                                                                          |
| `unterschrift_code`   | `token`, `fassung`, `zustimmung`, `berechtigung` (beide `true`)                                                                                | `{ "ok": true, "kanal", "an" (gekürzt), "gueltig_min" }` oder 409 (`keine_nummer`, `gebremst`, `unterzeichnet`, `frist`)                                                                                              |
| `unterschreiben`      | `token`, `fassung`, `code`                                                                                                                     | `{ "ok": true, "stand": "teil" oder "unterzeichnet", "unterzeichner"[] }` oder 401 `code`                                                                                                                             |
| `anliegen`            | `token`, `id` (UUID vom Gerät), `was` (`frage`, `nachricht`, `stoerung`, `mangel`), `text` (2 bis 2000 Zeichen), wahlweise `objekt`, `fassung` | `{ "ok": true, "rueckmeldung_bis", "nummer" }`; dieselbe `id` nochmals gibt dieselbe Antwort ohne zweiten Vorgang; 429 `gebremst`                                                                                     |
| `sprache`             | `token`, `sprache` (`de` oder `fr`)                                                                                                            | `{ "ok": true, "sprache" }`                                                                                                                                                                                           |
| `abmelden_alle`       | `token`                                                                                                                                        | `{ "ok": true }`, beendet jede Sitzung dieses Zugangs                                                                                                                                                                 |
| `upload_beginnen`     | `token`, `id` (UUID vom Gerät), `was` (`stromrechnung`, `foto`, `dokument`), `name`, `typ`, `bytes`, wahlweise `objekt`                        | `{ "ok": true, "fertig", "vorhanden", "url" }` (`url` = Link zum Ablegen per PUT, `null` wenn die Datei schon da ist); 415 `typ`, 413 `zu_gross`, 429 `gebremst`                                                      |
| `upload_abschliessen` | `token`, `id`                                                                                                                                  | `{ "ok": true }`; 409 `datei_fehlt`, wenn nichts im Speicher liegt                                                                                                                                                    |
| `termin_bestaetigen`  | `token`, `termin` (UUID der Anfrage), `am` (Zeitpunkt, den die Kundin gesehen hat)                                                             | `{ "ok": true }`; 409 `geaendert`, wenn der Termin inzwischen verschoben wurde; 404 `termin`                                                                                                                          |
| `termin_verschieben`  | `token`, `id` (UUID vom Gerät), `termin`, `am`, `text` (2 bis 500 Zeichen)                                                                     | `{ "ok": true, "rueckmeldung_bis" }`; 409 `geaendert`, 404 `termin`, 429 `gebremst`                                                                                                                                   |
| `offerte_wunsch`      | `token`, `id` (UUID vom Gerät), `fassung`, `auswahl` (Schlüssel der gewählten Komponenten), wahlweise `bemerkung` (bis 500 Zeichen)            | `{ "ok": true, "rueckmeldung_bis", "summe_inkl_rappen" }`; 400 `auswahl` (geht nicht zusammen oder leer), 409 `geaendert` (Auswahl aus oder Frist vorbei), 404 `dokument`, 429 `gebremst`                             |
| `beleg`               | `token`, `fassung`                                                                                                                             | `{ "ok": true, "beleg": { … } }` mit den Tatsachen der Bestätigung; 404 `beleg`, solange niemand bestätigt hat; 404 `dokument`                                                                                        |

Fehler: 400 (`email`, `code`, `sitzung`, `dokument`, `erklaerung`, `anliegen`, `art`, `text`, `objekt`, `sprache`, `auswahl`, `aktion`), 403 (`unterschrift_aus`, `berechtigung`), 401 `schluessel`, 413 `zu_gross`, 502 `versand`,
503 `nicht_eingerichtet`.

## Einrichten (wenn es so weit ist)

Eingeschaltet wird erst mit dem ausdrücklichen Ja von Chris. Die Reihenfolge ist so gewählt, dass bis zum letzten
Schritt kein Kunde etwas merkt und jeder Schritt einzeln zurückgenommen werden kann.

Was es dazu von der Geschäftsleitung braucht: bei Cloudflare den Plan «Workers Paid» (kostet, entscheidet Chris),
ein freigegebenes Postfach von Halora in Microsoft 365, den SMS-Absender «Halora» bei ASPSMS, die eigene Unterschrift
samt Häkchen in «Mein Konto» (jede Person für sich), für Messwerte die Installateur-Zugänge der Hersteller. Vor dem
ersten echten Vertrag: Halora Energie AG eingetragen, Online-Unterschrift und AGB vom Anwalt geprüft.

1. **Cloud-Update** (Doppelklick «Dimension Work aktualisieren»): bringt die Migrationen `portal_*` und die Edge
   Function `portal`. Danach ist das Portal da, aber aus (`einstellungen.portal.aktiv = false`).
2. **Secrets in Supabase:** `PORTAL_SCHLUESSEL` (`openssl rand -hex 24`) und `PORTAL_ABSENDER` (Postfach von Halora in
   Microsoft 365, die App braucht dafür Mail.Send wie für die Anmeldemail, `docs/anmeldung.md` 3a). Für den Code bei
   der Unterschrift das SMS-Konto wie im CRM (`docs/integrationen.md`), Absender in
   `einstellungen.portal.unterschrift.sms_absender`.
3. **Portal-Server:** `npx wrangler deploy --config portal/wrangler.jsonc`, dann
   `npx wrangler secret put PORTAL_SCHLUESSEL --config portal/wrangler.jsonc` (derselbe Wert wie in Supabase, nie im
   Browser-Code, nie in Git, nie im Chat), dann die Adresse `mein.halora.ch` zuweisen. Das PDF des Werkvertrags
   braucht den Plan «Workers Paid».
   Prüfen: `https://mein.halora.ch` zeigt die Anmeldung; eine Adresse ohne Zugang bekommt dieselbe ruhige Antwort
   wie eine mit Zugang und keine Mail.
4. **Einstellungen prüfen** (nur Administration): `einstellungen.portal.url.halora`, `mandate` (`["halora"]`),
   `absender`, Wortlaut der Meilensteine (`meilensteine`) und der Schritte (`ablauf_schritte.portal_de/fr`).
5. **Testlauf mit einem erfundenen Kunden,** bevor ein echter Kunde eingeladen wird: `aktiv` auf `true`, im Mandat
   Halora einen Testkunden mit eigener Mail-Adresse anlegen, «Ins Portal einladen», die Mail im Ausgangskorb
   freigeben. Dann der Reihe nach: Anmeldung mit Code, Termin bestätigen, Stromrechnung hochladen, Frage stellen und
   im CRM beantworten, Offerte öffnen und zusammenstellen, Werkvertrag unterschreiben (braucht
   `unterschrift.aktiv = true` und eine hinterlegte, freigegebene Unterschrift in «Mein Konto»), Projekt, Zahlungen
   mit einer Rechnung als PDF, Anlage, Störung melden. Einmal am iPhone, einmal am PC. Danach den Testkunden in den
   Papierkorb.
6. **Erst jetzt echte Kunden einladen.** Einladen ist immer ein Klick in der Kundenakte und eine Freigabe im
   Ausgangskorb; von selbst bekommt niemand einen Zugang.

**Zurück:** `einstellungen.portal.aktiv = false` schaltet das Portal für alle sofort aus: Niemand bekommt mehr einen
Code, offene Sitzungen enden beim nächsten Aufruf, die Daten bleiben. Nur die Unterschrift aus: `unterschrift.aktiv = false`. Ein einzelner Zugang:
«Zugang sperren» in der Kundenakte.

**Lokal gegen die echte Datenbank prüfen** (ohne Cloud, nur erfundene Daten): Edge Functions mit
`PORTAL_SCHLUESSEL`, `PORTAL_ABSENDER`, `MS_LOGIN_URL`/`MS_GRAPH_URL` auf einen Ersatz-Server und
`SPEICHER_URL=http://127.0.0.1:54321` starten, dann `portal/dev.mjs` ohne `--attrappe` (`portal/README.md`). So
lief der Testlauf vom 01.01.2027 (Anmeldung mit Code aus der Mail, Projekt, Rechnung als PDF, Anlage).

## In Halora Work

Kundenakte, Abschnitt «Kundenportal» (`src/modules/customers/components/PortalBox.tsx`, erscheint nur, wenn
`portal_stand(kontakt).an` wahr ist): «Ins Portal einladen» (`portal_einladen`, alle Gebäude des Kunden, Rolle
Eigentümer), «So sieht es der Kunde» (`portal_vorschau`), «Zugang sperren»/«Wieder freigeben», «Protokoll».
Der Stand «Eingeladen» gilt erst, wenn die Mail im Ausgangskorb gesendet ist.

## Ereignisse von selbst

Migration `…_portal_ereignisse_ausloesen`: Trigger `zz_portal` melden über `intern.portal_melde` (nur im Mandat mit
eingeschaltetem Portal, hält nie einen Ablauf auf, nimmt den Satz zurück, wenn der Schritt zurückgenommen wird):

| Ereignis                | Auslöser im CRM                                                                  |
| ----------------------- | -------------------------------------------------------------------------------- |
| `termin_bestaetigt`     | `verkaufschancen.termin_am` gesetzt (ein Satz je Termin-Tag)                     |
| `offerte_bereit`        | `offerten.status` wird `offeriert` (zurück nur bei «in Arbeit»)                  |
| `vertrag_unterzeichnet` | `werkvertraege.status` wird `unterschrieben` (nicht `projekte.unterzeichnet_am`) |
| `gesuch_eingereicht`    | Schritt `gemeinde` eingereicht oder erledigt                                     |
| `netz_angemeldet`       | Schritt `netz` eingereicht oder erledigt                                         |
| `material_bestellt`     | `projekte.material_status` wird `bestellt`                                       |
| `montage_fertig`        | `projekte.bau_status` wird `ibn` oder `fertig`                                   |
| `in_betrieb`            | `anlagen.ibn_am` gesetzt                                                         |

Noch ohne Auslöser: `unterlagen_erhalten` (kommt mit dem Hochladen im Portal) und `nachgefragt`.

## Offerte und Werkvertrag als feste Fassung

Was der Kunde im Portal liest und später unterschreibt, ist immer eine **feste Fassung** in `dokument_fassungen`:
PDF im privaten Speicher `portal` (Ordner = Mandat, nur anlegen und lesen, nie ändern), Prüfsumme SHA-256, Grösse,
wer wann freigegeben hat und bis wann die Fassung annehmbar ist.

- Freigeben nur über `portal_fassung_freigeben` (Offert-Akte und Vertrags-Akte, Abschnitt «Kundenportal»; gemeinsamer
  Baustein `src/components/shared/portal/`, Dienst `src/services/portalFassungen.ts`). Die App legt die Datei ab und
  rechnet die Prüfsumme, die Datenbank prüft Recht, Datei und Frist, zählt die Fassung hoch und zieht die bisher
  gültige zurück («Ersetzt durch Fassung n»). Es gibt je Dokument höchstens eine gültige Fassung.
- Werkverträge gibt nur die Administration frei oder wer als Kürzel in `einstellungen.portal.vertrag_freigabe` steht.
- Annahmefrist: angegebenes Datum, sonst «Gültig bis» der Offerte, sonst heute + `einstellungen.portal.annahme_tage`
  (30), jeweils bis Tagesende Zürich.
- Zurückziehen nur über `portal_fassung_zurueckziehen` mit Grund. Beides steht im Verlauf des Kunden.
- Der Kunde sieht nur freigegebene, nicht zurückgezogene Fassungen seiner Gebäude und nur mit einer Rolle, die Preise
  sehen darf (`intern.portal_dokumente_fuer`). Die Kundensicht nennt nie Pfad oder Prüfsumme; die Datei gibt es nur
  über `portal_dokument` (prüft Sitzung und Sichtbarkeit, vermerkt `dokument_geoeffnet` im Protokoll) und einen Link,
  der nach einer Minute erlischt.
- Die Akten zeigen den Abschnitt nur, wenn `portal_aktiv()` wahr ist (`usePortalAktiv`).

## Unterschrift im Portal

Eigener Schalter `einstellungen.portal.unterschrift.aktiv` (Standard **aus**; `arten` = `werkvertrag`, `kanal` = `sms`
oder `mail`, Wortlaut der zwei Erklärungen und der SMS als Daten). Das Portal kann laufen, ohne dass schon jemand
darin unterschreibt.

- Wer eine Fassung bestätigen muss, steht in `portal_unterschriften` (eine Zeile je Person und Fassung). Beim
  Freigeben entsteht sie für jeden Zugang des Kunden, dessen Rolle unterschreiben darf; weitere Personen (Ehepartner
  mit eigenem Kontakt und Zugang) über `portal_unterzeichner_setzen`, wieder heraus über `portal_unterzeichner_entfernen`.
- Ablauf: `portal_unterschrift_code` (beide Erklärungen angehakt, Frist offen, Rolle darf unterschreiben) gibt dem
  Server Empfänger und Code; `portal_unterschreiben` prüft den Code und bestätigt. Der Code gilt für diese Person, diese
  Fassung, einmal, zehn Minuten; der Kanal SMS verlangt eine Schweizer Handynummer am Kontakt (sonst Papierweg).
- Abgeschlossen ist erst, wenn **alle** Zeilen der Fassung unterzeichnet sind (`intern.portal_fassung_stand`: offen,
  teil, unterzeichnet). Dann setzt `intern.portal_abschluss_pruefen` den Werkvertrag auf «unterschrieben», schreibt in
  den Verlauf des Kunden und läutet die Glocke, genau einmal. Dieselbe Anfrage zweimal gibt dieselbe Antwort.
- Papierweg: Wer den Werkvertrag im CRM von Hand auf «Unterschrieben» setzt, schliesst die offenen Zeilen mit Weg
  `papier`. Eine spätere Bestätigung im Portal ändert nichts mehr.
- Nachweis je Zeile: Wortlaut und Sprache der Erklärungen, Zeit, Kanal, Prüfsumme der Fassung. Nie der Code, keine
  IP-Adresse. Eine unterzeichnete Zeile lässt sich nicht ändern (`unterschrift.fest`), eine abgeschlossene Fassung
  nicht zurückziehen oder ersetzen (`fassung.unterzeichnet`).
- Der Bestätigungscode geht wie der Anmeldecode sofort hinaus (SMS über ASPSMS, sonst Mail), ohne Ausgangskorb, und
  wird bei einem Fehler nie von selbst nochmals gesendet.
- **Unterschrift von Hand** (Migration `…_portal_unterschrift_zeichnung`, Entscheid 0078, Schalter
  `einstellungen.portal.unterschrift.zeichnung`, Standard an): Vor dem Code unterschreibt die Person im Feld auf der
  Seite, mit Finger, Stift oder Maus (`portal/oeffentlich/unterschriftFeld.js`). Gespeichert sind nur die Striche als
  ganze Zahlen im Feld 1000 × 400 (`portal_unterschriften.zeichnung`), nie ein Bild; Seite, Edge Function
  (`_shared/portal_zeichnung.ts`) und Datenbank (`intern.portal_zeichnung_ok`) prüfen dasselbe. Ohne gültige Zeichnung
  gibt es keinen Code (`portal.zeichnung_fehlt`). Der Code gilt für genau die Unterschrift, mit der er angefordert
  wurde; «Neu unterschreiben» beginnt von vorn. Die Zeichnung sieht nur die Person selbst (Kundensicht), der Beleg
  zeigt sie je Person, das CRM neben dem Namen (`Unterzeichner.tsx`). Auf dem Papierweg gibt es keine Zeichnung.

- **Beleg** (`portal_beleg`, Migration `…_portal_beleg`): Sobald mindestens eine Person bestätigt hat, bietet die
  Seite des Werkvertrags «Bestätigung als PDF» an (`GET /api/beleg.pdf?f=<Fassung>`, nur mit Sitzung). Die Datenbank
  liefert die Tatsachen (Vertrag, Nummer, Fassung, Prüfsumme der Datei, wer wann über welchen Weg, Wortlaut der
  Erklärungen, Abschluss erst wenn alle bestätigt haben), der Portal-Server zeichnet daraus das PDF
  (`portal/server/beleg.ts`, Texte DE/FR in `belegText.ts`), jedes Mal gleich. Es gibt keine abgelegte Kopie, die
  von der Tabelle abweichen könnte. Den Beleg bekommt, wer das Dokument sehen darf; jedes Öffnen steht im Protokoll
  (`beleg_geoeffnet`). Die Prüfsumme steht nur im Beleg, nie in der Kundensicht. Auf dem Papierweg nennt der Beleg
  «auf Papier unterschrieben» und keinen Wortlaut.

Noch offen: Erfassen der Papierunterschrift mit Foto, Widerrufs-Zustände, Offerte im Portal annehmen. Vor dem Einschalten: die sechs Punkte für den Anwalt (`portal-konzept-werkvertrag`).

## Startseite: wo steht mein Vorhaben

Migration `…_portal_startseite`: `intern.portal_vorgaenge_fuer(zugang)` rechnet je Vorhaben (Anfrage mit bester
Offerte, Werkvertrag, Projekt, Anlage; dazu Projekte ohne Anfrage) den Stand. `portal_sicht` und `portal_vorschau`
geben ihn als `vorgaenge[]` mit, beide über `intern.portal_sicht_ganz`.

| Feld           | Inhalt                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| `station`      | 0 Beratung, 1 Offerte, 2 Vertrag, 3 Vorbereitung, 4 Montage, 5 Übergabe; 6 = alles erledigt              |
| `phase`        | siehe unten                                                                                              |
| `satz`         | Wortlaut aus `einstellungen.portal.phasen.<phase>.<sprache>` (ohne Datum)                                |
| `rueckmeldung` | `{ art: treffen, melden oder montage, am, spaetestens?, ueberfaellig? }` oder `null`                     |
| `zustaendig`   | `{ name }`: Projektleitung, sonst Betreuung des Kunden, sonst wer die Anfrage führt, sonst wer offeriert |
| `titel`        | Titel des Projekts, sonst der Offerte, sonst das Interesse der Anfrage (Auswahlliste `interesse`)        |

| Phase               | Wann                                                                         | Rückmeldung                                               |
| ------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------- |
| `anfrage`           | Anfrage ohne Termin                                                          | keine                                                     |
| `termin_vereinbart` | `termin_am` in der Zukunft                                                   | `treffen` am Termin                                       |
| `offerte_in_arbeit` | Stufe `zur_offerte`, Offerte in Arbeit oder Termin vorbei                    | `melden`, spätestens Termin + `offerten.ziel_arbeitstage` |
| `offerte_gesendet`  | Offerte `offeriert`, nicht fürs Portal freigegeben                           | `melden` am `nachfassen_am` (wenn künftig)                |
| `offerte_bereit`    | Offerte `offeriert` und gültige Fassung im Portal                            | wie oben                                                  |
| `vertrag_in_arbeit` | Offerte angenommen oder Auftrag angelegt                                     | keine                                                     |
| `vertrag_bereit`    | gültige Fassung des Werkvertrags im Portal                                   | keine                                                     |
| `vorbereitung`      | Werkvertrag `unterschrieben` (ohne Werkvertrag: `projekte.unterzeichnet_am`) | keine                                                     |
| `montage_geplant`   | `bau_status` `terminiert`, Baubeginn in der Zukunft                          | `montage` am Baubeginn                                    |
| `montage`           | `terminiert`, Baubeginn erreicht                                             | keine                                                     |
| `abnahme`           | `bau_status` `ibn`                                                           | keine                                                     |
| `in_betrieb`        | `anlagen.ibn_am` gesetzt oder `bau_status` `fertig`                          | keine                                                     |

- Das Portal verspricht nur Daten, die im CRM stehen. Der Tag für die Offerte ist eine Zusage: abschaltbar über
  `einstellungen.portal.rueckmeldung.offerte`. Ist er vorbei, steht `ueberfaellig: true` und das Portal sagt das
  ehrlich, statt ein altes Datum zu zeigen.
- Nicht sichtbar: verlorene Offerten, Anfragen «kein Interesse», Vorhaben an Gebäuden ohne gültige Rolle des Zugangs.
  Nie Beträge: die stehen nur im freigegebenen Dokument.
- Gibt es einen Werkvertrag, zählt für «bestätigt» nur sein Stand, nicht `projekte.unterzeichnet_am` (das setzt
  `auftrag_erstellen` schon beim Anlegen).

## Fragen und Meldungen

Die Kundin schreibt im Portal unter «Hilfe» eine Frage oder Nachricht, meldet eine Störung oder einen Mangel, oder
stellt bei einem Dokument eine Frage dazu. Daraus wird in der Datenbank genau ein Vorgang (`portal_anliegen_erfassen`):

- **Eine Meldung, ein Vorgang.** Das Gerät vergibt die Kennung, bevor es sendet, und behält sie, bis die Meldung
  angekommen ist (auch über ein Neuladen). Kommt dieselbe Kennung nochmals (Doppelklick, Funkloch, zweites Gerät),
  antwortet die Datenbank gleich und legt nichts Neues an.
- Frage und Nachricht: eine Aufgabe mit Bezug zum Kunden für die zuständige Person (Projektleitung am Gebäude, sonst
  Betreuung; ohne beides die Administration), fällig nach `einstellungen.portal.anliegen.antwort_arbeitstage`
  Arbeitstagen, dazu eine Glocke. Diesen Tag nennt das Portal der Kundin als Zusage; ist er vorbei, sagt es das.
- Störung und Mangel: ein Service-Fall (Kategorie `stoerung` bzw. `reklamation`, Quelle `portal`). Er geht wie jeder
  Service-Fall an die Verteilung. Kunde des Falls ist, wem das Gebäude gehört; wer gemeldet hat, steht als Person vor
  Ort. Im Portal sehen alle Personen am Gebäude denselben Stand (aus dem Service-Fall, mit Termin).
- Wer was melden darf, entscheidet `intern.portal_darf_melden`: Störung mit einer Rolle am Gebäude, sobald es dort ein
  Projekt oder eine Anlage gibt; Mangel nur, wer auch Verträge bestätigen darf, und erst ab Bau. Die Sicht liefert das
  je Gebäude in `melden[]`.
- Bremse: `einstellungen.portal.anliegen.pro_tag` Meldungen je Zugang und Tag.
- Antwort aus der Kundenakte (`portal_anliegen_beantworten`): genau eine je Meldung, nie überschrieben. Sie erledigt
  die Aufgabe, steht im Verlauf des Kunden und im Protokoll des Zugangs. Die Kundin bekommt eine kurze Mail ohne den
  Inhalt (Vorlage `portal.anliegen.antwort_mail`); der Klick auf «Antwort senden» ist die Freigabe dieser Mail.

Geprüft in `supabase/tests/portal_anliegen.test.sql` und im Browser (`e2e/portalMeldungen.ts`).

## Halora erreichen

Viele Sätze im Portal sagen «rufen Sie uns an». Telefon und E-Mail der Firma stehen darum auf der Anmeldeseite (wer
nicht hineinkommt, muss uns erreichen können) und unter «Hilfe» in der Karte «… direkt erreichen», beide als Links
zum Antippen.

- Quelle ist `intern.portal_kontakt(mandat, sprache)`: zuerst `einstellungen.portal.kontakt.<mandat>` (`telefon_de`,
  `telefon_fr`, `email`, `firma`), sonst die Vertragspartei in `einstellungen.werkvertrag.mandate.<mandat>`. Ohne
  Eintrag fürs Portal steht also dieselbe Nummer da wie im Werkvertrag. Ohne französische Nummer gilt die deutsche.
- Ins Portal geht nur, was eine Telefonnummer bzw. eine Mail-Adresse ist; die Oberfläche prüft es vor dem Link noch
  einmal. Ohne Angaben steht nichts da.
- Angemeldet kommt `kontakt` mit der Sicht. Ohne Anmeldung fragt die Seite `POST /api/kontakt` (Aktion `kontakt`, ohne
  Sitzung): Es sind öffentliche Angaben, aufrufen kann die Datenbank-Funktion trotzdem nur der Server.

Geprüft in `supabase/tests/portal_kontakt.test.sql` und im Browser (`e2e/portalKontakt.ts`).

## Mein Zugang und weitere Personen

- Im Portal (Seite «Ihr Zugang»): Sprache wählen (`portal_sprache_setzen`, gilt für Portal und Mails), abmelden, auf
  allen Geräten abmelden (`portal_abmelden_alle`, beendet jede Sitzung des Zugangs). Die Sicht liefert `zugang`
  (Adresse, Sprache, Anzahl angemeldeter Geräte) und `personen[]`: wer am eigenen Gebäude Zugang hat, nur Name und
  Rolle, ohne Adresse; gesperrte Zugänge fehlen.
- Eine weitere Person lädt nie das Portal ein. Wer am Gebäude Verträge bestätigen darf, kann sie wünschen: Das geht
  als Nachricht (`portal_anliegen`) an Halora.
- In der Kundenakte unter **Personen**: `portal_personen(kontakt)` zeigt alle Zugänge an den Gebäuden des Kunden,
  `portal_person_einladen(objekt, vorname, nachname, email, rolle)` findet oder legt den Kontakt an, hängt ihn als
  zweite Person an den Haushalt (`kontakt_zugehoerigkeiten`) und ruft `portal_einladen`: Die Mail wartet im
  Ausgangskorb. Hat die Person schon einen Zugang, bekommt sie nur die Rolle an diesem Gebäude dazu.

Geprüft in `supabase/tests/portal_mein_zugang.test.sql` und im Browser (`e2e/portalZugang.ts`).

## Unterlagen vom Kunden (Stromrechnung, Fotos)

- Im Portal unter **Unterlagen** die Karte «Unterlagen für uns»: Stromrechnung, Fotos (mehrere auf einmal) oder ein
  anderes Dokument. Erlaubt sind PDF, JPG, PNG und WebP bis `einstellungen.portal.upload.max_mb` (15 MB), höchstens
  `pro_tag` (20) Dateien je Person und Tag.
- Weg der Datei: Browser → Portal-Server `POST /api/hochladen` (Körper = Datei, Angaben in den Köpfen `X-MH-Id`,
  `X-MH-Art`, `X-MH-Name`, `X-MH-Objekt`, nie in der Adresse). Der Server prüft Herkunft, Sitzung, Grösse und am
  Anfang der Datei, ob sie wirklich ein PDF oder Foto ist. Dann `upload_beginnen` → Link des Speichers, der nur für
  diesen einen Ablageort gilt und nichts überschreibt → `PUT` der Datei → `upload_abschliessen`. Der Server schickt
  die Datei nur an den Speicher desselben Supabase-Projekts wie `PORTAL_EDGE_URL`.
- Datenbank: `portal_upload_beginnen` merkt die Datei in `portal_uploads` vor (ID vom Gerät, Ablageort
  `portal/<mandat>/<kontakt>/<id>.<endung>` im Speicher `dokumente`, ohne Namen der Kundin).
  `portal_upload_abschliessen` prüft, dass die Datei wirklich im Speicher liegt, und legt erst dann das Dokument in
  `dokumente` an (Ordner `kundenportal`, beim Eigentümer des Gebäudes), dazu Glocke an die zuständige Person, Eintrag
  im Verlauf und im Protokoll des Zugangs. Beide Schritte sind wiederholbar: dieselbe ID zweimal, auch gleichzeitig,
  ergibt eine Datei und ein Dokument.
- In Halora Work: Kundenakte › **Dokumente**, Ordner «Vom Kunden (Kundenportal)». Öffnen, herunterladen und in
  SharePoint sichern wie bei jeder anderen Datei.
- Bekannte Grenze: Die Dateien werden nicht auf Viren geprüft. Darum nur PDF und Fotos, nie Office-Dateien oder
  Programme. Vorgemerkte Dateien, die nie ankamen, bleiben als `offen` in `portal_uploads` stehen und zählen zur
  Tagesmenge.

Geprüft in `supabase/tests/portal_uploads.test.sql`, `portal/server/hochladen.test.ts` und im Browser
(`e2e/portalUnterlagen.ts`).

## Termin vor der Offerte

- Sobald im CRM ein Termin steht (Anfrage im Stand «Termin vereinbart», Termin in der Zukunft), zeigt die Startseite
  die Karte «Ihr Termin»: Tag und Zeit, Dauer, Adresse, wer kommt. Nach dem Termin oder mit dem nächsten Stand
  verschwindet sie. Die Sicht liefert dafür `termine[]` (`id` = Anfrage, `am`, `dauer_min`, `mit`, `ort`,
  `bestaetigt`, `verschieben`, `ablauf`, `vorbereitung[]`).
- **Termin bestätigen** (`portal_termin_bestaetigen`): gilt für genau den Zeitpunkt, den die Kundin gesehen hat.
  Hat Halora den Termin inzwischen verschoben, lehnt die Datenbank ab (`portal.termin_geaendert`) und das Portal
  zeigt den neuen Termin. Zweiter Klick oder zweites Gerät: eine Bestätigung. Im CRM steht sie im Verlauf der
  Anfrage, ohne Glocke.
- **Der Termin passt Ihnen nicht?** (`portal_termin_verschieben`): ein Wunsch, kein Selbst-Umbuchen. Es entsteht
  eine Nachricht («Ihre Fragen und Meldungen») mit Rückmeldetag, eine Aufgabe «Termin verschieben (Kundenportal)»
  für die Person, die zum Termin kommt, dazu Glocke und Eintrag im Verlauf. Ein Wunsch je Termin; dieselbe ID
  zweimal ist derselbe Wunsch. Der Termin im CRM bleibt stehen, bis jemand ihn ändert.
- Setzt Halora im CRM den neuen Termin (wie immer über `setze_stand`), beantwortet der Trigger `zz_portal_termin`
  den Wunsch mit «Ihr neuer Termin: …» und erledigt die Aufgabe. Der neue Termin ist im Portal unbestätigt.
- **In den Kalender eintragen**: `GET /api/termin.ics?t=<Anfrage>` des Portal-Servers, nur mit Sitzung. Inhalt aus
  derselben Sicht wie die Seite (`portal/server/kalender.ts`), nie aus der Adresse.
- «So läuft der Termin ab» und «Das hilft uns beim Termin» sind Daten in `einstellungen.portal.termin` (`ablauf`,
  `vorbereitung` je Bereich der Anfrage, DE/FR). Eine Zeile mit `upload` verweist auf «Unterlagen für uns» und ist
  abgehakt, sobald so eine Datei angekommen ist.
- Bewusst nicht gebaut: freie Zeiten wählen und selbst umbuchen (der Termin-Link aus Entscheid 0052 bleibt der Weg
  dafür), Telefonnummer der Person, die kommt.

Geprüft in `supabase/tests/portal_termin.test.sql`, `portal/server/kalender.test.ts` und im Browser
(`e2e/portalTermin.ts`).

## Offerte zum Zusammenstellen

Chris 31.12.2026: Der Kunde soll in der Offerte mehrere Sachen wählen können, die zusammengehen, «es darf aber nicht
sein dass er sachen auswählt die nicht zusammen gehen». Woher die Auswahl kommt: «Optionen aus Eturnity»
(Entscheid 0077).

- **Wählbar** ist nur, was in `offerten.stueckliste` als optionale Komponente mit Preis steht (Eturnity «Optionale
  Komponenten»). `intern.portal_optionen` gibt ihnen einen Schlüssel aus Gruppe und Bezeichnung. Das Portal erfindet
  nichts dazu und zeigt nur Preise inkl. MWST (gerechnet in der Datenbank, `intern.portal_inkl`).
- **Was zusammengeht**, kreuzt der Berater in der Offert-Akte an (Abschnitt «Auswahl im Portal»): «geht nur mit»
  (mindestens eine der genannten Komponenten) und «geht nicht zusammen mit» (Paar), dazu «empfehlen». Gespeichert in
  `offerten.portal_wahl`, nur über `offerte_portal_wahl_setzen`. Regeln, mit denen sich etwas gar nie wählen liesse
  (Kreis, etwas brauchen, womit es nicht zusammengeht), lehnt die Datenbank ab (`wahl.nie_waehlbar`).
- **Varianten derselben Art** (zwei Speicher, zwei Wechselrichter, zwei Modul-Typen, zwei Unterkonstruktionen, erkannt
  am `typ` der Stückliste, `intern.portal_gleiche_art`) schliessen sich von selbst aus, auch wenn der Berater nichts
  ankreuzt: die Datenbank setzt das Paar beim Freischalten in «geht nicht zusammen mit». Beide zusammen gibt es nur,
  wenn der Berater das Paar ausdrücklich erlaubt (`portal_wahl.zusammen`, in der App: Häkchen wegnehmen, darunter
  steht «Von dir erlaubt»). Anlass: Chris las im CRM die Regel-Häkchen als Auswahl von 10 und 15 kWh (31.12.2026);
  seither sind die Überschriften der Häkchen ganze Sätze und die Zusammenfassung beginnt mit «Regel:».
- **Freischalten** gilt für genau die Fassung, die der Kunde gerade sieht (`portal_wahl.fassung_id`). Ohne
  Freischalten zeigt das Portal die Offerte wie bisher, nur als Dokument. Neue Fassung mit denselben Komponenten und
  Preisen: die Auswahl gilt weiter. Hat sich etwas geändert: aus, bis der Berater neu freischaltet (Trigger
  `zz_wahl`); die Regeln bleiben als Vorschlag stehen.
- **Im Portal** (`#offerte/<Fassung>`, Bereich «Offerte» nur solange es etwas zu wählen gibt): die Offerte als fester
  Baustein, darunter die Komponenten zum An- und Abwählen. Gesperrtes sagt, warum («Geht nur zusammen mit …»), ein
  ausschliessendes ersetzt das andere, und was ohne seine Stütze nicht mehr geht, fällt mit einem Satz weg
  (`offerteWahl.js`). Der Preis zählt mit. Die Seite zählt dabei nur die gelieferten Preise zusammen.
- **Senden** (`portal_offerte_wunsch`) ist ein Wunsch, keine Bestellung. Die Datenbank prüft die Regeln nochmals
  (`intern.portal_wahl_pruefen`) und rechnet die Summe. Es entsteht eine Nachricht mit Rückmeldetag und eine Aufgabe
  «Wunsch zur Offerte … (Kundenportal)» bei der Offerte, für die Person, die sie betreut, mit Glocke. Ein offener
  Wunsch je Fassung: ein zweiter ändert den ersten (keine zweite Aufgabe). Dieselbe ID zweimal ist derselbe Wunsch.
- **Antwort** wie auf jede Nachricht (`portal_anliegen_beantworten`); sie steht im Portal bei der Auswahl.
  Verbindlich wird erst die angepasste Offerte aus Eturnity, die der Berater als neue Fassung freigibt.
- Wer am Gebäude keine Preise sieht, sieht auch die Auswahl nicht (wie bei den Dokumenten).

Geprüft in `supabase/tests/portal_offerte_wahl.test.sql`, `supabase/functions/_shared/portal.test.ts`,
`src/components/shared/portal/PortalWahl.test.tsx` und im Browser (`e2e/portalOfferte.ts`).

## Werkvertrag aus der Auswahl

Chris 31.12.2026: «aber sie sollen den werkvertrag unterschreiben», Karte «Sofort, automatisch» (Entscheid 0079).

- **Einschalten** im Abschnitt «Auswahl im Portal» mit «Kunde kann den Werkvertrag gleich unterschreiben»:
  Zahlungsbedingung und wer für Halora unterschreibt (`p_regeln.vertrag` an `offerte_portal_wahl_setzen`, geprüft in
  `intern.portal_vertrag_regel`). Nur mit eingeschalteter Unterschrift im Portal, nur durch Berechtigte, nur mit einer
  Person, deren Unterschrift hinterlegt und von ihr selbst freigegeben ist (`intern.portal_unterschrift_bereit`).
- **Im Portal** heisst der Knopf dann «Werkvertrag erstellen und unterschreiben». `POST /api/vertrag-erstellen`:
  Datenbank prüft Auswahl und Preis und legt den Werkvertrag an oder passt ihn an (`portal_vertrag_vorbereiten`,
  `werkvertraege.portal`), der Server zeichnet das PDF und legt es ab, `portal_vertrag_freigeben` macht daraus die
  feste Fassung. Danach geht es auf die bestehende Seite «Werkvertrag unterschreiben». Bis zur Unterschrift kann der
  Kunde die Auswahl ändern (neue Fassung, die alte ist zurückgezogen).
- **Nach der Unterschrift** (`intern.portal_abschluss_pruefen`): Vertrag unterschrieben, Offerte angenommen, Auftrag
  über `auftrag_erstellen`, Aufgabe und Glocken. `GET /api/werkvertrag.pdf?f=<Fassung>` liefert den unterschriebenen
  Werkvertrag (einmal erzeugt, Speicher `portal`, `<mandant>/unterschrieben/<fassung>.pdf`); das CRM öffnet dieselbe
  Datei in der Vertragsakte («Unterschriebener Vertrag (PDF)»).
- **Bemerkung** des Kunden: nur Aufgabe, nie Vertragstext.
- Lokal ausprobieren: `node --experimental-transform-types portal/dev.mjs --attrappe`, dann
  `curl 127.0.0.1:8799/offerte-vertrag`.

Geprüft in `supabase/tests/portal_vertrag_aus_auswahl.test.sql`, `portal/server/vertrag.test.ts`,
`portal/server/vertragUnterschrieben.test.ts`, `src/components/shared/portal/PortalWahl.test.tsx` und im Browser
(`e2e/portalVertrag.ts`).

## Projekt: Meilensteine

Migration `…_portal_projekt` (Entscheid 0080, Chris 29.12.2026 «Nur Meilensteine»). Sobald der Auftrag bestätigt ist
(Station 3 oder später), liefert `portal_sicht` zusätzlich `projekte[]`, gebaut aus den Vorhaben des Zugangs
(`intern.portal_projekte_aus`) und dem Fahrplan des Projekts (`intern.portal_fahrplan`, liest die Sicht
`projekt_fahrplan`, also denselben Stand wie die Projekt-Akte im CRM).

| Feld           | Inhalt                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`, `titel`  | wie das Vorhaben; dazu `station`, `phase`, `satz`, `rueckmeldung`, `zustaendig`                                           |
| `montage_ab`   | `projekte.baubeginn`, nur wenn `bau_status = 'terminiert'`                                                                |
| `meilensteine` | je Phase der Ablauf-Vorlage `{ phase, titel, stand, jetzt, nachzug?, schritte: [{ text, stand, am?, eingereicht_am? }] }` |

- **Was der Kunde sieht, ist Daten:** Ein Schritt erscheint nur, wenn `ablauf_schritte.portal_de` gefüllt ist
  (französisch `portal_fr`, sonst der deutsche Wortlaut). Interne Schritte (Installationsanzeige, IAT, Kontrollorgan,
  Beglaubigung) haben keinen Wortlaut. Titel der Meilensteine: `einstellungen.portal.meilensteine.<phase>.<sprache>`.
- **Stand:** `erledigt` (mit `am`), `laeuft` (Stand «teilweise» oder eingereicht, mit `eingereicht_am`) oder `offen`.
  «Nicht nötig» erscheint nicht. Ein Meilenstein ist erledigt, wenn alle seine sichtbaren Schritte es sind. Die
  Schlusszahlung ist für den Kunden erst «erledigt» oder «offen», nie «läuft» (im CRM heisst «teilweise» dort nur:
  eine frühere Rate ist bezahlt).
- **«Hier stehen wir» (`jetzt`)** trägt der Meilenstein, bis zu dem die Arbeit gekommen ist, nicht stur der erste
  unfertige: Im Alltag wird nicht der Reihe nach abgehakt. Läuft am weitesten Meilenstein noch etwas, ist er es; ist
  er fertig, der nächste unfertige danach. Was davor nicht fertig ist, trägt `nachzug`: dort heisst ein offener
  Schritt «noch offen» statt «folgt».
- **Nie dabei:** Fristen, Notizen, Beträge. Wer am Gebäude keine Preise sieht (Rolle ohne `preise`), sieht auch die
  Schritte zu Zahlungen nicht (Anzahlung, Schlussrechnung).
- Niemand pflegt fürs Portal etwas doppelt: Wer im CRM einen Schritt erledigt oder «eingereicht» setzt, ändert damit
  die Seite des Kunden. Auch die automatischen Schritte (Vertrag, Zahlungen, Termin, Montage, IBN) erscheinen so.
- Oberfläche: `portal/oeffentlich/projekt.js`, Bereich «Projekt» in der Leiste nur, solange es `projekte` gibt; die
  Startkarte führt mit «Projekt im Detail ansehen» hin. Attrappe: `curl 127.0.0.1:8799/projekt` (und
  `/projekt-fertig`).

## Zahlungen und Rechnungen

Migration `…_portal_rechnungen` (Entscheid 0080). `portal_sicht` liefert zusätzlich:

| Feld         | Inhalt                                                                                                                                                               |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zahlungen`  | je Projekt `{ projekt_id, titel, summe_rappen, bezahlt_rappen, raten: [{ text, betrag_rappen, stand, bezahlt_am?, verrechnet_am?, rechnung? }] }` aus `zahlungsplan` |
| `rechnungen` | Rechnungen, die zu keiner gezeigten Rate gehören (Service, Wartung, einzelne)                                                                                        |

Eine Rechnung: `{ id, nummer, art, titel?, datum, faellig_am, betrag_rappen, bezahlt_rappen, offen_rappen, stand, bezahlt_am?, pdf }`.
`nummer` ist die auf dem Papier (aus AbaNinja, sonst die eigene). Stand einer Rate: `folgt` (noch nicht verrechnet,
ein Entwurf zählt nicht), `offen`, `teilbezahlt`, `bezahlt`.

- **Wer sieht was:** nur Rechnungen auf den Kontakt des Zugangs im selben Mandat, nur `gestellt`, `teilbezahlt`,
  `bezahlt`. Bei Projekten nur mit einer Rolle am Gebäude, die Preise sieht (`intern.portal_preise_am`). Nie:
  Entwürfe, Stornos, Mahnstufen, Notizen, Rechnungen anderer Kontakte.
- **Das Portal mahnt nicht.** Es sagt «Offen, zahlbar bis …»; Erinnerungen und Mahnungen bleiben der Mahnlauf im CRM
  mit Freigabe. Eine Zahlung erscheint, sobald sie im CRM verbucht ist (Abgleich AbaNinja oder Kontoauszug).
- **PDF:** nur wenn es im CRM abgelegt ist (`rechnungen.dokument_id`, Speicher `dokumente`), zum Beispiel nach
  **Per Mail** oder der Anzahlungsrechnung zum Werkvertrag. `POST /api/rechnung` → Aktion `rechnung` →
  `portal_rechnung_datei` (prüft, vermerkt `rechnung_geoeffnet`) → Link, der nach einer Minute erlischt. Rechnungen,
  die nur in AbaNinja liegen, zeigt das Portal ohne PDF.
- Oberfläche: `portal/oeffentlich/rechnungen.js`, Seite `#rechnungen` unter «Unterlagen» (dort die Karte
  «Zahlungen und Rechnungen» mit «n offen»). Attrappe: mit `/projekt` und `/projekt-fertig`.

## Anlage, Garantie und Service

Migration `…_portal_anlage` (Entscheid 0081). `portal_sicht` liefert zusätzlich:

| Feld      | Inhalt                                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anlagen` | je Anlage an einem Gebäude des Zugangs: `{ id, objekt_id, leistung_kwp, ibn_am, garantie_bis, garantie_laeuft, naechste_kontrolle?, komponenten[], monitoring?, wartung? }` |
| `service` | Service-Fälle dieser Gebäude, neueste zuerst, höchstens 30: `{ id, nummer, objekt_id, anlage_id?, art, art_text, stand, gemeldet_am, termin_am?, erledigt_am?, garantie? }` |

- `komponenten[]`: `{ art, art_text, hersteller?, modell?, anzahl?, seriennummer?, garantie_bis?, garantie_laeuft? }`,
  Bezeichnung aus der Auswahlliste `komponente` in der Sprache des Zugangs. Frist nur mit gültigem Datum.
- `monitoring`: `{ name, link }`, nur wenn der Link mit `https://` beginnt. Die Kennung beim Hersteller bleibt intern.
- `wartung`: `{ paket, naechste?, termin_von?, termin_bis?, gekuendigt_per? }` des aktiven Vertrags, ohne Preis.
- Stand eines Falls für Kunden: `gemeldet` (neu), `termin`, `erledigt`, sonst `in_arbeit`. Nie: Titel, Beschreibung,
  Verlauf, Checkliste, Fehlercode, Priorität, Zuständige, Reaktionsfrist.
- Sehen darf es, wer am Gebäude eine gültige Rolle hat (`intern.portal_haeuser`), im selben Mandat.
- Oberfläche: `portal/oeffentlich/anlage.js`, Bereich «Anlage» (nur wenn `anlagen` nicht leer ist). Attrappe: mit
  `/projekt-fertig`.
- Messwerte im Portal selbst sind noch nicht gebaut: Sie brauchen die Zugänge der Hersteller.

## Regeln

- Fassungen nie von Hand in `dokument_fassungen` schreiben und nie ändern; neue Fassung statt Korrektur.
- Einladung immer über `portal_einladen` (Ausgangskorb, Freigabe). Nie einen Zugang von Hand in die Tabelle schreiben.
- Sperren nur über `portal_sperren` mit Grund. Es wirkt sofort.
- Was die Kundin sieht, rechnet nur `intern.portal_sicht_fuer`. Neue Angaben dort ergänzen, nie im Portal-Server.
- Neue Ereignis-Art: Satz DE/FR in `einstellungen.portal.ereignisse`, dann `intern.portal_ereignis` im Ablauf rufen.
