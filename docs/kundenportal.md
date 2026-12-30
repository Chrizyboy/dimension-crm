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

| `aktion`   | Felder                          | Antwort                                                                                                    |
| ---------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `code`     | `email`                         | immer `{ "ok": true }`, ob es die Adresse gibt oder nicht                                                  |
| `anmelden` | `email`, `code` (sechs Ziffern) | `{ "ok": true, "token", "gueltig_bis" }` oder 401 `code`                                                   |
| `sicht`    | `token`                         | `{ "ok": true, "sicht": { person, absender, ansprechperson, gebaeude[], erledigt[] } }` oder 401 `sitzung` |
| `abmelden` | `token`                         | `{ "ok": true }`                                                                                           |

Fehler: 400 (`email`, `code`, `sitzung`, `aktion`), 401 `schluessel`, 413 `zu_gross`, 502 `versand`,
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

## Regeln

- Einladung immer über `portal_einladen` (Ausgangskorb, Freigabe). Nie einen Zugang von Hand in die Tabelle schreiben.
- Sperren nur über `portal_sperren` mit Grund. Es wirkt sofort.
- Was die Kundin sieht, rechnet nur `intern.portal_sicht_fuer`. Neue Angaben dort ergänzen, nie im Portal-Server.
- Neue Ereignis-Art: Satz DE/FR in `einstellungen.portal.ereignisse`, dann `intern.portal_ereignis` im Ablauf rufen.
