// Telefon und E-Mail der Firma: auf der Anmeldeseite (wer nicht hineinkommt, muss uns erreichen können) und unter
// «Hilfe». Die Angaben kommen aus den Einstellungen im CRM, die Seite kennt selbst keine Nummer.

import { ruf } from './api.js'
import { h, zeichen } from './bausteine.js'

/** Gemerkte Antwort je Sprache: die Anmeldeseite zeichnet sich oft neu und fragt trotzdem nur einmal. */
const gemerkt = new Map()

/**
 * Holt die Angaben ohne Anmeldung. Gelingt es nicht, fragt der nächste Aufruf noch einmal.
 * @param {string} sprache
 * @returns {Promise<Record<string, string> | null>}
 */
export function holeKontakt(sprache) {
  if (!gemerkt.has(sprache)) {
    const frage = ruf('kontakt', { sprache }).then((r) => {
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
