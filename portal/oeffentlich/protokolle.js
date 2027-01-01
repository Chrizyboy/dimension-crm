// Inbetriebnahme-Protokoll: das PDF des IBN-Rapports, sobald Halora es freigegeben hat. Steht unter «Unterlagen»
// und bei der Anlage. Die Datei kommt über einen Link, der nach einer Minute erlischt.

import { oeffneDatei } from './api.js'
import { h, karte, tagKurz, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'

/** Knopf, der ein Protokoll öffnet; ein Fehler steht danach in `meldung`. */
export function protokollKnopf(ctx, p, meldung, text = ctx.t.unterlagen.oeffnen) {
  const knopf = h(
    'button',
    {
      type: 'button',
      klasse: 'knopf klein',
      onclick: async () => {
        knopf.disabled = true
        meldung.textContent = await oeffneDatei(ctx, 'protokoll', { id: p.id }, ctx.t.unterlagen.nichtDa)
        knopf.disabled = false
      },
    },
    zeichen('datei'),
    text,
  )
  return knopf
}

/** Die freigegebenen Protokolle, bei mehreren Gebäuden nur die des gewählten. */
export const protokolleVon = (ctx, objekt) =>
  (ctx.sicht.protokolle ?? []).filter((p) => !objekt || p.objekt_id === objekt)

/**
 * Karte «Inbetriebnahme» für die Seite «Unterlagen»; nichts, solange kein Protokoll freigegeben ist.
 * @param {any} ctx
 * @param {HTMLElement} meldung
 * @returns {Node | null}
 */
export function protokolleKarte(ctx, meldung) {
  const t = ctx.t.anlage
  const liste = protokolleVon(ctx)
  if (!liste.length) return null
  return karte(
    t.protokolle,
    null,
    h('p', { klasse: 'leise' }, t.protokollHinweis),
    h(
      'ul',
      { klasse: 'zeilen' },
      liste.map((p) =>
        h(
          'li',
          null,
          h(
            'div',
            { klasse: 'zeile-text' },
            h('strong', null, [t.protokoll, p.nummer].filter(Boolean).join(' ')),
            h('small', null, fuelle(t.protokollVom, { tag: tagKurz(p.datum) })),
          ),
          h('div', { klasse: 'zeile-knoepfe' }, protokollKnopf(ctx, p, meldung)),
        ),
      ),
    ),
  )
}
