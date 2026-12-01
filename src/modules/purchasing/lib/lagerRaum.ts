/**
 * Lager Bulle als Raum für die 3D-Vorschau beim Einbuchen (Chris 01.12.2026: «beim Einbuchen direkt eine 3D-Vorschau»).
 * Masse aus der Übergabe vom 30.11.2026 (Raum 4,00 × 7,00 m, Höhe 2,20 m); Ebenenhöhen und Armtiefen sind geschätzt.
 * Der Platz bleibt freier Text: «U3» oder «U3-A2» zeigt die Ebene, sonst leuchtet der ganze Bereich.
 */

/** Quader im Raum: x 0 = linke Wand vom Tor aus, d = Abstand vom Tor (0) bis zur Rückwand (7), y = Höhe. */
export interface Quader {
  x: [number, number]
  y: [number, number]
  d: [number, number]
}

/** Eine Zone, die in der Vorschau aufleuchten kann (Code wie auf dem Schild). */
export interface Zone {
  code: string
  /** Schlüssel der Auswahlliste «lagerbereich». */
  bereich: string
  /** Was dort steht, für die Zeile unter dem Bild. */
  text: { de: string; fr: string }
  ort: Quader
}

export const RAUM = { breite: 4, tiefe: 7, hoehe: 2.2 } as const

const q = (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number): Quader => ({
  x: [x0, x1],
  y: [y0, y1],
  d: [d0, d1],
})

function reihe(
  praefix: string,
  anzahl: number,
  bereich: string,
  text: (i: number) => { de: string; fr: string },
  ort: (i: number) => Quader,
): Zone[] {
  return Array.from({ length: anzahl }, (_, i) => ({
    code: `${praefix}${String(i + 1)}`,
    bereich,
    text: text(i + 1),
    ort: ort(i),
  }))
}

const KW = (1.6 - 0.1) / 5
const UEBEN = [0.08, 0.55, 1.0, 1.42, 1.84]
const TEBEN = [0.9, 1.24, 1.58, 1.92]

/** Alle Zonen des Lagers Bulle. */
export const ZONEN: readonly Zone[] = [
  ...reihe(
    'K',
    5,
    'kabel',
    (i) => ({
      de: `Kabelwand vorne links, Spalte ${String(i)}`,
      fr: `Mur à câbles devant à gauche, colonne ${String(i)}`,
    }),
    (i) => q(0, 0.32, 0.2, 2.1, 0.1 + i * KW, 0.1 + (i + 1) * KW),
  ),
  ...reihe(
    'S',
    7,
    'schienen',
    (i) => ({
      de: `Schienenregal links, Ebene ${String(i)} von unten`,
      fr: `Étagère à rails à gauche, niveau ${String(i)} depuis le bas`,
    }),
    (i) => q(0.08, 0.54, 0.18 + i * 0.3, 0.46 + i * 0.3, 1.6, 5.93),
  ),
  {
    code: 'M1',
    bereich: 'paletten',
    text: { de: 'Modulpalette vorne', fr: 'Palette de modules devant' },
    ort: q(0.56, 1.76, 0, 1.3, 1.95, 3.85),
  },
  {
    code: 'M2',
    bereich: 'paletten',
    text: { de: 'Modulpalette hinten', fr: 'Palette de modules derrière' },
    ort: q(0.56, 1.76, 0, 1.3, 3.97, 5.87),
  },
  {
    code: 'E1',
    bereich: 'paletten',
    text: { de: 'Steine am Gangende', fr: 'Pierres au bout de l’allée' },
    ort: q(1.66, 2.86, 0, 0.74, 6.06, 6.86),
  },
  {
    code: 'E2',
    bereich: 'paletten',
    text: { de: 'Steine links daneben', fr: 'Pierres à côté, à gauche' },
    ort: q(0.42, 1.62, 0, 0.74, 6.06, 6.86),
  },
  ...reihe(
    'U',
    5,
    'uk_wr',
    (i) =>
      i <= 2
        ? {
            de: `Regal UK + WR rechts, Ebene ${String(i)}: Wechselrichter`,
            fr: `Étagère SC + OND à droite, niveau ${String(i)} : onduleurs`,
          }
        : {
            de: `Regal UK + WR rechts, Ebene ${String(i)}: Unterkonstruktion`,
            fr: `Étagère SC + OND à droite, niveau ${String(i)} : sous-construction`,
          },
    (i) => q(2.99, 3.94, UEBEN[i] ?? 0, (UEBEN[i] ?? 0) + 0.4, 0.5, 7),
  ),
  ...reihe(
    'T',
    4,
    'kleinteile',
    (i) => ({
      de: `Regal Kleinteile hinten, Ebene ${String(i)}`,
      fr: `Étagère petit matériel au fond, niveau ${String(i)}`,
    }),
    (i) => q(0.06, 2.84, TEBEN[i] ?? 0, (TEBEN[i] ?? 0) + 0.32, 5.93, 7),
  ),
]

/** Code am Anfang des Platzes («u3», «U3-A2», «S 4 links» → «U3»/«S4»), wenn es die Zone gibt. */
export function codeAusPlatz(platz: string): string | null {
  const m = /^\s*([a-z])\s*-?\s*(\d+)/i.exec(platz)
  if (!m?.[1] || !m[2]) return null
  const code = `${m[1].toUpperCase()}${String(Number(m[2]))}`
  return ZONEN.some((z) => z.code === code) ? code : null
}

/**
 * Wohin kommt der Artikel? Ein erkannter Platz-Code zeigt genau diese Zone, sonst alle Zonen des Bereichs.
 * Ohne beides leuchtet nichts.
 */
export function zielImLager(bereich: string | null | undefined, platz: string | null | undefined): Zone[] {
  const code = codeAusPlatz(platz ?? '')
  if (code) return ZONEN.filter((z) => z.code === code)
  if (!bereich) return []
  return ZONEN.filter((z) => z.bereich === bereich)
}
