// Fotos zur Störungs- oder Mangelmeldung. Die Meldung geht zuerst hinaus und gilt auch ohne Foto; danach kommen die
// Fotos wie jede andere Datei an (mit Kennung vom Gerät) und hängen bei Halora am Service-Fall.

import { ruf, sendeDatei } from './api.js'
import { h } from './bausteine.js'
import { fuelle } from './texte.js'

/**
 * Feld «Fotos dazu» für das Formular.
 * @param {any} ctx
 * @returns {{ element: HTMLElement | null, sende: (anliegen: string, objekt: string) => Promise<{ ok: number, fehler: number, abgelaufen: boolean }> }}
 *   `element` fehlt, wenn das Portal keine Dateien annimmt.
 */
export function fotoFeld(ctx) {
  const t = ctx.t.anliegen
  const grenze = ctx.sicht.upload ?? { max_mb: 15, typen: [] }
  const bilder = (grenze.typen ?? []).filter((typ) => typ.startsWith('image/'))
  const hoechstens = grenze.pro_anliegen ?? 3
  /** @type {{ id: string, datei: File }[]} */
  const gewaehlt = []
  if (!bilder.length) return { element: null, sende: async () => ({ ok: 0, fehler: 0, abgelaufen: false }) }

  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const liste = h('ul', { klasse: 'zeilen dateien', 'aria-live': 'polite' })
  const eingabe = h('input', { type: 'file', id: 'a-fotos', accept: bilder.join(','), multiple: true })
  const zeichne = () => {
    liste.hidden = !gewaehlt.length
    liste.replaceChildren(
      ...gewaehlt.map((e) =>
        h(
          'li',
          null,
          h('div', { klasse: 'zeile-text' }, h('strong', null, e.datei.name)),
          h(
            'button',
            {
              type: 'button',
              klasse: 'knopf klein',
              onclick: () => {
                gewaehlt.splice(gewaehlt.indexOf(e), 1)
                meldung.textContent = ''
                zeichne()
              },
            },
            t.fotoWeg,
          ),
        ),
      ),
    )
  }
  zeichne()
  eingabe.addEventListener('change', () => {
    // Jede abgelehnte Datei mit ihrem Namen: Bei mehreren Dateien sieht die Kundin, welche nicht dabei ist.
    const abgelehnt = []
    for (const datei of eingabe.files ?? []) {
      // Was sicher abgelehnt würde, gar nicht erst annehmen: Die Kundin erfährt es vor dem Senden.
      if (!bilder.includes(datei.type)) abgelehnt.push(`${datei.name}: ${t.fotoTyp}`)
      else if (!datei.size || datei.size > grenze.max_mb * 1048576)
        abgelehnt.push(`${datei.name}: ${fuelle(t.fotoGross, { mb: grenze.max_mb })}`)
      else if (gewaehlt.length >= hoechstens)
        abgelehnt.push(`${datei.name}: ${fuelle(t.fotoZuViele, { n: hoechstens })}`)
      else if (!gewaehlt.some((x) => x.datei.name === datei.name && x.datei.size === datei.size))
        gewaehlt.push({ id: crypto.randomUUID(), datei })
    }
    meldung.replaceChildren(...abgelehnt.map((s) => h('span', { klasse: 'zeile' }, s)))
    eingabe.value = ''
    zeichne()
  })

  const element = h(
    'div',
    { klasse: 'feld fotos' },
    h('span', { klasse: 'feld-titel' }, t.fotos),
    h('p', { klasse: 'leise', id: 'a-fotos-hilfe' }, fuelle(t.fotosHilfe, { n: hoechstens, mb: grenze.max_mb })),
    h('label', { klasse: 'knopf datei-knopf', for: 'a-fotos' }, eingabe, h('span', null, t.fotoWaehlen)),
    liste,
    meldung,
  )

  /** Schickt die gewählten Fotos und hängt sie an die Meldung. Ein Fehler hält die Meldung nie auf. */
  const sende = async (anliegen, objekt) => {
    let ok = 0
    let fehler = 0
    for (const e of [...gewaehlt]) {
      const r = await sendeDatei(e.datei, { id: e.id, art: 'foto', objekt })
      if (r.status === 401) return { ok, fehler: fehler + 1, abgelaufen: true }
      const dran = r.status === 200 ? await ruf('anliegen-anhang', { anliegen, upload: e.id }) : r
      if (dran.status === 401) return { ok, fehler: fehler + 1, abgelaufen: true }
      if (dran.status === 200) {
        ok++
        gewaehlt.splice(gewaehlt.indexOf(e), 1)
      } else fehler++
    }
    return { ok, fehler, abgelaufen: false }
  }
  return { element, sende }
}
