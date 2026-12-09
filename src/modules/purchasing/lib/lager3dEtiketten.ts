import * as THREE from 'three'
import { istKabelwand, type Zone } from './lagerRaum'

/**
 * Beschriftung der Lagerplätze im 3D-Bild (Chris 07.12.2026: «schreib die Lagerplätze an»): jedes Fach der
 * Kleinteile-Gestelle mit seinem Code («K7A1») vorne am Brett, die übrigen Zonen (R3, S, M, E, R) gross daneben.
 * Hell mit dunkler Schrift (Chris 08.12.2026: «beruhige das Ganze»), immer zur Kamera gedreht.
 */
export function etikett(
  text: string,
  wo: THREE.Vector3,
  { breite, vorne = false }: { breite: number; vorne?: boolean },
): THREE.Sprite {
  const c = document.createElement('canvas')
  const w = 32 + text.length * 30
  c.width = w
  c.height = 64
  const g = c.getContext('2d')
  if (g) {
    g.fillStyle = '#f1f0ec'
    g.fillRect(0, 0, w, 64)
    g.fillStyle = '#33363a'
    g.font = 'bold 44px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, w / 2, 35)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  // Gestell-Schilder liegen über allem; Fach-Etiketten verschwinden hinter Regalen, damit es nicht wimmelt.
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: !vorne }))
  s.scale.set(breite, (breite * 64) / w, 1)
  s.position.copy(wo)
  s.renderOrder = vorne ? 10 : 6
  return s
}

/** Etiketten für alle Zonen; `pos` rechnet Raum-Masse in Szenen-Koordinaten um. */
export function beschrifte(
  szene: THREE.Scene,
  zonen: readonly Zone[],
  pos: (x: number, y: number, d: number) => THREE.Vector3,
): void {
  for (const z of zonen) {
    const { x, y, d } = z.ort
    const mx = (x[0] + x[1]) / 2
    const my = (y[0] + y[1]) / 2
    const md = (d[0] + d[1]) / 2
    let wo: THREE.Vector3
    let breite = 0.3
    if (z.fach) {
      const zu = z.fach.art === 'schublade' || z.fach.art === 'schrank'
      breite = 0.1
      wo = zu ? pos(x[0] + 0.09, my, d[0] - 0.02) : pos(x[0] + 0.065, y[0] + 0.03, d[0] - 0.01)
    } else if (istKabelwand(z.code)) {
      breite = 0.17
      wo = pos(mx, 2.05, md)
    } else if (z.code.startsWith('S')) wo = pos(0.62, my, d[0] + 0.15)
    else if (/^R\d/.test(z.code)) {
      breite = 0.22
      wo = pos(x[0] - 0.06, y[0] + 0.22, d[0] + 0.45)
    } else wo = pos(mx, y[1] + 0.12, md)
    const e = etikett(z.code, wo, { breite })
    e.userData.etikett = z.code
    szene.add(e)
  }
}
