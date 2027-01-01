// Karte «Ihr Termin» auf der Startseite: wann, wo, wer kommt; bestätigen, in den Kalender eintragen, «passt nicht»
// als Wunsch an Halora, dazu was beim Termin geschieht und was hilft. Bestätigung und Wunsch nennen den Zeitpunkt,
// den die Seite zeigt: Hat Halora den Termin inzwischen verschoben, lehnt die Datenbank ab und die Seite lädt neu.

import { ruf } from './api.js'
import { h, marke, tagLang, zeichen } from './bausteine.js'
import { kontaktLinks } from './kontakt.js'
import { fuelle } from './texte.js'

const MERK = 'mh-termin-wunsch'

/** Kennung des Wunsches für genau diesen Termin. Sie bleibt bis zur Antwort gleich: Nochmals senden = ein Wunsch. */
function wunschId(termin) {
  const schluessel = `${termin.id}|${termin.am}`
  let alle = {}
  try {
    alle = JSON.parse(sessionStorage.getItem(MERK) ?? '{}') ?? {}
  } catch {
    // Kein Speicher (privates Fenster): Die Kennung gilt dann, solange die Seite offen ist.
  }
  if (typeof alle[schluessel] !== 'string') alle[schluessel] = crypto.randomUUID()
  try {
    sessionStorage.setItem(MERK, JSON.stringify({ [schluessel]: alle[schluessel] }))
  } catch {
    // siehe oben
  }
  return alle[schluessel]
}

/** Was die Seite nach einer abgelehnten Anfrage sagt. */
function grund(ctx, r) {
  const t = ctx.t.termin.gruende
  if (r.status === 0) return ctx.t.fehler.verbindung
  if (r.status === 409 || r.status === 404) return t.geaendert
  if (r.status === 429) return t.gebremst
  if (r.daten.fehler === 'text') return t.leer
  return ctx.t.fehler.allgemein
}

/** «Dauer etwa 1 Stunde» oder «etwa 90 Minuten». */
function dauer(t, min) {
  const n = Number(min) || 60
  if (n % 60 !== 0) return fuelle(t.dauer.minuten, { n })
  return n === 60 ? t.dauer.stunde : fuelle(t.dauer.stunden, { n: n / 60 })
}

/** Knopf «Termin bestätigen». Ein zweiter Klick oder ein zweites Gerät ändert nichts mehr. */
function bestaetigen(ctx, termin, meldung) {
  const t = ctx.t.termin
  const knopf = h('button', { type: 'button', klasse: 'knopf haupt' }, zeichen('haken'), t.bestaetigen)
  knopf.addEventListener('click', async () => {
    if (knopf.disabled) return
    knopf.disabled = true
    meldung.textContent = ''
    const r = await ruf('termin-bestaetigen', { termin: termin.id, am: termin.am })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status === 200) return ctx.neuLaden()
    if (r.status === 409 || r.status === 404) {
      // Der Termin wurde verschoben oder ist vorbei: neuen Stand holen und sagen, warum nichts bestätigt wurde.
      await ctx.neuLaden()
      const neu = document.querySelector('.termin .meldung')
      if (neu) neu.textContent = grund(ctx, r)
      return
    }
    meldung.textContent = grund(ctx, r)
    knopf.disabled = false
  })
  return knopf
}

/** «Der Termin passt Ihnen nicht?»: ein kurzer Wunsch, der als Nachricht bei der Person landet, die kommt. */
function verschieben(ctx, termin, nr) {
  const t = ctx.t.termin
  const text = h('textarea', { id: `t-wunsch-${nr}`, rows: 3, maxlength: 500, 'aria-describedby': `t-hilfe-${nr}` })
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const senden = h('button', { type: 'submit', klasse: 'knopf dunkel' }, t.senden)
  const formular = h(
    'form',
    { novalidate: true },
    h(
      'div',
      { klasse: 'feld' },
      h('label', { for: text.id }, t.wann),
      text,
      h('p', { id: `t-hilfe-${nr}`, klasse: 'leise' }, t.wannHilfe),
    ),
    meldung,
    senden,
  )
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    const inhalt = text.value.trim()
    if (inhalt.length < 2) return ((meldung.textContent = t.gruende.leer), text.focus())
    senden.disabled = true
    meldung.textContent = ''
    const r = await ruf('termin-verschieben', { id: wunschId(termin), termin: termin.id, am: termin.am, text: inhalt })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status === 200) return ctx.neuLaden()
    if (r.status === 409 || r.status === 404) {
      await ctx.neuLaden()
      const neu = document.querySelector('.termin .meldung')
      if (neu) neu.textContent = grund(ctx, r)
      return
    }
    // Dieselbe Kennung bleibt: Ein zweiter Versuch ist für die Datenbank derselbe Wunsch.
    meldung.textContent = grund(ctx, r)
    senden.textContent = t.nochmal
    senden.disabled = false
  })
  return h('details', { klasse: 'mehr' }, h('summary', null, t.passtNicht), formular)
}

/** Was hilft: Liste zum Abhaken mit den Augen. Was die Kundin schon hochgeladen hat, ist abgehakt. */
function vorbereitung(t, alle) {
  // Bei mehreren Leistungen kann ein Punkt im andern schon enthalten sein («Zugang zum Zählerkasten» in «Zugang zum
  // Zählerkasten und zum Estrich»): Dann steht nur der ausführlichere da.
  const kurz = (p) =>
    String(p.text ?? '')
      .trim()
      .replace(/[.!]$/, '')
      .toLowerCase()
  const liste = alle.filter(
    (p) => !alle.some((q) => q !== p && kurz(q).length > kurz(p).length && kurz(q).startsWith(kurz(p))),
  )
  if (!liste.length) return null
  return [
    h('h3', { klasse: 'termin-zwischen' }, t.hilft),
    h(
      'ul',
      { klasse: 'termin-liste' },
      liste.map((p) =>
        h(
          'li',
          { klasse: p.erledigt ? 'da' : '' },
          zeichen(p.erledigt ? 'haken' : 'pfeil'),
          h(
            'span',
            null,
            p.text,
            p.erledigt ? h('small', null, ` · ${t.da}`) : null,
            p.upload && !p.erledigt ? [' ', h('a', { href: '#unterlagen' }, t.hochladen)] : null,
          ),
        ),
      ),
    ),
  ]
}

/** Karte eines Termins. */
/** Kalendertag eines Zeitpunkts in der Schweiz, als JJJJ-MM-TT. */
const tagZuerich = (zeit) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date(zeit))

function terminKarte(ctx, termin, nr) {
  const t = ctx.t.termin
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const w = termin.verschieben
  // Läge die zugesagte Antwort erst am Tag des Termins oder danach, verspricht die Seite kein Datum: Sie bittet
  // um einen Anruf und nennt die Nummer.
  const knapp = !!w && !w.ueberfaellig && String(w.rueckmeldung_bis ?? '').slice(0, 10) >= tagZuerich(termin.am)
  const satz = !w ? '' : w.ueberfaellig ? t.wunschVerzug : knapp ? t.wunschKnapp : t.wunsch
  return h(
    'section',
    { klasse: 'karte termin', 'aria-labelledby': `termin-${nr}` },
    h('p', { klasse: 'etikett' }, t.etikett),
    h('h2', { id: `termin-${nr}`, klasse: 'vorhaben-titel' }, tagLang(termin.am, ctx.sprache)),
    h(
      'ul',
      { klasse: 'termin-angaben' },
      h('li', null, zeichen('uhr'), h('span', null, dauer(t, termin.dauer_min))),
      termin.ort ? h('li', null, zeichen('haus'), h('span', null, fuelle(t.ort, { ort: termin.ort }))) : null,
      termin.mit ? h('li', null, zeichen('person'), h('span', null, fuelle(t.mit, { name: termin.mit }))) : null,
    ),
    w
      ? h(
          'p',
          { klasse: `notiz ${w.ueberfaellig ? 'ernst' : 'gold'}` },
          zeichen(w.ueberfaellig ? 'warnung' : 'uhr'),
          h('span', null, fuelle(satz, { tag: tagLang(w.rueckmeldung_bis, ctx.sprache) })),
        )
      : null,
    knapp
      ? h('div', { klasse: 'erreichen' }, kontaktLinks({ telefon: ctx.sicht.kontakt?.telefon }, ctx.t.hilfe))
      : null,
    meldung,
    h(
      'div',
      { klasse: 'zeile-knoepfe' },
      w ? null : termin.bestaetigt ? marke(t.bestaetigt, 'gut') : bestaetigen(ctx, termin, meldung),
      // Ein gewöhnlicher Link: Das Handy öffnet die Datei und bietet den Kalender-Eintrag an.
      h(
        'a',
        { klasse: 'knopf', href: `/api/termin.ics?t=${encodeURIComponent(termin.id)}`, download: 'halora-termin.ics' },
        zeichen('uhr'),
        t.kalender,
      ),
    ),
    w ? null : verschieben(ctx, termin, nr),
    termin.ablauf ? [h('h3', { klasse: 'termin-zwischen' }, t.ablauf), h('p', null, termin.ablauf)] : null,
    vorbereitung(t, termin.vorbereitung ?? []),
  )
}

/**
 * Karten «Ihr Termin» für die Startseite. Leer, wenn kein Termin ansteht.
 * @param {any} ctx
 * @returns {Node[]}
 */
export function terminKarten(ctx) {
  return (ctx.sicht.termine ?? []).map((termin, nr) => terminKarte(ctx, termin, nr))
}
