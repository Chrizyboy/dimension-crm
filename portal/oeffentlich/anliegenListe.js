// Liste der eigenen Fragen und Meldungen mit Stand, zugesagtem Tag und Antwort. Stand und Tage kommen aus der
// Datenbank; bei Störung und Mangel ist es der Stand des Service-Falls bei Halora.

import { h, marke, tagKurz, tagLang } from './bausteine.js'
import { fuelle } from './texte.js'

const TON = { offen: 'offen', in_arbeit: 'laeuft', beantwortet: 'gut', erledigt: 'gut' }

/** Eine Meldung mit allem, was die Kundin dazu wissen muss. */
function eintrag(ctx, a) {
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
      marke(t.stand[a.stand] ?? t.stand.offen, TON[a.stand] ?? 'offen'),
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
 * @returns {HTMLElement}
 */
export function anliegenListe(ctx, liste) {
  return h(
    'ul',
    { klasse: 'meldungsliste' },
    liste.map((a) => eintrag(ctx, a)),
  )
}
