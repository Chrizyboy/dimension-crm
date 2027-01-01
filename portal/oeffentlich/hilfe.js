// Hilfe und Kontakt: Frage oder Meldung schreiben, die bisherigen ansehen, dazu der eigene Zugang mit «Abmelden».

import { anliegenFormular, anliegenKarte } from './anliegen.js'
import { ruf } from './api.js'
import { anrede, h, karte, spalten, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'

/**
 * Seite «Hilfe».
 * @param {any} ctx
 * @param {string} [teil] Kennung eines Dokuments, wenn jemand «Frage stellen» bei einem Dokument gewählt hat
 * @returns {Node[]}
 */
export function zeigeHilfe(ctx, teil = '') {
  const t = ctx.t.hilfe
  const p = ctx.sicht.ansprechperson
  const abmelden = h('button', { type: 'button', klasse: 'knopf' }, t.abmelden)
  abmelden.addEventListener('click', async () => {
    abmelden.disabled = true
    // Auch ohne Antwort des Servers gilt die Person hier als abgemeldet: Das Cookie löscht der Server in jedem Fall.
    await ruf('abmelden')
    ctx.abgemeldet()
  })
  const person = karte(
    t.person,
    null,
    p?.name
      ? h(
          'p',
          { klasse: 'person' },
          h('span', { klasse: 'rund', 'aria-hidden': 'true' }, p.name.slice(0, 1)),
          h('span', null, h('strong', null, p.name), h('br'), ctx.sicht.absender ?? ''),
        )
      : h('p', null, t.ohne),
    p?.email ? h('a', { klasse: 'knopf dunkel', href: `mailto:${p.email}` }, zeichen('brief'), t.schreiben) : null,
  )
  const zugang = karte(
    t.zugang,
    null,
    h('p', null, fuelle(t.angemeldet, { name: anrede(ctx.sicht.person) })),
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      h('a', { klasse: 'knopf dunkel', href: '#zugang' }, zeichen('person'), ctx.t.zugang.verwalten),
      abmelden,
    ),
  )
  return [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    spalten([anliegenFormular(ctx, teil), anliegenKarte(ctx)], [person, zugang]),
  ]
}
