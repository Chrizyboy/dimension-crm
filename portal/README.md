# Mein Halora: das Kundenportal

Web-App für die Kundinnen und Kunden von Halora (Handy und PC), gedacht für `mein.halora.ch`.
Regeln, Datenmodell und der Vertrag der Edge Function stehen in `docs/kundenportal.md` und im Entscheid 0074.

## Aufbau

```
portal/
 ├─ oeffentlich/     # die Oberfläche: schlichtes HTML, CSS und JavaScript-Module, ohne Build
 │   ├─ app.js       # Zustand, Seitenwechsel (#start, #unterlagen, #vertrag/<id>, #offerte/<id>, #hilfe)
 │   ├─ offerte.js   # Offerte zum Zusammenstellen; was zusammengeht, rechnet offerteWahl.js (Entscheid 0077)
 │   ├─ texte.js     # alle Texte Deutsch und Französisch, gleiche Schlüssel
 │   ├─ stil/        # Aussehen: weiss, wie eine App (Tokens in grund.css, Entscheid 0076)
 │   ├─ bild/        # Hausbild (Beispielbild), Logo und Zeichen als Vektorgrafik
 │   └─ schrift/     # Outfit, selbst ausgeliefert
 ├─ server/          # Portal-Server (Cloudflare Worker)
 ├─ pruefung/        # Attrappe der Edge Function mit erfundenen Daten
 ├─ dev.mjs          # derselbe Server lokal mit Node
 └─ wrangler.jsonc   # Einstellungen für Cloudflare, ohne Geheimnisse
```

## Warum so

- **Der Browser spricht nie mit Supabase.** Er kennt nur `/api/…` des Portal-Servers. Der Server ruft die Edge
  Function `portal` mit dem Schlüssel `PORTAL_SCHLUESSEL` auf, den nur er kennt.
- **Die Sitzung liegt nur im Cookie `__Host-mh_sitzung`** (HttpOnly, Secure, SameSite=Lax). Kein Skript kann das
  Token lesen, es steht in keiner Antwort und in keiner Adresse.
- **Strenge Inhalts-Richtlinie (CSP):** nur eigene Dateien, keine Skripte oder Stile im HTML. Darum baut die
  Oberfläche alles mit `h()` aus `bausteine.js` und nie mit `innerHTML`.
- **Dateien der Kundin** (Stromrechnung, Fotos) gehen nur an `/api/hochladen`. Der Server prüft sie und legt sie
  in den Speicher desselben Supabase-Projekts; lokal braucht die Edge Function dafür `SPEICHER_URL`
  (`http://127.0.0.1:54321`), sonst zeigt der Link auf die Adresse im Container.
- **Die Seite rechnet nichts.** Stand, Sätze, Fristen und Rechte kommen fertig aus der Datenbank (`portal_sicht`).
  Nach jedem Entscheid lädt die Seite den Stand neu, damit alle Ansichten dasselbe zeigen.
  Einzige Ausnahme: Auf der Seite «Offerte» zählt sie die gelieferten Preise der gewählten Komponenten zusammen,
  damit der Preis sofort mitzählt. Gültig ist die Summe, die die Datenbank beim Senden rechnet.
- **Eine Kundenentscheidung verändert genau einen verbindlichen Vorgang.** Doppelklick, zweites Gerät und
  Verbindungsabbruch dürfen nie doppelt buchen: der Knopf sperrt sich, und die Datenbank-Funktion ist wiederholbar.

## Lokal starten

```
node --experimental-transform-types portal/dev.mjs --attrappe
```

Dann http://localhost:8788 öffnen. Die Attrappe kennt eine erfundene Person: `hans.meier@test.local`,
Anmelde-Code `123456`, Code für die Bestätigung `654321`. Gegen die lokale Edge Function:

```
PORTAL_EDGE_URL=http://127.0.0.1:54321/functions/v1/portal PORTAL_SCHLUESSEL=… node --experimental-transform-types portal/dev.mjs
```

## Prüfen

| Befehl                                 | Wofür                                                        |
| -------------------------------------- | ------------------------------------------------------------ |
| `npx vitest run portal/server`         | Portal-Server: Herkunft, Cookie, Felder, Fehlerwege          |
| `npx playwright test --project=portal` | Oberfläche an Handy und PC gegen die Attrappe, mit Barrieren |
| `npm run db:test`                      | Regeln der Datenbank (`supabase/tests/portal_*.test.sql`)    |

## Im Betrieb einrichten (noch offen, entscheidet Chris)

1. Cloudflare: `npx wrangler deploy --config portal/wrangler.jsonc`, danach die Domain `mein.halora.ch` zuweisen.
2. Geheimnis setzen: `npx wrangler secret put PORTAL_SCHLUESSEL --config portal/wrangler.jsonc` (derselbe Wert wie
   das Supabase-Secret `PORTAL_SCHLUESSEL`). Der Wert gehört nie in Git und nie in den Chat.
3. In Dimension Work unter Einstellungen das Portal einschalten (`einstellungen.portal.aktiv`). Die Unterschrift
   im Portal hat einen eigenen Schalter (`einstellungen.portal.unterschrift.aktiv`).

Die Datei `wrangler.jsonc` wurde ohne Zugriff auf die Cloudflare-Dokumentation geschrieben und wird beim ersten
Einrichten geprüft.

## Schriften

`schrift/outfit.woff2` (Outfit) steht unter der SIL Open Font License 1.1 und wird selbst ausgeliefert, damit keine
Anfrage an fremde Server geht.

## Bild

`bild/haus-900.webp` und `bild/haus-1600.webp` sind ein mit KI erzeugtes Beispielbild (kein echtes Kundenhaus) und im
Portal als «Beispielbild» beschriftet.
