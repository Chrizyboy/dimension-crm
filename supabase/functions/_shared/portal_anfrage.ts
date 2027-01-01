// Kundenportal «Mein Halora» (Entscheid 0086): prüft eine Anfrage mit festem Zweck, bevor etwas die Datenbank
// erreicht. «termin» = Termin vor Ort zu einer Richtofferte, «leistung» = weitere Leistung für bestehende Kunden.
// Welche Leistungen es gibt und ob das Dokument eine Richtofferte ist, entscheidet die Datenbank.

export type ZweckAnfrage =
  | {
      art: 'anfrage'
      token: string
      id: string
      zweck: 'termin' | 'leistung'
      text: string | null
      fassung: string | null
      objekt: string | null
      leistungen: string[] | null
    }
  | { art: 'fehler'; fehler: string }

/** Längste Bemerkung zu einer Anfrage. */
export const ANFRAGE_TEXT_MAX = 500
/** Mehr Leistungen stehen nie zur Wahl. */
export const LEISTUNGEN_MAX = 20

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** Schlüssel einer Leistung, wie er in den Einstellungen steht. */
const SCHLUESSEL = /^[a-z0-9_]{2,40}$/

/** Liest und prüft eine Anfrage mit Zweck. Unbekanntes wird abgewiesen, nie weitergereicht. */
export function zweckAnfrage(o: Record<string, unknown>): ZweckAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  // Die ID kommt vom Gerät: dieselbe Anfrage zweimal gesendet bleibt eine.
  const id = text(o.id).toLowerCase()
  if (!UUID.test(id)) return { art: 'fehler', fehler: 'anliegen' }
  const zweck = o.zweck === 'termin' || o.zweck === 'leistung' ? o.zweck : null
  if (!zweck) return { art: 'fehler', fehler: 'art' }
  const bemerkung = text(o.text)
  if (bemerkung.length > ANFRAGE_TEXT_MAX) return { art: 'fehler', fehler: 'text' }
  const wahl = (w: unknown): string | null | false => {
    if (w === undefined || w === null || w === '') return null
    const s = text(w).toLowerCase()
    return UUID.test(s) ? s : false
  }
  const fassung = wahl(o.fassung)
  const objekt = wahl(o.objekt)
  if (fassung === false || (zweck === 'termin' && !fassung)) return { art: 'fehler', fehler: 'dokument' }
  if (objekt === false) return { art: 'fehler', fehler: 'objekt' }
  let leistungen: string[] | null = null
  if (zweck === 'leistung') {
    if (!Array.isArray(o.leistungen) || o.leistungen.length === 0 || o.leistungen.length > LEISTUNGEN_MAX) {
      return { art: 'fehler', fehler: 'leistung' }
    }
    leistungen = o.leistungen.map(text)
    if (leistungen.some((k) => !SCHLUESSEL.test(k)) || new Set(leistungen).size !== leistungen.length) {
      return { art: 'fehler', fehler: 'leistung' }
    }
  }
  return {
    art: 'anfrage',
    token,
    id,
    zweck,
    text: bemerkung || null,
    fassung: zweck === 'termin' ? fassung : null,
    objekt: zweck === 'leistung' ? objekt : null,
    leistungen,
  }
}
