// Telefon und E-Mail der Firma: auf der Anmeldeseite (wer nicht hineinkommt, muss uns erreichen können) und unter
// «Hilfe». Die Angaben kommen aus den Einstellungen im CRM, die Seite kennt selbst keine Nummer.

import { ruf } from './api.js'
import { h, zeichen } from './bausteine.js'

/** Gemerkte Antwort je Sprache: die Anmeldeseite zeichnet sich oft neu und fragt trotzdem nur einmal. */
const gemerkt = new Map()

// Sprachen, die Halora anbietet (`einstellungen.sprachen` im CRM). Die Antwort kommt mit Telefon und E-Mail. Das
// Gerät merkt sie sich, damit die Anmeldeseite beim nächsten Besuch sofort richtig dasteht.
const MERKER = 'mh_sprachen'
const BEKANNT = ['de', 'fr']
/** @type {string[] | null} */
let sprachen = gemerkteSprachen()
/** @type {Array<() => void>} */
const hoerer = []

/** Nur bekannte Sprachen, jede einmal; leer oder unlesbar heisst: nichts gemerkt. */
function alsSprachen(wert) {
  const liste = Array.isArray(wert) ? BEKANNT.filter((s) => wert.includes(s)) : []
  return liste.length ? liste : null
}

function gemerkteSprachen() {
  try {
    return alsSprachen(JSON.parse(localStorage.getItem(MERKER) ?? 'null'))
  } catch {
    return null
  }
}

/** Übernimmt die Antwort des Servers. Hat sich etwas geändert, zeichnet sich die Seite neu. */
function merkeSprachen(wert) {
  const neu = alsSprachen(wert)
  if (!neu || neu.join() === (sprachen ?? BEKANNT).join()) return void (sprachen ??= neu)
  sprachen = neu
  try {
    localStorage.setItem(MERKER, JSON.stringify(neu))
  } catch {
    // Ohne Speicher (privater Modus) fragt der nächste Besuch einfach wieder.
  }
  for (const f of hoerer) f()
}

/** Angebotene Sprachen; solange der Server nichts gesagt hat, Deutsch und Französisch. */
export const angeboteneSprachen = () => sprachen ?? BEKANNT

/**
 * Vor dem ersten Zeichnen: Weiss das Gerät noch nichts, wartet es kurz auf den Server, damit die Anmeldeseite nicht
 * erst in einer Sprache erscheint, die es gar nicht gibt. Sonst gilt das Gemerkte, der Server berichtigt es danach.
 * @param {string} sprache
 * @param {() => void} beiAenderung wird gerufen, wenn der Server später etwas anderes meldet
 * @param {number} [hoechstensMs]
 */
export async function bereiteSprachen(sprache, beiAenderung, hoechstensMs = 1500) {
  const wusste = sprachen !== null
  const frage = holeKontakt(sprache)
  if (!wusste) await Promise.race([frage, new Promise((fertig) => setTimeout(fertig, hoechstensMs))])
  hoerer.push(beiAenderung)
}

/**
 * Holt die Angaben ohne Anmeldung. Gelingt es nicht, fragt der nächste Aufruf noch einmal.
 * @param {string} sprache
 * @returns {Promise<Record<string, string> | null>}
 */
export function holeKontakt(sprache) {
  if (!gemerkt.has(sprache)) {
    const frage = ruf('kontakt', { sprache }).then((r) => {
      if (r.status === 200) merkeSprachen(r.daten.sprachen)
      const k = r.status === 200 && r.daten.kontakt && typeof r.daten.kontakt === 'object' ? r.daten.kontakt : null
      if (!k) gemerkt.delete(sprache)
      return k
    })
    gemerkt.set(sprache, frage)
  }
  return gemerkt.get(sprache)
}

/**
 * Telefon und E-Mail als Links zum Antippen. Nur, was sich wirklich wählen oder anschreiben lässt.
 * @param {any} k `{ telefon?, email? }` aus der Datenbank
 * @param {{ telefon: string, email: string }} t Beschriftung für Vorlese-Programme, mit Doppelpunkt («Telefon:»)
 * @returns {Node[]} leer, wenn nichts hinterlegt ist
 */
export function kontaktLinks(k, t) {
  const nummer = typeof k?.telefon === 'string' ? k.telefon.replace(/[^+\d]/g, '') : ''
  const mail = typeof k?.email === 'string' && /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(k.email) ? k.email : ''
  return [
    /^\+?\d{7,15}$/.test(nummer)
      ? h(
          'a',
          { klasse: 'kontaktlink', href: `tel:${nummer}` },
          zeichen('telefon'),
          h('span', { klasse: 'nur-vorlesen' }, `${t.telefon} `),
          k.telefon,
        )
      : null,
    mail
      ? h(
          'a',
          { klasse: 'kontaktlink', href: `mailto:${mail}` },
          zeichen('brief'),
          h('span', { klasse: 'nur-vorlesen' }, `${t.email} `),
          mail,
        )
      : null,
  ].filter(Boolean)
}
