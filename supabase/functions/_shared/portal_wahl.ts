// Kundenportal «Mein Halora» (Entscheid 0077): prüft den Wunsch zur Offerte («bitte mit diesen Optionen»), bevor
// etwas die Datenbank erreicht. Ob die Auswahl zusammengeht, entscheidet die Datenbank; hier wird nur die Form geprüft.

export type WahlAnfrage =
  | {
      // «offerte_wunsch» = Wunsch an Halora; «vertrag_vorbereiten» = mit dieser Auswahl den Werkvertrag erstellen.
      art: 'offerte_wunsch' | 'vertrag_vorbereiten'
      token: string
      id: string
      fassung: string
      auswahl: string[]
      bemerkung: string | null
    }
  | { art: 'fehler'; fehler: string }

/** Längste Bemerkung zum Wunsch. */
export const WUNSCH_TEXT_MAX = 500
/** Mehr optionale Komponenten hat keine Offerte. */
export const WUNSCH_MAX = 40

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** Schlüssel einer Komponente, wie die Datenbank ihn bildet. */
const SCHLUESSEL = /^[0-9a-f]{10}(-\d{1,2})?$/

/** Liest und prüft eine Auswahl zur Offerte (Wunsch oder Vertrag). Unbekanntes wird abgewiesen, nie weitergereicht. */
export function wahlAnfrage(o: Record<string, unknown>): WahlAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  // Die ID kommt vom Gerät: derselbe Wunsch zweimal gesendet bleibt ein Wunsch.
  const id = text(o.id).toLowerCase()
  if (!UUID.test(id)) return { art: 'fehler', fehler: 'anliegen' }
  const fassung = text(o.fassung).toLowerCase()
  if (!UUID.test(fassung)) return { art: 'fehler', fehler: 'dokument' }
  if (!Array.isArray(o.auswahl) || o.auswahl.length > WUNSCH_MAX) return { art: 'fehler', fehler: 'auswahl' }
  const auswahl = o.auswahl.map(text)
  if (auswahl.some((k) => !SCHLUESSEL.test(k)) || new Set(auswahl).size !== auswahl.length) {
    return { art: 'fehler', fehler: 'auswahl' }
  }
  const bemerkung = text(o.bemerkung)
  if (bemerkung.length > WUNSCH_TEXT_MAX) return { art: 'fehler', fehler: 'text' }
  const art = o.aktion === 'vertrag_vorbereiten' ? 'vertrag_vorbereiten' : 'offerte_wunsch'
  return { art, token, id, fassung, auswahl, bemerkung: bemerkung || null }
}
