import { formatDatum } from '@/lib/format'
import { druckFirma } from '@/services/druckFirma'

/**
 * Lager-Listen als PDF (Greiferzettel, Stückliste), A4 hoch, nach Lagerplatz. Seit 08.12.2026 öffnet «Drucken» zuerst
 * diese PDF-Vorschau (Chris: «beim Drucken will ich, dass eine PDF-Vorschau aufgeht»). Papier ist weiss, darum feste
 * Farben wie in der Bestellung. pdf-lib wird erst hier geladen, nicht mit der App.
 */

const NAVY = [0.063, 0.149, 0.247] as const
const GRAU = [0.353, 0.392, 0.451] as const
const LINIE = [0.79, 0.81, 0.84] as const
const ORANGE = [0.969, 0.576, 0.118] as const

/** Eine Spalte: Breite in Punkt (Summe 495), rechtsbündig für Zahlen, Kästchen zum Abhaken. */
export interface ListenSpalte {
  titel: string
  breite: number
  rechts?: boolean
  fett?: boolean
  mono?: boolean
  kaestchen?: boolean
}

/** Ein Abschnitt mit eigener Überschrift und eigenen Spalten (z. B. «Aus dem Lager» und «Zu bestellen»). */
export interface ListenGruppe {
  /** Leer = ohne Überschrift. */
  titel: string
  spalten: readonly ListenSpalte[]
  /** Text je Spalte; bei Kästchen-Spalten «x» = angekreuzt. */
  zeilen: readonly (readonly string[])[]
}

/** Was auf dem Blatt steht. */
export interface ListenBlatt {
  titel: string
  untertitel: string
  gruppen: readonly ListenGruppe[]
  /** Zeile unten, z. B. «Visum Lager ______». */
  fuss: string
  sprache: 'de' | 'fr'
}

/** Die Standardschrift kennt nur WinAnsi; andere Zeichen würden den PDF-Bau abbrechen. */
export function sicher(text: string): string {
  return text
    .replace(/[\u2010-\u2013]/g, '-')
    .replace(/[^\u0020-\u007e\u00a0-\u00ff\u2018-\u201e\u2020\u2022\u2026\u20ac]/g, '?')
}

/** PDF-Bytes des Blatts. */
export async function listePdf(b: ListenBlatt): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  doc.setTitle(sicher(`${b.titel} ${b.untertitel}`))
  doc.setAuthor(druckFirma().name)
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const fett = await doc.embedFont(StandardFonts.HelveticaBold)
  const mono = await doc.embedFont(StandardFonts.Courier)
  const monoFett = await doc.embedFont(StandardFonts.CourierBold)
  const farbe = (c: readonly [number, number, number]) => rgb(c[0], c[1], c[2])
  let logo: Awaited<ReturnType<typeof doc.embedPng>> | null = null
  try {
    const roh = await fetch(druckFirma().logo(b.sprache)).then((r) => (r.ok ? r.arrayBuffer() : null))
    if (roh) logo = await doc.embedPng(roh)
  } catch {
    // Ohne Logo ist das Blatt trotzdem brauchbar.
  }

  const kuerzen = (s: string, font: typeof normal, groesse: number, max: number) => {
    let r = sicher(s)
    if (font.widthOfTextAtSize(r, groesse) <= max) return r
    while (r.length > 1 && font.widthOfTextAtSize(`${r}…`, groesse) > max) r = r.slice(0, -1)
    return `${r.trimEnd()}…`
  }

  let seite = doc.addPage([595.28, 841.89])
  let y = 0
  let nr = 0
  const neueSeite = () => {
    if (nr > 0) seite = doc.addPage([595.28, 841.89])
    nr++
    y = 790
    if (logo) {
      const h = 26
      seite.drawImage(logo, { x: 50, y: y - 4, width: (logo.width / logo.height) * h, height: h })
    }
    y -= 12
    seite.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1.2, color: farbe(ORANGE) })
    y -= 26
    seite.drawText(sicher(b.titel), { x: 50, y, size: 15, font: fett, color: farbe(NAVY) })
    const rechts = sicher(`${b.untertitel} · ${formatDatum(new Date())}`)
    seite.drawText(rechts, {
      x: 545 - normal.widthOfTextAtSize(rechts, 9.5),
      y: y + 2,
      size: 9.5,
      font: normal,
      color: farbe(GRAU),
    })
    y -= 6
  }
  const spaltenKopf = (g: ListenGruppe) => {
    y -= 18
    if (g.titel) {
      seite.drawText(sicher(g.titel), { x: 50, y, size: 11, font: fett, color: farbe(NAVY) })
      y -= 16
    }
    let x = 50
    for (const s of g.spalten) {
      const t = kuerzen(s.titel, fett, 8, s.breite - 6)
      const w = fett.widthOfTextAtSize(t, 8)
      const links = s.kaestchen ? x + (s.breite - w) / 2 : s.rechts ? x + s.breite - 3 - w : x + 3
      seite.drawText(t, { x: links, y, size: 8, font: fett, color: farbe(GRAU) })
      x += s.breite
    }
    y -= 6
    seite.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.8, color: farbe(NAVY) })
  }
  neueSeite()

  for (const g of b.gruppen) {
    if (y < 130) neueSeite()
    spaltenKopf(g)
    for (const zeile of g.zeilen) {
      if (y < 90) {
        neueSeite()
        spaltenKopf(g)
      }
      y -= 16
      let x = 50
      g.spalten.forEach((s, i) => {
        if (s.kaestchen) {
          const kx = x + s.breite / 2 - 5
          seite.drawRectangle({ x: kx, y: y - 2, width: 10, height: 10, borderColor: farbe(NAVY), borderWidth: 0.8 })
          if (zeile[i] === 'x') {
            seite.drawLine({
              start: { x: kx + 2, y: y + 3 },
              end: { x: kx + 4.5, y: y },
              thickness: 1.2,
              color: farbe(NAVY),
            })
            seite.drawLine({
              start: { x: kx + 4.5, y },
              end: { x: kx + 8.5, y: y + 6.5 },
              thickness: 1.2,
              color: farbe(NAVY),
            })
          }
        } else {
          const font = s.mono ? (s.fett ? monoFett : mono) : s.fett ? fett : normal
          const t = kuerzen(zeile[i] ?? '', font, 9, s.breite - 6)
          const w = font.widthOfTextAtSize(t, 9)
          seite.drawText(t, { x: s.rechts ? x + s.breite - 3 - w : x + 3, y, size: 9, font, color: farbe(NAVY) })
        }
        x += s.breite
      })
      y -= 6
      seite.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.4, color: farbe(LINIE) })
    }
    y -= 8
  }
  y -= 26
  if (y < 60) {
    neueSeite()
    y -= 30
  }
  seite.drawText(sicher(b.fuss), { x: 50, y, size: 9.5, font: normal, color: farbe(NAVY) })
  return doc.save()
}
