/**
 * Lager Bulle als Raum für die 3D-Vorschau beim Einbuchen (Chris 01.12.2026: «beim Einbuchen direkt eine 3D-Vorschau»).
 * Masse aus der Übergabe vom 30.11.2026 (Raum 4,00 × 7,00 m, Höhe 2,20 m); Ebenenhöhen und Armtiefen sind geschätzt.
 * Der Platz bleibt freier Text: «R1A1» zeigt das Fach im Regal R, «K5E1» das Fach im Kleinteile-Gestell, «K5» das
 * ganze Gestell; sonst leuchtet der ganze Bereich. Die Kabelwand heisst seit 07.12.2026 «KW1–KW5», weil K1–K7 die
 * Kleinteile-Gestelle sind (Chris 07.12.2026).
 */
import { GESTELLE, type FachArt } from './lagerGestelle'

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
  /** Nur Fächer der Kleinteile-Gestelle: Gestell («K5»), Ebene («E»), Fach (1…) und Art. */
  fach?: { gestell: string; ebene: string; nr: number; art: FachArt }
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

/**
 * Kabelwand an der Stirnseite des Regals R Richtung Tor, auf einer Holzwand (Chris 07.12.2026). Seit 09.12.2026 heisst
 * sie «R3» mit drei Spalten nach Farbe: R3A1 rot, R3B1 grüngelb, R3C1 schwarz (Chris). Alte «KW1–KW5» zeigen weiter dorthin.
 */
const R3_SPALTEN = ['A', 'B', 'C'] as const
const R3_FARBE = {
  A: { de: 'rot', fr: 'rouge' },
  B: { de: 'grüngelb', fr: 'vert-jaune' },
  C: { de: 'schwarz', fr: 'noir' },
} as const
const KW = (3.98 - 2.95) / R3_SPALTEN.length
const KW_START = 2.95
/** Ist der Code eine Spalte der Kabelwand R3? */
export const istKabelwand = (code: string): boolean => /^R3/.test(code)

/**
 * Regal R (früher «UK + WR», Chris 08.12.2026: «bekommt den Namen R, 1 & 2, ABCD», «R1A1, R2A1 usw.»): zwei
 * Abschnitte, R1 vorne beim Tor, R2 hinten, je vier Ebenen A (oben) bis D (unten) und Fächer ab 1 beim Tor.
 * Platz-Code wie bei den Kleinteilen: Abschnitt + Ebene + Fach («R1A1»). Chris: «momentan 2 Seiten à 4», «falls A2 kommt, sag ich es dir» → vorerst ein Fach je Ebene (R_FAECHER).
 */
const R_EBENEN = ['A', 'B', 'C', 'D'] as const
const R_FAECHER: number = 1
const R_HOEHE = 0.45
const R_UNTEN: Record<(typeof R_EBENEN)[number], number> = { A: 1.7, B: 1.16, C: 0.62, D: 0.08 }
const R_ABSCHNITT: Record<1 | 2, [number, number]> = { 1: [0.5, 3.75], 2: [3.75, 7] }
const REGAL_R: Zone[] = ([1, 2] as const).flatMap((a) =>
  R_EBENEN.flatMap((eb) =>
    Array.from({ length: R_FAECHER }, (_, i) => {
      const [d0, d1] = R_ABSCHNITT[a]
      const b = (d1 - d0) / R_FAECHER
      return {
        code: `R${String(a)}${eb}${String(i + 1)}`,
        bereich: 'uk_wr',
        text: {
          de: `Regal R${String(a)} (UK + WR), ${a === 1 ? 'vorne beim Tor' : 'hinten'}, Ebene ${eb} (von oben)${R_FAECHER > 1 ? `, Fach ${String(i + 1)} ab Tor` : ''}`,
          fr: `Étagère R${String(a)} (SC + OND), ${a === 1 ? 'devant, côté porte' : 'derrière'}, niveau ${eb} (depuis le haut)${R_FAECHER > 1 ? `, case ${String(i + 1)} depuis la porte` : ''}`,
        },
        ort: q(2.99, 3.94, R_UNTEN[eb], R_UNTEN[eb] + R_HOEHE, d0 + i * b + 0.02, d0 + (i + 1) * b - 0.02),
      }
    }),
  ),
)

const ART_DE: Record<FachArt, string> = { brett: 'Ebene', schublade: 'Schublade', schrank: 'Schrank', wuerfel: 'Fach' }
const ART_FR: Record<FachArt, string> = { brett: 'niveau', schublade: 'tiroir', schrank: 'armoire', wuerfel: 'case' }

/** Jedes Fach der Kleinteile-Gestelle als eigene Zone («K5E1»). */
const FAECHER: Zone[] = GESTELLE.flatMap((g) =>
  g.ebenen.flatMap((eb) =>
    Array.from({ length: eb.faecher }, (_, i) => {
      const b = (g.x[1] - g.x[0]) / eb.faecher
      const nr = i + 1
      const mehr = eb.faecher > 1
      return {
        code: `${g.code}${eb.buchstabe}${String(nr)}`,
        bereich: 'kleinteile',
        text: {
          de: `Kleinteile-Gestell ${g.code}, ${ART_DE[eb.art]} ${eb.buchstabe} (von oben)${mehr ? `, Fach ${String(nr)} von links` : ''}`,
          fr: `Étagère petit matériel ${g.code}, ${ART_FR[eb.art]} ${eb.buchstabe} (depuis le haut)${mehr ? `, case ${String(nr)} depuis la gauche` : ''}`,
        },
        ort: q(g.x[0] + i * b, g.x[0] + (i + 1) * b, eb.y[0], eb.y[1], g.d[0], g.d[1]),
        fach: { gestell: g.code, ebene: eb.buchstabe, nr, art: eb.art },
      }
    }),
  ),
)

/** Alle Zonen des Lagers Bulle. */
export const ZONEN: readonly Zone[] = [
  ...R3_SPALTEN.map((sp, i) => ({
    code: `R3${sp}1`,
    bereich: 'kabel',
    text: {
      de: `Kabelwand R3 (Holzwand vorne am Regal R), Spalte ${sp}: Kabel ${R3_FARBE[sp].de}`,
      fr: `Mur à câbles R3 (paroi en bois devant l’étagère R), colonne ${sp} : câble ${R3_FARBE[sp].fr}`,
    },
    ort: q(KW_START + i * KW, KW_START + (i + 1) * KW, 0.2, 2.1, 0.22, 0.46),
  })),
  ...reihe(
    'S',
    7,
    'schienen',
    (i) => ({
      de: `Schienenregal links, Ebene ${String(i)} von oben`,
      fr: `Étagère à rails à gauche, niveau ${String(i)} depuis le haut`,
    }),
    (i) => q(0.08, 0.54, 0.18 + (6 - i) * 0.3, 0.46 + (6 - i) * 0.3, 0.1, 5.93),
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
    ort: q(1.78, 2.88, 0, 0.74, 5.75, 6.5),
  },
  {
    code: 'E2',
    bereich: 'paletten',
    text: { de: 'Steine links daneben', fr: 'Pierres à côté, à gauche' },
    ort: q(0.56, 1.76, 0, 0.74, 5.92, 6.55),
  },
  ...REGAL_R,
  ...FAECHER,
]

const KLEINTEIL = /^\s*K\s*([1-7])\s*-?\s*([a-l](?![a-z]))?\s*-?\s*(\d)?/i
const KABELWAND = /^\s*KW\s*-?\s*(\d+)/i
const ANDERE = /^\s*([SME])\s*-?\s*(\d+)/i
const REGAL = /^\s*R\s*-?\s*([123])\s*-?\s*([a-d](?![a-z]))?\s*-?\s*(\d)?/i
/** Alte Ebenen «U1»–«U5» (bis 08.12.2026, U1 unten) zeigen die gleiche Höhe in R1 und R2. */
const ALT_U = /^\s*U\s*-?\s*([1-5])/i
const U_EBENE = ['D', 'C', 'B', 'A', 'A'] as const

/**
 * Zonen-Codes zum freien Platz: «K5E1» → Fach, «K5E» → alle Fächer der Ebene, «K5» → ganzes Gestell,
 * «R3A1» (Kabelwand), «R1A1», «s 4 links» → diese Zone; «R1A» → alle Fächer der Ebene, «R1» → ganzer Abschnitt; alte «U3» → gleiche Höhe in R1 und R2. Unbekannt oder leer → keine.
 */
export function zonenAusPlatz(platz: string | null | undefined): string[] {
  const p = platz ?? ''
  const kw = KABELWAND.exec(p)
  if (kw?.[1]) {
    // Alte Spalten KW1–KW5 (bis 09.12.2026) auf die drei Spalten von R3 verteilt.
    const sp = R3_SPALTEN[Math.min(2, Math.floor(((Number(kw[1]) - 1) * 3) / 5))]
    return sp ? [`R3${sp}1`] : []
  }
  const k = KLEINTEIL.exec(p)
  if (k?.[1]) {
    const gestell = `K${k[1]}`
    const ebene = k[2]?.toUpperCase()
    const nr = k[3] ? Number(k[3]) : null
    const imGestell = ZONEN.filter((z) => z.fach?.gestell === gestell && (!ebene || z.fach.ebene === ebene))
    const genau = nr === null ? [] : imGestell.filter((z) => z.fach?.nr === nr)
    return (genau.length ? genau : imGestell).map((z) => z.code)
  }
  const r = REGAL.exec(p)
  if (r?.[1]) {
    const vorne = `R${r[1]}${r[2]?.toUpperCase() ?? ''}`
    const alle = ZONEN.filter((z) => z.code.startsWith(vorne)).map((z) => z.code)
    const genau = r[2] && r[3] ? alle.filter((c) => c === `${vorne}${r[3]}`) : []
    return genau.length ? genau : alle
  }
  const u = ALT_U.exec(p)
  if (u?.[1]) {
    const eb = U_EBENE[Number(u[1]) - 1] ?? 'A'
    return ZONEN.filter((z) => /^R[12]/.test(z.code) && z.code[2] === eb).map((z) => z.code)
  }
  const m = ANDERE.exec(p)
  if (!m?.[1] || !m[2]) return []
  const code = `${m[1].toUpperCase()}${String(Number(m[2]))}`
  return ZONEN.some((z) => z.code === code) ? [code] : []
}

/**
 * Wohin kommt der Artikel? Ein erkannter Platz-Code zeigt genau diese Zone(n), sonst alle Zonen des Bereichs.
 * Ohne beides leuchtet nichts.
 */
export function zielImLager(bereich: string | null | undefined, platz: string | null | undefined): Zone[] {
  const codes = zonenAusPlatz(platz)
  if (codes.length) return ZONEN.filter((z) => codes.includes(z.code))
  if (!bereich) return []
  return ZONEN.filter((z) => z.bereich === bereich)
}

/** Gestell-Code («K7»), wenn die Wahl ein Gestell oder ein Fach darin ist. */
export function gestellVon(code: string | null): string | null {
  if (!code) return null
  if (GESTELLE.some((g) => g.code === code)) return code
  return ZONEN.find((z) => z.code === code)?.fach?.gestell ?? null
}
