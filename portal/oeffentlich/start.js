// Startseite: wo steht mein Vorhaben, wann höre ich wieder von Halora, wer ist zuständig. Alle Angaben kommen
// fertig aus der Datenbank; die Seite verspricht nichts, was dort nicht steht.

import { anliegenKarte } from './anliegen.js'
import { h, karte, spalten, tagKurz, tagLang, zeichen } from './bausteine.js'
import { terminKarten } from './termin.js'
import { fuelle } from './texte.js'

/** Sechs Stationen als Punkte, dazu ein Satz, der dasselbe in Worten sagt (nie nur Farbe). */
function stationen(t, station) {
  const fertig = station >= 6
  const jetzt = Math.min(station, 5)
  return [
    h(
      'ol',
      { klasse: 'stationen', 'aria-hidden': 'true', data: { jetzt: fertig ? 6 : jetzt } },
      t.stationen.map((name, i) => {
        const vorbei = fertig || i < jetzt
        return h(
          'li',
          { klasse: vorbei ? 'fertig' : i === jetzt ? 'jetzt' : '' },
          h('i', null, vorbei ? zeichen('haken') : String(i + 1)),
          h('span', null, name),
        )
      }),
    ),
    h(
      'p',
      { klasse: 'station-text' },
      fertig ? t.fertig : fuelle(t.station, { n: jetzt + 1, name: t.stationen[jetzt] }),
    ),
  ]
}

/** Rückmeldetag: wann wir uns sehen oder melden. Ist der zugesagte Tag vorbei, sagt die Seite das ehrlich. */
export function rueckmeldung(t, r, sprache) {
  if (!r?.am) return null
  const tag = tagLang(r.am, sprache)
  if (r.ueberfaellig)
    return h('p', { klasse: 'notiz ernst' }, zeichen('warnung'), h('span', null, fuelle(t.verzug, { tag })))
  const wort = r.art === 'treffen' ? t.treffen : r.art === 'montage' ? t.montage : t.melden
  return h(
    'p',
    { klasse: 'rueck' },
    zeichen('uhr'),
    h('span', null, h('strong', null, `${wort}: `), r.spaetestens ? `${t.spaetestens} ${tag}` : tag),
  )
}

/** Der eine Knopf, der zum Stand passt: Offerte ansehen (oder zusammenstellen) oder Werkvertrag unterschreiben. Sonst keiner. */
function schritt(ctx, v, dokumente) {
  const t = ctx.t.start
  if (v.phase === 'offerte_bereit') {
    // Liegt der Werkvertrag aus der Auswahl schon zum Unterschreiben bereit, ist das der nächste Schritt.
    const bereit = (ctx.sicht.wahl ?? []).find((x) => x.vertrag?.fassung_id && x.vertrag.moeglich)?.vertrag
    if (bereit && dokumente.some((d) => d.id === bereit.fassung_id && d.unterschrift?.kann))
      return h('a', { klasse: 'knopf haupt voll', href: `#vertrag/${bereit.fassung_id}` }, zeichen('stift'), t.vertrag)
    // Gibt es zur Offerte etwas zu wählen, führt der Knopf direkt dorthin.
    const w = (ctx.sicht.wahl ?? [])[0]
    return w
      ? h('a', { klasse: 'knopf haupt voll', href: `#offerte/${w.fassung_id}` }, zeichen('regler'), ctx.t.offerte.start)
      : h('a', { klasse: 'knopf haupt voll', href: '#unterlagen' }, zeichen('datei'), t.offerte)
  }
  // Läuft das Projekt, führt der Knopf zum Weg mit den Meilensteinen.
  if ((ctx.sicht.projekte ?? []).some((p) => p.id === v.id))
    return h('a', { klasse: 'knopf voll', href: '#projekt' }, zeichen('fahne'), ctx.t.projekt.ansehen)
  if (v.phase !== 'vertrag_bereit') return null
  const wv = dokumente.find((d) => d.art === 'werkvertrag' && d.unterschrift?.kann)
  return wv
    ? h('a', { klasse: 'knopf haupt voll', href: `#vertrag/${wv.id}` }, zeichen('stift'), t.vertrag)
    : h('a', { klasse: 'knopf haupt voll', href: '#unterlagen' }, zeichen('datei'), t.vertragLesen)
}

/** Karte eines Vorhabens. */
function vorhaben(ctx, v, nr) {
  const t = ctx.t.start
  return h(
    'section',
    { klasse: 'karte gold', 'aria-labelledby': `vorhaben-${nr}` },
    h('p', { klasse: 'etikett' }, t.stand),
    h('h2', { id: `vorhaben-${nr}`, klasse: 'vorhaben-titel' }, v.titel || t.vorhaben),
    v.satz ? h('p', { klasse: 'satz' }, v.satz) : null,
    ...stationen(t, Number(v.station) || 0),
    schritt(ctx, v, ctx.sicht.dokumente ?? []),
    h(
      'div',
      { klasse: 'fuss' },
      rueckmeldung(t, v.rueckmeldung, ctx.sprache),
      v.zustaendig?.name
        ? h(
            'p',
            { klasse: 'rueck' },
            zeichen('person'),
            h('span', null, h('strong', null, `${t.zustaendig}: `), v.zustaendig.name),
          )
        : null,
    ),
  )
}

/** «Das haben wir bereits für Sie erledigt»: die drei jüngsten Schritte, der Rest aufklappbar. */
function erledigt(t, liste) {
  if (!liste.length) return null
  const zeile = (e) =>
    h('li', null, zeichen('haken'), h('span', null, h('time', null, tagKurz(e.am)), ' · ', e.text ?? ''))
  const [oben, rest] = [liste.slice(0, 3), liste.slice(3)]
  return karte(
    t.erledigt,
    { klasse: 'karte erledigt' },
    h('ul', null, oben.map(zeile)),
    rest.length ? h('details', null, h('summary', null, t.alle), h('ul', null, rest.map(zeile))) : null,
  )
}

/**
 * Seite «Start».
 * @param {any} ctx
 * @returns {Node[]}
 */
export function zeigeStart(ctx) {
  const t = ctx.t.start
  const vorgaenge = ctx.sicht.vorgaenge ?? []
  const p = ctx.sicht.ansprechperson
  const person = p?.name
    ? karte(
        ctx.t.hilfe.person,
        null,
        h(
          'p',
          { klasse: 'person' },
          h('span', { klasse: 'rund', 'aria-hidden': 'true' }, p.name.slice(0, 1)),
          h('span', null, h('strong', null, p.name), h('br'), ctx.sicht.absender ?? ''),
        ),
        p.email
          ? h('a', { klasse: 'knopf', href: `mailto:${p.email}` }, zeichen('brief'), ctx.t.hilfe.schreiben)
          : null,
      )
    : null
  return [
    h('h1', { klasse: 'nur-vorlesen' }, ctx.t.reiter.start),
    ...(vorgaenge.length
      ? vorgaenge.map((v, i) => vorhaben(ctx, v, i))
      : [h('section', { klasse: 'karte' }, h('p', { klasse: 'satz' }, t.leer))]),
    // Der Termin steht direkt unter dem Vorhaben: Er ist das Nächste, was die Kundin wissen muss.
    // Am PC daneben, was schon erledigt ist und wer hilft.
    spalten(
      [...terminKarten(ctx), anliegenKarte(ctx, { kurz: true })],
      [
        erledigt(
          t,
          (ctx.sicht.erledigt ?? []).filter((e) => e.text),
        ),
        person,
      ],
    ),
  ]
}
