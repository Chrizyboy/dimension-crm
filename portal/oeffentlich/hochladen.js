// «Unterlagen für uns»: Stromrechnung, Fotos oder ein anderes Dokument an Halora schicken. Jede Datei bekommt hier
// im Gerät eine Kennung, bevor sie gesendet wird. Kommt sie zweimal an (Funkloch, zweiter Versuch), erkennt die
// Datenbank sie daran und legt nichts doppelt in die Kundenakte.

import { sendeDatei } from './api.js'
import { adresse, h, karte, marke, tagKurz } from './bausteine.js'
import { fuelle } from './texte.js'

const ARTEN = ['stromrechnung', 'foto', 'dokument']
/** Dateien, die unterwegs sind oder nicht angekommen sind. Sie bleiben stehen, auch wenn die Seite neu zeichnet. */
const offen = []
let wahl = 'stromrechnung'
let objekt = ''
let dank = ''
let arbeitet = false
/** Zeichnet die Liste der offenen Dateien in die Karte, die gerade zu sehen ist. */
let zeichneOffen = () => {}

/** «240 KB» oder «3,4 MB». */
function groesse(bytes, sprache) {
  const mb = bytes / 1048576
  const zahl = (n, stellen) =>
    n.toLocaleString(sprache === 'fr' ? 'fr-CH' : 'de-CH', { maximumFractionDigits: stellen })
  const einheit = sprache === 'fr' ? ['Ko', 'Mo'] : ['KB', 'MB']
  return mb >= 1 ? `${zahl(mb, 1)} ${einheit[1]}` : `${zahl(Math.max(1, Math.round(bytes / 1024)), 0)} ${einheit[0]}`
}

/** Satz zu einer Ablehnung. */
function grund(t, status, mb) {
  const g = t.gruende
  if (status === 0) return g.verbindung
  if (status === 413) return fuelle(g.zuGross, { mb })
  if (status === 415) return g.typ
  if (status === 429) return g.gebremst
  if (status === 403) return g.berechtigung
  if (status === 400) return g.leer
  return g.allgemein
}

/** Lädt der Reihe nach hoch, was wartet. Danach holt die Seite den neuen Stand. */
async function arbeiteAb(ctx) {
  if (arbeitet) return
  arbeitet = true
  let fertig = 0
  for (;;) {
    const e = offen.find((x) => x.stand === 'wartet')
    if (!e) break
    e.stand = 'laeuft'
    zeichneOffen()
    const r = await sendeDatei(e.datei, { id: e.id, art: e.art, objekt: e.objekt })
    if (r.status === 401) {
      arbeitet = false
      offen.length = 0
      return ctx.abgelaufen()
    }
    if (r.status === 200) {
      offen.splice(offen.indexOf(e), 1)
      fertig++
    } else {
      // Dieselbe Kennung bleibt: Ein zweiter Versuch ist für die Datenbank dieselbe Datei.
      e.stand = 'fehler'
      e.grund = grund(ctx.t.hochladen, r.status, ctx.sicht?.upload?.max_mb ?? 15)
      // Lehnt der Server die Datei selbst ab (Format, Grösse, leer, kein Recht), hilft kein zweiter Versuch.
      if ([400, 403, 413, 415].includes(r.status)) e.nochmal = false
    }
    zeichneOffen()
  }
  arbeitet = false
  if (!fertig) return
  dank = fertig === 1 ? ctx.t.hochladen.dank.eins : fuelle(ctx.t.hochladen.dank.mehr, { n: fertig })
  // Nur neu zeichnen, wenn die Person noch hier ist. Sonst holt der nächste Seitenwechsel den Stand.
  if (location.hash.startsWith('#unterlagen')) await ctx.neuLaden()
  else ctx.veraltet()
}

/**
 * Karte «Unterlagen für uns» mit der Liste dessen, was schon angekommen ist.
 * @param {any} ctx
 * @returns {HTMLElement | null} nichts, wenn die Person an keinem Gebäude hängt
 */
export function hochladenKarte(ctx) {
  const t = ctx.t.hochladen
  const grenze = ctx.sicht.upload ?? { max_mb: 15, typen: [] }
  const haeuser = ctx.sicht.gebaeude ?? []
  if (!grenze.typen?.length) return null
  if (!haeuser.some((g) => g.id === objekt)) objekt = haeuser[0]?.id ?? ''

  const hilfe = h('p', { klasse: 'leise', id: 'u-hilfe' })
  const eingabe = h('input', {
    type: 'file',
    id: 'u-datei',
    accept: grenze.typen.join(','),
    'aria-describedby': 'u-hilfe',
  })
  const knopfText = h('span')
  const liste = h('ul', { klasse: 'zeilen dateien', 'aria-live': 'polite' })

  const stelleEin = () => {
    hilfe.textContent = `${t.hilfe[wahl]} ${fuelle(t.grenze, { mb: grenze.max_mb })}`
    knopfText.textContent = t.waehlen[wahl]
    // Auch eine Stromrechnung kann aus mehreren Fotos bestehen.
    eingabe.multiple = true
  }
  stelleEin()

  zeichneOffen = () => {
    liste.hidden = !offen.length
    liste.replaceChildren(
      ...offen.map((e) =>
        h(
          'li',
          null,
          h(
            'div',
            { klasse: 'zeile-text' },
            h('strong', null, e.datei.name),
            e.stand === 'fehler'
              ? h('span', { klasse: 'meldung' }, e.grund)
              : h('small', null, e.stand === 'laeuft' ? t.laeuft : t.wartet),
          ),
          e.stand === 'fehler'
            ? h(
                'div',
                { klasse: 'zeile-knoepfe' },
                e.nochmal
                  ? h(
                      'button',
                      {
                        type: 'button',
                        klasse: 'knopf klein',
                        onclick: () => {
                          e.stand = 'wartet'
                          zeichneOffen()
                          arbeiteAb(ctx)
                        },
                      },
                      e.doppelt ? t.trotzdem : t.nochmal,
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    klasse: 'knopf klein',
                    onclick: () => {
                      offen.splice(offen.indexOf(e), 1)
                      zeichneOffen()
                    },
                  },
                  t.weg,
                ),
              )
            : null,
        ),
      ),
    )
  }
  zeichneOffen()

  eingabe.addEventListener('change', () => {
    // Eine neue Auswahl beginnt sauber: Der Dank von vorhin und Abgelehntes, das sich nicht wiederholen lässt, gehen weg.
    karteEl.querySelector('#u-dank')?.remove()
    for (const alt of offen.filter((x) => x.stand === 'fehler' && !x.nochmal)) offen.splice(offen.indexOf(alt), 1)
    const schonDa = (datei) =>
      (ctx.sicht.uploads ?? []).some((u) => Number(u.bytes) === datei.size && u.art === wahl) ||
      offen.some((x) => x.datei.size === datei.size && x.datei.name === datei.name)
    for (const datei of eingabe.files ?? []) {
      const e = { id: crypto.randomUUID(), art: wahl, objekt, datei, stand: 'wartet', grund: '', nochmal: true }
      // Dieselbe Datei noch einmal: nachfragen statt still doppelt ablegen.
      if (schonDa(datei)) Object.assign(e, { stand: 'fehler', doppelt: true, grund: t.gruende.doppelt })
      // Was sicher abgelehnt würde, gar nicht erst schicken (spart am Handy Zeit und Datenvolumen).
      const zuGross = datei.size > grenze.max_mb * 1048576
      if (!grenze.typen.includes(datei.type) || zuGross || !datei.size) {
        e.stand = 'fehler'
        e.doppelt = false
        e.nochmal = false
        e.grund = grund(t, zuGross ? 413 : datei.size ? 415 : 400, grenze.max_mb)
      }
      offen.push(e)
    }
    // Leeren, damit dieselbe Datei nach einem Fehler nochmals gewählt werden kann.
    eingabe.value = ''
    zeichneOffen()
    arbeiteAb(ctx)
  })

  const haus = h(
    'select',
    { id: 'u-haus', onchange: () => (objekt = haus.value) },
    haeuser.map((g) => h('option', { value: g.id, selected: g.id === objekt }, adresse(g))),
  )
  const gesagt = dank
  dank = ''
  const da = ctx.sicht.uploads ?? []
  const karteEl = karte(
    t.titel,
    { id: 'hochladen' },
    h('p', null, t.text),
    gesagt ? h('p', { klasse: 'notiz gut', role: 'status', id: 'u-dank' }, gesagt) : null,
    h(
      'fieldset',
      { klasse: 'wahl' },
      h('legend', null, t.worum),
      ARTEN.map((a) =>
        h(
          'label',
          null,
          h('input', {
            type: 'radio',
            name: 'u-art',
            value: a,
            checked: a === wahl,
            onchange: () => {
              wahl = a
              stelleEin()
            },
          }),
          h('span', null, t.arten[a]),
        ),
      ),
    ),
    haeuser.length > 1 ? h('div', { klasse: 'feld' }, h('label', { for: 'u-haus' }, t.gebaeude), haus) : null,
    h('label', { klasse: 'knopf haupt datei-knopf', for: 'u-datei' }, eingabe, knopfText),
    hilfe,
    liste,
    da.length
      ? h(
          'div',
          { klasse: 'angekommen' },
          h('h3', null, t.liste),
          h(
            'ul',
            { klasse: 'zeilen' },
            da.map((u) =>
              h(
                'li',
                null,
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
                  ),
                ),
                marke(t.angekommen, 'gut'),
              ),
            ),
          ),
        )
      : null,
  )
  return karteEl
}
