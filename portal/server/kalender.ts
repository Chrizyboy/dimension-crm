// Kalender-Datei zum eigenen Termin («In den Kalender eintragen»). Ein gewöhnlicher Link, damit jedes Handy die
// Datei öffnet und den Eintrag anbietet. Der Inhalt kommt aus derselben Sicht wie die Seite, nie aus der Adresse.

import { rufeEdge, type Abruf, type Umgebung } from './edge.ts'
import { json, leseSitzung, loescheSitzung, SICHERHEIT } from './kopf.ts'

/** Was die Datei über einen Termin wissen muss (Ausschnitt aus `sicht.termine[]`). */
export interface KalenderTermin {
  id: string
  am: string
  dauer_min?: number
  mit?: string | null
  ort?: string | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Text für eine Kalender-Zeile entschärfen (RFC 5545): Schrägstrich, Strichpunkt, Komma, Zeilenumbruch. */
function sicher(text: string): string {
  // Übrige Steuerzeichen fallen weg (Zeilenumbrüche sind vorher zu «\n» geworden).
  const sauber = (t: string) =>
    Array.from(t)
      .filter((z) => z >= ' ' && z !== '\u007f')
      .join('')
  return sauber(text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'))
}

/** Zeitpunkt in Weltzeit, wie ihn Kalender erwarten: 20270112T130000Z. */
function zeit(d: Date): string {
  return d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
}

/** Lange Zeilen umbrechen: höchstens 75 Bytes, Fortsetzung beginnt mit einem Leerzeichen. */
function falte(zeile: string): string {
  const teile: string[] = []
  let rest = zeile
  const kodierer = new TextEncoder()
  while (kodierer.encode(rest).length > 75) {
    let schnitt = Math.min(rest.length, 74)
    while (kodierer.encode(rest.slice(0, schnitt)).length > 74) schnitt--
    teile.push(rest.slice(0, schnitt))
    rest = ` ${rest.slice(schnitt)}`
  }
  return [...teile, rest].join('\r\n')
}

/**
 * Baut die Kalender-Datei für einen Termin. `null`, wenn der Zeitpunkt nicht lesbar ist.
 * @param jetzt nur für Tests
 */
export function baueKalender(
  t: KalenderTermin,
  wie: { sprache: string; absender: string; host: string },
  jetzt = new Date(),
): string | null {
  const beginn = new Date(t.am)
  if (Number.isNaN(beginn.getTime())) return null
  const dauer = Number.isFinite(t.dauer_min) && (t.dauer_min ?? 0) > 0 ? Number(t.dauer_min) : 60
  const ende = new Date(beginn.getTime() + dauer * 60_000)
  const fr = wie.sprache === 'fr'
  const titel = fr ? `Rendez-vous avec ${wie.absender}` : `Termin mit ${wie.absender}`
  const text = t.mit ? (fr ? `Chez vous, avec ${t.mit}.` : `Bei Ihnen zu Hause, mit ${t.mit}.`) : ''
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Halora//Mein Halora//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // Gleicher Termin, gleiche Kennung: ein zweites Herunterladen legt im Kalender keinen zweiten Eintrag an.
    `UID:${t.id}-${zeit(beginn)}@${wie.host}`,
    `DTSTAMP:${zeit(jetzt)}`,
    `DTSTART:${zeit(beginn)}`,
    `DTEND:${zeit(ende)}`,
    `SUMMARY:${sicher(titel)}`,
    t.ort ? `LOCATION:${sicher(t.ort)}` : '',
    text ? `DESCRIPTION:${sicher(text)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .map(falte)
    .join('\r\n')
    .concat('\r\n')
}

/**
 * Beantwortet GET /api/termin.ics?t=<Kennung des Termins>. Braucht nur die Sitzung: Die Anfrage ändert nichts, und
 * die Datei geht an das Gerät, das angemeldet ist.
 */
export async function behandleKalender(req: Request, env: Umgebung, abruf?: Abruf): Promise<Response> {
  if (req.method !== 'GET') return json(405, { ok: false, fehler: 'methode' })
  const adresse = new URL(req.url)
  const kennung = (adresse.searchParams.get('t') ?? '').toLowerCase()
  if (!UUID.test(kennung)) return json(404, { ok: false, fehler: 'termin' })
  const token = leseSitzung(req)
  if (!token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  const r = await rufeEdge(env, { aktion: 'sicht', token }, abruf)
  if (r.status === 401) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  const sicht = r.daten.sicht as
    { termine?: KalenderTermin[]; absender?: string; person?: { sprache?: string } } | undefined
  if (r.status !== 200 || !sicht) return json(502, { ok: false, fehler: 'verbindung' })
  const termin = (sicht.termine ?? []).find((t) => t.id === kennung)
  const datei = termin
    ? baueKalender(termin, {
        sprache: sicht.person?.sprache ?? 'de',
        absender: sicht.absender || 'Halora',
        host: adresse.hostname,
      })
    : null
  if (!datei) return json(404, { ok: false, fehler: 'termin' })
  return new Response(datei, {
    status: 200,
    headers: {
      ...SICHERHEIT,
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="halora-termin.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
