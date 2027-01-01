// Liste der eigenen Fragen und Meldungen mit Stand, zugesagtem Tag und Antwort. Stand und Tage kommen aus der
// Datenbank; bei Störung und Mangel ist es der Stand des Service-Falls bei Halora.

import { h, marke, tagKurz, tagLang } from './bausteine.js'
import { fuelle } from './texte.js'

const TON = { offen: 'offen', in_arbeit: 'laeuft', beantwortet: 'gut', erledigt: 'gut' }
const GESEHEN = 'mh_gesehen'

/** Bis wann Antworten schon gelesen sind (im Gerät gemerkt, kein Inhalt). */
function gesehenBis() {
  try {
    return localStorage.getItem(GESEHEN) ?? ''
  } catch {
    return ''
  }
}

/** Wann sich bei einer Meldung zuletzt etwas getan hat: gesendet oder beantwortet. */
const bewegung = (a) => [a.am ?? '', a.beantwortet_am ?? ''].sort().at(-1)

/**
 * Wie viele Antworten von Halora noch niemand auf diesem Gerät gelesen hat.
 * @param {any[] | undefined} liste
 * @returns {number}
 */
export function neueAntworten(liste) {
  const bis = gesehenBis()
  return (liste ?? []).filter((a) => a.antwort && a.beantwortet_am && a.beantwortet_am > bis).length
}

/** Die Seite «Hilfe» ist offen: Alle Antworten gelten als gelesen. */
export function merkeGelesen(liste) {
  const neuste = (liste ?? [])
    .map((a) => a.beantwortet_am ?? '')
    .sort()
    .at(-1)
  try {
    if (neuste && neuste > gesehenBis()) localStorage.setItem(GESEHEN, neuste)
  } catch {
    // Ohne Speicher bleibt der Punkt bis zum Abmelden stehen.
  }
}

/** Eine Meldung mit allem, was die Kundin dazu wissen muss. */
function eintrag(ctx, a, neu) {
  const t = ctx.t.anliegen
  const offen = a.stand === 'offen'
  const tag = tagLang(a.rueckmeldung_bis, ctx.sprache)
  return h(
    'li',
    { data: { stand: a.stand, art: a.art } },
    h(
      'div',
      { klasse: 'meldung-kopf' },
      h('strong', null, [t.namen[a.art] ?? t.namen.nachricht, a.nummer].filter(Boolean).join(' ')),
      // Eine Marke, nicht zwei: «neue Antwort» sagt schon, dass geantwortet ist. Nach dem Lesen steht der Stand da.
      neu ? marke(t.neu, 'laeuft') : marke(t.stand[a.stand] ?? t.stand.offen, TON[a.stand] ?? 'offen'),
    ),
    h(
      'small',
      null,
      a.ich || !a.von
        ? fuelle(t.gesendet, { tag: tagKurz(a.am) })
        : fuelle(t.gesendetVon, { tag: tagKurz(a.am), name: a.von }),
    ),
    h('p', { klasse: 'meldung-text' }, a.text ?? ''),
    a.termin_am && a.stand !== 'erledigt'
      ? h('p', { klasse: 'meldung-zusage' }, fuelle(t.termin, { tag: tagLang(a.termin_am, ctx.sprache) }))
      : null,
    offen && tag
      ? h(
          'p',
          { klasse: a.ueberfaellig ? 'meldung-zusage ernst' : 'meldung-zusage' },
          fuelle(a.ueberfaellig ? t.verzug : t.bis, { tag }),
        )
      : null,
    a.antwort
      ? h(
          'div',
          { klasse: 'antwort' },
          h(
            'strong',
            null,
            a.beantwortet_von
              ? fuelle(t.antwortVon, { name: a.beantwortet_von, tag: tagKurz(a.beantwortet_am) })
              : t.antwort,
          ),
          h('p', { klasse: 'meldung-text' }, a.antwort),
        )
      : null,
  )
}

/**
 * Baut die Liste.
 * @param {any} ctx
 * @param {any[]} liste
 * @param {boolean} [kurz] lange Texte auf wenige Zeilen kürzen (Startseite)
 * @returns {HTMLElement}
 */
export function anliegenListe(ctx, liste, kurz = false) {
  const bis = gesehenBis()
  // Zuoberst, wo sich zuletzt etwas getan hat: Eine neue Antwort steht nie unter älteren Meldungen.
  const sortiert = [...liste].sort((a, b) => (bewegung(a) < bewegung(b) ? 1 : -1))
  return h(
    'ul',
    { klasse: kurz ? 'meldungsliste kurz' : 'meldungsliste' },
    sortiert.map((a) => eintrag(ctx, a, Boolean(a.antwort && a.beantwortet_am && a.beantwortet_am > bis))),
  )
}
