// Anfragen mit festem Zweck: Termin vor Ort zu einem Richtpreis (die Richtofferte ist nicht bestellbar) und
// «Weitere Leistungen» für bestehende Kundinnen und Kunden. Beides kommt bei Halora als Nachricht mit genau einer
// Aufgabe an. Jede Anfrage bekommt im Gerät eine Kennung: Zweimal gesendet bleibt sie eine Anfrage.

import { ruf } from './api.js'
import { adresse, h, karte, marke, tagKurz, tagLang, zeichen } from './bausteine.js'
import { anliegenKarte } from './anliegen.js'
import { bildZu } from './bilder.js'
import { fuelle } from './texte.js'

const MERK = 'mh-anfrage'
const LAENGE = 500
/** Der Satz nach dem Senden einer Leistungs-Anfrage. Er steht einmal über dem Formular. */
let dank = ''

/** Kennung der Anfrage zu einem Schlüssel (Fassung oder «leistung»). Sie bleibt gleich, bis die Anfrage angekommen ist. */
function kennung(schluessel, neu = false) {
  let alle = {}
  try {
    alle = JSON.parse(sessionStorage.getItem(MERK) ?? '{}') ?? {}
  } catch {
    // Kein Speicher (privates Fenster): Die Kennung gilt dann, solange die Seite offen ist.
  }
  if (neu || typeof alle[schluessel] !== 'string') alle[schluessel] = crypto.randomUUID()
  try {
    sessionStorage.setItem(MERK, JSON.stringify(alle))
  } catch {
    // siehe oben
  }
  return alle[schluessel]
}

/** Satz zu einer Ablehnung des Servers. */
function grund(ctx, r) {
  const g = ctx.t.anfrage.gruende
  if (r.status === 0) return g.verbindung
  if (r.status === 429) return g.gebremst
  if (r.status === 404) return g.dokument
  if (r.daten.fehler === 'leistung') return g.leistung
  if (r.daten.fehler === 'text') return g.text
  return ctx.fehlerText(r)
}

/** Textfeld für die Bemerkung mit Zähler ab vier Fünfteln. */
function bemerkungFeld(ctx, id, marke_, hilfe) {
  const t = ctx.t.anfrage
  const text = h('textarea', { id, rows: 3, maxlength: LAENGE, 'aria-describedby': `${id}-hilfe ${id}-zaehler` })
  const zaehler = h('p', { klasse: 'leise zaehler', id: `${id}-zaehler`, 'aria-live': 'polite' })
  text.addEventListener('input', () => {
    const n = text.value.length
    zaehler.textContent = n >= LAENGE * 0.8 ? fuelle(t.zeichen, { n, max: LAENGE }) : ''
  })
  const feld = h(
    'div',
    { klasse: 'feld' },
    h('label', { for: id }, marke_),
    text,
    h('p', { klasse: 'leise', id: `${id}-hilfe` }, hilfe),
    zaehler,
  )
  return { feld, text }
}

/**
 * Der Richtpreis zu einem Vorhaben: die jüngste freigegebene Fassung einer Richtofferte, sonst null.
 * @param {any} ctx
 * @param {string} [offerteId] ohne Angabe: irgendein Richtpreis
 */
export function richtpreisZu(ctx, offerteId) {
  return (
    (ctx.sicht.dokumente ?? [])
      .filter((d) => d.richtpreis && (!offerteId || d.offerte_id === offerteId))
      .sort((a, b) => (b.fassung ?? 0) - (a.fassung ?? 0))[0] ?? null
  )
}

/**
 * Knopf «Termin anfragen» zu einem Richtpreis, oder die Marke «Termin angefragt am …», solange die Anfrage läuft.
 * @param {any} ctx
 * @param {any} d Dokument (Richtpreis)
 * @param {string} [klasse] Klassen des Knopfs
 */
export function terminKnopf(ctx, d, klasse = 'knopf haupt klein') {
  const t = ctx.t.anfrage.richtpreis
  const a = d.termin_anfrage
  if (a?.offen) return marke(fuelle(t.angefragt, { tag: tagKurz(a.am) }), 'laeuft')
  return h('a', { klasse, href: `#anfrage/${d.id}` }, zeichen('uhr'), t.termin)
}

/** Seite «Termin anfragen» zu einem Richtpreis. */
function terminSeite(ctx, d) {
  const t = ctx.t.anfrage
  const zurueck = h('a', { klasse: 'knopf', href: '#unterlagen' }, zeichen('datei'), t.termin.zurueck)
  const a = d.termin_anfrage
  if (a?.offen) {
    const tag = tagLang(a.rueckmeldung_bis, ctx.sprache)
    const spaet = a.rueckmeldung_bis && new Date(a.rueckmeldung_bis) < new Date(new Date().toDateString())
    return karte(
      '',
      { id: 'anfrage' },
      h('p', { klasse: 'leise' }, fuelle(t.termin.zu, { titel: d.titel ?? '' })),
      h(
        'p',
        { klasse: `notiz ${spaet ? 'ernst' : 'gut'}`, role: 'status', id: 'n-dank' },
        tag ? fuelle(spaet ? t.termin.verzug : t.termin.daBis, { tag }) : t.termin.da,
      ),
      zurueck,
    )
  }
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const { feld, text } = bemerkungFeld(ctx, 'n-wann', t.termin.wann, t.termin.wannHilfe)
  const senden = h('button', { type: 'submit', klasse: 'knopf haupt' }, zeichen('uhr'), t.termin.senden)
  const formular = h(
    'form',
    { novalidate: true },
    feld,
    meldung,
    h('div', { klasse: 'zeile-knoepfe' }, senden, zurueck),
  )
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    senden.disabled = true
    senden.textContent = t.sendet
    meldung.textContent = ''
    const r = await ruf('anfrage', {
      id: kennung(d.id),
      zweck: 'termin',
      text: text.value.trim(),
      fassung: d.id,
    })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status !== 200) {
      meldung.textContent = grund(ctx, r)
      senden.textContent = t.nochmal
      senden.disabled = false
      return
    }
    // Die Seite zeichnet sich neu und zeigt dann, dass die Anfrage bei uns ist (auch nach einem Neuladen).
    await ctx.neuLaden()
  })
  return karte(
    '',
    { id: 'anfrage' },
    h('p', { klasse: 'notiz gold' }, h('span', null, fuelle(t.termin.zu, { titel: d.titel ?? '' }))),
    h('p', null, t.termin.text),
    formular,
  )
}

/** Seite «Weitere Leistungen anfragen». */
function leistungSeite(ctx) {
  const t = ctx.t.anfrage
  const liste = ctx.sicht.leistungen ?? []
  const gesagt = dank
  dank = ''
  const bestaetigt = gesagt ? h('p', { klasse: 'notiz gut', role: 'status', id: 'n-dank' }, gesagt) : null
  if (!liste.length) return karte('', { id: 'anfrage' }, bestaetigt, h('p', null, t.leistung.leer))
  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const kaesten = liste.map((l) => ({ k: l.k, feld: h('input', { type: 'checkbox', name: 'n-leistung', value: l.k }) }))
  // Jede Leistung als Bildkachel. Fehlt zu einer Leistung ein Bild, bleibt die ganze Liste schlicht (nie halb und halb).
  const bilder = liste.map((l) => bildZu(l.k, l.name).gross)
  const mitBild = bilder.every(Boolean)
  const wahl = h(
    'fieldset',
    { klasse: mitBild ? 'wahl bilder' : 'wahl' },
    h('legend', null, t.leistung.welche),
    liste.map((l, i) =>
      h(
        'label',
        null,
        kaesten[i].feld,
        mitBild
          ? h(
              'span',
              null,
              h('img', { src: bilder[i], alt: '', loading: 'lazy', width: 960, height: 640 }),
              h('b', null, l.name),
            )
          : h('span', null, l.name),
      ),
    ),
  )
  wahl.addEventListener('change', () => {
    if (meldung.textContent === t.leistung.keine) meldung.textContent = ''
  })
  const haeuser = ctx.sicht.gebaeude ?? []
  const haus = h(
    'select',
    { id: 'n-haus' },
    haeuser.map((g) => h('option', { value: g.id }, adresse(g))),
  )
  const hausFeld =
    haeuser.length > 1 ? h('div', { klasse: 'feld' }, h('label', { for: 'n-haus' }, t.leistung.haus), haus) : null
  const { feld, text } = bemerkungFeld(ctx, 'n-bemerkung', t.leistung.bemerkung, t.leistung.bemerkungHilfe)
  const senden = h('button', { type: 'submit', klasse: 'knopf haupt' }, t.leistung.senden)
  const formular = h('form', { novalidate: true }, wahl, hausFeld, feld, meldung, senden)
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    const gewaehlt = kaesten.filter((x) => x.feld.checked).map((x) => x.k)
    if (!gewaehlt.length) return ((meldung.textContent = t.leistung.keine), kaesten[0].feld.focus())
    senden.disabled = true
    senden.textContent = t.sendet
    meldung.textContent = ''
    const r = await ruf('anfrage', {
      id: kennung('leistung'),
      zweck: 'leistung',
      text: text.value.trim(),
      objekt: haeuser.length ? haus.value || haeuser[0].id : null,
      leistungen: gewaehlt,
    })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status !== 200) {
      // Dieselbe Kennung bleibt: Ein zweiter Versuch ist für die Datenbank dieselbe Anfrage.
      meldung.textContent = grund(ctx, r)
      senden.textContent = t.nochmal
      senden.disabled = false
      return
    }
    // Die nächste Anfrage ist eine neue.
    kennung('leistung', true)
    const bis = tagLang(r.daten.rueckmeldung_bis, ctx.sprache)
    dank = bis ? fuelle(t.leistung.dankBis, { tag: bis }) : t.leistung.dank
    await ctx.neuLaden()
  })
  // Nach dem Senden steht die Bestätigung allein da; das Formular für eine weitere Anfrage klappt auf Wunsch auf.
  if (bestaetigt)
    return karte(
      '',
      { id: 'anfrage' },
      bestaetigt,
      h('details', { klasse: 'mehr' }, h('summary', null, t.leistung.weitere), h('p', null, t.leistung.text), formular),
    )
  return karte('', { id: 'anfrage' }, h('p', null, t.leistung.text), formular)
}

/**
 * Kleine Karte «Weitere Leistungen» für Start und Anlage. Ohne Liste aus der Datenbank gibt es sie nicht.
 * @param {any} ctx
 * @returns {HTMLElement | null}
 */
export function leistungKarte(ctx) {
  const t = ctx.t.anfrage.leistung
  const liste = ctx.sicht.leistungen ?? []
  if (!liste.length) return null
  // Ein Streifen kleiner Bilder zeigt, worum es geht. Die Namen stehen auf der Seite dahinter.
  const bilder = [...new Set(liste.map((l) => bildZu(l.k, l.name).datei).filter(Boolean))].slice(0, 4)
  const streifen =
    bilder.length > 1
      ? h(
          'div',
          { klasse: 'bild-streifen', 'aria-hidden': 'true' },
          bilder.map((b) => h('img', { src: b, alt: '', loading: 'lazy', width: 240, height: 240 })),
        )
      : null
  return h(
    'section',
    { klasse: streifen ? 'karte leistungen mit-streifen' : 'karte leistungen' },
    streifen,
    h(
      'div',
      { klasse: 'karten-inhalt' },
      h('h2', { klasse: 'karten-titel' }, t.kurz),
      h('p', { klasse: 'leise' }, t.satz),
      h('a', { klasse: 'knopf', href: '#anfrage/leistung' }, zeichen('plus'), t.titel),
    ),
  )
}

/**
 * Seite «Anfrage»: «#anfrage/<Fassung>» = Termin zu diesem Richtpreis, sonst «Weitere Leistungen».
 * @param {any} ctx
 * @param {string} [teil]
 * @returns {Node[]}
 */
export function zeigeAnfrage(ctx, teil = '') {
  const t = ctx.t.anfrage
  if (teil && teil !== 'leistung') {
    const d = (ctx.sicht.dokumente ?? []).find((x) => x.id === teil && x.richtpreis)
    return [
      h('h1', { klasse: 'seitentitel' }, t.termin.titel),
      d
        ? terminSeite(ctx, d)
        : h(
            'section',
            { klasse: 'karte' },
            h('p', null, t.termin.fehlt),
            h('a', { klasse: 'knopf', href: '#unterlagen' }, zeichen('datei'), t.termin.zurueck),
          ),
    ]
  }
  return [
    h('h1', { klasse: 'seitentitel' }, t.leistung.titel),
    leistungSeite(ctx),
    anliegenKarte(ctx, { kurz: true }),
  ].filter(Boolean)
}
