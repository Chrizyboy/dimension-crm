// Seite «Zahlungen und Rechnungen»: je Projekt der Zahlungsplan mit seinen Raten, dazu die übrigen Rechnungen.
// Alle Beträge und Stände kommen aus der Datenbank (portal_sicht.zahlungen, .rechnungen), also aus der Buchhaltung des
// CRM. Die Seite rechnet nichts und mahnt nicht: Sie sagt, was offen ist und bis wann.

import { oeffneDatei } from './api.js'
import { chf, h, karte, marke, spalten, tagKurz, zeichen } from './bausteine.js'
import { fuelle } from './texte.js'

const TON = { bezahlt: 'gut', teilbezahlt: 'laeuft', offen: 'laeuft' }

/** Der Stand einer Rechnung oder Rate in einem Satz. */
function standText(t, stand, r, rate) {
  if (stand === 'bezahlt') {
    const am = rate?.bezahlt_am ?? r?.bezahlt_am
    return am ? fuelle(t.bezahltAm, { tag: tagKurz(am) }) : t.stand.bezahlt
  }
  if (stand === 'teilbezahlt' && r) return fuelle(t.teilOffen, { betrag: chf(r.offen_rappen) })
  if (stand === 'offen') {
    if (r?.faellig_am) return fuelle(t.zahlbarBis, { tag: tagKurz(r.faellig_am) })
    return rate?.verrechnet_am ? fuelle(t.verrechnetAm, { tag: tagKurz(rate.verrechnet_am) }) : t.stand.offen
  }
  return t.folgt
}

/** Knopf «Rechnung öffnen», wenn das PDF abgelegt ist. */
function pdfKnopf(ctx, r, meldung) {
  if (!r?.pdf) return null
  const t = ctx.t.rechnungen
  const knopf = h(
    'button',
    {
      type: 'button',
      klasse: 'knopf klein',
      onclick: async () => {
        knopf.disabled = true
        meldung.textContent = await oeffneDatei(ctx, 'rechnung', { rechnung: r.id }, t.nichtDa)
        knopf.disabled = false
      },
    },
    zeichen('datei'),
    t.pdf,
  )
  return knopf
}

/** Eine Zeile: was, Stand in Worten, Betrag, und wenn vorhanden die Rechnung dazu. */
function zeile(ctx, { titel, betrag, stand, r, rate }, meldung) {
  const t = ctx.t.rechnungen
  return h(
    'li',
    { klasse: 'zahlung' },
    h(
      'div',
      { klasse: 'zeile-text' },
      h('strong', null, titel),
      // «Folgt» ist kein Zustand, der auffallen soll: als ruhiger Satz statt als Marke.
      stand === 'folgt'
        ? h('span', { klasse: 'leise' }, t.folgt)
        : marke(standText(t, stand, r, rate), TON[stand] ?? 'offen'),
      r?.nummer ? h('small', null, fuelle(t.rechnung, { nr: r.nummer, tag: tagKurz(r.datum) })) : null,
      // Offen, aber hier nicht als PDF abgelegt: sagen, wo die Rechnung ist, statt die Kundin suchen zu lassen.
      meldung && r && !r.pdf && stand !== 'bezahlt' && stand !== 'folgt'
        ? h('small', { klasse: 'ohne-pdf' }, t.ohnePdf)
        : null,
      // Die Frage gehört zu genau dieser Rechnung: So muss bei uns niemand zurückfragen, welche gemeint ist.
      meldung && r?.nummer && r.id
        ? h('a', { klasse: 'textlink', href: `#hilfe/rechnung:${r.id}` }, t.frageZeile)
        : null,
    ),
    h('div', { klasse: 'zahlung-rechts' }, h('span', { klasse: 'betrag' }, chf(betrag)), pdfKnopf(ctx, r, meldung)),
  )
}

/** Der Zahlungsplan eines Projekts. */
function plan(ctx, z, meldung) {
  const t = ctx.t.rechnungen
  const raten = z.raten ?? []
  return karte(
    z.titel || t.plan,
    { klasse: 'karte zahlungsplan' },
    h('p', { klasse: 'etikett' }, t.plan),
    h(
      'p',
      { klasse: 'fortschritt' },
      h(
        'span',
        { klasse: 'balken', 'aria-hidden': 'true' },
        raten.map((r) => {
          // So breit wie der Anteil der Rate; gefüllt ist nur, was bezahlt ist (teilweise: Gold), verrechnet = Rahmen.
          const klasse =
            { bezahlt: 'ist-erledigt', teilbezahlt: 'ist-teil', folgt: 'ist-offen' }[r.stand] ?? 'ist-laeuft'
          const teil = h('i', { klasse })
          teil.style.flexGrow = String(Math.max(1, Math.round(Number(r.betrag_rappen) / 100) || 1))
          return teil
        }),
      ),
      fuelle(t.bezahltVon, { bezahlt: chf(z.bezahlt_rappen), summe: chf(z.summe_rappen) }),
    ),
    h(
      'ul',
      { klasse: 'zeilen' },
      raten.map((r) =>
        zeile(ctx, { titel: r.text, betrag: r.betrag_rappen, stand: r.stand, r: r.rechnung, rate: r }, meldung),
      ),
    ),
  )
}

/** Kurzfassung für die Seite «Unterlagen»: was jetzt offen ist, und der Weg zur ganzen Seite. Ohne Zahlungen: nichts. */
export function zahlungenKarte(ctx) {
  const t = ctx.t.rechnungen
  const plaene = ctx.sicht.zahlungen ?? []
  const weitere = ctx.sicht.rechnungen ?? []
  if (!plaene.length && !weitere.length) return null
  const istOffen = (x) => x.stand === 'offen' || x.stand === 'teilbezahlt'
  const raten = plaene.flatMap((z) => z.raten ?? [])
  const offen = [
    ...raten
      .filter(istOffen)
      .map((r) => ({ titel: r.text, betrag: r.betrag_rappen, stand: r.stand, r: r.rechnung, rate: r })),
    ...weitere
      .filter(istOffen)
      .map((r) => ({ titel: r.titel || t.art[r.art] || t.art.frei, betrag: r.betrag_rappen, stand: r.stand, r })),
  ]
  const folgt = raten.some((x) => x.stand === 'folgt')
  return karte(
    t.karte,
    null,
    offen.length
      ? h(
          'ul',
          { klasse: 'zeilen' },
          offen.map((o) => zeile(ctx, { ...o, r: o.r ? { ...o.r, pdf: false } : o.r }, null)),
        )
      : h('p', null, marke(folgt ? t.kurzFolgt : t.kurzAlles, folgt ? 'offen' : 'gut')),
    h('a', { klasse: 'knopf dunkel', href: '#rechnungen' }, zeichen('datei'), t.ansehen),
  )
}

/**
 * Seite «Zahlungen und Rechnungen».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeRechnungen(ctx) {
  const t = ctx.t.rechnungen
  const plaene = ctx.sicht.zahlungen ?? []
  const weitere = ctx.sicht.rechnungen ?? []
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const kopf = [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    h('a', { klasse: 'textlink', href: '#unterlagen' }, t.zurueck),
    meldung,
  ]
  if (!plaene.length && !weitere.length) return [...kopf, h('section', { klasse: 'karte' }, h('p', null, t.leer))]
  const uebrige = weitere.length
    ? karte(
        t.weitere,
        null,
        h(
          'ul',
          { klasse: 'zeilen' },
          weitere.map((r) =>
            zeile(
              ctx,
              { titel: r.titel || t.art[r.art] || t.art.frei, betrag: r.betrag_rappen, stand: r.stand, r },
              meldung,
            ),
          ),
        ),
      )
    : null
  const hilfe = karte(
    null,
    null,
    h('p', { klasse: 'leise' }, t.hinweis),
    h('a', { klasse: 'knopf dunkel', href: '#hilfe/rechnung' }, zeichen('brief'), t.frage),
  )
  const beide = spalten([...plaene.map((z) => plan(ctx, z, meldung)), uebrige], [hilfe])
  beide.classList.add('projekt-spalten')
  return [...kopf, beide]
}
