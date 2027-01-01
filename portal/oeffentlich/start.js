// Startseite: wo steht mein Vorhaben, wann höre ich wieder von Halora, wer ist zuständig. Alle Angaben kommen
// fertig aus der Datenbank; die Seite verspricht nichts, was dort nicht steht.

import { leistungKarte, richtpreisZu, terminKnopf } from './anfrage.js'
import { anliegenKarte } from './anliegen.js'
import { chf, dp, h, karte, spalten, tagKurz, tagLang, zeichen } from './bausteine.js'
import { fotoVon, personBild } from './bilder.js'
import { kontaktLinks } from './kontakt.js'
import { terminKarten } from './termin.js'
import { fuelle } from './texte.js'

/**
 * Dieselbe Leiter wie auf der Seite «Projekt»: die Meilensteine mit ihrem Stand, dazu derselbe Satz. So können
 * Start und Projekt nie Verschiedenes sagen. «Abgeschlossen» steht erst da, wenn jeder Meilenstein es ist.
 */
function leiter(ctx, p) {
  const t = ctx.t.projekt
  const alle = p.meilensteine
  const fertig = alle.filter((m) => m.stand === 'erledigt').length
  const jetzt = alle.findIndex((m) => m.jetzt)
  const liste = h(
    'ol',
    { klasse: 'stationen', 'aria-hidden': 'true' },
    alle.map((m, i) =>
      h(
        'li',
        { klasse: m.stand === 'erledigt' ? 'fertig' : i === jetzt ? 'jetzt' : '' },
        h('i', null, m.stand === 'erledigt' ? zeichen('haken') : String(i + 1)),
        h('span', null, m.titel),
      ),
    ),
  )
  // Die Linie reicht bis zum Meilenstein, an dem wir stehen.
  const teil = fertig === alle.length ? 1 : jetzt < 0 ? 0 : jetzt / Math.max(alle.length - 1, 1)
  liste.style.setProperty('--teil', String(teil))
  const satz =
    fertig === alle.length
      ? t.alleFertig
      : [
          `${fertig === 0 ? t.anfang : fuelle(t.fortschritt, { n: fertig, alle: alle.length })}.`,
          jetzt >= 0 ? `${t.jetzt}${dp(ctx.sprache)}${alle[jetzt].titel}.` : '',
        ]
          .filter(Boolean)
          .join(' ')
  // Vor dem Auftrag zählte die Seite «Schritt 3 von 6: Vertrag». Damit die neue Leiter nicht wie ein Rückschritt
  // aussieht, steht darüber, dass Beratung, Offerte und Vertrag hinter uns liegen.
  const vorher = h('p', { klasse: 'station-vorher' }, zeichen('haken'), h('span', null, t.vorher))
  return [vorher, liste, h('p', { klasse: 'station-text' }, satz)]
}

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
    h('span', null, h('strong', null, `${wort}${dp(sprache)}`), r.spaetestens ? `${t.spaetestens} ${tag}` : tag),
  )
}

/**
 * Die erste Rate eines Vorhabens, solange noch nichts verrechnet ist: Betrag und Bezeichnung aus dem Zahlungsplan.
 * So weiss die Kundin nach der Unterschrift, was als Erstes auf sie zukommt. Sonst null.
 * @param {any} ctx
 * @param {string} [projektId] ohne Angabe: das einzige Vorhaben mit Zahlungsplan
 */
export function ersteRate(ctx, projektId) {
  const plaene = (ctx.sicht.zahlungen ?? []).filter((z) => !projektId || z.projekt_id === projektId)
  if (plaene.length !== 1) return null
  const raten = plaene[0].raten ?? []
  if (!raten.length || raten.some((r) => r.stand !== 'folgt')) return null
  const t = ctx.t.vertrag
  return h(
    'p',
    { klasse: 'rueck' },
    zeichen('datei'),
    h(
      'span',
      null,
      h('strong', null, `${t.ersteRate}${dp(ctx.sprache)}${chf(raten[0].betrag_rappen)}`),
      // Die Bezeichnung steht auf einer eigenen Zeile: Sie kann selbst Klammern enthalten.
      raten[0].text ? [h('br'), raten[0].text] : null,
      h('br'),
      t.ersteRateText,
    ),
  )
}

/**
 * Satz «Es fehlt noch die Unterschrift von …», solange die Person selbst unterschrieben hat und andere noch nicht.
 * @param {any} ctx
 * @param {any} u Angaben zur Unterschrift aus der Sicht
 * @returns {string} leer, wenn niemand fehlt
 */
export function wartetAuf(ctx, u) {
  if (!u || u.stand === 'unterzeichnet' || u.ich !== 'unterzeichnet') return ''
  const namen = (u.unterzeichner ?? []).filter((x) => !x.am && !x.ich).map((x) => x.name)
  return namen.length ? fuelle(ctx.t.vertrag.wartetAuf, { namen: namen.join(', ') }) : ''
}

/** Der eine Knopf, der zum Stand passt: Offerte ansehen (oder zusammenstellen) oder Werkvertrag unterschreiben. Sonst keiner. */
function schritt(ctx, v, dokumente) {
  const t = ctx.t.start
  // Richtpreis: ansehen und den Termin vor Ort anfragen. Bestellen lässt er sich nicht.
  const richt = v.phase === 'offerte_bereit' && v.offerte_id ? richtpreisZu(ctx, v.offerte_id) : null
  if (richt)
    return h(
      'div',
      { klasse: 'zeile-knoepfe' },
      h('a', { klasse: 'knopf haupt', href: '#unterlagen' }, zeichen('datei'), ctx.t.anfrage.richtpreis.ansehen),
      terminKnopf(ctx, richt, 'knopf dunkel'),
    )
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

/** Stände, in denen der Werkvertrag noch nicht unterschrieben ist: Da ist von Raten noch nicht die Rede. */
const VOR_VERTRAG = ['offerte_bereit', 'vertrag_in_arbeit', 'vertrag_bereit']

/** Karte eines Vorhabens. */
function vorhaben(ctx, v, nr) {
  const t = ctx.t.start
  const projekt = (ctx.sicht.projekte ?? []).find((p) => p.id === v.id)
  // Selbst unterschrieben, aber jemand fehlt noch: Das sagt die Seite statt «Ihr Werkvertrag ist bereit».
  const fehlt =
    v.phase === 'vertrag_bereit'
      ? (ctx.sicht.dokumente ?? [])
          .filter((d) => d.art === 'werkvertrag')
          .map((d) => wartetAuf(ctx, d.unterschrift))
          .find(Boolean)
      : ''
  // Liegt zu diesem Vorhaben ein Richtpreis bereit, sagt die Seite das, statt von einer Offerte zu reden.
  const richt = v.phase === 'offerte_bereit' && v.offerte_id ? richtpreisZu(ctx, v.offerte_id) : null
  const satz = fehlt || (richt ? ctx.t.anfrage.richtpreis.startSatz : v.satz)
  return h(
    'section',
    { klasse: 'karte gold', 'aria-labelledby': `vorhaben-${nr}` },
    h('p', { klasse: 'etikett' }, t.stand),
    h('h2', { id: `vorhaben-${nr}`, klasse: 'vorhaben-titel' }, v.titel || t.vorhaben),
    satz ? h('p', { klasse: 'satz' }, satz) : null,
    ...(projekt?.meilensteine?.length ? leiter(ctx, projekt) : stationen(t, Number(v.station) || 0)),
    schritt(ctx, v, ctx.sicht.dokumente ?? []),
    h(
      'div',
      { klasse: 'fuss' },
      // Nach der Unterschrift: was als Erstes zu zahlen ist, solange noch keine Rechnung da ist.
      projekt && !VOR_VERTRAG.includes(v.phase) ? ersteRate(ctx, v.id) : null,
      rueckmeldung(t, v.rueckmeldung, ctx.sprache),
      // Dieselbe Person steht gleich darunter als Ansprechperson: dann nicht zweimal nennen.
      v.zustaendig?.name && v.zustaendig.name !== ctx.sicht.ansprechperson?.name
        ? h(
            'p',
            { klasse: 'rueck' },
            zeichen('person'),
            h('span', null, h('strong', null, `${t.zustaendig}${dp(ctx.sprache)}`), v.zustaendig.name),
          )
        : null,
    ),
  )
}

/**
 * «Das steht für Sie an»: was die Kundin selbst tun oder wissen muss, ohne danach zu suchen: offene Zahlungen mit
 * Betrag und Frist, und der nächste Service-Einsatz. Gibt es nichts, fehlt die Karte.
 */
function ansteht(ctx) {
  const t = ctx.t.start
  const istOffen = (x) => x.stand === 'offen' || x.stand === 'teilbezahlt'
  const zahlungen = [
    ...(ctx.sicht.zahlungen ?? []).flatMap((z) => z.raten ?? []).filter(istOffen),
    ...(ctx.sicht.rechnungen ?? [])
      .filter(istOffen)
      .map((r) => ({ text: r.titel, rechnung: r, betrag_rappen: r.betrag_rappen })),
  ].map((x) => {
    const r = x.rechnung
    const betrag = r?.offen_rappen ?? x.betrag_rappen
    return h(
      'li',
      null,
      zeichen('datei'),
      h(
        'span',
        null,
        h('strong', null, `${t.zahlung}${dp(ctx.sprache)}${chf(betrag)}`),
        h('br'),
        [x.text || ctx.t.rechnungen.art.frei, r?.faellig_am ? fuelle(t.zahlbarBis, { tag: tagKurz(r.faellig_am) }) : '']
          .filter(Boolean)
          .join(' · '),
      ),
    )
  })
  const einsaetze = (ctx.sicht.service ?? [])
    .filter((f) => f.stand !== 'erledigt' && f.termin_am)
    .map((f) =>
      h(
        'li',
        null,
        zeichen('uhr'),
        h('span', null, h('strong', null, `${t.einsatz}${dp(ctx.sprache)}`), tagLang(f.termin_am, ctx.sprache)),
      ),
    )
  if (!zahlungen.length && !einsaetze.length) return null
  return karte(
    t.ansteht,
    { klasse: 'karte ansteht' },
    h('ul', { klasse: 'ansteht-liste' }, zahlungen, einsaetze),
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      zahlungen.length
        ? h('a', { klasse: 'knopf dunkel', href: '#rechnungen' }, zeichen('datei'), ctx.t.rechnungen.ansehen)
        : null,
      einsaetze.length ? h('a', { klasse: 'knopf', href: '#anlage' }, zeichen('sonne'), t.zurAnlage) : null,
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
 * Start ohne eigenes Vorhaben. Wer nur als weitere Person einen Werkvertrag unterschreibt, sieht genau das: den
 * Vertrag, der auf die Unterschrift wartet, oder was nach der eigenen Unterschrift noch fehlt.
 */
function ohneVorhaben(ctx) {
  const t = ctx.t.start
  const vertraege = (ctx.sicht.dokumente ?? []).filter((d) => d.art === 'werkvertrag' && d.unterschrift)
  const zuTun = vertraege.find((d) => d.unterschrift.kann && d.unterschrift.ich !== 'unterzeichnet')
  if (zuTun)
    return h(
      'section',
      { klasse: 'karte gold', 'aria-labelledby': 'vorhaben-0' },
      h('p', { klasse: 'etikett' }, t.stand),
      h('h2', { id: 'vorhaben-0', klasse: 'vorhaben-titel' }, t.signierenTitel),
      h('p', { klasse: 'satz' }, zuTun.titel ? `${zuTun.titel}. ${t.signierenText}` : t.signierenText),
      h('a', { klasse: 'knopf haupt voll', href: `#vertrag/${zuTun.id}` }, zeichen('stift'), t.vertrag),
    )
  const meiner = vertraege.find((d) => d.unterschrift.ich === 'unterzeichnet')
  if (meiner)
    return h(
      'section',
      { klasse: 'karte' },
      h('p', { klasse: 'satz' }, wartetAuf(ctx, meiner.unterschrift) || t.signiertAlle),
      h('a', { klasse: 'knopf', href: '#unterlagen' }, zeichen('datei'), ctx.t.reiter.unterlagen),
    )
  return h('section', { klasse: 'karte' }, h('p', { klasse: 'satz' }, t.leer))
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
          personBild(p.name, fotoVon(ctx, p.name)),
          h('span', null, h('strong', null, p.name), h('br'), ctx.sicht.absender ?? ''),
        ),
        // Ein Weg zuerst: die Nachricht im Portal (sie bleibt sichtbar, mit Antwort). Daneben Telefon und E-Mail zum
        // Antippen, mit der Adresse ausgeschrieben, damit niemand raten muss, wohin die E-Mail geht.
        h('a', { klasse: 'knopf dunkel', href: '#hilfe' }, zeichen('brief'), ctx.t.zugang.schreiben),
        h(
          'div',
          { klasse: 'erreichen' },
          kontaktLinks({ telefon: ctx.sicht.kontakt?.telefon, email: p.email }, ctx.t.hilfe),
        ),
      )
    : // Noch niemand zugeteilt: Dann steht hier die Firma mit Telefon und E-Mail, nie eine leere Stelle.
      karte(
        ctx.t.hilfe.person,
        null,
        h('p', null, ctx.t.hilfe.ohne),
        h('a', { klasse: 'knopf dunkel', href: '#hilfe' }, zeichen('brief'), ctx.t.zugang.schreiben),
        h('div', { klasse: 'erreichen' }, kontaktLinks(ctx.sicht.kontakt, ctx.t.hilfe)),
      )
  return [
    h('h1', { klasse: 'nur-vorlesen' }, ctx.t.reiter.start),
    ...(vorgaenge.length ? vorgaenge.map((v, i) => vorhaben(ctx, v, i)) : [ohneVorhaben(ctx)]),
    // Der Termin steht direkt unter dem Vorhaben: Er ist das Nächste, was die Kundin wissen muss.
    // Am PC daneben, was schon erledigt ist und wer hilft.
    spalten(
      [ansteht(ctx), ...terminKarten(ctx), anliegenKarte(ctx, { kurz: true })],
      [
        erledigt(
          t,
          (ctx.sicht.erledigt ?? []).filter((e) => e.text),
        ),
        person,
        // Für bestehende Kundinnen und Kunden: nachbestellen, ohne ein neues Formular auf der Website zu suchen.
        (ctx.sicht.projekte ?? []).length || (ctx.sicht.anlagen ?? []).length ? leistungKarte(ctx) : null,
      ],
    ),
  ]
}
