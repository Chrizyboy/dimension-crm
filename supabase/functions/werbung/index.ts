// Edge Function «werbung» (Entscheid 0069), von Server zu Server, ohne Supabase-Login:
//   POST  …/werbung                 Kostenzeilen aus dem Google-Ads-Skript (scripts/google-ads/werbekosten.js),
//                                   Kopf «Authorization: Bearer <WERBUNG_SCHLUESSEL>», Neusenden überschreibt.
//   GET   …/werbung/auftraege.csv   Aufträge für Googles geplanten Upload «Conversions aus Klicks», HTTP-Basic
//                                   (Benutzer «halora», Passwort WERBUNG_CSV_PASSWORT). Keine Namen oder Kontaktdaten.
// Das Mandat folgt aus dem Schlüssel (ohne Zusatz = Halora, «_DIMENSION» = Dimension Solaire), nie aus dem Inhalt.
// Schlüssel mindestens 24 Zeichen, nur als Supabase-Secret (Regel 4).

import { antwort, CORS, fehlerAntwort } from '../_shared/antwort.ts'
import { dienst } from '../_shared/datenbank.ts'
import { env } from '../_shared/umgebung.ts'
import {
  mandatAusBasic,
  mandatAusSchluessel,
  type Rueckmeldung,
  rueckmeldungCsv,
  zeilenLesen,
} from '../_shared/werbung.ts'

declare const Deno: { serve(h: (req: Request) => Promise<Response>): unknown }

const MAX_BYTES = 4_000_000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  try {
    if (req.method === 'GET' && new URL(req.url).pathname.endsWith('.csv')) {
      const mandant = mandatAusBasic(req.headers.get('authorization'), {
        halora: env('WERBUNG_CSV_PASSWORT'),
        dimension: env('WERBUNG_CSV_PASSWORT_DIMENSION'),
      })
      if (mandant === 'nicht_eingerichtet') return antwort(503, { ok: false, fehler: 'nicht_eingerichtet' })
      if (!mandant) {
        return new Response('Anmeldung nötig', {
          status: 401,
          headers: { 'WWW-Authenticate': 'Basic realm="werbung", charset="UTF-8"' },
        })
      }
      const zeilen = await dienst.rpc<Rueckmeldung[]>('werbung_rueckmeldung', { p_mandant: mandant })
      return new Response(rueckmeldungCsv(zeilen), {
        status: 200,
        headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' },
      })
    }
    if (req.method !== 'POST') return antwort(405, { ok: false, fehler: 'methode' })
    const gesendet = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
    const mandant = mandatAusSchluessel(gesendet, {
      halora: env('WERBUNG_SCHLUESSEL'),
      dimension: env('WERBUNG_SCHLUESSEL_DIMENSION'),
    })
    if (mandant === 'nicht_eingerichtet') return antwort(503, { ok: false, fehler: 'nicht_eingerichtet' })
    if (!mandant) return antwort(401, { ok: false, fehler: 'schluessel' })
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES)
      return antwort(413, { ok: false, fehler: 'zu_gross' })
    const k = zeilenLesen(await req.json().catch(() => null))
    if (!k.ok) return antwort(400, { ok: false, fehler: k.fehler })
    const r = await dienst.rpc<{ erhalten: number; gueltig: number; geschrieben: number }>('werbe_kosten_einlesen', {
      p_mandant: mandant,
      p_zeilen: k.zeilen,
    })
    return antwort(200, { ok: true, ...r })
  } catch (f) {
    return fehlerAntwort(f)
  }
})
