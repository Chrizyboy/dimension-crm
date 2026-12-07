import * as THREE from 'three'
import { GESTELLE } from './lagerGestelle'
import type { Zone } from './lagerRaum'

/**
 * Zeichnet die Kleinteile-Gestelle K1–K7 (schwarzes Würfelregal, rote Gestelle mit Brettern, Schubladen, Schrank)
 * und die gelben Schilder «K1»… darüber, wie auf dem Foto vom 07.12.2026. Inhalt (Packungen) kommt separat über
 * `fuelleFaecher`, damit leere Fächer leer bleiben.
 */
export interface Zeichner {
  kiste: (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, s: THREE.Material) => THREE.Mesh
  stoff: (farbe: number, mehr?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  pos: (x: number, y: number, d: number) => THREE.Vector3
}

const SCHWARZ = 0x232323
const ROT = 0xc8201e
const ROT_HELL = 0xd9302c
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
    szene.add(schild(g.code, z.pos((x0 + x1) / 2, g.hoehe + 0.09, d0 + 0.01)))
  }
}

/** Gelbes Schild mit dem Gestell-Code, immer zur Kamera gedreht. */
function schild(text: string, wo: THREE.Vector3): THREE.Sprite {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 64
  const g = c.getContext('2d')
  if (g) {
    g.fillStyle = '#ffd400'
    g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#111111'
    g.font = 'bold 40px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 64, 34)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }))
  s.scale.set(0.24, 0.12, 1)
  s.position.copy(wo)
  s.renderOrder = 10
  return s
}

const PACKUNG = [0xe9e4da, 0xd8c3a0, 0xf2f0ea, 0xe7a04a, 0x3a6fb0]

/**
 * Packungen in die belegten Fächer stellen (offene Bretter und Würfel). Schubladen und Schrank zeigen nichts, die
 * sind zu. Gibt die Gruppe zurück, damit sie beim nächsten Stand ersetzt werden kann.
 */
export function fuelleFaecher(faecher: readonly Zone[], z: Zeichner): THREE.Group {
  const gruppe = new THREE.Group()
  for (const f of faecher) {
    if (!f.fach || f.fach.art === 'schublade' || f.fach.art === 'schrank') continue
    const { x, y, d } = f.ort
    const breite = x[1] - x[0]
    const n = Math.max(1, Math.min(4, Math.floor(breite / 0.1)))
    const h = Math.min(0.12, (y[1] - y[0]) * 0.7)
    for (let k = 0; k < n; k++) {
      const b = (breite - 0.04) / n
      const x0 = x[0] + 0.025 + k * b
      const hoch = h * (0.75 + ((k * 37 + f.code.length * 11) % 25) / 100)
      const m = z.kiste(
        x0,
        x0 + b - 0.012,
        y[0],
        y[0] + hoch,
        d[0] + 0.04,
        d[1] - 0.06,
        z.stoff(PACKUNG[(k + f.code.charCodeAt(2)) % PACKUNG.length] ?? 0xe9e4da, { roughness: 0.85 }),
      )
      m.removeFromParent()
      gruppe.add(m)
    }
  }
  return gruppe
}
