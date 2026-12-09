/**
 * Kleinteile-Gestelle K1–K7 an der Rückwand des Lagers Bulle, nach dem Foto vom 07.12.2026 (Chris: Platz-Code
 * Gestell + Ebene + Fach, z. B. «K5E1»; Ebenen A… von oben gezählt, Fächer 1… von links).
 * K1–K4 sind die Spalten des schwarzen Würfelregals (je vier Fächer A–D), K5–K7 die roten Gestelle mit Brettern,
 * Schubladen und einem Schrank. Masse aus dem Foto geschätzt (Würfelregal 1,47 m breit), Höhen in Metern ab Boden.
 */

/** Was in einer Ebene steht; bestimmt nur die Darstellung in 3D. */
export type FachArt = 'brett' | 'schublade' | 'schrank' | 'wuerfel'

/** Eine Ebene eines Gestells, von oben mit Buchstaben gezählt. */
export interface GestellEbene {
  buchstabe: string
  /** Unterkante und Oberkante in Metern ab Boden. */
  y: [number, number]
  /** Anzahl Fächer nebeneinander (Platz «K6J3» = drittes Fach von links). */
  faecher: number
  art: FachArt
}

/** Ein Gestell mit Code wie auf dem gelben Schild. */
export interface Gestell {
  code: string
  art: 'wuerfel' | 'regal'
  /** Von der linken Wand (Tor im Rücken) gemessen. */
  x: [number, number]
  /** Abstand vom Tor; 7 = Rückwand. */
  d: [number, number]
  hoehe: number
  ebenen: GestellEbene[]
}

const e = (buchstabe: string, y0: number, y1: number, faecher = 1, art: FachArt = 'brett'): GestellEbene => ({
  buchstabe,
  y: [y0, y1],
  faecher,
  art,
})

/** Würfelregal: vier Spalten K1–K4, je Fach A (oben) bis D (unten). */
const WUERFEL_X = 0.06
const WUERFEL_B = 1.47 / 4
const wuerfel = (i: number): Gestell => ({
  code: `K${String(i + 1)}`,
  art: 'wuerfel',
  x: [WUERFEL_X + i * WUERFEL_B, WUERFEL_X + (i + 1) * WUERFEL_B],
  d: [6.6, 6.99],
  hoehe: 1.47,
  ebenen: [
    e('A', 1.11, 1.44, 1, 'wuerfel'),
    e('B', 0.75, 1.08, 1, 'wuerfel'),
    e('C', 0.39, 0.72, 1, 'wuerfel'),
    e('D', 0.03, 0.36, 1, 'wuerfel'),
  ],
})

const schubladen = (buchstaben: readonly string[], oben: number, unten: number) => {
  const h = (oben - unten) / buchstaben.length
  return buchstaben.map((b, i) => e(b, oben - (i + 1) * h, oben - i * h, 1, 'schublade'))
}

const ROT_B = 0.45
const rot = (nr: number, ebenen: GestellEbene[]): Gestell => {
  const x0 = WUERFEL_X + 1.47 + 0.02 + (nr - 5) * ROT_B
  return { code: `K${String(nr)}`, art: 'regal', x: [x0, x0 + ROT_B - 0.01], d: [6.55, 6.99], hoehe: 2.05, ebenen }
}

/** Alle Kleinteile-Gestelle von links nach rechts. */
export const GESTELLE: readonly Gestell[] = [
  ...[0, 1, 2, 3].map(wuerfel),
  rot(5, [
    e('A', 1.86, 2.02),
    e('B', 1.71, 1.86),
    e('C', 1.55, 1.71),
    e('D', 1.37, 1.55),
    e('E', 1.16, 1.37),
    e('F', 0.99, 1.16),
    ...schubladen(['G', 'H', 'I', 'J'], 0.95, 0.75),
    e('K', 0.27, 0.72, 2),
    e('L', 0.03, 0.27),
  ]),
  rot(6, [
    e('A', 1.84, 2.02),
    e('B', 1.61, 1.84, 2),
    e('C', 1.49, 1.61),
    e('D', 1.16, 1.49, 1, 'schrank'),
    e('E', 0.99, 1.16),
    ...schubladen(['F', 'G', 'H', 'I'], 0.95, 0.75),
    e('J', 0.27, 0.72, 3),
    e('K', 0.03, 0.27),
  ]),
  rot(7, [
    e('A', 1.86, 2.02),
    e('B', 1.72, 1.86),
    e('C', 1.58, 1.72),
    e('D', 1.43, 1.58),
    e('E', 1.29, 1.43),
    e('F', 1.12, 1.29),
    e('G', 0.96, 1.12),
    e('H', 0.81, 0.96),
    e('I', 0.67, 0.81),
    e('J', 0.28, 0.67),
    e('K', 0.03, 0.28),
  ]),
]

/**
 * Gestelle, die als ein Möbel zusammen gezeigt werden (Chris 07.12.2026): das Würfelregal K1–K4 und die roten
 * Gestelle K5–K7. Für einen Gestell-Code die ganze Gruppe, sonst leer.
 */
export function gestellGruppe(code: string | null | undefined): readonly Gestell[] {
  const art = GESTELLE.find((g) => g.code === code)?.art
  return art ? GESTELLE.filter((g) => g.art === art) : []
}

/** Name der Gruppe wie «K5–K7»; ohne Gruppe der Code selbst. */
export function gruppenName(code: string): string {
  const g = gestellGruppe(code)
  return g.length > 1 ? `${g[0]?.code ?? ''}–${g.at(-1)?.code ?? ''}` : code
}
