// Unterschrift von Hand: ein Feld zum Zeichnen mit dem Finger, einem Stift oder der Maus.
// Gemerkt werden nur die Striche als ganze Zahlen im Feld 1000 × 400, nie ein Bild: klein, in jeder Grösse scharf,
// und der Server nimmt über diesen Weg nichts anderes an. Die Grundlinie ist Gestaltung und gehört nicht dazu.

import { h } from './bausteine.js'

const SVG = 'http://www.w3.org/2000/svg'
/** Das Feld, in dem gezählt wird. Gleich wie auf dem Server und in der Datenbank. */
export const FELD = { breite: 1000, hoehe: 400 }
/** Mehr Punkte sendet die Seite nie (der Server nähme 1200): so bleibt die Anfrage klein. */
const HOECHSTENS = 900
/** Kleinster Abstand zweier Punkte eines Strichs, in Einheiten des Felds. */
const ABSTAND = 5

const punkte = (striche) => striche.reduce((n, s) => n + s.length / 2, 0)

/** Ist das eine Unterschrift? Mindestens 8 Punkte und breiter als ein Punkt oder ein Häkchen. */
export function istUnterschrift(striche) {
  if (punkte(striche) < 8) return false
  const xs = striche.flatMap((s) => s.filter((_, i) => i % 2 === 0))
  return Math.max(...xs) - Math.min(...xs) >= 120
}

/** Lässt in jedem Strich jeden zweiten inneren Punkt weg. Anfang und Ende bleiben. */
function ausduennen(striche) {
  return striche.map((s) => {
    const neu = []
    for (let i = 0; i < s.length; i += 2) {
      const innen = i > 0 && i < s.length - 2
      if (!innen || (i / 2) % 2 === 0) neu.push(s[i], s[i + 1])
    }
    return neu
  })
}

/** Weg eines Strichs als weiche Linie: durch die Mitten zwischen den Punkten, mit den Punkten als Stützen. */
function weg(s, mx, my) {
  let d = `M${(s[0] * mx).toFixed(1)} ${(s[1] * my).toFixed(1)}`
  for (let i = 2; i < s.length - 2; i += 2) {
    const [x, y, nx, ny] = [s[i] * mx, s[i + 1] * my, s[i + 2] * mx, s[i + 3] * my]
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`
  }
  const n = s.length
  return `${d}L${(s[n - 2] * mx).toFixed(1)} ${(s[n - 1] * my).toFixed(1)}`
}

/**
 * Zeigt eine gespeicherte Unterschrift als Bild (SVG aus den Strichen).
 * @param {{ striche: number[][] } | null | undefined} zeichnung
 * @param {string} name Was ein Bildschirmleser dazu sagt
 * @returns {Element | null}
 */
export function unterschriftBild(zeichnung, name) {
  if (!zeichnung?.striche?.length) return null
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'unterschrift-bild')
  svg.setAttribute('viewBox', `0 0 ${FELD.breite} ${FELD.hoehe}`)
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', name)
  for (const s of zeichnung.striche) {
    const p = document.createElementNS(SVG, 'path')
    p.setAttribute('d', weg(s, 1, 1))
    svg.append(p)
  }
  return svg
}

/**
 * Das Feld zum Unterschreiben.
 * @param {{ feld: string, hinweis: string, loeschen: string }} t Texte
 * @param {number[][]} start Schon gezeichnete Striche (die Seite baut sich nach jeder Antwort neu auf)
 * @param {(striche: number[][]) => void} beiAenderung Wird nach jedem Strich und nach dem Löschen gerufen
 * @returns {HTMLElement}
 */
export function unterschriftFeld(t, start, beiAenderung) {
  let striche = start.map((s) => [...s])
  /** Der Strich, der gerade gezogen wird, und der Zeiger, der ihn zieht. */
  let laufend = null
  let zeiger = null
  const leinwand = h('canvas', { klasse: 'unterschrift-leinwand', role: 'img', 'aria-label': t.feld })
  const knopf = h('button', { type: 'button', klasse: 'textlink', disabled: !striche.length }, t.loeschen)
  const stift = leinwand.getContext('2d')

  const male = () => {
    const [b, hh] = [leinwand.width, leinwand.height]
    if (!stift || !b) return
    stift.clearRect(0, 0, b, hh)
    stift.strokeStyle = getComputedStyle(leinwand).color
    stift.lineWidth = Math.max(2, b / 260)
    stift.lineCap = 'round'
    stift.lineJoin = 'round'
    for (const s of laufend ? [...striche, laufend] : striche)
      if (s.length >= 4) stift.stroke(new Path2D(weg(s, b / FELD.breite, hh / FELD.hoehe)))
  }
  /** Die Leinwand hat so viele Bildpunkte wie der Bildschirm, sonst wird die Linie unscharf. */
  const anpassen = () => {
    const r = leinwand.getBoundingClientRect()
    const dichte = window.devicePixelRatio || 1
    const [b, hh] = [Math.round(r.width * dichte), Math.round(r.height * dichte)]
    if (!b || (leinwand.width === b && leinwand.height === hh)) return
    leinwand.width = b
    leinwand.height = hh
    male()
  }
  new ResizeObserver(anpassen).observe(leinwand)

  const ort = (e) => {
    const r = leinwand.getBoundingClientRect()
    const grenze = (wert, max) => Math.min(max, Math.max(0, Math.round(wert)))
    return [
      grenze(((e.clientX - r.left) / r.width) * FELD.breite, FELD.breite),
      grenze(((e.clientY - r.top) / r.height) * FELD.hoehe, FELD.hoehe),
    ]
  }
  const dazu = (e) => {
    const [x, y] = ort(e)
    const n = laufend.length
    if (n && Math.hypot(x - laufend[n - 2], y - laufend[n - 1]) < ABSTAND) return
    laufend.push(x, y)
  }
  const fertig = () => {
    if (!laufend) return
    // Ein Tupfer (i-Punkt) bleibt als ganz kurzer Strich erhalten.
    if (laufend.length === 2) laufend.push(Math.min(FELD.breite, laufend[0] + 3), laufend[1])
    striche.push(laufend)
    while (punkte(striche) > HOECHSTENS) striche = ausduennen(striche)
    laufend = null
    zeiger = null
    knopf.disabled = false
    male()
    beiAenderung(striche)
  }

  leinwand.addEventListener('pointerdown', (e) => {
    if (laufend || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    leinwand.setPointerCapture(e.pointerId)
    zeiger = e.pointerId
    laufend = []
    dazu(e)
  })
  leinwand.addEventListener('pointermove', (e) => {
    if (!laufend || e.pointerId !== zeiger) return
    // Schnelle Striche liefern mehrere Orte je Ereignis: alle nehmen, sonst wird die Linie eckig.
    for (const teil of e.getCoalescedEvents?.() ?? [e]) dazu(teil)
    male()
  })
  for (const ende of ['pointerup', 'pointercancel', 'lostpointercapture'])
    leinwand.addEventListener(ende, (e) => {
      if (e.pointerId === zeiger) fertig()
    })
  knopf.addEventListener('click', () => {
    striche = []
    laufend = null
    knopf.disabled = true
    male()
    beiAenderung(striche)
  })

  return h(
    'div',
    { klasse: 'unterschrift' },
    h('div', { klasse: 'unterschrift-rahmen' }, leinwand),
    h('div', { klasse: 'unterschrift-fuss' }, h('span', { klasse: 'leise' }, t.hinweis), knopf),
  )
}
