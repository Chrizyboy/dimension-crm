// Seite «Projekt»: was nach der Abnahme noch offen ist (Chris, 1.1.2027). Die Liste kommt fertig aus der Datenbank
// (portal_sicht.maengel): Vorbehalte aus dem Abnahme-Rapport, eigene Meldungen und was wir von Hand erfasst und mit
// dem Häkchen «für Kunde» freigegeben haben (Chris, 2.1.2027), ohne interne Punkte. Die Seite entscheidet nichts,
// sie wählt nur die Worte.

import { h, karte, marke, tagKurz } from './bausteine.js'
import { fuelle } from './texte.js'

/** Eine Zeile: was offen ist, woher der Punkt kommt und wie es darum steht (nie nur ein Zeichen). */
function punkt(t, m) {
  const woher = fuelle(t.woher[m.quelle] ?? t.woher.service, { tag: tagKurz(m.seit) })
  const erledigt = m.stand === 'erledigt'
  return h(
    'li',
    null,
    h(
      'div',
      { klasse: 'zeile-text' },
      // Ohne eigenen Wortlaut (am Telefon gemeldet) steht, was es ist, nicht unser interner Text.
      h('strong', null, m.text || t.ohneText),
      // Die Fall-Nummer bricht am Handy nicht mitten in der Zahl um.
      h(
        'small',
        null,
        woher,
        m.fall ? ' · ' : null,
        m.fall ? h('span', { klasse: 'nr' }, fuelle(t.fall, { nr: m.fall })) : null,
      ),
    ),
    erledigt
      ? marke(m.erledigt_am ? fuelle(t.erledigtAm, { tag: tagKurz(m.erledigt_am) }) : t.erledigt, 'gut')
      : marke(t.offen, 'offen'),
  )
}

/**
 * Karte «Offene Punkte» eines Projekts, oder nichts, wenn es keine gibt.
 * @param {any} ctx
 * @param {string} projektId
 * @returns {Node | null}
 */
export function maengelKarte(ctx, projektId) {
  const t = ctx.t.projekt.punkte
  const liste = (ctx.sicht.maengel ?? []).filter((m) => m.projekt_id === projektId)
  if (!liste.length) return null
  const offen = liste.filter((m) => m.stand !== 'erledigt').length
  // «Punkte aus der Abnahme» stimmt nur, wenn alle von dort kommen.
  const nurAbnahme = liste.every((m) => m.quelle === 'abnahme')
  return karte(
    offen ? t.titel : nurAbnahme ? t.titelErledigt : t.titelErledigtAlle,
    { klasse: 'karte punkte' },
    h('p', null, offen ? (offen === 1 ? t.einer : fuelle(t.mehrere, { n: String(offen) })) : t.alleErledigt),
    h(
      'ul',
      { klasse: 'zeilen' },
      liste.map((m) => punkt(t, m)),
    ),
  )
}
