import { type Blatt, type Farbe, PX, type Teil } from './blatt'
import { feldMarke } from './unterschriftFelder'

/**
 * Bausteine auf dem Halora-Briefblatt: Titel, Abschnitt mit goldenem Balken, graue Kästen, Listen, Tabellen und
 * Unterschriftsfelder. Masse wie im Vertrag Hünenberg (CSS-Pixel × 0.75 = Punkt). Zweispaltiger Text: `spalten.ts`.
 */

const ZEILE = 1.42

/** Rechteck mit runden Ecken als Fläche (oben links x/y, wie im Fliesstext gedacht). */
export function flaeche(b: Blatt, x: number, y: number, w: number, h: number, farbe: Farbe, radius = 8 * PX) {
  const r = Math.min(radius, h / 2)
  const pfad = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`
  b.seite.drawSvgPath(pfad, { x, y, color: b.farbe(farbe) })
}

/** Grosser Titel (Werkvertrag, Rechnung). */
export function titel(b: Blatt, s: string, groesse = 20) {
  b.y -= groesse * 1.07
  b.text(s, b.links, b.y, { groesse, fett: true })
  b.y -= groesse * 0.5 + 2 * PX
}

/** Graue Zeile unter dem Titel. */
export function unterzeile(b: Blatt, s: string) {
  b.y -= 7
  b.absatz(s, { farbe: 'leise', nach: 14 * PX })
}

/** Abschnitts-Titel mit goldenem Balken links; bleibt bei seinem Text. */
export function abschnitt(b: Blatt, s: string) {
  b.platz(70)
  b.y -= 16 * PX + 4
  b.seite.drawRectangle({ x: b.links, y: b.y - 3, width: 3 * PX, height: 13.5, color: b.farbe('gold') })
  b.text(s, b.links + 11 * PX, b.y, { groesse: 11, fett: true })
  b.y -= 6 * PX + 14
}

/** Kleiner grauer Text (Hinweise). */
export function klein(b: Blatt, s: string | Teil[], nach = 4) {
  b.absatz(s, { groesse: 8, farbe: 'leise', nach })
}

/** Aufzählung mit Punkten. */
export function liste(b: Blatt, punkte: (string | Teil[])[]) {
  for (const p of punkte) {
    b.platz(9.6 * ZEILE)
    b.seite.drawCircle({ x: b.links + 7.5, y: b.y + 3.1, size: 1.5, color: b.farbe('tinte') })
    b.absatz(p, { x: 18 * PX })
  }
  b.y -= 4
}

export interface Kasten {
  /** Kleine goldene Überschrift in Grossbuchstaben. */
  titel: string
  /** Zeilen; die erste ist fett. Leere Zeilen fallen weg. */
  zeilen: (string | null | undefined)[]
}

/** Gesperrte Grossbuchstaben (Buchstabenabstand wie in der Vorlage). */
function gesperrt(b: Blatt, s: string, x: number, y: number) {
  let dx = x
  for (const z of b.t(s.toUpperCase())) {
    b.text(z, dx, y, { groesse: 7.6, fett: true, farbe: 'goldText' })
    dx += b.weite(z, 7.6, true) + 7.6 * 0.08
  }
}

/** Ein oder zwei graue Kästen nebeneinander; `null` lässt die Hälfte leer (Rechnung: Empfänger rechts). */
export function kaesten(b: Blatt, paar: [Kasten | null, Kasten | null]) {
  const luecke = 10 * PX
  const w = (b.breite - luecke) / 2
  const innen = w - 24 * PX
  const satz = paar.map((k) =>
    k
      ? k.zeilen
          .filter((z): z is string => Boolean(z?.trim()))
          .flatMap((z, i) => b.umbrechen([{ text: z, fett: i === 0 }], innen, 9.6))
      : [],
  )
  const hoehe = 20 * PX + 7.6 + 4 * PX + Math.max(...satz.map((s) => s.length)) * 9.6 * ZEILE + 2
  b.platz(hoehe + 10)
  paar.forEach((k, i) => {
    if (!k) return
    const x = b.links + i * (w + luecke)
    flaeche(b, x, b.y + 9, w, hoehe, 'flaeche')
    let y = b.y + 9 - 10 * PX - 7
    gesperrt(b, k.titel, x + 12 * PX, y)
    y -= 4 * PX + 12
    for (const z of satz[i] ?? []) {
      b.zeile(z, x + 12 * PX, y, 9.6)
      y -= 9.6 * ZEILE
    }
  })
  b.y -= hoehe + 4
}

export interface Spalte {
  titel: string
  /** Feste Breite in Punkt; genau eine Spalte ohne Breite nimmt den Rest. */
  breite?: number
  rechts?: boolean
}

export interface Reihe {
  zellen: string[]
  /** summe: Linie darüber und fett. gold: goldener Grund und fett. */
  art?: 'summe' | 'gold'
}

/** Tabelle wie in der Vorlage: grauer Kopf mit Linie, feine Linien zwischen den Reihen, Summe mit dunkler Linie. */
export function tabelle(b: Blatt, spalten: Spalte[], reihen: Reihe[], o: { ohneKopf?: boolean } = {}) {
  const pad = 6 * PX
  const fest = spalten.reduce((s, c) => s + (c.breite ?? 0), 0)
  const weiten = spalten.map((c) => c.breite ?? b.breite - fest)
  const xVon = (i: number) => b.links + weiten.slice(0, i).reduce((s, w) => s + w, 0)
  const strich = (farbe: Farbe, dicke = 0.75) => {
    b.seite.drawLine({
      start: { x: b.links, y: b.y },
      end: { x: b.links + b.breite, y: b.y },
      thickness: dicke,
      color: b.farbe(farbe),
    })
  }
  if (!o.ohneKopf) {
    b.platz(40)
    spalten.forEach((c, i) => {
      const x = c.rechts ? xVon(i) + (weiten[i] ?? 0) - pad : xVon(i) + pad
      b.text(c.titel, x, b.y, { groesse: 8, fett: true, farbe: 'leise', rechts: c.rechts })
    })
    b.y -= 4 * PX + 3
    strich('linie')
  }
  reihen.forEach((r, n) => {
    const fett = Boolean(r.art)
    const satz = r.zellen.map((z, i) => b.umbrechen([{ text: z, fett }], (weiten[i] ?? 0) - 2 * pad, 9.6))
    const hoehe = Math.max(...satz.map((s) => s.length)) * 9.6 * ZEILE + 8 * PX
    if (b.y - hoehe < b.unten) b.neueSeite()
    else if (r.art === 'summe') strich('tinte')
    else if (n > 0 || o.ohneKopf) strich('zart', 0.5)
    if (r.art === 'gold') {
      b.seite.drawRectangle({ x: b.links, y: b.y - hoehe, width: b.breite, height: hoehe, color: b.farbe('goldHell') })
    }
    satz.forEach((zeilen, i) => {
      let y = b.y - 4 * PX - 9.6
      for (const z of zeilen) {
        const breit = z.reduce((s, t) => s + b.weite(t.text, 9.6, t.fett), 0)
        const x = spalten[i]?.rechts ? xVon(i) + (weiten[i] ?? 0) - pad - breit : xVon(i) + pad
        b.zeile(z, x, y, 9.6)
        y -= 9.6 * ZEILE
      }
    })
    b.y -= hoehe
  })
  b.y -= 12
}

export interface Unterschrift {
  /** Fett darüber, z. B. «Unternehmerin». */
  rolle: string
  name: string
  /** Klein unter der Linie, z. B. «Ort, Datum · Chris Rosenberg». */
  unter: string
  /** Schon bekannt (wer aus der App unterschreibt): steht auf der Linie. */
  ortDatum?: string
  bild?: Uint8Array
}

/** Zwei Unterschriftsfelder nebeneinander (oder nur das linke); bleiben zusammen auf einer Seite. */
export async function unterschriften(b: Blatt, felder: [Unterschrift, Unterschrift | null]) {
  const luecke = 28 * PX
  const w = (b.breite - luecke) / 2
  b.platz(110)
  b.y -= 18 * PX
  const oben = b.y
  const marken: string[] = []
  for (const [i, f] of felder.entries()) {
    if (!f) continue
    const x = b.links + i * (w + luecke)
    b.text(f.rolle, x, oben, { fett: true })
    b.text(f.name, x, oben - 9.6 * ZEILE)
    const linie = oben - 9.6 * ZEILE - 46 * PX - 4
    if (f.bild) {
      const bild = await b.bild(f.bild)
      const h = Math.min(40 * PX, (bild.height / bild.width) * 150)
      b.seite.drawImage(bild, { x: x + w - 160, y: linie + 2, width: (bild.width / bild.height) * h, height: h })
    }
    if (f.ortDatum) b.text(f.ortDatum, x, linie + 4)
    b.seite.drawLine({ start: { x, y: linie }, end: { x: x + w, y: linie }, thickness: 0.75, color: b.farbe('tinte') })
    b.text(f.unter, x, linie - 11, { groesse: 8, farbe: 'leise' })
    marken.push(feldMarke({ feld: i, seite: b.doc.getPages().indexOf(b.seite), x, linie, breite: w }))
  }
  // Wo die Felder liegen, steht im PDF: so lässt sich später eine Unterschrift genau hineinsetzen (Kundenportal).
  b.doc.setKeywords(marken)
  b.y = oben - 9.6 * ZEILE - 46 * PX - 30
}
