// «Von Ihnen hochgeladen»: was bei Halora angekommen ist. Jede eigene Datei lässt sich wieder ansehen und
// zurückziehen. Zurückgezogen heisst: Sie steht nicht mehr hier, und bei Halora liegt sie im Papierkorb.

import { oeffneDatei, ruf } from './api.js'
import { h, marke, tagKurz } from './bausteine.js'
import { fuelle } from './texte.js'

/** Satz nach dem Zurückziehen. Er steht einmal über der Liste, bis die Seite neu gezeichnet wird. */
let gesagt = ''

/** «240 KB» oder «3,4 MB». */
export function groesse(bytes, sprache) {
  const mb = bytes / 1048576
  const zahl = (n, stellen) =>
    n.toLocaleString(sprache === 'fr' ? 'fr-CH' : 'de-CH', { maximumFractionDigits: stellen })
  const einheit = sprache === 'fr' ? ['Ko', 'Mo'] : ['KB', 'MB']
  return mb >= 1 ? `${zahl(mb, 1)} ${einheit[1]}` : `${zahl(Math.max(1, Math.round(bytes / 1024)), 0)} ${einheit[0]}`
}

/** Eine Datei mit «Ansehen» und «Zurückziehen» (mit Rückfrage, damit ein Fehlgriff nichts wegnimmt). */
function zeile(ctx, u) {
  const t = ctx.t.hochladen
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const knoepfe = h('div', { klasse: 'zeile-knoepfe' })
  const frage = h('p', { klasse: 'rueckzug-frage', hidden: true }, t.zurueckFrage)
  const knopf = (text, klick, klasse = 'knopf klein') => h('button', { type: 'button', klasse, onclick: klick }, text)

  const normal = () => {
    frage.hidden = true
    knoepfe.replaceChildren(ansehen, zurueck)
  }
  const ansehen = knopf(t.oeffnen, async () => {
    ansehen.disabled = true
    meldung.textContent = await oeffneDatei(ctx, 'upload-datei', { id: u.id }, t.nichtDa)
    ansehen.disabled = false
  })
  const ja = knopf(
    t.zurueckJa,
    async () => {
      ja.disabled = true
      const r = await ruf('upload-zurueck', { id: u.id })
      if (r.status === 401) return ctx.abgelaufen()
      if (r.status !== 200 && r.status !== 404) {
        ja.disabled = false
        meldung.textContent = ctx.fehlerText(r)
        return
      }
      gesagt = t.zurueckgezogen
      await ctx.neuLaden()
    },
    'knopf klein dunkel',
  )
  const zurueck = knopf(t.zurueck, () => {
    meldung.textContent = ''
    frage.hidden = false
    knoepfe.replaceChildren(ja, knopf(t.abbrechen, normal))
    ja.focus()
  })
  normal()
  return h(
    'li',
    { klasse: 'hochgeladen', data: { upload: u.id } },
    h(
      'div',
      { klasse: 'zeile-text' },
      h('strong', null, u.name),
      h(
        'small',
        null,
        fuelle(t.am, {
          art: t.namen[u.art] ?? t.namen.dokument,
          tag: tagKurz(u.am),
          groesse: groesse(u.bytes ?? 0, ctx.sprache),
        }),
        u.anliegen_id ? ` · ${t.zuMeldung}` : '',
      ),
      frage,
      meldung,
    ),
    h('div', { klasse: 'hochgeladen-rechts' }, marke(t.angekommen, 'gut'), knoepfe),
  )
}

/**
 * Liste der eigenen Uploads.
 * @param {any} ctx
 * @returns {HTMLElement | null} nichts, wenn noch nichts angekommen ist und nichts zu sagen bleibt
 */
export function hochgeladenListe(ctx) {
  const t = ctx.t.hochladen
  const da = ctx.sicht.uploads ?? []
  const satz = gesagt
  gesagt = ''
  if (!da.length && !satz) return null
  return h(
    'div',
    { klasse: 'angekommen' },
    h('h3', null, t.liste),
    satz ? h('p', { klasse: 'notiz gut', role: 'status', id: 'u-zurueck' }, satz) : null,
    da.length
      ? h(
          'ul',
          { klasse: 'zeilen' },
          da.map((u) => zeile(ctx, u)),
        )
      : null,
  )
}
