import * as THREE from 'three'
import { etikett } from './lager3dEtiketten'
import { GESTELLE } from './lagerGestelle'

/**
 * Zeichnet die Kleinteile-Gestelle K1–K7 (schwarzes Würfelregal, rote Gestelle mit Brettern, Schubladen, Schrank)
 * und die gelben Schilder «K1»… darüber, wie auf dem Foto vom 07.12.2026. Inhalt (Packungen) kommt separat über
 * `fuelleZonen` (lager3dInhalt.ts), damit leere Fächer leer bleiben.
 */
export interface Zeichner {
  kiste: (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, s: THREE.Material) => THREE.Mesh
  stoff: (farbe: number, mehr?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  pos: (x: number, y: number, d: number) => THREE.Vector3
}

const SCHWARZ = 0x3a3c3f
// Gestelle K5–K7 sind rot, im Bild gedämpft (Chris 08.12.2026: ruhiger).
const ROT = 0xa5524b
const ROT_HELL = 0xb0605a
const STAERKE = 0.018

/** Baut alle Gestelle in die Szene. */
export function baueGestelle(szene: THREE.Scene, z: Zeichner): void {
  for (const g of GESTELLE) {
    const [x0, x1] = g.x
    const [d0, d1] = g.d
    if (g.art === 'wuerfel') {
      const s = z.stoff(SCHWARZ, { roughness: 0.6 })
      z.kiste(x0, x0 + STAERKE, 0, g.hoehe, d0, d1, s)
      if (g.code === 'K4') z.kiste(x1 - STAERKE, x1, 0, g.hoehe, d0, d1, s)
      z.kiste(x0, x1, g.hoehe - STAERKE * 2, g.hoehe, d0, d1, s)
      for (const e of g.ebenen) z.kiste(x0, x1, e.y[0] - 0.03, e.y[0], d0, d1, s)
    } else {
      const rahmen = z.stoff(ROT, { roughness: 0.45, metalness: 0.2 })
      for (const x of [x0, x1 - 0.03])
        for (const d of [d0, d1 - 0.03]) z.kiste(x, x + 0.03, 0, g.hoehe, d, d + 0.03, rahmen)
      z.kiste(x0, x1, g.hoehe - 0.04, g.hoehe, d0, d0 + 0.03, rahmen)
      for (const e of g.ebenen) {
        if (e.art === 'brett') {
          z.kiste(x0, x1, e.y[0] - STAERKE, e.y[0], d0, d1, rahmen)
          z.kiste(x0, x1, e.y[0], e.y[0] + 0.03, d0, d0 + 0.012, rahmen)
          for (let f = 1; f < e.faecher; f++) {
            const xf = x0 + ((x1 - x0) * f) / e.faecher
            z.kiste(xf - 0.005, xf + 0.005, e.y[0], e.y[0] + 0.06, d0, d1, rahmen)
          }
        } else {
          // Schublade oder Schrank: geschlossene Front mit Griff.
          const front = z.stoff(ROT_HELL, { roughness: 0.4, metalness: 0.2 })
          z.kiste(x0 + 0.01, x1 - 0.01, e.y[0] + 0.004, e.y[1] - 0.004, d0, d1 - 0.02, front)
          const mitte = e.art === 'schrank' ? e.y[1] - 0.08 : (e.y[0] + e.y[1]) / 2
          const gx = e.art === 'schrank' ? x1 - 0.07 : (x0 + x1) / 2
          z.kiste(gx - 0.03, gx + 0.03, mitte - 0.006, mitte + 0.006, d0 - 0.015, d0, z.stoff(0x8a8f94))
        }
      }
    }
    szene.add(etikett(g.code, z.pos((x0 + x1) / 2, g.hoehe + 0.09, d0 + 0.01), { breite: 0.24, vorne: true }))
  }
}
