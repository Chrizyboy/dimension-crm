# Anfragen der Website → Lead

Die Formulare auf dimension-solaire.ch (DE und FR) legen direkt einen Lead in **Anfragen & Leads** an, statt nur eine
Mail an info@ zu schicken. Ab dem Eingang läuft die 15-Minuten-Uhr. Entscheid 0047.

## Weg der Anfrage

```
Browser → Website-Backend (/api/lead/) → Edge Function «anfrage» → lead_aus_website() → anfrage_uebernehmen()
```

Der Browser ruft die Edge Function **nie** direkt auf: der Schlüssel liegt nur im Backend der Website. Die
Eingangsbestätigung an den Kunden schickt die Website selbst (Chris 2.11.2026, 2A); das CRM schickt keine zweite.

## Aufruf

- `POST https://<projekt>.supabase.co/functions/v1/anfrage`
- Kopf `x-anfrage-schluessel: <ANFRAGE_SCHLUESSEL>` (gleicher Wert als Supabase-Secret und im Backend der Website)
- Körper JSON, höchstens 64 kB: `{ id, type, receivedAt, data }`, also die gespeicherte Anfrage der Website ohne
  Dateien, Rechner-Bericht und Einwilligungstext.

| Feld         | Inhalt                                                                                                                                              |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | Referenz der Website (`DS-…`), wird zur Kennung `web:DS-…`: dieselbe Anfrage gibt nie zwei Leads                                                    |
| `type`       | `offerte`, `rueckruf`, `kontakt` (nur mit `data.callback`), `report-email` (nur mit `data.followup`)                                                |
| `receivedAt` | Eingang (ISO)                                                                                                                                       |
| `data`       | Felder des Formulars: Name, E-Mail, Telefon, Adresse, Interesse, Gebäude, Eigentum, Zeitpunkt, Zeitfenster, Verbrauch, Dachfläche, Seite, `utm_*` … |

Zuordnung (`supabase/functions/_shared/webanfrage.ts`, mit Tests): Interesse pv/speicher/wp/ladestation → pv,
batterie, waermepumpe, wallbox; Gebäude efh/mfh → Einfamilien-/Mehrfamilienhaus; Zeitpunkt sofort/3m → bis 3 Monate;
alles Weitere als Zeilen in der internen Notiz. Herkunft (Seite, Kampagne, Kontaktwunsch) steht in
`verkaufschancen.herkunft`, Dachfläche und Ertrag der Website in `objekte.dach.website`, Verbrauch in
`objekte.verbrauch_kwh`.

## Antworten

| Status | Körper                                                      | Bedeutung                              |
| ------ | ----------------------------------------------------------- | -------------------------------------- |
| 200    | `{ ok: true, lead: true, nummer: "L123", ergebnis: "neu" }` | Lead angelegt (`schon`: war schon da)  |
| 200    | `{ ok: true, lead: false, grund: "kein_rueckruf" }`         | Kein Lead (z. B. Kontakt ohne Rückruf) |
| 400    | `{ ok: false, fehler: "unvollstaendig", felder: [...] }`    | Referenz oder E-Mail/Telefon fehlt     |
| 401    | `{ ok: false, fehler: "schluessel" }`                       | Schlüssel falsch                       |
| 503    | `{ ok: false, fehler: "nicht_eingerichtet" }`               | Secret `ANFRAGE_SCHLUESSEL` fehlt      |

## Was im CRM danach passiert

1. Doppelte erkennt `anfrage_uebernehmen` (Kontakt schon da → «Erneute Anfrage» am bestehenden Lead). Liest der
   Posteingang die Mail an info@ später noch ein, gibt es keinen zweiten Lead.
2. Zuteilung nach Sprache, Standort und Region (`einstellungen.zustaendigkeiten`, Entscheid 0032).
3. Der Zeitplan holt alle 5 Minuten Dach und Gebäude von sonnendach.ch und dem Gebäuderegister
   (`objekte.dach.sonnendach`); daraus rechnet die Lead-Akte den Richtpreis (nur intern).
4. Nach 15 Arbeitsminuten ohne Anruf, Mail oder SMS: Glocke an den Verkäufer; nach 2 Stunden an `eskalation_an`
   (Chris). Werte in `einstellungen.verkauf`.

## Einrichten

Ohne neues Secret (2.12.2026): Fehlt `ANFRAGE_SCHLUESSEL` in Supabase, prüfen `anfrage` und `termin` gegen
`STOERUNG_SCHLUESSEL`, der schon gesetzt ist (`websiteSchluessel()` in `_shared/umgebung.ts`). Beide Aufrufe kommen vom
selben Website-Server. Darum reicht:

1. `npx supabase functions deploy anfrage --no-verify-jwt` und `npx supabase functions deploy termin --no-verify-jwt`
   (oder Doppelklick «Dimension Work aktualisieren»).
2. Im Web-SSH von Infomaniak (der Schlüssel wird dabei nie angezeigt, nur aus der Störungs-Zeile übernommen):

   ```
   cd /sites/neu.dimension-solaire.ch && git pull --ff-only origin main && sed -i '/^ANFRAGE_/d' .env && echo "ANFRAGE_URL=https://iklwyrbktotucwewkxlj.supabase.co/functions/v1/anfrage" >> .env && grep '^STOERUNG_SCHLUESSEL=' .env | sed 's/^STOERUNG_/ANFRAGE_/' >> .env && grep -c '^ANFRAGE_' .env
   ```

   Es muss `2` erscheinen. Danach Dashboard → Konsolen → «Neu starten». Mails an info@ laufen unverändert weiter.

3. Probe: Rückruf-Formular mit eigener Nummer senden → Lead unter «Zu tun», Glocke nach 15 Minuten.

Eigener Schlüssel (hat Vorrang, braucht ein Supabase-Konto mit Recht auf Secrets):
`irm https://raw.githubusercontent.com/Chrizyboy/dimension-crm/main/scripts/windows/website-anfragen-einrichten.ps1 | iex`.

## Halora (www.halora.ch, Entscheid 0068)

Die Website von Halora Energie läuft auf Cloudflare und schickt jede Anfrage und jede Rechner-Berechnung flach als
JSON (Auftrag Chris 18.12.2026). Mails an info@halora.ch schickt sie weiterhin selbst.

```
Website (Worker «halora-website», src/lib/crm.ts) → Edge Function «website-eingang» → lead_aus_website() im Mandat Halora
```

- `POST https://<projekt>.supabase.co/functions/v1/website-eingang`, Kopf `Authorization: Bearer <HALORA_WEBSITE_SCHLUESSEL>`.
  Das Mandat ist immer Halora; ein Mandat im Inhalt zählt nie.
- Körper: `nummer` (H-…, wird zur Kennung `web:H-…`, Wiederholungen geben keinen zweiten Lead), `eingang`, `name`,
  `email`, `telefon`, `adresse`, `plz`, `ort`, `leistungen` (Solaranlage/Batterie/Wärmepumpe/Ladestation → Interesse,
  Weiteres in die Notiz), `kundenart` (Gewerbe → Gebäudeart gewerbe), `erreichbar`, `nachricht` (Kommentar des
  Kunden), `details`, `seite`, `dateien` (nur die Anzahl kommt in die Notiz). Zuordnung `_shared/halora_eingang.ts`.
  Achtung: `firma` ist der Absender («Halora»), die Firma des Kunden steht in `firmenname` (oder `unternehmen`).
- Werte des Rechners: Objekt `rechner` (nur Felder mit Wert). Übernommen werden nur Zahlen in sinnvollen Grenzen und
  feste Auswahlwerte (`_shared/halora_rechner.ts`): `verbrauch_kwh` ans Gebäude (`objekte.verbrauch_kwh`),
  `dachflaeche_m2`, `ertrag_kwh`, `egid`, `kwp`, `module`, `ertrag_kwh_pro_kwp` in `objekte.dach.website`; dazu als
  lesbare Zeilen in der internen Notiz: Anlage, Verbrauch (`haushalt_kwh`, `waermepumpe` und `eauto` je `neu` =
  «kommt dazu» oder `basis` = «schon im Verbrauch», `eauto_kwh`, `eauto_km`, `ladestationen`, `speicher_kwh`) und
  Ergebnis als Richtwert (`investition_chf`, `netto_chf`, `amortisation_jahre`, `eigenverbrauch_pct`,
  `strompreis_chf_kwh`, `preise_exkl_mwst`). Alle anderen Felder des Objekts werden heute übergangen.
- Neubau (Energierechner, 30.12.2026): `neubau` (`true` oder «ja»), im Objekt `rechner` oder direkt in der Anfrage.
  Der Lead entsteht normal, auch ohne Standort; «Neubau: ja» steht in der internen Notiz und als
  `herkunft.neubau = 'ja'`.
- Steht auf dem Dach schon eine Solaranlage, schickt das Offertformular `bestehende_anlage_weg` (`erweiterung` oder
  `speicher`, alles andere wird verworfen): Der Lead entsteht normal, der Wunsch steht in der Notiz und als
  `herkunft.bestehende_anlage`.
- Einstiege «Kauf prüfen» und «Contracting prüfen» des Rechners für Betriebe: `grossprojekt` (true/false) und
  `anliegen` (`kauf` oder `contracting`, alles andere wird verworfen) gehen als `herkunft.grossprojekt = 'ja'` und
  `herkunft.anliegen` mit, `annahmen_version` (Stand der Rechner-Annahmen) als `herkunft.annahmen_version`. Bei
  `grossprojekt` entsteht zum Lead ein Grossprojekt «zu prüfen» mit Glocke (`intern.gp_aus_anfrage`, Kennung
  `web:H-…` als `quell_id`, wiederholbar). Gibt es zur Firma schon eines, hängt die Anfrage dort (Entscheid 0073).
- Herkunft für die Werbe-Kontrolle (Entscheid 0069): Objekt `herkunft` mit `gclid`, `gbraid`, `wbraid`, `fbclid`,
  `utm_source`, `utm_medium`, `utm_campaign` (bei Google die Kampagnen-ID), `utm_term`, `utm_content` (Anzeigen-ID),
  `einstieg` (erste Seite), `referrer`. Nur gefüllte Felder, letzter Klick gewinnt, `gclid` unverändert. Flach im
  Körper geht auch. Landet in `verkaufschancen.herkunft` (`werbeHerkunft` in `_shared/halora_eingang.ts`).
- Ohne Mail und Telefon (reine Berechnung): `200 { ok: true, lead: false, grund: "ohne_kontakt" }`, damit die Website
  nicht wiederholt. Sonst Antworten wie oben (401 Schlüssel falsch, 503 Secret fehlt, 400 Nummer fehlt).
- Einrichten (einmal, nach dem Doppelklick «Dimension Work aktualisieren»):
  `irm https://raw.githubusercontent.com/Chrizyboy/dimension-crm/main/scripts/windows/halora-website-einrichten.ps1 | iex`.
  Setzt das Supabase-Secret und legt Adresse und Schlüssel nacheinander in die Zwischenablage für Cloudflare
  (Worker `halora-website` › Settings › Variables and Secrets: `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_TOKEN`, Typ Secret).

## Termin-Link (Kunde bucht die Besichtigung selbst, Entscheid 0052)

```
Lead-Akte «Termin-Link senden» → Ausgangskorb (SMS/Mail, Freigabe) → Kunde öffnet /de/termin/?t=… bzw. /fr/rendez-vous/?t=…
Browser → Website-Backend (POST /api/termin) → Edge Function «termin» → termin_link_zeiten() / termin_link_buchen()
```

- Schlüssel im Link: zufällig, je Lead einer (`verkaufschancen.termin_link`), gilt `gueltig_tage` lang und nur, solange
  der Lead neu, offen oder wartend ist. Nach dem Buchen gilt er nicht mehr.
- Aufruf wie oben mit `x-anfrage-schluessel`, Körper `{ "aktion": "zeiten", "t": "…" }` oder
  `{ "aktion": "buchen", "t": "…", "beginn": "2026-11-05T08:00:00Z", "notiz": "…" }` (Notiz höchstens 500 Zeichen).
- `zeiten` → `{ gueltig, vorname, sprache, verkaeufer, ort, dauer_min, zeiten: [ISO …] }`. Nur Vorname, Name des
  Verkäufers und Ort gehen hinaus, keine Adresse und keine Nummer.
- `buchen` → `{ ok: true }` oder `{ ok: false, fehler: "besetzt" | "ungueltig" }`. Gebucht wird über
  `setze_stand(…, 'termin', …)`; der Verkäufer bekommt eine Glocke.
- Freie Zeiten: Besuchszeiten je Wochentag, Raster, Dauer, Puffer, Vorlauf und Tage in `einstellungen.verkauf.termin_link`
  (nur Administration). Weg fallen Feiertage, Abwesenheiten, Outlook-Termine des Verkäufers (nicht «frei») und seine
  anderen Besichtigungen, je mit Puffer.
- Einrichten: `npx supabase functions deploy termin --no-verify-jwt`; gleicher `ANFRAGE_SCHLUESSEL`. Auf der Website
  ist nichts Neues zu setzen, wenn `ANFRAGE_URL` gesetzt ist (`TERMIN_URL` nur, wenn abweichend).
