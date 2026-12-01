import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RAUM, ZONEN, type Quader } from './lagerRaum'

/**
 * Baut die 3D-Szene des Lagers Bulle (three.js, nur beim Öffnen von «Lager buchen» geladen). Gegenstände sind
 * vereinfacht wie in der 3D-Ansicht der Übergabe; die Ziel-Zone leuchtet orange, die Kamera fährt hin.
 */
export interface LagerSzene {
  zeige: (codes: readonly string[]) => void
  entsorge: () => void
}

const FARBE = {
  boden: 0xb9bbb5,
  wand: 0xd6d4cc,
  regal: 0x2c5aa0,
  traverse: 0xe0661f,
  brett: 0x8f8d87,
  alu: 0xc9ced2,
  modul: 0x2b4a7a,
  palette: 0xb98c55,
  stein: 0x9a9a92,
  wr: 0xf2f2ee,
  kasten: 0x2f6fb5,
  kabel: [0xc0392b, 0x1f1f1f, 0x2e9b4a],
  ziel: 0xe8742a,
}
const { breite: W, tiefe: D, hoehe: H } = RAUM
const P = (x: number, y: number, d: number) => new THREE.Vector3(x - W / 2, y, D / 2 - d)
const stoff = (farbe: number, mehr: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.75, metalness: 0.05, ...mehr })

/** Erstellt Szene, Kamera und Steuerung im Canvas. */
export function baueLagerSzene(canvas: HTMLCanvasElement): LagerSzene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const szene = new THREE.Scene()
  const kamera = new THREE.PerspectiveCamera(40, 1, 0.05, 100)
  const steuerung = new OrbitControls(kamera, canvas)
  steuerung.enableDamping = true
  steuerung.maxPolarAngle = Math.PI / 2 - 0.03
  steuerung.minDistance = 1.5
  steuerung.maxDistance = 18
  szene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f88, 1.6))
  const sonne = new THREE.DirectionalLight(0xffffff, 1.4)
  sonne.position.set(4, 9, 6)
  szene.add(sonne)

  const teile = new Map<string, THREE.Mesh[]>()
  const kiste = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    d0: number,
    d1: number,
    s: THREE.Material,
    zone?: string,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(d1 - d0)), s)
    m.position.copy(P((x0 + x1) / 2, (y0 + y1) / 2, (d0 + d1) / 2))
    szene.add(m)
    if (zone) teile.set(zone, [...(teile.get(zone) ?? []), m])
    return m
  }

  // Raum: Boden, Wände halb durchsichtig, Tor vorne.
  kiste(0, W, -0.04, 0, 0, D, stoff(FARBE.boden, { roughness: 0.95 }))
  const wand = stoff(FARBE.wand, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 1 })
  kiste(-0.15, 0, 0, H, 0, D, wand)
  kiste(-0.15, W + 0.15, 0, H, D, D + 0.15, wand)
  kiste(-0.15, 0.6, 0, H, -0.15, 0, wand)
  kiste(3.6, W + 0.15, 0, H, -0.15, 0, wand)

  // Kabelwand K1–K5: Ringe an der linken Wand.
  for (const [i, z] of ZONEN.filter((z) => z.code.startsWith('K')).entries()) {
    const dm = (z.ort.d[0] + z.ort.d[1]) / 2
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 28), stoff(FARBE.kabel[(i + r) % 3] ?? 0))
      ring.position.copy(P(0.14, 0.43 + r * 0.55, dm))
      ring.rotation.y = Math.PI / 2
      szene.add(ring)
      teile.set(z.code, [...(teile.get(z.code) ?? []), ring])
    }
  }
  // Schienenregal S1–S7: Kragarme mit Schienen.
  for (const d of [1.7, 2.75, 3.8, 4.85, 5.85]) kiste(0, 0.1, 0, 2.15, d - 0.05, d + 0.05, stoff(FARBE.regal))
  for (const z of ZONEN.filter((z) => z.code.startsWith('S'))) {
    const y = z.ort.y[0] + 0.02
    for (const d of [1.7, 2.75, 3.8, 4.85, 5.85])
      kiste(0.1, 0.5, y - 0.02, y + 0.02, d - 0.03, d + 0.03, stoff(FARBE.regal), z.code)
    for (let k = 0; k < 3; k++)
      kiste(
        0.13 + k * 0.11,
        0.21 + k * 0.11,
        y + 0.02,
        y + 0.08,
        1.65,
        5.9,
        stoff(FARBE.alu, { metalness: 0.15 }),
        z.code,
      )
  }
  // Paletten: Module M1/M2, Steine E1/E2.
  for (const z of ZONEN.filter((z) => /^[ME]/.test(z.code))) {
    const { x, y, d } = z.ort
    kiste(x[0], x[1], 0, 0.14, d[0], d[1], stoff(FARBE.palette), z.code)
    const inhalt = z.code.startsWith('M')
      ? stoff(FARBE.modul, { roughness: 0.4 })
      : stoff(FARBE.stein, { roughness: 1 })
    kiste(x[0] + 0.03, x[1] - 0.03, 0.14, y[1] - 0.06, d[0] + 0.03, d[1] - 0.03, inhalt, z.code)
  }
  // Regale UK + WR (rechts) und Kleinteile (hinten): Pfosten, Ebenen, Inhalt.
  const regal = (b: Quader) => {
    for (const x of [b.x[0], b.x[1] - 0.05])
      for (const d of [b.d[0], (b.d[0] + b.d[1]) / 2, b.d[1] - 0.05])
        kiste(x, x + 0.05, 0, 2.25, d, d + 0.05, stoff(FARBE.regal))
  }
  regal({ x: [2.93, 4], y: [0, 2.25], d: [0.5, 7] })
  regal({ x: [0, 2.9], y: [0, 2.25], d: [5.93, 7] })
  for (const z of ZONEN.filter((z) => /^[UT]/.test(z.code))) {
    const { x, y, d } = z.ort
    kiste(x[0], x[1], y[0] - 0.03, y[0], d[0], d[1], stoff(FARBE.brett), z.code)
    kiste(x[0], x[1], y[0] - 0.06, y[0] - 0.03, d[0], d[0] + 0.05, stoff(FARBE.traverse), z.code)
    const wr = z.code === 'U1' || z.code === 'U2'
    const n = z.code.startsWith('U') ? 8 : 6
    for (let k = 0; k < n; k++) {
      const s = z.code.startsWith('T')
        ? stoff(FARBE.kasten, { roughness: 0.5 })
        : wr
          ? stoff(FARBE.wr)
          : stoff(FARBE.alu)
      if (z.code.startsWith('U')) {
        const d0 = d[0] + 0.15 + k * 0.78
        kiste(x[0] + 0.15, x[1] - 0.15, y[0], y[0] + (wr ? 0.34 : 0.14), d0, d0 + (wr ? 0.5 : 0.7), s, z.code)
      } else {
        const x0 = x[0] + 0.08 + k * 0.45
        kiste(x0, x0 + 0.38, y[0], y[0] + 0.2, d[0] + 0.1, d[1] - 0.1, s, z.code)
      }
    }
  }

  // Leuchtende Hülle je Zone (unsichtbar, bis sie Ziel ist).
  const huellen = new Map<string, THREE.Mesh>()
  for (const z of ZONEN) {
    const h = kiste(
      ...z.ort.x,
      ...z.ort.y,
      ...z.ort.d,
      new THREE.MeshBasicMaterial({ color: FARBE.ziel, transparent: true, opacity: 0, depthWrite: false }),
    )
    h.renderOrder = 5
    huellen.set(z.code, h)
  }

  const start = { pos: new THREE.Vector3(4.6, 7.4, 7.6), ziel: new THREE.Vector3(0, 0.7, 0) }
  kamera.position.copy(start.pos)
  steuerung.target.copy(start.ziel)
  let fahrt: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; ab: number } | null = null
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function zeige(codes: readonly string[]) {
    for (const [code, h] of huellen) {
      const an = codes.includes(code)
      ;(h.material as THREE.MeshBasicMaterial).opacity = an ? 0.38 : 0
      for (const m of teile.get(code) ?? [])
        (m.material as THREE.MeshStandardMaterial).emissive.setHex(an ? 0x8a3a08 : 0)
    }
    const box = new THREE.Box3()
    for (const c of codes) {
      const h = huellen.get(c)
      if (h) box.expandByObject(h)
    }
    const t1 = box.isEmpty() ? start.ziel.clone() : box.getCenter(new THREE.Vector3())
    // Kamera steht im Raum und schaut aufs Ziel (bei der linken Wand von rechts, beim rechten Regal von links).
    const abstand = box.isEmpty() ? 0 : Math.max(7, box.getSize(new THREE.Vector3()).length() * 1.5)
    const mitte = new THREE.Vector3(0, 0, 0)
    const blick = new THREE.Vector3(mitte.x - t1.x, 0, mitte.z - t1.z)
    if (blick.lengthSq() < 0.01) blick.set(0.6, 0, 0.8)
    blick
      .normalize()
      .add(new THREE.Vector3(0, 0.9, 0))
      .normalize()
    const p1 = box.isEmpty() ? start.pos.clone() : t1.clone().add(blick.multiplyScalar(abstand))
    if (ruhig) {
      kamera.position.copy(p1)
      steuerung.target.copy(t1)
    } else fahrt = { p0: kamera.position.clone(), t0: steuerung.target.clone(), p1, t1, ab: performance.now() }
  }

  const groesse = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    renderer.setSize(w, h, false)
    kamera.aspect = w / Math.max(h, 1)
    kamera.updateProjectionMatrix()
  }
  const beobachter = new ResizeObserver(groesse)
  beobachter.observe(canvas)
  groesse()
  let bild = 0
  const schleife = (jetzt: number) => {
    if (fahrt) {
      let k = Math.min(1, (jetzt - fahrt.ab) / 650)
      k = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      kamera.position.lerpVectors(fahrt.p0, fahrt.p1, k)
      steuerung.target.lerpVectors(fahrt.t0, fahrt.t1, k)
      if (k >= 1) fahrt = null
    }
    steuerung.update()
    renderer.render(szene, kamera)
    bild = requestAnimationFrame(schleife)
  }
  bild = requestAnimationFrame(schleife)

  return {
    zeige,
    entsorge: () => {
      cancelAnimationFrame(bild)
      beobachter.disconnect()
      steuerung.dispose()
      szene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          ;(o.geometry as THREE.BufferGeometry).dispose()
          const s = o.material as THREE.Material | THREE.Material[]
          for (const m of Array.isArray(s) ? s : [s]) m.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
