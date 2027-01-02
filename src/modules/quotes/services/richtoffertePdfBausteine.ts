import type { PDFDocument, PDFFont, PDFImage, PDFPage, RGB } from 'pdf-lib'
import { HALORA_BUCHSTABEN } from '@/components/shared/haloraSchriftzug'
import type { Mandant } from '@/lib/mandat'

/**
 * Zeichen-Bausteine der Richtofferte (A4, Helvetica). Farben und Aufbau wie die Halora-Offerten aus Eturnity
 * (Chris 28.12.2026: Kopf mit Titel links und Logo rechts, Tabellen mit Rahmen, schwarzer Tabellenkopf), im Mandat
 * Dimension in Marine/Orange.
 */

export const A4: [number, number] = [595.28, 841.89]
export const RAND = 48
export const BREITE = A4[0] - 2 * RAND

type Farbe = readonly [number, number, number]
const hex = (h: string): Farbe => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
]

export interface Palette {
  text: Farbe
  grau: Farbe
  linie: Farbe
  flaeche: Farbe
  akzent: Farbe
  akzentText: Farbe
  akzentFlaeche: Farbe
  gruen: Farbe
  dunkel: Farbe
}

export function palette(m: Mandant): Palette {
  return m === 'halora'
    ? {
        text: hex('#1d1d1f'),
        grau: hex('#6e6e73'),
        linie: hex('#e3e3e6'),
        flaeche: hex('#f5f5f7'),
        akzent: hex('#e8a317'),
        akzentText: hex('#946600'),
        akzentFlaeche: hex('#fdf3dc'),
        gruen: hex('#1d7a3e'),
        dunkel: hex('#1d1d1f'),
      }
    : {
        text: hex('#10263f'),
        grau: hex('#5a6473'),
        linie: hex('#e3e6ea'),
        flaeche: hex('#f4f6f8'),
        akzent: hex('#f7931e'),
        akzentText: hex('#a35a00'),
        akzentFlaeche: hex('#fef1e0'),
        gruen: hex('#19733f'),
        dunkel: hex('#10263f'),
      }
}

/** Die Standardschrift kennt nur WinAnsi; andere Zeichen würden den PDF-Bau abbrechen. */
export function sicher(text: string): string {
  return text
    .replace(/[\u2010-\u2014]/g, '-')
    .replace(/\u202f|\u2009/g, ' ')
    .replace(/[^\u0020-\u007e\u00a0-\u00ff\u2018-\u201e\u2020\u2022\u2026\u20ac]/g, '?')
}

/** Pfad eines Rechtecks mit runden Ecken (SVG, Ursprung oben links). */
export function rundRechteck(b: number, h: number, r: number): string {
  return `M${r} 0H${b - r}Q${b} 0 ${b} ${r}V${h - r}Q${b} ${h} ${b - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`
}

export interface Zeichner {
  seite: PDFPage
  normal: PDFFont
  fett: PDFFont
  farbe: (f: Farbe) => RGB
  p: Palette
  /** pdf-lib selbst (erst beim Erstellen geladen), für Ausschnitte beim Bild. */
  lib: typeof import('pdf-lib')
}

export interface Art {
  groesse?: number
  fett?: boolean
  farbe?: Farbe
  rechts?: boolean
}

/** Text an x/y (y = Grundlinie von unten). */
export function schreibe(z: Zeichner, text: string, x: number, y: number, a: Art = {}) {
  const f = a.fett ? z.fett : z.normal
  const g = a.groesse ?? 9.5
  const t = sicher(text)
  const b = f.widthOfTextAtSize(t, g)
  z.seite.drawText(t, { x: a.rechts ? x - b : x, y, size: g, font: f, color: z.farbe(a.farbe ?? z.p.text) })
}

/** Text mit Umbruch; gibt das y unter der letzten Zeile zurück. */
export function absatz(z: Zeichner, text: string, x: number, y: number, breite: number, a: Art = {}): number {
  const f = a.fett ? z.fett : z.normal
  const g = a.groesse ?? 9.5
  const zeilenabstand = g * 1.38
  let zeile = ''
  for (const wort of sicher(text).split(/\s+/)) {
    const probe = zeile ? `${zeile} ${wort}` : wort
    if (f.widthOfTextAtSize(probe, g) > breite && zeile) {
      schreibe(z, zeile, x, y, a)
      y -= zeilenabstand
      zeile = wort
    } else zeile = probe
  }
  if (zeile) {
    schreibe(z, zeile, x, y, a)
    y -= zeilenabstand
  }
  return y
}

export function linie(z: Zeichner, x1: number, x2: number, y: number, dicke = 0.6, f?: Farbe) {
  z.seite.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: dicke, color: z.farbe(f ?? z.p.linie) })
}

/** Fläche mit runden Ecken; x/y = Ecke oben links. */
export function kasten(z: Zeichner, x: number, yOben: number, b: number, h: number, f: Farbe, r = 14) {
  z.seite.drawSvgPath(rundRechteck(b, h, r), { x, y: yOben, color: z.farbe(f) })
}

/** Schriftzug «hal◉ra» als Vektor (wie halora.ch), Höhe in Punkten; x/y = oben links. */
export function haloraLogo(z: Zeichner, x: number, yOben: number, hoehe: number) {
  const s = hoehe / 28.96
  z.seite.drawSvgPath(HALORA_BUCHSTABEN, { x: x, y: yOben + 6.24 * s, scale: s, color: z.farbe(z.p.text) })
  const cx = x + 64.08 * s
  const cy = yOben - (24 - 6.24) * s
  z.seite.drawCircle({ x: cx, y: cy, size: 8.96 * s, borderWidth: 3.08 * s, borderColor: z.farbe(z.p.text) })
  z.seite.drawCircle({ x: cx, y: cy, size: 3.64 * s, color: z.farbe(z.p.akzent) })
}

/** Breite des Halora-Schriftzugs bei gegebener Höhe (Seitenverhältnis wie halora.ch). */
export const haloraLogoBreite = (hoehe: number) => (hoehe / 28.96) * 115.72

/** Gefülltes Rechteck; x/y = Ecke oben links. */
export function flaeche(z: Zeichner, x: number, yOben: number, b: number, h: number, f: Farbe) {
  z.seite.drawRectangle({ x, y: yOben - h, width: b, height: h, color: z.farbe(f) })
}

/** Dünner Rahmen wie in den Tabellen der Halora-Offerten; x/y = Ecke oben links. */
export function rahmen(z: Zeichner, x: number, yOben: number, b: number, h: number) {
  z.seite.drawRectangle({ x, y: yOben - h, width: b, height: h, borderColor: z.farbe(z.p.linie), borderWidth: 0.8 })
}

/** Fotos aus der Halora-Offerte (public/richtofferte), Chris 28.12.2026: «etwas grafischer». */
export const BILD_DACH = './richtofferte/dach.jpg'
export const LEISTUNGEN = ['solar', 'waermepumpe', 'klima', 'dach'] as const

/**
 * Titelbild je Auswahl, dieselben 7 Bilder wie der Rechner-Bericht auf halora.ch (Chris 28.12.2026: «immer das
 * richtige nehmen»): ein Foto für Solar, Wärmepumpe, Ladestation und jede Kombination. Ohne eines davon (z. B. nur
 * Klima) bleibt das Dachfoto der Halora-Offerte.
 */
export function titelbild(w: { solar: boolean; waermepumpe: boolean; ladestation: boolean }): string {
  const teile = [w.solar && 'solaranlage', w.waermepumpe && 'waermepumpe', w.ladestation && 'ladestation'].filter(
    (x): x is string => Boolean(x),
  )
  return teile.length ? `./richtofferte/titel-${teile.join('-')}.jpg` : BILD_DACH
}

/** Lädt ein JPEG für das PDF; ohne Bild (offline, Test) null, das PDF entsteht dann ohne Foto. */
export async function ladeJpg(doc: PDFDocument, pfad: string): Promise<PDFImage | null> {
  try {
    const antwort = await fetch(pfad)
    if (!antwort.ok) return null
    return await doc.embedJpg(await antwort.arrayBuffer())
  } catch {
    return null
  }
}

/** Foto aus einer Daten-Adresse (JPEG oder PNG), z. B. das eigene Foto aus Mein Konto; null bei allem anderen. */
export async function ladeDatenBild(doc: PDFDocument, adresse: string | null | undefined): Promise<PDFImage | null> {
  const m = /^data:image\/(jpeg|jpg|png);base64,(.+)$/.exec(adresse ?? '')
  if (!m?.[2]) return null
  try {
    const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))
    return m[1] === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)
  } catch {
    return null
  }
}

/** Bild rund zugeschnitten (Porträt); x/y = Ecke oben links des Quadrats, d = Durchmesser. */
export function bildRund(z: Zeichner, bild: PDFImage, x: number, yOben: number, d: number) {
  const r = d / 2
  const cx = x + r
  const cy = yOben - r
  const k = r * 0.5523
  const { pushGraphicsState, moveTo, appendBezierCurve, closePath, clip, endPath, popGraphicsState } = z.lib
  z.seite.pushOperators(
    pushGraphicsState(),
    moveTo(cx + r, cy),
    appendBezierCurve(cx + r, cy + k, cx + k, cy + r, cx, cy + r),
    appendBezierCurve(cx - k, cy + r, cx - r, cy + k, cx - r, cy),
    appendBezierCurve(cx - r, cy - k, cx - k, cy - r, cx, cy - r),
    appendBezierCurve(cx + k, cy - r, cx + r, cy - k, cx + r, cy),
    closePath(),
    clip(),
    endPath(),
  )
  const s = Math.max(d / bild.width, d / bild.height)
  z.seite.drawImage(bild, {
    x: cx - (bild.width * s) / 2,
    y: cy - (bild.height * s) / 2,
    width: bild.width * s,
    height: bild.height * s,
  })
  z.seite.pushOperators(popGraphicsState())
}

/** Bild in einen Rahmen einpassen und zuschneiden (wie CSS object-fit: cover); x/y = Ecke oben links. */
export function bildFuellend(z: Zeichner, bild: PDFImage, x: number, yOben: number, b: number, h: number) {
  const s = Math.max(b / bild.width, h / bild.height)
  const bw = bild.width * s
  const bh = bild.height * s
  // Ausschnitt setzen, Bild zentriert zeichnen: was über den Rahmen ragt, wird abgeschnitten.
  const { pushGraphicsState, rectangle, clip, endPath, popGraphicsState } = z.lib
  z.seite.pushOperators(pushGraphicsState(), rectangle(x, yOben - h, b, h), clip(), endPath())
  z.seite.drawImage(bild, { x: x - (bw - b) / 2, y: yOben - h - (bh - h) / 2, width: bw, height: bh })
  z.seite.pushOperators(popGraphicsState())
}

/**
 * Oben weich abdunkeln, damit weisser Titel auf hellem Himmel lesbar bleibt. pdf-lib kennt keinen Verlauf: darum
 * übereinander gelegte, nach unten kürzer werdende Flächen mit wenig Deckkraft (keine Kanten zwischen Streifen).
 */
export function obenAbdunkeln(z: Zeichner, x: number, yOben: number, b: number, h: number) {
  const lagen = 16
  for (let i = 1; i <= lagen; i++) {
    const hoehe = (h * i) / lagen
    z.seite.drawRectangle({ x, y: yOben - hoehe, width: b, height: hoehe, color: z.farbe([0, 0, 0]), opacity: 0.045 })
  }
}
