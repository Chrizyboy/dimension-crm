// Kundenportal «Mein Halora» (Entscheid 0079): prüft die Anfragen zum Werkvertrag aus der Auswahl, bevor etwas die
// Datenbank erreicht. Hier wird nur die Form geprüft; was gilt, entscheidet die Datenbank.

export type VertragAnfrage =
  | { art: 'vertrag_freigeben'; token: string; werkvertrag: string; sha256: string; bytes: number }
  | { art: 'vertrag_unterschrieben'; token: string; fassung: string }
  | { art: 'fehler'; fehler: string }

/** Grösstes Vertrags-PDF, das der Portal-Server ablegen darf. */
export const VERTRAG_MAX_BYTES = 20 * 1024 * 1024

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Liest und prüft «Fassung freigeben» und «unterschriebener Vertrag». Unbekanntes wird abgewiesen. */
export function vertragAnfrage(o: Record<string, unknown>): VertragAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  if (o.aktion === 'vertrag_unterschrieben') {
    const fassung = text(o.fassung).toLowerCase()
    if (!UUID.test(fassung)) return { art: 'fehler', fehler: 'dokument' }
    return { art: 'vertrag_unterschrieben', token, fassung }
  }
  const werkvertrag = text(o.werkvertrag).toLowerCase()
  if (!UUID.test(werkvertrag)) return { art: 'fehler', fehler: 'dokument' }
  const sha256 = text(o.sha256).toLowerCase()
  const bytes = typeof o.bytes === 'number' ? o.bytes : NaN
  if (!/^[0-9a-f]{64}$/.test(sha256) || !Number.isInteger(bytes) || bytes <= 0 || bytes > VERTRAG_MAX_BYTES) {
    return { art: 'fehler', fehler: 'datei' }
  }
  return { art: 'vertrag_freigeben', token, werkvertrag, sha256, bytes }
}
