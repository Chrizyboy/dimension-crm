// Kleine Bausteine der Oberfläche. Alles entsteht über DOM-Knoten, nie über zusammengesetztes HTML: Was aus der
// Datenbank kommt (Namen, Titel, Sätze), kann so nie als Code ausgeführt werden.

const SVG = 'http://www.w3.org/2000/svg'

/**
 * Baut ein Element. Eigenschaften mit «on…» werden Ereignisse, `klasse` wird class, `data` setzt data-Werte.
 * @param {string} tag
 * @param {Record<string, any> | null} [eig]
 * @param {...(Node | string | number | null | undefined | false)} kinder
 * @returns {HTMLElement}
 */
export function h(tag, eig, ...kinder) {
  const e = document.createElement(tag)
  for (const [name, wert] of Object.entries(eig ?? {})) {
    if (wert === null || wert === undefined || wert === false) continue
    if (name === 'klasse') e.className = wert
    else if (name === 'data') Object.assign(e.dataset, wert)
    else if (name.startsWith('on')) e.addEventListener(name.slice(2), wert)
    else if (wert === true) e.setAttribute(name, '')
    else e.setAttribute(name, String(wert))
  }
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) e.append(k)
  return e
}

/** Zeichen aus der eigenen Datei (kein eingebettetes SVG, damit die Inhalts-Richtlinie streng bleiben kann). */
export function zeichen(name) {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'zeichen')
  svg.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(SVG, 'use')
  use.setAttribute('href', `/bild/zeichen.svg#${name}`)
  svg.append(use)
  return svg
}

/** Marke für einen Stand: «gut», «laeuft», «offen» oder «ernst» bestimmt die Farbe, der Text sagt es immer auch. */
export function marke(text, ton = 'offen') {
  return h('span', { klasse: `marke ${ton}` }, ton === 'gut' ? zeichen('haken') : null, text)
}

/** Karte mit Titel. */
export function karte(titel, eig, ...kinder) {
  return h('section', { klasse: 'karte', ...eig }, titel ? h('h2', { klasse: 'karten-titel' }, titel) : null, ...kinder)
}

/**
 * Zwei Spalten am PC, am Handy untereinander: links das, was die Person tut, rechts das, was sie nur nachschaut.
 * Leere Einträge fallen weg. Bleibt links nichts, rückt die erste Karte von rechts nach links, damit am PC keine
 * Karte allein über die ganze Breite läuft.
 * @param {(Node | null | undefined | false)[]} links
 * @param {(Node | null | undefined | false)[]} rechts
 * @returns {HTMLElement}
 */
export function spalten(links, rechts) {
  let [l, r] = [links.filter(Boolean), rechts.filter(Boolean)]
  if (!l.length && r.length > 1) [l, r] = [r.slice(0, 1), r.slice(1)]
  return h(
    'div',
    { klasse: l.length && r.length ? 'spalten' : 'spalten eine' },
    l.length ? h('div', { klasse: 'spalte' }, l) : null,
    r.length ? h('div', { klasse: 'spalte' }, r) : null,
  )
}

const ZONE = 'Europe/Zurich'
const ort = (sprache) => (sprache === 'fr' ? 'fr-CH' : 'de-CH')

/** Liegt in der Angabe eine Uhrzeit, die etwas sagt? Ein reines Datum oder Mitternacht zählt nicht. */
function hatZeit(wert) {
  if (!/T\d\d:\d\d/.test(wert)) return false
  const t = new Intl.DateTimeFormat('de-CH', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(
    new Date(wert),
  )
  return t !== '00:00'
}

/** «Dienstag, 12. Januar» und, wenn eine Uhrzeit dabei ist, «um 14.00 Uhr» bzw. «à 14 h 00». */
export function tagLang(wert, sprache) {
  if (!wert) return ''
  const d = new Date(/T/.test(wert) ? wert : `${wert}T12:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  const tag = new Intl.DateTimeFormat(ort(sprache), {
    timeZone: ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d)
  if (!hatZeit(wert)) return tag
  const [std, min] = new Intl.DateTimeFormat('de-CH', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' })
    .format(d)
    .split(':')
  return sprache === 'fr' ? `${tag} à ${Number(std)} h ${min}` : `${tag}, ${Number(std)}.${min} Uhr`
}

/** «21.10.2026», immer in Schweizer Zeit. */
export function tagKurz(wert) {
  if (!wert) return ''
  const d = new Date(/T/.test(wert) ? wert : `${wert}T12:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('de-CH', { timeZone: ZONE, day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    d,
  )
}

/**
 * Anrede für die Begrüssung: «Herr Meier» bzw. «Monsieur Meier», sonst Vor- und Nachname, sonst die Firma.
 * @param {any} person
 * @param {Record<string, string>} [worte] Anreden in der Sprache der Seite (texte.anreden)
 */
export function anrede(person, worte) {
  if (!person) return ''
  if (person.anrede && person.nachname) return `${worte?.[person.anrede] ?? person.anrede} ${person.nachname}`
  return [person.vorname, person.nachname].filter(Boolean).join(' ') || person.firma || ''
}

/** Doppelpunkt nach einem Wort: im Französischen steht davor ein Abstand, der nicht umbricht («Paiement : …»). */
export function dp(sprache) {
  return sprache === 'fr' ? '\u00a0: ' : ': '
}

/** Adresse eines Gebäudes in einer Zeile. */
export function adresse(g) {
  return [g?.strasse, [g?.plz, g?.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
}

/** «CHF 32'844» aus Rappen, auf ganze Franken gerundet (Richtpreise stehen so im PDF). */
export function franken(rappen) {
  return `CHF ${String(Math.round(Number(rappen) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, "'")}`
}

/** «CHF 7'458.90» aus Rappen, in jedem Browser gleich geschrieben (wie auf Offerte und Rechnung). */
export function chf(rappen) {
  const [franken, rest] = (Math.round(Number(rappen)) / 100).toFixed(2).split('.')
  return `CHF ${franken.replace(/\B(?=(\d{3})+(?!\d))/g, "'")}.${rest}`
}
