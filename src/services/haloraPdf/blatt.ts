import type { PDFDocument, PDFFont, PDFImage, PDFPage, RGB } from 'pdf-lib'
import { HALORA_LOGO_PFAD, HALORA_LOGO_RING } from '@/lib/haloraLogo'
import { sicher } from '@/services/zahlteil'

/**
 * Briefblatt von Halora für PDFs aus der App (Werkvertrag, Rechnung), so wie der Vertrag Hünenberg vom 29.12.2026:
 * Schriftzug links, Firmenangaben rechts, goldene Linie, Schrift Outfit, unten Dokument und Seitenzahl.
 * Hier nur Seite, Schrift und Fliesstext; Kästen, Tabellen und Listen stehen in `teile.ts`.
 * pdf-lib und die Schrift werden erst beim Erstellen geladen.
 */

export const MM = 72 / 25.4
/** Ein CSS-Pixel der Vorlage in Punkt. */
export const PX = 0.75
export const BREITE = 595.28
export const HOEHE = 841.89
export const RAND = 18 * MM
const UNTEN = 20 * MM

export const FARBE = {
  tinte: [0.114, 0.114, 0.122],
  leise: [0.333, 0.333, 0.353],
  gold: [0.91, 0.639, 0.09],
  goldText: [0.541, 0.384, 0],
  flaeche: [0.961, 0.961, 0.969],
  goldHell: [0.992, 0.953, 0.863],
  linie: [0.824, 0.824, 0.843],
  zart: [0.9, 0.9, 0.915],
  fuss: [0.541, 0.541, 0.561],
} as const
export type Farbe = keyof typeof FARBE

/** Ein Stück Text, wahlweise fett. */
export interface Teil {
  text: string
  fett?: boolean | undefined
}

export interface BlattKopf {
  /** Firmenangaben oben rechts; die erste Zeile ist der Firmenname (fett), `zusatz` folgt ihr in normaler Schrift. */
  firma: string
  zusatz?: string
  zeilen: string[]
  /** Unten links auf jeder Seite, z. B. «Werkvertrag 193001 · Halora Energie AG». */
  fuss: string
  /** Seitenzahl unten rechts, z. B. «Seite 1 von 4». */
  seite: (nr: number, von: number) => string
}

interface Schriften {
  normal: PDFFont
  fett: PDFFont
  eigen: boolean
}

/** Woher die Schrift-Dateien kommen: je Schnitt («400», «600») die Bytes, oder nichts. */
export type SchriftQuelle = (schnitt: string) => Promise<ArrayBuffer | null>

/** In der App: die Dateien aus `public/halora/schrift`. */
let schriftQuelle: SchriftQuelle = (schnitt) =>
  fetch(`./halora/schrift/outfit-${schnitt}.ttf`).then((x) => (x.ok ? x.arrayBuffer() : null))

/**
 * Setzt, woher die Schrift kommt. Die App braucht das nie. Der Server des Kundenportals erzeugt dasselbe Briefblatt
 * ohne Browser und holt die Dateien darum aus seinen eigenen Dateien.
 */
export function setzeSchriftQuelle(quelle: SchriftQuelle): void {
  schriftQuelle = quelle
}

/** Outfit aus der Schrift-Quelle; ohne die Dateien (Test, offline) bleibt Helvetica, das PDF ist trotzdem gültig. */
async function ladeSchriften(doc: PDFDocument): Promise<Schriften> {
  const { StandardFonts } = await import('pdf-lib')
  try {
    const [a, b] = await Promise.all(['400', '600'].map((g) => schriftQuelle(g)))
    if (a && b) {
      doc.registerFontkit((await import('@pdf-lib/fontkit')).default)
      return {
        normal: await doc.embedFont(new Uint8Array(a), { subset: true }),
        fett: await doc.embedFont(new Uint8Array(b), { subset: true }),
        eigen: true,
      }
    }
  } catch {
    // Rückfall unten
  }
  return {
    normal: await doc.embedFont(StandardFonts.Helvetica),
    fett: await doc.embedFont(StandardFonts.HelveticaBold),
    eigen: false,
  }
}

/** Ein entstehendes Dokument: schreibt von oben nach unten und beginnt von selbst eine neue Seite. */
export class Blatt {
  seite: PDFPage
  y = 0
  /** Unter dieser Höhe beginnt eine neue Seite. */
  unten = UNTEN
  readonly links = RAND
  readonly breite = BREITE - 2 * RAND
  private ohneFuss = new Set<PDFPage>()

  private constructor(
    readonly doc: PDFDocument,
    private rgb: (r: number, g: number, b: number) => RGB,
    readonly schrift: Schriften,
    private kopf: BlattKopf,
  ) {
    this.seite = doc.addPage([BREITE, HOEHE])
    this.y = this.oben
  }

  /** Neues Dokument mit erster Seite. */
  static async neu(titel: string, kopf: BlattKopf): Promise<Blatt> {
    const { PDFDocument, rgb } = await import('pdf-lib')
    const doc = await PDFDocument.create()
    doc.setTitle(sicher(titel))
    doc.setAuthor(sicher(kopf.firma))
    return new Blatt(doc, rgb, await ladeSchriften(doc), kopf)
  }

  /** Höhe des Kopfs: Schriftzug oder Firmenzeilen, je nachdem, was höher ist. */
  private get kopfHoehe(): number {
    return Math.max(30 * PX, (this.kopf.zeilen.length + 1) * 10.8)
  }

  /** Erste Grundlinie unter dem Kopf. */
  get oben(): number {
    return HOEHE - RAND - this.kopfHoehe - 8 * PX - 1.5 - 14 * PX
  }

  farbe(f: Farbe): RGB {
    const [r, g, b] = FARBE[f]
    return this.rgb(r, g, b)
  }

  /** Text so, wie ihn die Schrift darstellen kann (Helvetica kennt nur Westeuropa). */
  t(s: string): string {
    return this.schrift.eigen ? s.replace(/[\n\r\t]+/g, ' ') : sicher(s)
  }

  weite(s: string, groesse: number, fett = false): number {
    return (fett ? this.schrift.fett : this.schrift.normal).widthOfTextAtSize(this.t(s), groesse)
  }

  /** Text an einer festen Stelle (Grundlinie y). */
  text(
    s: string,
    x: number,
    y: number,
    o: { groesse?: number; fett?: boolean | undefined; farbe?: Farbe | undefined; rechts?: boolean | undefined } = {},
  ) {
    const groesse = o.groesse ?? 9.6
    const font = o.fett ? this.schrift.fett : this.schrift.normal
    const inhalt = this.t(s)
    const w = o.rechts ? font.widthOfTextAtSize(inhalt, groesse) : 0
    this.seite.drawText(inhalt, { x: x - w, y, size: groesse, font, color: this.farbe(o.farbe ?? 'tinte') })
  }

  /** Bricht Text mit fetten Stellen auf eine Breite um. */
  umbrechen(inhalt: string | Teil[], breite: number, groesse: number): Teil[][] {
    const teile = typeof inhalt === 'string' ? [{ text: inhalt }] : inhalt
    const woerter = teile.flatMap((t) =>
      (this.t(t.text).match(/\S+\s*|\s+/g) ?? []).map((w) => ({ text: w, fett: t.fett })),
    )
    const zeilen: Teil[][] = [[]]
    let x = 0
    for (const w of woerter) {
      const b = this.weite(w.text.trimEnd(), groesse, w.fett)
      const zeile = zeilen[zeilen.length - 1] ?? []
      if (x > 0 && x + b > breite) {
        zeilen.push([w])
        x = this.weite(w.text, groesse, w.fett)
      } else {
        zeile.push(w)
        x += this.weite(w.text, groesse, w.fett)
      }
    }
    return zeilen.filter((z) => z.length > 0)
  }

  /** Eine umbrochene Zeile zeichnen. */
  zeile(teile: Teil[], x: number, y: number, groesse: number, farbe: Farbe | undefined = 'tinte') {
    let dx = x
    for (const t of teile) {
      this.text(t.text, dx, y, { groesse, fett: t.fett, farbe })
      dx += this.weite(t.text, groesse, t.fett)
    }
  }

  neueSeite() {
    this.seite = this.doc.addPage([BREITE, HOEHE])
    this.y = this.oben
  }

  /** Sorgt für Platz: Reicht die Höhe nicht mehr, geht es auf einer neuen Seite weiter. */
  platz(hoehe: number) {
    if (this.y - hoehe < this.unten) this.neueSeite()
  }

  /** Absatz im Fliesstext; `nach` ist der Abstand danach. */
  absatz(
    inhalt: string | Teil[],
    o: { x?: number; breite?: number; groesse?: number; farbe?: Farbe | undefined; nach?: number; fett?: boolean } = {},
  ) {
    const groesse = o.groesse ?? 9.6
    const x = this.links + (o.x ?? 0)
    const teile = typeof inhalt === 'string' ? [{ text: inhalt, fett: o.fett }] : inhalt
    for (const z of this.umbrechen(teile, o.breite ?? this.breite - (o.x ?? 0), groesse)) {
      this.platz(groesse * 1.42)
      this.zeile(z, x, this.y, groesse, o.farbe)
      this.y -= groesse * 1.42
    }
    this.y -= o.nach ?? 0
  }

  /** Auf dieser Seite keine Fusszeile (dort steht z. B. der QR-Zahlteil). */
  fussAus(seite: PDFPage = this.seite) {
    this.ohneFuss.add(seite)
  }

  async bild(png: Uint8Array): Promise<PDFImage> {
    return this.doc.embedPng(png)
  }

  /** Kopf und Fuss auf jede Seite setzen und das PDF ausgeben. */
  async fertig(): Promise<Uint8Array> {
    const seiten = this.doc.getPages()
    const merke = this.seite
    seiten.forEach((p, i) => {
      this.seite = p
      const h = 30 * PX
      const m = h / 28.96
      const oben = HOEHE - RAND
      p.drawSvgPath(HALORA_LOGO_PFAD, { x: RAND, y: oben + 6.24 * m, scale: m, color: this.farbe('tinte') })
      const mitte = { x: RAND + HALORA_LOGO_RING.x * m, y: oben + 6.24 * m - HALORA_LOGO_RING.y * m }
      p.drawCircle({
        ...mitte,
        size: HALORA_LOGO_RING.radius * m,
        borderWidth: HALORA_LOGO_RING.strich * m,
        borderColor: this.farbe('tinte'),
      })
      p.drawCircle({ ...mitte, size: HALORA_LOGO_RING.punkt * m, color: this.farbe('gold') })
      const rechts = BREITE - RAND
      let y = oben - 7
      const zusatz = this.kopf.zusatz ? `, ${this.kopf.zusatz}` : ''
      const wz = this.weite(zusatz, 8)
      this.text(this.kopf.firma, rechts - wz, y, { groesse: 8, fett: true, farbe: 'leise', rechts: true })
      if (zusatz) this.text(zusatz, rechts, y, { groesse: 8, farbe: 'leise', rechts: true })
      for (const z of this.kopf.zeilen) {
        y -= 10.8
        this.text(z, rechts, y, { groesse: 8, farbe: 'leise', rechts: true })
      }
      const linie = oben - this.kopfHoehe - 8 * PX
      p.drawLine({
        start: { x: RAND, y: linie },
        end: { x: rechts, y: linie },
        thickness: 1.5,
        color: this.farbe('gold'),
      })
      if (this.ohneFuss.has(p)) return
      this.text(this.kopf.fuss, RAND, 9 * MM, { groesse: 5.6, farbe: 'fuss' })
      this.text(this.kopf.seite(i + 1, seiten.length), rechts, 9 * MM, { groesse: 5.6, farbe: 'fuss', rechts: true })
    })
    this.seite = merke
    return this.doc.save()
  }
}
