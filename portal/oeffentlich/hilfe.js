// Hilfe und Kontakt: Frage oder Meldung schreiben, die bisherigen ansehen, Telefon und E-Mail der Firma, dazu der
// eigene Zugang mit «Abmelden».

import { anliegenFormular, anliegenKarte } from './anliegen.js'
import { merkeGelesen } from './anliegenListe.js'
import { ruf } from './api.js'
import { anrede, h, karte, spalten, zeichen } from './bausteine.js'
import { fotoVon, personBild } from './bilder.js'
import { kontaktLinks } from './kontakt.js'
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
          personBild(p.name, fotoVon(ctx, p.name)),
          h('span', null, h('strong', null, p.name), h('br'), ctx.sicht.absender ?? ''),
        )
      : h('p', null, t.ohne),
    // Die Adresse steht ausgeschrieben da: Man sieht, wohin die E-Mail geht, bevor das Mail-Programm aufgeht.
    p?.email ? h('div', { klasse: 'erreichen' }, kontaktLinks({ email: p.email }, t)) : null,
  )
  // Die Firma selbst, für alles, was nicht warten kann: dieselbe Nummer wie auf der Anmeldeseite.
  const links = kontaktLinks(ctx.sicht.kontakt, t)
  const firma = ctx.sicht.kontakt?.firma || ctx.sicht.absender || 'Halora'
  const direkt = links.length
    ? karte(fuelle(t.direkt, { firma }), null, h('div', { klasse: 'erreichen' }, links))
    : null
  const zugang = karte(
    t.zugang,
    null,
    h('p', null, fuelle(t.angemeldet, { name: anrede(ctx.sicht.person, ctx.t.anreden) })),
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      h('a', { klasse: 'knopf dunkel', href: '#zugang' }, zeichen('person'), ctx.t.zugang.verwalten),
      abmelden,
    ),
  )
  const liste = anliegenKarte(ctx)
  // Erst zeichnen (neue Antworten tragen noch ihre Marke), dann gelten sie als gelesen.
  merkeGelesen(ctx.sicht.anliegen)
  return [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    spalten([anliegenFormular(ctx, teil), liste], [person, direkt, zugang].filter(Boolean)),
  ]
}
