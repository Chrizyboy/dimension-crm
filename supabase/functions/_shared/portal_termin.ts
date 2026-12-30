// Kundenportal «Mein Halora» (Entscheid 0074): prüft die Anfragen zum Termin (bestätigen, «passt nicht»), bevor
// etwas die Datenbank erreicht. Beide nennen den Zeitpunkt, den die Kundin gesehen hat: Gilt er nicht mehr, lehnt
// die Datenbank ab.

export type TerminAnfrage =
  | { art: 'termin_bestaetigen'; token: string; termin: string; am: string }
  | { art: 'termin_verschieben'; token: string; id: string; termin: string; am: string; text: string }
  | { art: 'fehler'; fehler: string }

/** Längster Wunsch «wann passt es besser». */
export const TERMIN_TEXT_MAX = 500

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** Zeitpunkt mit Datum, Uhrzeit und Zeitzone, wie ihn die Datenbank ausgibt. */
const ZEIT = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,6})?)?(Z|[+-]\d\d:\d\d)$/

/** Liest und prüft eine Anfrage zum Termin. Unbekanntes wird abgewiesen, nie weitergereicht. */
export function terminAnfrage(o: Record<string, unknown>): TerminAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  const termin = text(o.termin).toLowerCase()
  if (!UUID.test(termin)) return { art: 'fehler', fehler: 'termin' }
  const am = text(o.am)
  if (!ZEIT.test(am) || Number.isNaN(Date.parse(am))) return { art: 'fehler', fehler: 'zeit' }
  if (o.aktion === 'termin_bestaetigen') return { art: 'termin_bestaetigen', token, termin, am }
  // Die ID kommt vom Gerät: derselbe Wunsch zweimal gesendet bleibt ein Wunsch.
  const id = text(o.id).toLowerCase()
  if (!UUID.test(id)) return { art: 'fehler', fehler: 'anliegen' }
  const wunsch = text(o.text)
  if (wunsch.length < 2 || wunsch.length > TERMIN_TEXT_MAX) return { art: 'fehler', fehler: 'text' }
  return { art: 'termin_verschieben', token, id, termin, am, text: wunsch }
}
