// Kundenportal «Mein Halora» (Entscheid 0086): prüft die Ergänzungen vom 1.1.2027, bevor etwas die Datenbank
// erreicht: eigenen Upload öffnen oder zurückziehen, Foto an eine Störungsmeldung hängen, Rückfrage auf eine Antwort,
// Inbetriebnahme-Protokoll öffnen.
// Wem Upload und Meldung gehören und ob eine Rückfrage möglich ist, entscheidet die Datenbank.

export type ErgaenzungAnfrage =
  | { art: 'upload_datei' | 'upload_zurueck' | 'protokoll_datei'; token: string; id: string }
  | { art: 'anliegen_anhang'; token: string; anliegen: string; upload: string }
  | { art: 'rueckfrage'; token: string; id: string; zu: string; text: string }
  | { art: 'fehler'; fehler: string }

/** Aktionen, die diese Datei prüft. */
export const ERGAENZUNG_AKTIONEN = [
  'upload_datei',
  'upload_zurueck',
  'anliegen_anhang',
  'rueckfrage',
  'protokoll_datei',
] as const
/** Längste Rückfrage, gleich wie jede Meldung aus dem Portal. */
export const RUECKFRAGE_MAX = 2000

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Liest und prüft eine der Ergänzungen. Unbekanntes wird abgewiesen, nie weitergereicht. */
export function ergaenzungAnfrage(o: Record<string, unknown>): ErgaenzungAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const kennung = (w: unknown) => {
    const s = text(w).toLowerCase()
    return UUID.test(s) ? s : ''
  }
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  if (o.aktion === 'upload_datei' || o.aktion === 'upload_zurueck') {
    const id = kennung(o.id)
    return id ? { art: o.aktion, token, id } : { art: 'fehler', fehler: 'upload' }
  }
  if (o.aktion === 'protokoll_datei') {
    const id = kennung(o.id)
    return id ? { art: 'protokoll_datei', token, id } : { art: 'fehler', fehler: 'dokument' }
  }
  if (o.aktion === 'anliegen_anhang') {
    const anliegen = kennung(o.anliegen)
    const upload = kennung(o.upload)
    if (!anliegen) return { art: 'fehler', fehler: 'anliegen' }
    if (!upload) return { art: 'fehler', fehler: 'upload' }
    return { art: 'anliegen_anhang', token, anliegen, upload }
  }
  if (o.aktion === 'rueckfrage') {
    // Die ID kommt vom Gerät: dieselbe Rückfrage zweimal gesendet bleibt eine.
    const id = kennung(o.id)
    const zu = kennung(o.zu)
    if (!id || !zu || id === zu) return { art: 'fehler', fehler: 'anliegen' }
    const inhalt = text(o.text)
    if (inhalt.length < 2 || inhalt.length > RUECKFRAGE_MAX) return { art: 'fehler', fehler: 'text' }
    return { art: 'rueckfrage', token, id, zu, text: inhalt }
  }
  return { art: 'fehler', fehler: 'aktion' }
}
