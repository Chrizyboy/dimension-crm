// Kundenportal «Mein Halora» (Entscheid 0074): prüft die beiden Anfragen zum Hochladen (Stromrechnung, Fotos),
// bevor etwas die Datenbank erreicht. Die Datei selbst kommt nie hier vorbei: Der Portal-Server legt sie über einen
// Link, der nur für diesen einen Ablageort gilt, direkt in den Speicher.

/** Was eine Kundin hochladen kann. Die Datenbank kennt dieselben Arten (portal_uploads). */
export const UPLOAD_ARTEN = ['stromrechnung', 'foto', 'dokument'] as const
export type UploadArt = (typeof UPLOAD_ARTEN)[number]
/** Dateitypen, die das Portal überhaupt annimmt. Welche davon gelten, steht in einstellungen.portal.upload. */
export const UPLOAD_TYPEN = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const
/** Grösste Datei, die der Portal-Server durchlässt. Die Datenbank kann weniger erlauben, nie mehr. */
export const UPLOAD_MAX_BYTES = 15 * 1024 * 1024

export type UploadAnfrage =
  | {
      art: 'upload_beginnen'
      token: string
      id: string
      was: UploadArt
      name: string
      typ: string
      bytes: number
      objekt: string | null
    }
  | { art: 'upload_abschliessen'; token: string; id: string }
  | { art: 'fehler'; fehler: string }

const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Liest und prüft eine Anfrage zum Hochladen. Unbekanntes wird abgewiesen, nie weitergereicht. */
export function uploadAnfrage(o: Record<string, unknown>): UploadAnfrage {
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  const token = text(o.token)
  if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
  // Die ID kommt vom Gerät: dieselbe Datei zweimal gesendet bleibt eine Datei.
  const id = text(o.id).toLowerCase()
  if (!UUID.test(id)) return { art: 'fehler', fehler: 'upload' }
  if (o.aktion === 'upload_abschliessen') return { art: 'upload_abschliessen', token, id }
  const was = UPLOAD_ARTEN.find((a) => a === o.was)
  if (!was) return { art: 'fehler', fehler: 'art' }
  const typ = UPLOAD_TYPEN.find((t) => t === o.typ)
  if (!typ) return { art: 'fehler', fehler: 'typ' }
  const bytes = typeof o.bytes === 'number' && Number.isInteger(o.bytes) ? o.bytes : 0
  if (bytes < 1) return { art: 'fehler', fehler: 'leer' }
  if (bytes > UPLOAD_MAX_BYTES) return { art: 'fehler', fehler: 'zu_gross' }
  let objekt: string | null = null
  if (o.objekt !== undefined && o.objekt !== null && o.objekt !== '') {
    objekt = text(o.objekt).toLowerCase()
    if (!UUID.test(objekt)) return { art: 'fehler', fehler: 'objekt' }
  }
  // Den Namen säubert die Datenbank (kein Pfad, keine Steuerzeichen); hier nur die Länge.
  return { art: 'upload_beginnen', token, id, was, name: text(o.name).slice(0, 300), typ, bytes, objekt }
}
