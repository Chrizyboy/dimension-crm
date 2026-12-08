import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { beschrifte } from './lager3dEtiketten'
import { baueGestelle, fuelleFaecher, type Zeichner } from './lager3dGestelle'
import { RAUM, ZONEN, type Quader } from './lagerRaum'

/**
 * Baut die 3D-Szene des Lagers Bulle (three.js, nur beim Öffnen von «Lager buchen» geladen). Gegenstände sind
 * vereinfacht wie in der 3D-Ansicht der Übergabe; die Ziel-Zone leuchtet orange, die Kamera fährt hin.
 * Auf der Seite «Lager» kann man eine Zone (z. B. Fach «K5E1») anklicken (Chris 07.12.2026).
 */
export interface LagerSzene {
  /** Zonen leuchten lassen und hinfahren; `leise` fährt nur hin (ganzes Gestell gewählt). */
  zeige: (codes: readonly string[], leise?: boolean) => void
  /** Fächer mit Ware bekommen Packungen, alle anderen bleiben leer. */
  belege: (codes: readonly string[]) => void
  entsorge: () => void
}

/** Rückmeldungen aus der Szene: Klick auf eine Zone (oder ins Leere = null) und Zone unter der Maus. */
export interface SzenenRueckmeldung {
  onWahl?: (code: string | null) => void
  onUeber?: (code: string | null) => void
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
  kabel: [0xc0392b, 0x1f1f1f, 0x2e9b4a],
  ziel: 0xe8742a,
}
const { breite: W, tiefe: D, hoehe: H } = RAUM
const P = (x: number, y: number, d: number) => new THREE.Vector3(x - W / 2, y, D / 2 - d)
const stoff = (farbe: number, mehr: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.75, metalness: 0.05, ...mehr })

/** Erstellt Szene, Kamera und Steuerung im Canvas. */
export function baueLagerSzene(canvas: HTMLCanvasElement, rueck: SzenenRueckmeldung = {}): LagerSzene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const szene = new THREE.Scene()
  const kamera = new THREE.PerspectiveCamera(40, 1, 0.05, 100)
  const steuerung = new OrbitControls(kamera, canvas)
  steuerung.enableDamping = true
  steuerung.dampingFactor = 0.08
  steuerung.rotateSpeed = 0.6
  steuerung.maxPolarAngle = Math.PI / 2 - 0.03
  steuerung.minDistance = 0.8
  steuerung.maxDistance = 18
  szene.add(new THREE.HemisphereLight(0xffffff, 0x9aa09a, 2.1))
  const sonne = new THREE.DirectionalLight(0xfff6e8, 1.6)
  sonne.position.set(4, 9, 6)
  szene.add(sonne)
  // Von vorne (Tor) aufgehellt, damit die Gestelle an der Rückwand nicht im Schatten stehen.
  const vorne = new THREE.DirectionalLight(0xffffff, 0.9)
  vorne.position.set(-1, 3, 9)
  szene.add(vorne)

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

  // Kabelwand KW1–KW5: Holzwand an der Stirnseite des Regals R (Richtung Tor), Kabelrollen davor.
  kiste(2.93, 4, 0, 2.25, 0.46, 0.5, stoff(0xc19a6b, { roughness: 0.9 }), 'R')
  for (const [i, z] of ZONEN.filter((z) => z.code.startsWith('KW')).entries()) {
    const dm = (z.ort.d[0] + z.ort.d[1]) / 2
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), stoff(FARBE.kabel[(i + r) % 3] ?? 0))
      ring.position.copy(P((z.ort.x[0] + z.ort.x[1]) / 2, 0.43 + r * 0.55, dm))
      szene.add(ring)
      teile.set(z.code, [...(teile.get(z.code) ?? []), ring])
    }
  }
  // Schienenregal S1–S7: Kragarme mit Schienen.
  // Schienen gehen bis vorne in den Raum (Chris 07.12.2026), S1 oben, S7 unten.
  const KRAGARME = [0.3, 1.4, 2.5, 3.6, 4.7, 5.85]
  for (const d of KRAGARME) kiste(0, 0.1, 0, 2.15, d - 0.05, d + 0.05, stoff(FARBE.regal), 'S')
  for (const z of ZONEN.filter((z) => z.code.startsWith('S'))) {
    const y = z.ort.y[0] + 0.02
    for (const d of KRAGARME) kiste(0.1, 0.5, y - 0.02, y + 0.02, d - 0.03, d + 0.03, stoff(FARBE.regal), z.code)
    for (let k = 0; k < 3; k++)
      kiste(
        0.13 + k * 0.11,
        0.21 + k * 0.11,
        y + 0.02,
        y + 0.08,
        0.12,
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
  // Regal R (rechts, früher UK + WR): Pfosten, Ebenen, Inhalt.
  const regal = (b: Quader) => {
    for (const x of [b.x[0], b.x[1] - 0.05])
      for (const d of [b.d[0], (b.d[0] + b.d[1]) / 2, b.d[1] - 0.05])
        kiste(x, x + 0.05, 0, 2.25, d, d + 0.05, stoff(FARBE.regal), 'R')
  }
  regal({ x: [2.93, 4], y: [0, 2.25], d: [0.5, 7] })
  // Regal R1/R2 (Chris 08.12.2026): Ebenen A–D je Abschnitt, 4 Fächer je Ebene; unten (C, D) Wechselrichter.
  for (const z of ZONEN.filter((z) => /^R\d/.test(z.code))) {
    const { x, y, d } = z.ort
    kiste(x[0], x[1], y[0] - 0.03, y[0], d[0], d[1], stoff(FARBE.brett), z.code)
    kiste(x[0], x[1], y[0] - 0.06, y[0] - 0.03, d[0], d[0] + 0.05, stoff(FARBE.traverse), z.code)
    const wr = z.code[2] === 'C' || z.code[2] === 'D'
    const s = wr ? stoff(FARBE.wr) : stoff(FARBE.alu)
    kiste(x[0] + 0.15, x[1] - 0.15, y[0], y[0] + (wr ? 0.34 : 0.14), d[0] + 0.1, d[1] - 0.1, s, z.code)
  }
  // Kleinteile-Gestelle K1–K7 an der Rückwand (Foto 07.12.2026).
  const zeichner: Zeichner = { kiste: (...a) => kiste(...a), stoff, pos: P }
  baueGestelle(szene, zeichner)
  let inhalt: THREE.Group | null = null
  beschrifte(szene, ZONEN, P)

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
    h.userData.code = z.code
    huellen.set(z.code, h)
  }
  const fach = new Set(ZONEN.filter((z) => z.fach).map((z) => z.code))
  let aktiv: readonly string[] = []
  let ueber: string | null = null
  const deckkraft = (code: string) =>
    aktiv.includes(code) ? (fach.has(code) ? 0.55 : 0.38) : code === ueber ? 0.22 : 0
  const male = () => {
    for (const [code, h] of huellen) (h.material as THREE.MeshBasicMaterial).opacity = deckkraft(code)
  }

  const start = { pos: new THREE.Vector3(4.6, 7.4, 7.6), ziel: new THREE.Vector3(0, 0.7, 0) }
  kamera.position.copy(start.pos)
  steuerung.target.copy(start.ziel)
  let fahrt: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; ab: number } | null = null
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Paletten (E1/E2) und Material-Blöcke (M1/M2) stehen vor den Kleinteile-Gestellen: beim Blick auf ein Gestell
  // werden sie samt Schild ausgeblendet, sonst verdecken sie die Fächer.
  // Chris 07.12.2026: «ohne dass die Schienen die Sicht versperren» – das Schienenregal links (Kragarme, S1–S7) steht
  // ebenfalls vor K1–K4 und verschwindet beim Blick auf die Gestelle; ebenso das Regal R mit der Kabelwand
  // (R, U…, KW…), das rechts vor K5–K7 steht.
  const VOR_GESTELL = [
    'E1',
    'E2',
    'M1',
    'M2',
    'S',
    'R',
    ...ZONEN.filter((z) => /^(S|R|KW)\d/.test(z.code)).map((z) => z.code),
  ]
  const vorGestell: THREE.Object3D[] = [
    ...VOR_GESTELL.flatMap((c) => teile.get(c) ?? []),
    ...szene.children.filter((o) => VOR_GESTELL.includes(String(o.userData.etikett ?? ''))),
    ...VOR_GESTELL.flatMap((c) => (huellen.get(c) ? [huellen.get(c) as THREE.Mesh] : [])),
  ]
  const durchsichtig = (an: boolean) => {
    for (const m of vorGestell) m.visible = !an
  }

  function zeige(codes: readonly string[], leise = false) {
    aktiv = leise ? [] : codes
    male()
    const kleinteile = codes.length > 0 && codes.every((c) => fach.has(c))
    durchsichtig(kleinteile)
    for (const [code, liste] of teile)
      for (const m of liste)
        (m.material as THREE.MeshStandardMaterial).emissive.setHex(aktiv.includes(code) ? 0x8a3a08 : 0)
    const box = new THREE.Box3()
    for (const c of codes) {
      const h = huellen.get(c)
      if (h) box.expandByObject(h)
    }
    const t1 = box.isEmpty() ? start.ziel.clone() : box.getCenter(new THREE.Vector3())
    // Kamera steht im Raum und schaut aufs Ziel (bei der linken Wand von rechts, beim rechten Regal von links).
    // Fach oder Gestell von nah und fast waagrecht, grosse Zonen und Bereiche von oben aus dem Raum.
    const umfang = box.isEmpty() ? 0 : box.getSize(new THREE.Vector3()).length()
    // Ein Fach im Regal R ist lang (3 m), wird aber wie ein Fach von nah gezeigt (Chris 08.12.2026).
    const regalR = codes.length > 0 && codes.length <= 4 && codes.every((c) => /^R\d/.test(c))
    const nah = umfang < 2.5 || regalR
    const abstand = regalR ? 3.4 : nah ? Math.max(2.2, umfang * 1.9) : Math.max(7, umfang * 1.5)
    const mitte = new THREE.Vector3(0, 0, 0)
    // Gestelle an der Rückwand gerade von vorne wie auf dem Foto, alles andere aus der Raummitte.
    const blick = kleinteile ? new THREE.Vector3(0.12, 0, 1) : new THREE.Vector3(mitte.x - t1.x, 0, mitte.z - t1.z)
    if (blick.lengthSq() < 0.01) blick.set(0.6, 0, 0.8)
    blick
      .normalize()
      .add(new THREE.Vector3(0, kleinteile ? 0.18 : nah ? 0.3 : 0.9, 0))
      .normalize()
    // Grosse Auswahl (ganzer Bereich, viele Treffer): Übersicht wie beim Start, die Plätze leuchten darin.
    const weit = box.isEmpty() || (!kleinteile && (!nah || (codes.length > 2 && !regalR)))
    if (weit) t1.copy(start.ziel)
    // Gestelle: Abstand so, dass die ganze Auswahl (auch K1–K4 zusammen) ins Bild passt.
    const groesse = box.getSize(new THREE.Vector3())
    const halb = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2))
    const passend = Math.max(groesse.y / 2 / halb, groesse.x / 2 / (halb * kamera.aspect)) * 1.18 + groesse.z
    const p1 = weit
      ? start.pos.clone()
      : t1.clone().add(blick.multiplyScalar(kleinteile ? Math.max(nah ? abstand : 1.6, passend) : abstand))
    if (ruhig) {
      kamera.position.copy(p1)
      steuerung.target.copy(t1)
    } else fahrt = { p0: kamera.position.clone(), t0: steuerung.target.clone(), p1, t1, ab: performance.now() }
  }

  // Klick (ohne Ziehen) wählt die Zone unter der Maus; Ziehen dreht weiter wie bisher.
  const strahl = new THREE.Raycaster()
  const zeiger = new THREE.Vector2()
  // Getroffen wird, was man sieht (Regal, Packung, Palette); die Zone ist die kleinste Hülle um diesen Punkt.
  // Die unsichtbaren Hüllen selbst zählen nicht, sonst fängt das lange Regal R Klicks auf die Gestelle ab.
  const huellSet = new Set<THREE.Object3D>(huellen.values())
  const kasten = [...huellen].map(([code, h]) => {
    const b = new THREE.Box3().setFromObject(h).expandByScalar(0.03)
    const g = b.getSize(new THREE.Vector3())
    return { code, b, volumen: g.x * g.y * g.z }
  })
  const treffer = (ev: PointerEvent): string | null => {
    const r = canvas.getBoundingClientRect()
    zeiger.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    strahl.setFromCamera(zeiger, kamera)
    const hit = strahl.intersectObjects(szene.children, true).find((h) => {
      if (!(h.object instanceof THREE.Mesh) || huellSet.has(h.object) || !h.object.visible) return false
      // Durchsichtiges (Wände, ausgeblendete Paletten) lässt den Klick durch.
      const st = h.object.material as THREE.Material
      return !(st.transparent && st.opacity < 0.5)
    })
    if (!hit) return null
    let beste: { code: string; volumen: number } | null = null
    for (const k of kasten) if (k.b.containsPoint(hit.point) && (!beste || k.volumen < beste.volumen)) beste = k
    return beste?.code ?? null
  }
  let unten: { x: number; y: number } | null = null
  const runter = (ev: PointerEvent) => {
    unten = { x: ev.clientX, y: ev.clientY }
  }
  const hoch = (ev: PointerEvent) => {
    if (unten && Math.hypot(ev.clientX - unten.x, ev.clientY - unten.y) < 6) rueck.onWahl?.(treffer(ev))
    unten = null
  }
  const bewegt = (ev: PointerEvent) => {
    if (ev.buttons) return
    const code = treffer(ev)
    if (code === ueber) return
    ueber = code
    canvas.style.cursor = code ? 'pointer' : ''
    male()
    rueck.onUeber?.(code)
  }
  const weg = () => {
    ueber = null
    canvas.style.cursor = ''
    male()
    rueck.onUeber?.(null)
  }
  if (rueck.onWahl) {
    canvas.addEventListener('pointerdown', runter)
    canvas.addEventListener('pointerup', hoch)
    canvas.addEventListener('pointermove', bewegt)
    canvas.addEventListener('pointerleave', weg)
  }

  const entsorgeObjekt = (wurzel: THREE.Object3D) => {
    wurzel.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        ;(o.geometry as THREE.BufferGeometry).dispose()
        const s = o.material as THREE.Material | THREE.Material[]
        for (const m of Array.isArray(s) ? s : [s]) {
          if (m instanceof THREE.SpriteMaterial) m.map?.dispose()
          m.dispose()
        }
      }
    })
  }

  function belege(codes: readonly string[]) {
    if (inhalt) {
      szene.remove(inhalt)
      entsorgeObjekt(inhalt)
    }
    inhalt = fuelleFaecher(
      ZONEN.filter((z) => z.fach && codes.includes(z.code)),
      zeichner,
    )
    szene.add(inhalt)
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
  // Breites Bild (Seite «Lager») näher ran, sonst bleibt der Raum klein in der Mitte.
  if (kamera.aspect > 1.1) {
    start.pos.lerp(start.ziel, kamera.aspect > 1.6 ? 0.32 : 0.22)
    kamera.position.copy(start.pos)
  }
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
    belege,
    entsorge: () => {
      cancelAnimationFrame(bild)
      beobachter.disconnect()
      canvas.removeEventListener('pointerdown', runter)
      canvas.removeEventListener('pointerup', hoch)
      canvas.removeEventListener('pointermove', bewegt)
      canvas.removeEventListener('pointerleave', weg)
      steuerung.dispose()
      entsorgeObjekt(szene)
      renderer.dispose()
    },
  }
}
