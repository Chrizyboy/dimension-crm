// Rückfrage auf eine Antwort von Halora. Sie bleibt beim Thema und bekommt im Gerät eine Kennung, bevor sie
// gesendet wird: Kommt sie zweimal an, bleibt es eine.

import { ruf } from './api.js'
import { h, tagLang } from './bausteine.js'
import { fuelle } from './texte.js'

const LAENGE = 2000
/** Satz nach dem Senden, je Thema. Er steht einmal beim Thema, bis die Seite neu gezeichnet wird. */
const dank = new Map()

/** Holt den Dank für ein Thema ab (einmal). */
export function rueckfrageDank(wurzel) {
  const satz = dank.get(wurzel) ?? ''
  dank.delete(wurzel)
  return satz
}

/**
 * Knopf «Rückfrage stellen» mit dem Feld, das sich darunter öffnet.
 * @param {any} ctx
 * @param {string} wurzel Kennung der ersten Meldung des Themas
 * @param {string} zu Kennung der Meldung, auf deren Antwort sich die Rückfrage bezieht
 * @returns {HTMLElement}
 */
export function rueckfrageFeld(ctx, wurzel, zu) {
  const t = ctx.t.anliegen
  const id = crypto.randomUUID()
  const feldId = `r-${wurzel}`
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const text = h('textarea', { id: feldId, rows: 3, maxlength: LAENGE })
  const senden = h('button', { type: 'submit', klasse: 'knopf haupt klein' }, t.rueckfrageSenden)
  const oeffnen = h('button', { type: 'button', klasse: 'knopf klein' }, t.rueckfrage)
  const formular = h(
    'form',
    { novalidate: true, hidden: true, klasse: 'rueckfrage' },
    h('div', { klasse: 'feld' }, h('label', { for: feldId }, t.rueckfrageTitel), text),
    meldung,
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      senden,
      h(
        'button',
        {
          type: 'button',
          klasse: 'knopf klein',
          onclick: () => {
            formular.hidden = true
            oeffnen.hidden = false
            oeffnen.focus()
          },
        },
        t.abbrechen,
      ),
    ),
  )
  oeffnen.addEventListener('click', () => {
    oeffnen.hidden = true
    formular.hidden = false
    text.focus()
  })
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    const inhalt = text.value.trim()
    if (inhalt.length < 2) return ((meldung.textContent = t.gruende.leer), text.focus())
    senden.disabled = true
    senden.textContent = t.sendet
    meldung.textContent = ''
    const r = await ruf('rueckfrage', { id, zu, text: inhalt })
    if (r.status === 401) return ctx.abgelaufen()
    // Inzwischen läuft schon eine Rückfrage (zweites Gerät): den neuen Stand zeigen statt einer Fehlermeldung.
    if (r.status === 409) {
      dank.set(wurzel, t.rueckfrageOffen)
      return ctx.neuLaden()
    }
    if (r.status !== 200) {
      const g = t.gruende
      meldung.textContent =
        r.status === 0 ? g.verbindung : r.status === 429 ? g.gebremst : r.status === 400 ? g.text : ctx.fehlerText(r)
      senden.textContent = t.nochmal
      senden.disabled = false
      return
    }
    const bis = tagLang(r.daten.rueckmeldung_bis, ctx.sprache)
    dank.set(wurzel, bis ? fuelle(t.rueckfrageDank, { tag: bis }) : t.dank)
    await ctx.neuLaden()
  })
  return h('div', { klasse: 'rueckfrage-rahmen' }, oeffnen, formular)
}
