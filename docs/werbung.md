# Werbe-Kontrolle einrichten (Entscheid 0069)

Erst nach dem Doppelklick «Dimension Work aktualisieren» (Migration `werbung` und Edge Function `werbung` in der Cloud).
Schlüssel und Passwörter trägt Chris selbst ein, nie in Git oder in den Chat.

## 1. Schlüssel als Supabase-Secret

- `WERBUNG_SCHLUESSEL` (mindestens 24 Zeichen, z. B. `openssl rand -hex 24`) für das Google-Ads-Konto von Halora.
- `WERBUNG_CSV_PASSWORT` (mindestens 24 Zeichen) für die Conversion-CSV.
- Für ein Konto von Dimension Solaire je dasselbe mit `_DIMENSION` am Ende.

## 2. Skript in Google Ads

Google Ads › Tools › Massenaktionen › Skripts › «+», Inhalt von `scripts/google-ads/werbekosten.js` einfügen,
`SCHLUESSEL` durch den Wert von `WERBUNG_SCHLUESSEL` ersetzen, autorisieren, «Vorschau», dann Zeitplan täglich 05:00.
Das Skript liest nur (Kampagnen, Keywords, Anzeigen der letzten 7 Tage) und schickt sie an
`https://<projekt>.supabase.co/functions/v1/werbung`. Antwort `{ erhalten, gueltig, geschrieben }`.

## 3. Tracking-Vorlage (Suffix)

Google Ads › Konto › Einstellungen › Tracking › Suffix der finalen URL:

```
utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}&utm_content={creative}
```

Automatisches Tagging (gclid) eingeschaltet lassen. Die Website schickt die Werte als `herkunft` mit jeder Anfrage
(docs/website-anfrage.md, Abschnitt Halora).

## 4. Conversions aus Klicks

Google Ads › Ziele › Conversions › «Neue Conversion-Aktion» › Import › «Aus Klicks», Name `Auftrag` (wie
`einstellungen.werbung.rueckmeldung.conversion_name`). Danach › Uploads › Zeitplan › HTTPS:
`https://<projekt>.supabase.co/functions/v1/werbung/auftraege.csv`, Benutzer `halora`, Passwort
`WERBUNG_CSV_PASSWORT`, täglich.

## 5. Kampagnen im CRM

Marketing › Werbung › Kampagnen: je Google-Kampagne die Kampagnen-ID eintragen (`extern_id`), damit Kosten und
Anfragen zusammenfinden. Andere Kanäle einmal im Monat bei der Kampagne «Kosten eintragen».

## 6. Rechner-Zahlen von halora.ch

Nichts einzutragen: der Zeitplan holt stündlich `GET https://www.halora.ch/api/zahlen/?von=…&bis=…` mit dem
bestehenden Secret `HALORA_WEBSITE_SCHLUESSEL` (auf Cloudflare `CRM_WEBHOOK_TOKEN`). Solange die Website die Abfrage noch
nicht hat, steht im Zeitplan «noch nicht live» und die Karte «Rechner auf halora.ch» bleibt leer.

## Prüfen

Test-Kostenzeile: `curl -X POST …/werbung -H "Authorization: Bearer $WERBUNG_SCHLUESSEL" -d '{"zeilen":[…]}'`.
Testanfrage über die Website mit `?gclid=test…`, danach in den Papierkorb.
