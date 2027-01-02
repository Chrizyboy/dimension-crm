// Liste der eigenen Fragen und Meldungen mit Stand, zugesagtem Tag und Antwort. Stand und Tage kommen aus der
// Datenbank; bei Störung und Mangel ist es der Stand des Service-Falls bei Halora.

import { h, marke, tagKurz, tagLang } from './bausteine.js'
import { rueckfrageDank, rueckfrageFeld } from './rueckfrage.js'
import { fuelle } from './texte.js'

const TON = { offen: 'offen', in_arbeit: 'laeuft', beantwortet: 'gut', erledigt: 'gut' }
const GESEHEN = 'mh_gesehen'

/** Kalendertag eines Zeitpunkts in der Schweiz, als JJJJ-MM-TT. */
const tagZuerich = (zeit) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date(zeit))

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

/** Die Antwort von Halora zu einer Meldung oder Rückfrage. */
function antwortBlock(ctx, a) {
  const t = ctx.t.anliegen
  if (!a.antwort) return null
  return h(
    'div',
    { klasse: 'antwort' },
    h(
      'strong',
      null,
      a.beantwortet_von ? fuelle(t.antwortVon, { name: a.beantwortet_von, tag: tagKurz(a.beantwortet_am) }) : t.antwort,
    ),
    h('p', { klasse: 'meldung-text' }, a.antwort),
  )
}

/** Zugesagter Tag, solange die Antwort aussteht. */
function zusage(ctx, a) {
  const t = ctx.t.anliegen
  const tag = tagLang(a.rueckmeldung_bis, ctx.sprache)
  if (a.stand !== 'offen' || !tag) return null
  // Terminwunsch, dessen zugesagte Antwort erst am Tag des Termins oder danach käme: kein Datum versprechen.
  if (a.zum_termin && !a.ueberfaellig && String(a.rueckmeldung_bis).slice(0, 10) >= tagZuerich(a.zum_termin))
    return h('p', { klasse: 'meldung-zusage' }, t.terminBald)
  return h(
    'p',
    { klasse: a.ueberfaellig ? 'meldung-zusage ernst' : 'meldung-zusage' },
    fuelle(a.ueberfaellig ? t.verzug : t.bis, { tag }),
  )
}

/** Eine Meldung mit allem, was die Kundin dazu wissen muss, samt Rückfragen zum selben Thema. */
function eintrag(ctx, a, folgen, neu, kurz) {
  const t = ctx.t.anliegen
  const letzte = folgen.at(-1) ?? a
  const dank = kurz ? '' : rueckfrageDank(a.id)
  // Stand des Themas: Läuft eine Rückfrage, ist es wieder bei uns; sonst gilt der Stand der ersten Meldung.
  const stand = folgen.length && a.stand !== 'erledigt' ? letzte.stand : a.stand
  const fotos = (a.anhaenge ?? []).map((x) => x.name).join(', ')
  return h(
    'li',
    { data: { stand, art: a.art, thema: a.id } },
    h(
      'div',
      { klasse: 'meldung-kopf' },
      h('strong', null, [t.namen[a.art] ?? t.namen.nachricht, a.nummer].filter(Boolean).join(' ')),
      // Eine Marke, nicht zwei: «neue Antwort» sagt schon, dass geantwortet ist. Nach dem Lesen steht der Stand da.
      neu ? marke(t.neu, 'laeuft') : marke(t.stand[stand] ?? t.stand.offen, TON[stand] ?? 'offen'),
    ),
    h(
      'small',
      null,
      a.ich || !a.von
        ? fuelle(t.gesendet, { tag: tagKurz(a.am) })
        : fuelle(t.gesendetVon, { tag: tagKurz(a.am), name: a.von }),
    ),
    h('p', { klasse: 'meldung-text' }, a.text ?? ''),
    fotos ? h('small', { klasse: 'meldung-fotos' }, fuelle(t.anhaenge, { namen: fotos })) : null,
    a.termin_am && a.stand !== 'erledigt'
      ? h('p', { klasse: 'meldung-zusage' }, fuelle(t.termin, { tag: tagLang(a.termin_am, ctx.sprache) }))
      : null,
    zusage(ctx, a),
    antwortBlock(ctx, a),
    folgen.map((f) =>
      h(
        'div',
        { klasse: 'folge', data: { rueckfrage: f.id } },
        h('strong', null, fuelle(t.rueckfrageVom, { tag: tagKurz(f.am) })),
        h('p', { klasse: 'meldung-text' }, f.text ?? ''),
        // Direkt nach dem Senden nennt schon der Dank den Tag: nicht zweimal untereinander.
        dank && f === letzte ? null : zusage(ctx, f),
        antwortBlock(ctx, f),
      ),
    ),
    dank ? h('p', { klasse: 'notiz gut', role: 'status' }, dank) : null,
    // Rückfragen stellt, wer das Thema begonnen hat, und erst auf eine Antwort: immer nur eine aufs Mal.
    !kurz && a.ich && letzte.antwort && !dank ? rueckfrageFeld(ctx, a.id, letzte.id) : null,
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
  const frisch = (a) => Boolean(a.antwort && a.beantwortet_am && a.beantwortet_am > bis)
  // Rückfragen stehen bei ihrem Thema, in der Reihenfolge, in der sie gestellt wurden. Fehlt das Thema in der
  // Liste (Kurzliste der Startseite), steht die Rückfrage für sich.
  const themen = liste.filter((a) => !a.zu_id || !liste.some((x) => x.id === a.zu_id))
  const folgenVon = (a) =>
    liste.filter((x) => x.zu_id === a.id && x.id !== a.id).sort((x, y) => ((x.am ?? '') < (y.am ?? '') ? -1 : 1))
  const zuletzt = (a) => [a, ...folgenVon(a)].map(bewegung).sort().at(-1)
  // Zuoberst, wo sich zuletzt etwas getan hat: Eine neue Antwort steht nie unter älteren Meldungen.
  const sortiert = [...themen].sort((a, b) => (zuletzt(a) < zuletzt(b) ? 1 : -1))
  return h(
    'ul',
    { klasse: kurz ? 'meldungsliste kurz' : 'meldungsliste' },
    sortiert.map((a) => {
      const folgen = folgenVon(a)
      return eintrag(ctx, a, folgen, [a, ...folgen].some(frisch), kurz)
    }),
  )
}
