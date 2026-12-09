import * as THREE from 'three'
import type { Zeichner } from './lager3dGestelle'
import { istKabelwand, ZONEN, type Zone } from './lagerRaum'

/*
 * Inhalt aller Lagerplätze im 3D-Bild nach Füllstand (0.2–1, aus `lagerFuellung.ts`). Ohne Eintrag bleibt der Platz
 * leer. Wird bei jedem neuen Bestand ganz ersetzt, darum eine eigene Gruppe (Chris 08.12.2026).
 */

/** Ruhige Farben für die Ware (Packungen, Module, Steine, Kabel, Geräte). */
export const WARE = {
  packung: [0xe6e1d6, 0xd4c3a6, 0xeeece6, 0xc9b48f, 0xb9c2cc],
  modul: 0x3b4c63,
  stein: 0x9d9c96,
  alu: 0xc6cacd,
  wr: 0xf0f0ec,
  kabel: [0x8a4b45, 0x3a3a3a, 0x5c7d63],
} as const

type Bauer = (zone: Zone, anteil: number, z: Zeichner, gruppe: THREE.Group) => void

const nimm = (m: THREE.Mesh, gruppe: THREE.Group) => {
  m.removeFromParent()
  gruppe.add(m)
}

/** Kleinteile-Fach (Brett/Würfel): 1–4 Packungen, höher je voller. Schublade und Schrank sind zu. */
const fach: Bauer = (f, anteil, z, gruppe) => {
  if (!f.fach || f.fach.art === 'schublade' || f.fach.art === 'schrank') return
  const { x, y, d } = f.ort
  const breite = x[1] - x[0]
  const max = Math.max(1, Math.min(4, Math.floor(breite / 0.1)))
  const n = Math.max(1, Math.round(anteil * max))
  const h = Math.min(0.12, (y[1] - y[0]) * 0.7) * (0.45 + 0.55 * anteil)
  const b = (breite - 0.04) / max
  for (let k = 0; k < n; k++) {
    const x0 = x[0] + 0.025 + k * b
    const farbe = WARE.packung[(k + f.code.charCodeAt(2)) % WARE.packung.length] ?? 0xe6e1d6
    nimm(
      z.kiste(x0, x0 + b - 0.012, y[0], y[0] + h, d[0] + 0.04, d[1] - 0.06, z.stoff(farbe, { roughness: 0.9 })),
      gruppe,
    )
  }
}

/** Kabelwand: 1–3 Rollen übereinander. */
const kabel: Bauer = (zone, anteil, z, gruppe) => {
  const i = Number(zone.code.slice(2)) || 0
  const n = Math.max(1, Math.round(anteil * 3))
  for (let r = 0; r < n; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.03, 10, 24),
      z.stoff(WARE.kabel[(i + r) % WARE.kabel.length] ?? 0x3a3a3a),
    )
    ring.position.copy(z.pos((zone.ort.x[0] + zone.ort.x[1]) / 2, 0.43 + r * 0.55, (zone.ort.d[0] + zone.ort.d[1]) / 2))
    gruppe.add(ring)
  }
}

/** Schienenregal: 1–3 Schienen auf der Ebene. */
const schienen: Bauer = (zone, anteil, z, gruppe) => {
  const y = zone.ort.y[0] + 0.02
  const n = Math.max(1, Math.round(anteil * 3))
  for (let k = 0; k < n; k++)
    nimm(
      z.kiste(0.13 + k * 0.11, 0.21 + k * 0.11, y + 0.02, y + 0.08, 0.12, 5.9, z.stoff(WARE.alu, { metalness: 0.15 })),
      gruppe,
    )
}

/** Palette (Module M, Steine E): Stapel so hoch wie voll. */
const palette: Bauer = (zone, anteil, z, gruppe) => {
  const { x, y, d } = zone.ort
  const oben = 0.14 + (y[1] - 0.06 - 0.14) * anteil
  const s = zone.code.startsWith('M') ? z.stoff(WARE.modul, { roughness: 0.45 }) : z.stoff(WARE.stein, { roughness: 1 })
  nimm(z.kiste(x[0] + 0.03, x[1] - 0.03, 0.14, oben, d[0] + 0.03, d[1] - 0.03, s), gruppe)
}

/** Regal R1/R2: oben (A, B) Kisten mit UK-Teilen, unten (C, D) Wechselrichter; Grösse nach Füllstand. */
const regal: Bauer = (zone, anteil, z, gruppe) => {
  const { x, y, d } = zone.ort
  const wr = zone.code[2] === 'C' || zone.code[2] === 'D'
  const h = (wr ? 0.34 : 0.14) * (0.45 + 0.55 * anteil)
  const rand = 0.15 + (1 - anteil) * Math.max(0, (x[1] - x[0]) / 2 - 0.2)
  nimm(
    z.kiste(x[0] + rand, x[1] - rand, y[0], y[0] + h, d[0] + 0.1, d[1] - 0.1, z.stoff(wr ? WARE.wr : WARE.alu)),
    gruppe,
  )
}

const bauer = (code: string): Bauer | null =>
  istKabelwand(code)
    ? kabel
    : /^K\d/.test(code)
      ? fach
      : /^S\d/.test(code)
        ? schienen
        : /^[ME]\d/.test(code)
          ? palette
          : /^R\d/.test(code)
            ? regal
            : null

/** Baut den Inhalt aller belegten Zonen als eine Gruppe. */
export function fuelleZonen(stand: ReadonlyMap<string, number>, z: Zeichner): THREE.Group {
  const gruppe = new THREE.Group()
  for (const zone of ZONEN) {
    const anteil = stand.get(zone.code)
    if (!anteil || anteil <= 0) continue
    bauer(zone.code)?.(zone, Math.min(1, anteil), z, gruppe)
  }
  return gruppe
}
