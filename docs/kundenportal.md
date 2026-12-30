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
Körper JSON, höchstens 4 KB.

| `aktion`            | Felder                                                          | Antwort                                                                                                                              |
| ------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `code`              | `email`                                                         | immer `{ "ok": true }`, ob es die Adresse gibt oder nicht                                                                            |
| `anmelden`          | `email`, `code` (sechs Ziffern)                                 | `{ "ok": true, "token", "gueltig_bis" }` oder 401 `code`                                                                             |
| `sicht`             | `token`                                                         | `{ "ok": true, "sicht": { person, absender, ansprechperson, gebaeude[], erledigt[], dokumente[], vorgaenge[] } }` oder 401 `sitzung` |
| `abmelden`          | `token`                                                         | `{ "ok": true }`                                                                                                                     |
| `dokument`          | `token`, `fassung` (UUID)                                       | `{ "ok": true, "titel", "url" }` (Link gilt eine Minute) oder 404 `dokument`                                                         |
| `unterschrift_code` | `token`, `fassung`, `zustimmung`, `berechtigung` (beide `true`) | `{ "ok": true, "kanal", "an" (gekürzt), "gueltig_min" }` oder 409 (`keine_nummer`, `gebremst`, `unterzeichnet`, `frist`)             |
| `unterschreiben`    | `token`, `fassung`, `code`                                      | `{ "ok": true, "stand": "teil" oder "unterzeichnet", "unterzeichner"[] }` oder 401 `code`                                            |

Fehler: 400 (`email`, `code`, `sitzung`, `dokument`, `erklaerung`, `aktion`), 403 (`unterschrift_aus`, `berechtigung`), 401 `schluessel`, 413 `zu_gross`, 502 `versand`,
503 `nicht_eingerichtet`.

## Einrichten (wenn es so weit ist)

1. Secrets in Supabase: `PORTAL_SCHLUESSEL` (`openssl rand -hex 24`) und `PORTAL_ABSENDER` (Postfach von Halora in
   Microsoft 365, die App braucht dafür Mail.Send wie für die Anmeldemail, `docs/anmeldung.md` 3a).
2. Denselben `PORTAL_SCHLUESSEL` als Geheimnis beim Portal-Server hinterlegen, nie im Browser-Code.
3. In `einstellungen.portal` die Adresse prüfen (`url.halora`) und `aktiv` auf `true` stellen (nur Administration).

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

Noch offen: Beleg als PDF für den Kunden, Erfassen der Papierunterschrift mit Foto, Widerrufs-Zustände, Offerte im
Portal annehmen. Vor dem Einschalten: die sechs Punkte für den Anwalt (`portal-konzept-werkvertrag`).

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

## Regeln

- Fassungen nie von Hand in `dokument_fassungen` schreiben und nie ändern; neue Fassung statt Korrektur.
- Einladung immer über `portal_einladen` (Ausgangskorb, Freigabe). Nie einen Zugang von Hand in die Tabelle schreiben.
- Sperren nur über `portal_sperren` mit Grund. Es wirkt sofort.
- Was die Kundin sieht, rechnet nur `intern.portal_sicht_fuer`. Neue Angaben dort ergänzen, nie im Portal-Server.
- Neue Ereignis-Art: Satz DE/FR in `einstellungen.portal.ereignisse`, dann `intern.portal_ereignis` im Ablauf rufen.
