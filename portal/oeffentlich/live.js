// «Jetzt gerade»: was die Anlage in diesem Moment tut, so wie es das Portal des Herstellers zeigt. Die Werte holt Halora
// beim Hersteller ab und legt sie in die Datenbank; das Portal zeichnet nur, was dort steht. Ohne Werte gibt es diese
// Karte nicht (nie geschätzte oder erfundene Zahlen). Der Fluss ist vereinfacht: alles läuft über das Haus.

import { h, tagKurz } from './bausteine.js'
import { fuelle } from './texte.js'

const SVG = 'http://www.w3.org/2000/svg'
/** Unter dieser Leistung (Watt) gilt eine Leitung als ruhig: Messrauschen soll keine Punkte wandern lassen. */
const RUHE_W = 30
/** Nach so vielen Minuten ohne neuen Wert steht die Karte still und sagt, von wann die Werte sind. */
const ALT_MIN = 45

/** SVG-Knoten mit Angaben (nie als zusammengesetztes HTML). */
function s(tag, eig, ...kinder) {
  const k = document.createElementNS(SVG, tag)
  for (const [name, wert] of Object.entries(eig ?? {})) if (wert != null) k.setAttribute(name, String(wert))
  k.append(...kinder.filter((x) => x != null))
  return k
}

const zahl = (w) => (typeof w === 'number' && Number.isFinite(w) ? w : null)

/** Leistung lesbar: unter 1 kW in Watt, sonst in kW mit einer Stelle. */
export function leistung(watt) {
  const w = Math.abs(zahl(watt) ?? 0)
  return w < 1000 ? `${Math.round(w)} W` : `${(w / 1000).toFixed(1)} kW`
}

/** Energie des Tages in kWh mit einer Stelle. */
const energie = (wh) => `${((zahl(wh) ?? 0) / 1000).toFixed(1)} kWh`

/** Uhrzeit in Schweizer Zeit, «14:35». */
function uhrzeit(wert) {
  const d = new Date(wert)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' })
}

/** Ein Punkt im Bild: Kreis mit Zeichen, darunter (oder daneben) Name und Wert. */
function knoten(x, y, bild, name, wert, { aktiv = false, seite = false } = {}) {
  const [tx, ty, anker] = seite ? [x + 38, y - 3, 'start'] : [x, y + 46, 'middle']
  return s(
    'g',
    { class: aktiv ? 'live-knoten aktiv' : 'live-knoten' },
    s('circle', { cx: x, cy: y, r: 27 }),
    s('use', { href: `/bild/zeichen.svg#${bild}`, x: x - 12, y: y - 12, width: 24, height: 24 }),
    s('text', { x: tx, y: ty, 'text-anchor': anker, class: 'live-name' }, name),
    wert ? s('text', { x: tx, y: ty + 18, 'text-anchor': anker, class: 'live-wert' }, wert) : null,
  )
}

/** Eine Leitung: feine Grundlinie, darüber wandernde Punkte in Flussrichtung (oder keine, wenn nichts fliesst). */
function leitung(d, watt, steht) {
  const w = zahl(watt) ?? 0
  const fliesst = Math.abs(w) >= RUHE_W
  return s(
    'g',
    null,
    s('path', { d, class: 'live-linie' }),
    fliesst ? s('path', { d, class: `live-fluss${w < 0 ? ' rueck' : ''}${steht ? ' steht' : ''}` }) : null,
  )
}

/** Der Satz fürs Vorlesen: dasselbe wie das Bild, in Worten. */
function inWorten(t, l) {
  const teile = [fuelle(t.sagDach, { w: leistung(l.pv_w) }), fuelle(t.sagHaus, { w: leistung(l.haus_w) })]
  const sp = zahl(l.speicher_w)
  if (sp != null && Math.abs(sp) >= RUHE_W) teile.push(fuelle(sp > 0 ? t.sagLaedt : t.sagGibtAb, { w: leistung(sp) }))
  if (zahl(l.speicher_prozent) != null) teile.push(fuelle(t.sagVoll, { p: Math.round(l.speicher_prozent) }))
  const netz = zahl(l.netz_w)
  if (netz != null && Math.abs(netz) >= RUHE_W)
    teile.push(fuelle(netz > 0 ? t.sagEinspeisung : t.sagBezug, { w: leistung(netz) }))
  return teile.join(' ')
}

/**
 * Karte «Jetzt gerade» zu einer Anlage, oder nichts, wenn keine Werte da sind.
 * @param {any} ctx
 * @param {any} l `{ stand_am, quelle, pv_w, haus_w, speicher_w (positiv = lädt), netz_w (positiv = Einspeisung),
 *   speicher_prozent, heute_wh }`; Speicher und Netz dürfen fehlen
 * @returns {HTMLElement | null}
 */
export function liveKarte(ctx, l) {
  if (!l || zahl(l.pv_w) == null || zahl(l.haus_w) == null || !l.stand_am) return null
  const t = ctx.t.anlage.live
  const alter = (Date.now() - new Date(l.stand_am).getTime()) / 60000
  const steht = !(alter < ALT_MIN)
  const sp = zahl(l.speicher_w)
  const netz = zahl(l.netz_w)
  const mitSpeicher = sp != null || zahl(l.speicher_prozent) != null
  // Name und Wert je Punkt: «Speicher lädt» und darunter die Leistung. Ruht etwas, steht nur der Name da.
  const fliesst = (w) => w != null && Math.abs(w) >= RUHE_W
  const speicherName = fliesst(sp) ? `${t.speicher} ${sp > 0 ? t.laedt : t.gibtAb}` : t.speicher
  const netzName = fliesst(netz) ? (netz > 0 ? t.einspeisung : t.bezug) : t.netz
  const bild = s(
    'svg',
    { viewBox: '-16 0 372 214', class: 'live-bild', 'aria-hidden': 'true', focusable: 'false' },
    leitung('M170 62V110', l.pv_w, steht),
    // Speicher: gezeichnet zum Haus hin (gibt ab); beim Laden laufen die Punkte zurück.
    mitSpeicher ? leitung('M73 138H143', sp == null ? 0 : -sp, steht) : null,
    // Netz: gezeichnet vom Haus weg (Einspeisung); beim Bezug laufen die Punkte zurück.
    netz != null ? leitung('M197 138H267', netz, steht) : null,
    knoten(170, 34, 'sonne', t.dach, leistung(l.pv_w), { aktiv: (zahl(l.pv_w) ?? 0) >= RUHE_W, seite: true }),
    knoten(170, 138, 'haus', t.haus, leistung(l.haus_w), { aktiv: true }),
    mitSpeicher ? knoten(46, 138, 'batterie', speicherName, fliesst(sp) ? leistung(sp) : t.ruht) : null,
    netz != null ? knoten(294, 138, 'netz', netzName, fliesst(netz) ? leistung(netz) : t.ruht) : null,
  )
  const kachel = (wert, name) => h('div', { klasse: 'live-zahl' }, h('b', null, wert), h('span', null, name))
  const zeit = uhrzeit(l.stand_am)
  return h(
    'section',
    { klasse: steht ? 'karte live steht' : 'karte live', 'aria-labelledby': 'live-titel' },
    h(
      'div',
      { klasse: 'live-kopf' },
      h('h2', { id: 'live-titel', klasse: 'karten-titel' }, t.titel),
      steht ? null : h('span', { klasse: 'live-punkt', 'aria-hidden': 'true' }),
    ),
    bild,
    h('p', { klasse: 'nur-vorlesen' }, inWorten(t, l)),
    h(
      'div',
      { klasse: 'live-zahlen' },
      kachel(leistung(l.pv_w), t.produktion),
      kachel(leistung(l.haus_w), t.verbrauch),
      zahl(l.speicher_prozent) != null ? kachel(`${Math.round(l.speicher_prozent)} %`, t.speicherStand) : null,
      zahl(l.heute_wh) != null ? kachel(energie(l.heute_wh), t.heute) : null,
    ),
    h(
      'p',
      { klasse: 'leise fein' },
      steht
        ? fuelle(t.alt, { tag: tagKurz(l.stand_am), zeit })
        : fuelle(l.quelle ? t.stand : t.standOhne, { zeit, quelle: l.quelle ?? '' }),
    ),
  )
}
