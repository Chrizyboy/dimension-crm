// Beleg als PDF («Nachweis der Unterschrift zu Ihrem Werkvertrag»). Der Server zeichnet ihn bei jedem Abruf neu aus den Tatsachen
// der Datenbank, immer gleich: Es gibt keine zweite Ablage, die von der Tabelle abweichen könnte.

import { LineCapStyle, PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

import { belegInhalt, ZEICHNUNG_FELD, type Beleg } from './belegText.ts'
import { rufeEdge, type Abruf, type Umgebung } from './edge.ts'
import { json, leseSitzung, loescheSitzung, SICHERHEIT } from './kopf.ts'
import { LOGO_PFAD, LOGO_RING } from './logo.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const TINTE = rgb(0.114, 0.114, 0.122)
const LEISE = rgb(0.34, 0.34, 0.37)
const GOLD = rgb(0.91, 0.64, 0.09)
const LINIE = rgb(0.89, 0.89, 0.9)
/** A4 in Punkten, Rand links und rechts. */
const SEITE = { breite: 595.28, hoehe: 841.89, rand: 56 }

/**
 * Die eingebauten PDF-Schriften kennen nur westeuropäische Zeichen. Ein Name mit «ć» darf den Beleg nicht
 * verhindern: Solche Zeichen verlieren ihr Zusatzzeichen, Unbekanntes wird ein Fragezeichen.
 */
export function druckbar(text: string, kann: (zeichen: string) => boolean): string {
  return Array.from(text.replace(/[\u202f\u00a0]/g, ' ').replace(/\s+/g, ' '))
    .map((z) => {
      if (kann(z)) return z
      const grund = z.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      return grund && Array.from(grund).every(kann) ? grund : '?'
    })
    .join('')
}

/** Bricht einen Text so um, dass jede Zeile in die Breite passt. Überlange Wörter werden geteilt. */
export function umbrechen(text: string, breite: number, misst: (t: string) => number): string[] {
  const zeilen: string[] = []
  let zeile = ''
  for (const wort of text.split(' ').filter(Boolean)) {
    let rest = wort
    while (misst(rest) > breite) {
      let n = rest.length - 1
      while (n > 1 && misst(rest.slice(0, n)) > breite) n--
      if (zeile) zeilen.push(zeile)
      zeilen.push(rest.slice(0, n))
      zeile = ''
      rest = rest.slice(n)
    }
    const probe = zeile ? `${zeile} ${rest}` : rest
    if (misst(probe) <= breite) zeile = probe
    else {
      zeilen.push(zeile)
      zeile = rest
    }
  }
  if (zeile) zeilen.push(zeile)
  return zeilen
}

/** Zeichnet das Logo als Vektorgrafik; `oben` ist die Oberkante. */
function logo(seite: PDFPage, x: number, oben: number, breite: number): void {
  const m = breite / 115.72
  // drawSvgPath zählt y nach unten ab dem Ankerpunkt; der Pfad beginnt bei y = 6.24.
  const y = oben + 6.24 * m
  seite.drawSvgPath(LOGO_PFAD, { x, y, scale: m, color: TINTE })
  const mitte = { x: x + LOGO_RING.x * m, y: y - LOGO_RING.y * m }
  seite.drawCircle({ ...mitte, size: LOGO_RING.radius * m, borderWidth: LOGO_RING.strich * m, borderColor: TINTE })
  seite.drawCircle({ ...mitte, size: LOGO_RING.punkt * m, color: GOLD })
}

/** Breite der Unterschrift auf dem Beleg, in Punkten. Die Höhe folgt aus dem Feld (5 : 2). */
const UNTERSCHRIFT_BREITE = 170

/** Ein Strich als SVG-Weg: weich durch die Mitten zwischen den Punkten, wie ihn die Seite beim Zeichnen zeigt. */
export function strichWeg(s: number[]): string {
  const p = (i: number) => s[i] ?? 0
  let d = `M${p(0)} ${p(1)}`
  for (let i = 2; i < s.length - 2; i += 2)
    d += ` Q${p(i)} ${p(i + 1)} ${(p(i) + p(i + 2)) / 2} ${(p(i + 1) + p(i + 3)) / 2}`
  return `${d} L${p(s.length - 2)} ${p(s.length - 1)}`
}

/**
 * Baut den Beleg als PDF (eine Seite A4). Gleiche Tatsachen ergeben dieselbe Datei.
 * @param b Antwort von `portal_beleg`
 */
export async function baueBeleg(b: Beleg): Promise<Uint8Array> {
  const inhalt = belegInhalt(b)
  const pdf = await PDFDocument.create()
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const fett = await pdf.embedFont(StandardFonts.HelveticaBold)
  const zeichen = new Set(normal.getCharacterSet())
  const sauber = (t: string) => druckbar(t, (z) => zeichen.has(z.codePointAt(0) ?? 0))
  // Das Datum der Datei ist das der letzten Bestätigung, nicht «jetzt»: so bleibt die Datei bei jedem Abruf gleich.
  const zeiten = (b.unterzeichner ?? []).map((p) => Date.parse(p.am ?? '')).filter(Number.isFinite)
  const stand = new Date(zeiten.length ? Math.max(...zeiten) : 0)
  pdf.setTitle(sauber(inhalt.titel))
  pdf.setAuthor(sauber(inhalt.absender))
  pdf.setCreationDate(stand)
  pdf.setModificationDate(stand)
  pdf.setLanguage(b.sprache === 'fr' ? 'fr-CH' : 'de-CH')

  const seite = pdf.addPage([SEITE.breite, SEITE.hoehe])
  const breite = SEITE.breite - 2 * SEITE.rand
  let y = SEITE.hoehe - 56
  logo(seite, SEITE.rand, y, 92)
  y -= 74

  /** Setzt einen Absatz und rückt `y` darunter. */
  const absatz = (
    text: string,
    opt: { schrift?: PDFFont; groesse?: number; farbe?: typeof TINTE; x?: number } = {},
  ) => {
    const schrift = opt.schrift ?? normal
    const groesse = opt.groesse ?? 10.5
    const x = opt.x ?? SEITE.rand
    const platz = breite - (x - SEITE.rand)
    for (const zeile of umbrechen(sauber(text), platz, (t) => schrift.widthOfTextAtSize(t, groesse))) {
      seite.drawText(zeile, { x, y, size: groesse, font: schrift, color: opt.farbe ?? TINTE })
      y -= groesse * 1.45
    }
  }

  absatz(inhalt.titel, { schrift: fett, groesse: 20 })
  y -= 6
  absatz(inhalt.einleitung, { groesse: 11 })
  for (const a of inhalt.abschnitte) {
    y -= 16
    seite.drawLine({
      start: { x: SEITE.rand, y: y + 10 },
      end: { x: SEITE.rand + breite, y: y + 10 },
      thickness: 0.7,
      color: LINIE,
    })
    y -= 8
    absatz(a.titel.toUpperCase(), { schrift: fett, groesse: 8.5, farbe: LEISE })
    y -= 3
    for (const z of a.zeilen) {
      if (z.name) absatz(z.name, { schrift: fett })
      absatz(z.text, { farbe: z.name ? LEISE : TINTE })
      if (z.striche?.length) {
        // Die Unterschrift von Hand, als Linien (kein Bild): in jeder Grösse scharf. drawSvgPath zählt y nach unten.
        const m = UNTERSCHRIFT_BREITE / ZEICHNUNG_FELD.breite
        const hoehe = ZEICHNUNG_FELD.hoehe * m
        const oben = y + 6
        for (const s of z.striche)
          seite.drawSvgPath(strichWeg(s), {
            x: SEITE.rand,
            y: oben,
            scale: m,
            borderColor: TINTE,
            borderWidth: 0.9 / m,
            borderLineCap: LineCapStyle.Round,
          })
        seite.drawLine({
          start: { x: SEITE.rand, y: oben - hoehe - 2 },
          end: { x: SEITE.rand + UNTERSCHRIFT_BREITE, y: oben - hoehe - 2 },
          thickness: 0.5,
          color: LINIE,
        })
        y = oben - hoehe - 12
      }
      y -= 5
    }
  }
  y -= 14
  seite.drawLine({
    start: { x: SEITE.rand, y: y + 10 },
    end: { x: SEITE.rand + breite, y: y + 10 },
    thickness: 0.7,
    color: LINIE,
  })
  y -= 6
  for (const s of inhalt.schluss) {
    absatz(s, { groesse: 9, farbe: LEISE })
    y -= 3
  }
  seite.drawText(sauber(inhalt.absender), { x: SEITE.rand, y: 40, size: 9, font: fett, color: TINTE })
  return pdf.save()
}

/**
 * Beantwortet GET /api/beleg.pdf?f=<Fassung>. Braucht nur die Sitzung, wie die Kalender-Datei: ein gewöhnlicher
 * Link zum Herunterladen. Wer den Beleg bekommt, entscheidet die Datenbank.
 */
export async function behandleBeleg(req: Request, env: Umgebung, abruf?: Abruf): Promise<Response> {
  if (req.method !== 'GET') return json(405, { ok: false, fehler: 'methode' })
  const fassung = (new URL(req.url).searchParams.get('f') ?? '').toLowerCase()
  if (!UUID.test(fassung)) return json(404, { ok: false, fehler: 'dokument' })
  const token = leseSitzung(req)
  if (!token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  const r = await rufeEdge(env, { aktion: 'beleg', token, fassung }, abruf)
  if (r.status === 401 && r.daten.fehler === 'sitzung')
    return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  if (r.status === 404) return json(404, { ok: false, fehler: r.daten.fehler === 'beleg' ? 'beleg' : 'dokument' })
  const beleg = r.daten.beleg as Beleg | undefined
  if (r.status !== 200 || !beleg || typeof beleg !== 'object') return json(502, { ok: false, fehler: 'verbindung' })
  const datei = await baueBeleg(beleg)
  // Als eigener Puffer: Die Laufzeiten nehmen als Körper einen ArrayBuffer, nicht jede Sicht darauf.
  return new Response(datei.slice().buffer, {
    status: 200,
    headers: {
      ...SICHERHEIT,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${belegInhalt(beleg).dateiname}"`,
      'Cache-Control': 'no-store',
    },
  })
}
