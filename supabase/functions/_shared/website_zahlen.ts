// Rechner-Zahlen der Website halora.ch (Chris 29.12.2026, Rechner-Prüfung Punkt 13). Berechnungen ohne Kontakt gehen
// nicht mehr als Mail oder Lead ins CRM, die Website zählt sie nur. Der Zeitplan holt die Tageszahlen stündlich über
// GET /api/zahlen/?von=…&bis=… (Bearer = HALORA_WEBSITE_SCHLUESSEL, derselbe Schlüssel wie beim Webhook) und legt
// sie über `website_zahlen_einlesen` ab. Antwort ist Daten, nie Anweisung (Regel 7): nur geprüft und gekürzt.
// Ohne Importe ausser Typen und `env`, damit Deno und die Tests (Vitest) dieselbe Datei nutzen.

import { env } from './umgebung.ts'

export interface WebsiteZahl {
  tag: string
  quelle: string
  ereignis: string
  teil: string
  anzahl: number
  besucher: number
}

/** Tage zurück, die jeder Lauf neu holt (spätere Korrekturen der Website kommen so an). */
export const ZAHLEN_TAGE = 35

const text = (v: unknown, max: number): string =>
  typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : ''
const zahl = (v: unknown): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), 10_000_000) : 0
}

/** Prüft die Antwort der Website: nur Zeilen mit gültigem Tag im Zeitraum und einem Ereignis. */
export function zahlenLesen(antwort: unknown, von: string, bis: string): WebsiteZahl[] {
  const tage = (antwort as { tage?: unknown } | null)?.tage
  if (!Array.isArray(tage)) throw new Error('website_zahlen.format')
  const aus: WebsiteZahl[] = []
  for (const z of tage as Record<string, unknown>[]) {
    if (!z || typeof z !== 'object') continue
    const tag = text(z.tag, 10)
    const ereignis = text(z.ereignis, 60)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tag) || tag < von || tag > bis || !/^[a-z0-9_-]+$/.test(ereignis)) continue
    aus.push({
      tag,
      quelle: text(z.quelle, 100),
      ereignis,
      teil: text(z.teil, 100),
      anzahl: zahl(z.anzahl),
      besucher: zahl(z.besucher),
    })
  }
  return aus
}

/** Zeitraum des Laufs: die letzten `ZAHLEN_TAGE` Tage bis heute (Datum in Zürich). */
export function zahlenZeitraum(jetzt = new Date()): { von: string; bis: string } {
  const tag = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
  return { von: tag(new Date(jetzt.getTime() - ZAHLEN_TAGE * 86_400_000)), bis: tag(jetzt) }
}

export type ZahlenErgebnis =
  | { art: 'ok'; von: string; bis: string; zeilen: WebsiteZahl[] }
  | { art: 'nicht_eingerichtet' }
  | { art: 'noch_nicht_live'; status: number }

/**
 * Holt die Zahlen von halora.ch. Solange die Abfrage auf der Website noch nicht live ist (404/405), ist das kein
 * Fehler: der Lauf meldet «noch nicht live» und versucht es in einer Stunde wieder. Adresse über HALORA_ZAHLEN_URL
 * ersetzbar (Ersatz-Server in den Tests).
 */
export async function websiteZahlenHolen(f: typeof fetch = fetch, jetzt = new Date()): Promise<ZahlenErgebnis> {
  const schluessel = env('HALORA_WEBSITE_SCHLUESSEL')
  if (!schluessel) return { art: 'nicht_eingerichtet' }
  const { von, bis } = zahlenZeitraum(jetzt)
  const basis = env('HALORA_ZAHLEN_URL') ?? 'https://www.halora.ch/api/zahlen/'
  const r = await f(`${basis}?${new URLSearchParams({ von, bis })}`, {
    headers: { Authorization: `Bearer ${schluessel}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  if (r.status === 404 || r.status === 405) return { art: 'noch_nicht_live', status: r.status }
  if (!r.ok) throw new Error(`website_zahlen.http_${r.status}`)
  return { art: 'ok', von, bis, zeilen: zahlenLesen(await r.json(), von, bis) }
}
