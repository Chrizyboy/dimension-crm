// Seite «Projekt»: der Weg vom Auftrag bis zur Übergabe als Meilensteine (Chris 29.12.2026: «Nur Meilensteine»).
// Stand, Titel und Wortlaut kommen fertig aus der Datenbank (portal_sicht.projekte) und damit aus demselben Fahrplan,
// mit dem die Projektleitung im CRM arbeitet. Die Seite zählt nur, was sie zeigt.

import { dp, h, karte, marke, spalten, tagKurz, tagLang, zeichen } from './bausteine.js'
import { fotoVon, personBild, vorhabenBild } from './bilder.js'
import { maengelKarte } from './maengel.js'
import { rueckmeldung } from './start.js'
import { fuelle } from './texte.js'

const TON = { erledigt: 'gut', laeuft: 'laeuft', offen: 'offen' }

/**
 * Ein Schritt: was es ist und, in Worten, wie es darum steht (nie nur ein Zeichen).
 * `nachzug`: der Meilenstein liegt schon hinter uns, der Schritt ist also «noch offen» und nicht «folgt».
 */
function schritt(t, s, nachzug) {
  const wort =
    s.stand === 'erledigt'
      ? s.am
        ? fuelle(t.am, { tag: tagKurz(s.am) })
        : t.erledigt
      : s.stand === 'laeuft'
        ? s.eingereicht_am
          ? fuelle(t.eingereicht, { tag: tagKurz(s.eingereicht_am) })
          : t.laeuft
        : nachzug
          ? t.nochOffen
          : t.offen
  return h(
    'li',
    { klasse: `schritt ${TON[s.stand] ?? 'offen'}` },
    h(
      'i',
      { 'aria-hidden': 'true' },
      s.stand === 'erledigt' ? zeichen('haken') : s.stand === 'laeuft' ? zeichen('uhr') : null,
    ),
    h('span', null, s.text, h('small', null, wort)),
  )
}

/** Ein Meilenstein. Abgeschlossene klappen zu, damit die Seite am Handy beim Jetzt beginnt. */
function meilenstein(t, m, nr) {
  const stand = TON[m.stand] ? m.stand : 'offen'
  const liste = h(
    'ul',
    { klasse: 'schritte' },
    (m.schritte ?? []).map((s) => schritt(t, s, m.nachzug === true)),
  )
  const n = (m.schritte ?? []).length
  return h(
    'li',
    {
      klasse: `meilenstein ist-${stand}${m.jetzt ? ' jetzt' : ''}${m.nachzug ? ' nachzug' : ''}`,
      'aria-current': m.jetzt ? 'step' : null,
    },
    h('i', { 'aria-hidden': 'true' }, stand === 'erledigt' ? zeichen('haken') : String(nr + 1)),
    h(
      'div',
      { klasse: 'meilenstein-kopf' },
      h('h3', null, m.titel),
      marke(
        m.jetzt ? t.jetzt : m.nachzug && stand === 'offen' ? t.nachzug : t.stand[stand],
        m.jetzt ? 'laeuft' : TON[stand],
      ),
    ),
    // Liegt der Meilenstein hinter uns und ist doch noch etwas offen: sagen, dass das kein Fehler ist.
    m.nachzug && stand !== 'erledigt' ? h('p', { klasse: 'leise nachzug-text' }, t.nachzugText) : null,
    stand === 'erledigt' && n
      ? h('details', null, h('summary', null, n === 1 ? t.schritt : fuelle(t.schritte, { n })), liste)
      : liste,
  )
}

/** Ein Projekt: oben der Stand in einem Satz, links der Weg, rechts Montage und Projektleitung. */
function projekt(ctx, p, nr) {
  const t = ctx.t.projekt
  const alle = p.meilensteine ?? []
  const fertig = alle.filter((m) => m.stand === 'erledigt').length
  const kopf = h(
    'section',
    { klasse: 'karte gold mit-bild neben', 'aria-labelledby': `projekt-${nr}` },
    vorhabenBild(p.titel, ctx.t.beispielbild),
    h('div', { klasse: 'karten-inhalt' }, kopfInhalt()),
  )
  /** Was im Kopf steht: Titel, Stand in einem Satz, Fortschritt und der nächste Tag. */
  function kopfInhalt() {
    return [
      h('p', { klasse: 'etikett' }, t.etikett),
      h('h2', { id: `projekt-${nr}`, klasse: 'vorhaben-titel' }, p.titel || t.titel),
      p.satz ? h('p', { klasse: 'satz' }, p.satz) : null,
      alle.length
        ? h(
            'p',
            { klasse: 'fortschritt' },
            h(
              'span',
              { klasse: 'balken', 'aria-hidden': 'true' },
              alle.map((m) => h('i', { klasse: `ist-${TON[m.stand] ? m.stand : 'offen'}` })),
            ),
            // «0 von 6 abgeschlossen» klingt nach Stillstand: Am Anfang sagt die Seite, dass es losgegangen ist.
            fertig === alle.length
              ? t.alleFertig
              : fertig === 0
                ? t.anfang
                : fuelle(t.fortschritt, { n: fertig, alle: alle.length }),
          )
        : null,
      h(
        'div',
        { klasse: 'fuss' },
        // Der Rückmeldetag nennt den Montagebeginn, solange er bevorsteht. Danach steht er hier als Angabe.
        rueckmeldung(ctx.t.start, p.rueckmeldung, ctx.sprache) ??
          (p.montage_ab
            ? h(
                'p',
                { klasse: 'rueck' },
                zeichen('uhr'),
                h(
                  'span',
                  null,
                  h('strong', null, `${t.montageAb}${dp(ctx.sprache)}`),
                  tagLang(p.montage_ab, ctx.sprache),
                ),
              )
            : null),
      ),
    ]
  }
  const weg = alle.length
    ? karte(
        t.weg,
        { klasse: 'karte weg' },
        h(
          'ol',
          { klasse: 'meilensteine' },
          alle.map((m, i) => meilenstein(t, m, i)),
        ),
      )
    : null
  const leitung = p.zustaendig?.name
    ? karte(
        t.leitung,
        null,
        h(
          'p',
          { klasse: 'person' },
          personBild(p.zustaendig.name, fotoVon(ctx, p.zustaendig.name)),
          h('span', null, h('strong', null, p.zustaendig.name), h('br'), ctx.sicht.absender ?? ''),
        ),
        h('a', { klasse: 'knopf dunkel', href: `#hilfe/projekt:${p.id}` }, zeichen('brief'), t.frage),
      )
    : karte(
        t.leitung,
        null,
        h('a', { klasse: 'knopf dunkel', href: `#hilfe/projekt:${p.id}` }, zeichen('brief'), t.frage),
      )
  const beide = spalten([weg], [leitung, alle.length ? h('p', { klasse: 'leise quelle' }, t.quelle) : null])
  beide.classList.add('projekt-spalten')
  // Offene Punkte aus der Abnahme stehen vor dem Weg: das ist, was die Kundin jetzt wissen will.
  return [kopf, maengelKarte(ctx, p.id), beide].filter(Boolean)
}

/**
 * Seite «Projekt».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeProjekt(ctx) {
  const t = ctx.t.projekt
  const projekte = ctx.sicht.projekte ?? []
  return [
    h('h1', { klasse: 'seitentitel' }, t.titel),
    ...(projekte.length
      ? projekte.flatMap((p, i) => projekt(ctx, p, i))
      : [h('section', { klasse: 'karte' }, h('p', null, t.leer))]),
  ]
}
