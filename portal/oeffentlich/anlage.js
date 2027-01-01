// Seite «Anlage»: was bei Ihnen steht, wie lange die Garantie läuft, wo Sie die Erträge sehen, was gewartet und
// repariert wurde. Alles kommt aus der Anlagenakte des CRM (portal_sicht.anlagen, .service). Die Seite rechnet nichts
// und verspricht nichts: Ohne eingetragenes Datum steht keine Frist da.

import { leistungKarte } from './anfrage.js'
import { adresse, h, karte, marke, spalten, tagKurz, tagLang, zeichen } from './bausteine.js'
import { bildFlaeche, bildKachel, bildQuellen, bildZu } from './bilder.js'
import { liveKarte } from './live.js'
import { protokollKnopf, protokolleVon } from './protokolle.js'
import { fuelle } from './texte.js'

const TON = { erledigt: 'gut', termin: 'laeuft', in_arbeit: 'laeuft', gemeldet: 'offen' }

/** Die Garantie als Marke: läuft bis, oder abgelaufen am. Ohne Datum nichts. */
function garantieMarke(t, bis, laeuft, ganze = false) {
  if (!bis) return null
  return laeuft
    ? marke(fuelle(ganze ? t.garantieAnlage : t.garantieBis, { tag: tagKurz(bis) }), 'gut')
    : marke(fuelle(t.garantieVorbei, { tag: tagKurz(bis) }), 'offen')
}

/** Bild zu einer Komponente: das Gerät des Herstellers, sonst ein Bild zur Art. */
const komponentenBild = (k) => bildZu(k.art, k.art_text, k.hersteller, k.modell)

/** Eine Komponente: Art, Hersteller und Modell, Stückzahl, Seriennummer, eigene Garantie-Frist. */
function komponente(t, k) {
  const was = [k.hersteller, k.modell].filter(Boolean).join(' ')
  return h(
    'li',
    { klasse: 'mit-kachel' },
    bildKachel(komponentenBild(k)),
    h(
      'div',
      { klasse: 'zeile-text' },
      h('strong', null, k.art_text || k.art),
      was || k.anzahl
        ? h('span', null, [was, k.anzahl ? fuelle(t.stueck, { n: k.anzahl }) : ''].filter(Boolean).join(' · '))
        : null,
      k.seriennummer ? h('small', null, fuelle(t.seriennummer, { nr: k.seriennummer })) : null,
    ),
    garantieMarke(t, k.garantie_bis, k.garantie_laeuft),
  )
}

/** Ein Service-Fall: was es war, wie es steht, wann wir kommen oder gekommen sind. */
function fall(ctx, f) {
  const t = ctx.t.anlage
  const wann =
    f.stand === 'erledigt' && f.erledigt_am
      ? fuelle(t.erledigtAm, { tag: tagKurz(f.erledigt_am) })
      : f.termin_am
        ? fuelle(t.einsatz, { tag: tagLang(f.termin_am, ctx.sprache) })
        : null
  return h(
    'li',
    null,
    h(
      'div',
      { klasse: 'zeile-text' },
      h('strong', null, [t.art[f.art] || f.art_text || f.art, f.nummer].filter(Boolean).join(' · ')),
      h('small', null, [fuelle(t.gemeldetAm, { tag: tagKurz(f.gemeldet_am) }), wann].filter(Boolean).join(' · ')),
      f.garantie && f.art !== 'garantie' ? h('small', null, t.garantiefall) : null,
    ),
    marke(t.stand[f.stand] ?? t.stand.gemeldet, TON[f.stand] ?? 'offen'),
  )
}

/** Eine Anlage mit allem, was dazugehört. */
function anlage(ctx, a, mehrere) {
  const t = ctx.t.anlage
  const haus = (ctx.sicht.gebaeude ?? []).find((g) => g.id === a.objekt_id)
  const faelle = (ctx.sicht.service ?? []).filter((f) => f.anlage_id === a.id || (!f.anlage_id && !mehrere))
  const protokoll = protokolleVon(ctx, mehrere ? a.objekt_id : null)[0]
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const kopf = h(
    'section',
    { klasse: 'karte gold mit-bild neben' },
    bildFlaeche('/bild/thema/module.webp', ctx.t.beispielbild),
    h('div', { klasse: 'karten-inhalt' }, kopfInhalt()),
  )
  /** Was im Kopf steht: Adresse, Leistung, seit wann in Betrieb, Garantie, Protokoll. */
  function kopfInhalt() {
    return [
      haus ? h('p', { klasse: 'etikett' }, adresse(haus)) : null,
      h(
        'h2',
        null,
        a.leistung_kwp ? fuelle(t.leistung, { kwp: String(a.leistung_kwp).replace(/\.?0+$/, '') }) : t.titel,
      ),
      a.ibn_am ? h('p', null, fuelle(t.inBetrieb, { tag: tagKurz(a.ibn_am) })) : null,
      a.garantie_bis ? h('p', null, garantieMarke(t, a.garantie_bis, a.garantie_laeuft, true)) : null,
      // Das Inbetriebnahme-Protokoll gehört zur Anlage: hier öffnen, ohne unter «Unterlagen» zu suchen.
      ...(protokoll ? [h('p', null, protokollKnopf(ctx, protokoll, meldung, t.protokollOeffnen)), meldung] : []),
    ]
  }
  const quellen = bildQuellen((a.komponenten ?? []).map(komponentenBild), ctx.t.bilder)
  const teile = (a.komponenten ?? []).length
    ? karte(
        t.komponenten,
        null,
        h(
          'ul',
          { klasse: 'zeilen' },
          a.komponenten.map((k) => komponente(t, k)),
        ),
        h('p', { klasse: 'leise fein' }, t.garantieHinweis),
        quellen ? h('p', { klasse: 'bild-quelle' }, quellen) : null,
      )
    : null
  const service = karte(
    t.service,
    null,
    faelle.length
      ? h(
          'ul',
          { klasse: 'zeilen' },
          faelle.map((f) => fall(ctx, f)),
        )
      : h('p', { klasse: 'leise' }, t.serviceLeer),
  )
  const m = a.monitoring
  const monitoring = m?.link
    ? karte(
        t.monitoring,
        null,
        h('p', null, fuelle(t.monitoringSatz, { name: m.name })),
        h(
          'a',
          { klasse: 'knopf dunkel', href: m.link, target: '_blank', rel: 'noopener noreferrer' },
          zeichen('pfeil'),
          t.monitoringOeffnen,
          h('span', { klasse: 'nur-vorlesen' }, ` ${t.neuesFenster}`),
        ),
      )
    : null
  const w = a.wartung
  const wartung =
    w || a.naechste_kontrolle
      ? karte(
          t.wartung,
          null,
          w?.paket ? h('p', null, h('strong', null, fuelle(t.paket, { name: w.paket }))) : null,
          w?.termin_von
            ? h('p', null, fuelle(t.termin, { tag: tagLang(w.termin_von, ctx.sprache) }))
            : w?.naechste
              ? h('p', null, fuelle(t.naechste, { tag: tagKurz(w.naechste) }))
              : a.naechste_kontrolle
                ? h('p', null, fuelle(t.kontrolle, { tag: tagKurz(a.naechste_kontrolle) }))
                : null,
          w?.gekuendigt_per
            ? h('p', { klasse: 'leise' }, fuelle(t.gekuendigt, { tag: tagKurz(w.gekuendigt_per) }))
            : null,
        )
      : null
  const melden = karte(
    t.melden,
    null,
    h('p', { klasse: 'leise' }, t.meldenSatz),
    h('a', { klasse: 'knopf dunkel', href: '#hilfe/stoerung' }, zeichen('warnung'), t.melden),
  )
  // Werte von jetzt, wenn Halora sie beim Hersteller abholen darf (sonst gibt es die Karte nicht).
  const live = liveKarte(ctx, ctx.sicht.live?.[a.id])
  const beide = spalten([kopf, live, teile, service], [monitoring, wartung, melden])
  beide.classList.add('projekt-spalten')
  return beide
}

/**
 * Seite «Anlage».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeAnlage(ctx) {
  const anlagen = ctx.sicht.anlagen ?? []
  return [
    h('h1', { klasse: 'seitentitel' }, ctx.t.anlage.titel),
    ...(anlagen.length
      ? anlagen.map((a) => anlage(ctx, a, anlagen.length > 1))
      : [h('section', { klasse: 'karte' }, h('p', { klasse: 'satz' }, ctx.t.anlage.leer))]),
    // Speicher, Ladestation, Wartung: direkt bei der Anlage anfragen.
    leistungKarte(ctx),
  ]
}
