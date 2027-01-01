// Hochladen aus dem Portal (Stromrechnung, Fotos): Die Datei kommt vom Browser nur bis hierher. Der Server prüft
// Herkunft, Sitzung, Grösse und ob der Inhalt wirklich ein PDF oder Foto ist, und legt sie dann über einen Link, der
// nur für diesen einen Ablageort gilt, in den Speicher. Erst danach entsteht das Dokument in der Kundenakte.

import { rufeEdge, type Abruf, type EdgeAntwort, type Umgebung } from './edge.ts'
import { json, leseSitzung, loescheSitzung, vonUns } from './kopf.ts'

/** Grösste Datei, die der Server annimmt. Die Datenbank kann weniger erlauben (einstellungen.portal.upload). */
export const HOECHSTENS_DATEI = 15 * 1024 * 1024

const beginnt = (b: Uint8Array, ...zeichen: number[]) => zeichen.every((z, i) => b[i] === z)

/** Erlaubte Dateitypen und woran man sie am Anfang der Datei erkennt. Der Name der Datei zählt dafür nie. */
const PRUEFER: Record<string, (b: Uint8Array) => boolean> = {
  'application/pdf': (b) => beginnt(b, 0x25, 0x50, 0x44, 0x46, 0x2d),
  'image/jpeg': (b) => beginnt(b, 0xff, 0xd8, 0xff),
  'image/png': (b) => beginnt(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
  'image/webp': (b) => beginnt(b, 0x52, 0x49, 0x46, 0x46) && beginnt(b.subarray(8), 0x57, 0x45, 0x42, 0x50),
}

/** Liest einen eigenen Kopf (im Browser mit encodeURIComponent verpackt, damit Umlaute im Namen ankommen). */
function kopf(req: Request, name: string, laenge: number): string {
  const roh = req.headers.get(name) ?? ''
  try {
    return decodeURIComponent(roh).trim().slice(0, laenge)
  } catch {
    return ''
  }
}

/**
 * Der Server schickt die Datei nur an den Speicher desselben Dienstes, zu dem auch die Edge Function gehört, und
 * nur an einen Ablageort des Portals. Was auch immer als Adresse zurückkommt: woanders hin geht nichts.
 */
export function speicherZiel(
  env: Umgebung,
  adresse: unknown,
  weg = '/storage/v1/object/upload/sign/dokumente/portal/',
): string | null {
  if (typeof adresse !== 'string' || !env.PORTAL_EDGE_URL) return null
  try {
    const ziel = new URL(adresse)
    if (ziel.origin !== new URL(env.PORTAL_EDGE_URL).origin) return null
    return ziel.pathname.startsWith(weg) ? ziel.href : null
  } catch {
    return null
  }
}

/** Gibt eine Ablehnung der Edge Function an den Browser weiter. Eine unbekannte Sitzung löscht auch das Cookie. */
function weiter(r: EdgeAntwort): Response {
  if (r.status === 401 && r.daten.fehler === 'sitzung')
    return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  if (r.status === 401) return json(503, { ok: false, fehler: 'nicht_eingerichtet' })
  // Die Datei liegt nicht im Speicher: für die Kundin heisst das «hat nicht geklappt, bitte nochmals».
  if (r.status === 409 && r.daten.fehler === 'datei_fehlt') return json(502, { ok: false, fehler: 'speicher' })
  return json(r.status, { ok: false, fehler: typeof r.daten.fehler === 'string' ? r.daten.fehler : 'allgemein' })
}

/**
 * Beantwortet POST /api/hochladen. Körper = die Datei, Angaben dazu in eigenen Köpfen (nie in der Adresse):
 * X-MH-Id (Kennung vom Gerät), X-MH-Art, X-MH-Name, wahlweise X-MH-Objekt. Dieselbe Kennung nochmals gesendet legt
 * nichts doppelt an.
 */
export async function behandleHochladen(req: Request, env: Umgebung, abruf: Abruf = fetch): Promise<Response> {
  if (req.method !== 'POST') return json(405, { ok: false, fehler: 'methode' })
  if (!vonUns(req)) return json(403, { ok: false, fehler: 'herkunft' })
  const token = leseSitzung(req)
  if (!token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  const typ = (req.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? ''
  const pruefe = Object.hasOwn(PRUEFER, typ) ? PRUEFER[typ] : undefined
  if (!pruefe) return json(415, { ok: false, fehler: 'typ' })
  // Zu Grosses gar nicht erst lesen.
  if (Number(req.headers.get('content-length') ?? 0) > HOECHSTENS_DATEI)
    return json(413, { ok: false, fehler: 'zu_gross' })
  const datei = new Uint8Array(await req.arrayBuffer().catch(() => new ArrayBuffer(0)))
  if (!datei.length) return json(400, { ok: false, fehler: 'leer' })
  if (datei.length > HOECHSTENS_DATEI) return json(413, { ok: false, fehler: 'zu_gross' })
  if (!pruefe(datei)) return json(415, { ok: false, fehler: 'typ' })

  const id = kopf(req, 'x-mh-id', 40)
  const beginn = await rufeEdge(
    env,
    {
      aktion: 'upload_beginnen',
      token,
      id,
      was: kopf(req, 'x-mh-art', 20),
      name: kopf(req, 'x-mh-name', 300),
      typ,
      bytes: datei.length,
      objekt: kopf(req, 'x-mh-objekt', 40) || null,
    },
    abruf,
  )
  if (beginn.status !== 200) return weiter(beginn)
  if (beginn.daten.fertig === true) return json(200, { ok: true })

  if (beginn.daten.vorhanden !== true) {
    const ziel = speicherZiel(env, beginn.daten.url)
    if (!ziel) return json(502, { ok: false, fehler: 'speicher' })
    try {
      // Lehnt der Speicher ab, weil eine gleichzeitige Anfrage dieselbe Datei schon abgelegt hat, ist das kein
      // Fehler. Ob sie wirklich da ist, prüft die Datenbank gleich beim Abschliessen.
      await abruf(ziel, {
        method: 'PUT',
        headers: { 'Content-Type': typ, 'Cache-Control': 'max-age=3600' },
        body: datei,
        signal: AbortSignal.timeout(60_000),
      })
    } catch {
      return json(502, { ok: false, fehler: 'speicher' })
    }
  }
  const ende = await rufeEdge(env, { aktion: 'upload_abschliessen', token, id }, abruf)
  return ende.status === 200 ? json(200, { ok: true }) : weiter(ende)
}
