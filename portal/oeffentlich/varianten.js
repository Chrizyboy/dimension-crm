// Varianten einer Offerte (Chris, 1.1.2027: Richtofferten und Offerten «mit verschiedenen Varianten»). Die Kundin
// sieht sie nebeneinander mit Preis und PDF und wählt eine. Was es gibt, was es kostet und ob sich noch wählen
// lässt, sagt die Datenbank (portal_sicht.varianten); die Seite wählt nur die Worte. Bei einer Richtofferte sind es
// Richtpreise zum Vergleichen, ohne Wahl.

import { terminKnopf } from './anfrage.js'
import { oeffneDatei, ruf } from './api.js'
import { chf, franken, h, karte, marke, zeichen } from './bausteine.js'
import { bildFlaeche } from './bilder.js'
import { variantenBilder } from './bildWahl.js'
import { fuelle } from './texte.js'

/** Ein Satz, der nach dem Wählen einmal über den Varianten steht: [Kennung der Fassung, Text]. */
let gesagt = null

/** Die gewählte Variante einer Offerte im Portal, oder nichts. */
export function gewaehlteVariante(ctx, fassung) {
  const v = (ctx.sicht.varianten ?? []).find((x) => x.fassung_id === fassung)
  return (v?.gewaehlt && (v.liste ?? []).find((x) => x.k === v.gewaehlt)) || null
}

/** «10.8 kWp · Batterie 10 kWh», nur was angegeben ist. */
function eckdaten(t, x) {
  return [
    x.kwp ? fuelle(t.leistung, { kwp: String(x.kwp) }) : '',
    x.batterie ? fuelle(t.batterie, { was: x.batterie }) : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Eine Variante als Feld: Bild, Buchstabe, Titel, Eckdaten, Preis, PDF und (wenn möglich) «wählen». */
function feld(ctx, v, x, meldung, bild) {
  const t = ctx.t.offerte.varianten
  const gewaehlt = v.gewaehlt === x.k
  const pdf = x.pdf
    ? h(
        'button',
        {
          type: 'button',
          klasse: 'knopf klein',
          'aria-label': fuelle(t.pdfK, { k: x.k }),
          onclick: async () => {
            pdf.disabled = true
            meldung.textContent = await oeffneDatei(
              ctx,
              'variante-datei',
              { fassung: v.fassung_id, variante: x.k },
              t.nichtDa,
            )
            pdf.disabled = false
          },
        },
        zeichen('datei'),
        t.pdf,
      )
    : null
  const waehlen =
    !v.fest && !gewaehlt
      ? h(
          'button',
          {
            type: 'button',
            klasse: 'knopf haupt klein',
            'aria-label': fuelle(t.waehlenK, { k: x.k }),
            onclick: async () => {
              waehlen.disabled = true
              meldung.textContent = ''
              const r = await ruf('variante-waehlen', { fassung: v.fassung_id, variante: x.k })
              if (r.status === 401) return ctx.abgelaufen()
              // Inzwischen bestellt oder geändert: Die Seite zeigt den neuen Stand und sagt es.
              if (r.status === 409 || r.status === 404) gesagt = [v.fassung_id, t.geaendert, 'gold']
              else if (r.status !== 200) {
                waehlen.disabled = false
                meldung.textContent = ctx.fehlerText(r)
                return
              } else gesagt = [v.fassung_id, fuelle(t.dank, { k: x.k }), 'gut']
              await ctx.neuLaden()
            },
          },
          t.waehlen,
        )
      : null
  const eck = eckdaten(t, x)
  return h(
    'li',
    { klasse: `${gewaehlt ? 'variante gewaehlt' : 'variante'}${bild ? ' bild-oben' : ''}`, data: { variante: x.k } },
    // Jede Variante hat ihr eigenes Bild: bei Solar dasselbe Haus, ausgestattet wie die Variante.
    bild ? bildFlaeche(bild, '', 'variante-bild') : null,
    h(
      'div',
      { klasse: 'variante-kopf' },
      h('span', { klasse: 'variante-buchstabe' }, fuelle(t.variante, { k: x.k })),
      gewaehlt ? marke(t.gewaehlt, 'gut') : null,
    ),
    h('strong', { klasse: 'variante-titel' }, x.titel || fuelle(t.variante, { k: x.k })),
    eck ? h('small', { klasse: 'variante-eck' }, eck) : null,
    x.text ? h('p', { klasse: 'variante-text' }, x.text) : null,
    x.preis_inkl_rappen
      ? h(
          'p',
          { klasse: 'variante-preis' },
          // Richtofferte mit den Zahlen des PDF: ganze Franken wie dort, darunter die Bandbreite.
          h('strong', null, x.wie_pdf ? franken(x.preis_inkl_rappen) : chf(x.preis_inkl_rappen)),
          h(
            'small',
            null,
            [v.richtpreis ? t.richtpreis : '', fuelle(ctx.t.offerte.mwst, { satz: String(v.mwst) })]
              .filter(Boolean)
              .join(', '),
          ),
          x.wie_pdf && x.von_rappen && x.bis_rappen
            ? h('small', null, fuelle(t.bandbreite, { von: franken(x.von_rappen), bis: franken(x.bis_rappen) }))
            : null,
        )
      : null,
    pdf || waehlen ? h('div', { klasse: 'variante-knoepfe' }, waehlen, pdf) : null,
  )
}

/**
 * Karten «Ihre Varianten» für die Seite «Unterlagen», eine je Offerte mit mehreren Varianten.
 * @param {any} ctx
 * @param {HTMLElement} meldung
 * @param {boolean} richtpreis die Varianten der Richtofferten (true) oder der Offerten (false)
 * @returns {Node[]}
 */
export function variantenKarten(ctx, meldung, richtpreis) {
  const t = ctx.t.offerte.varianten
  const liste = (ctx.sicht.varianten ?? []).filter((v) => !!v.richtpreis === richtpreis && (v.liste ?? []).length > 1)
  const einmal = gesagt
  gesagt = null
  return liste.map((v) => {
    const dok = (ctx.sicht.dokumente ?? []).find((d) => d.id === v.fassung_id)
    const bilder = variantenBilder(v.liste)
    const kannZusammenstellen = !!v.gewaehlt && (ctx.sicht.wahl ?? []).some((w) => w.fassung_id === v.fassung_id)
    const satz = v.richtpreis
      ? t.einleitungRicht
      : v.fest
        ? (t.fest[v.fest] ?? t.fest.zu)
        : v.gewaehlt
          ? // Nach der Wahl steht da, wie es weitergeht: selbst zusammenstellen, oder wir melden uns.
            `${t.einleitungGewaehlt} ${kannZusammenstellen ? t.weiterSelbst : t.weiterTeam}`
          : fuelle(t.einleitung, { n: String(v.liste.length) })
    return karte(
      liste.length > 1 && dok?.titel ? `${t.titel}: ${dok.titel}` : t.titel,
      { klasse: 'karte varianten-karte', data: { varianten: v.fassung_id } },
      einmal && einmal[0] === v.fassung_id
        ? h('p', { klasse: `notiz ${einmal[2]}`, role: 'status', id: 'v-dank' }, einmal[1])
        : null,
      h('p', { klasse: 'leise' }, satz),
      h(
        'ul',
        { klasse: 'varianten' },
        v.liste.map((x, i) => feld(ctx, v, x, meldung, bilder[i])),
      ),
      bilder.some((b) => b?.startsWith('/bild/haus/')) ? h('p', { klasse: 'bild-quelle' }, ctx.t.bilder.haus) : null,
      kannZusammenstellen
        ? h(
            'a',
            { klasse: 'knopf haupt klein', href: `#offerte/${v.fassung_id}` },
            zeichen('regler'),
            ctx.t.offerte.zusammenstellen,
          )
        : null,
      // Richtpreise: Der nächste Schritt ist der Termin vor Ort, dort klärt sich die Variante.
      v.richtpreis && dok ? terminKnopf(ctx, dok) : null,
    )
  })
}
