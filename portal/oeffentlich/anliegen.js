// Fragen und Meldungen an Halora: Frage, Nachricht, Störung oder Mangel. Jede Meldung bekommt hier im Gerät eine
// Kennung, bevor sie gesendet wird. Kommt sie zweimal an (Doppelklick, Funkloch, zweites Gerät), erkennt die
// Datenbank sie daran und legt nichts doppelt an.

import { ruf } from './api.js'
import { adresse, dp, h, karte, tagLang } from './bausteine.js'
import { fotoFeld } from './anliegenFotos.js'
import { anliegenListe } from './anliegenListe.js'
import { fuelle } from './texte.js'

const MERK = 'mh_entwurf'
const LAENGE = 2000
/** Der Satz nach dem Senden. Er steht einmal über dem Formular, bis die Seite neu gezeichnet wird. */
let dank = ''

/** Angefangene Meldung aus dem Gerät lesen: So bleibt nach einem Neuladen derselbe Text mit derselben Kennung. */
function lese() {
  try {
    const e = JSON.parse(sessionStorage.getItem(MERK) ?? 'null')
    return e && typeof e.id === 'string' && typeof e.text === 'string' ? e : null
  } catch {
    return null
  }
}

/** Angefangene Meldung merken oder (ohne Wert) vergessen. Ohne Speicher gilt sie nur bis zum Neuladen. */
function merke(entwurf) {
  try {
    if (entwurf) sessionStorage.setItem(MERK, JSON.stringify(entwurf))
    else sessionStorage.removeItem(MERK)
  } catch {
    // Privater Modus ohne Speicher: kein Fehler für die Kundin.
  }
}

/** Was die Person an welchem Gebäude melden darf. Das entscheidet die Datenbank, hier wird nur angezeigt. */
function erlaubt(sicht, art) {
  const ids = (sicht.melden ?? []).filter((m) => m[art]).map((m) => m.objekt_id)
  return (sicht.gebaeude ?? []).filter((g) => ids.includes(g.id))
}

/** Satz zu einer Ablehnung des Servers. */
function grund(ctx, r) {
  const g = ctx.t.anliegen.gruende
  if (r.status === 0) return g.verbindung
  if (r.status === 429) return g.gebremst
  if (r.status === 403) return g.berechtigung
  if (r.status === 400 && r.daten.fehler === 'text') return g.text
  if (r.status === 404 && r.daten.fehler === 'dokument') return g.dokument
  return ctx.fehlerText(r)
}

/**
 * Worauf sich eine Frage bezieht, in Worten: «Frage zum Projekt: Solaranlage» oder «Frage zur Rechnung RE-2027-0031».
 * So weiss unsere Antwort-Person ohne Rückfrage, was gemeint ist. Ohne Kennung bleibt es beim Thema allein.
 */
function themaText(ctx, thema, id) {
  const t = ctx.t.anliegen
  if (thema === 'projekt') {
    const alle = ctx.sicht.projekte ?? []
    const p = alle.find((x) => x.id === id) ?? (alle.length === 1 ? alle[0] : null)
    return p?.titel ? `${t.themen.projekt}${dp(ctx.sprache)}${p.titel}` : t.themen.projekt
  }
  const rechnungen = [
    ...(ctx.sicht.zahlungen ?? []).flatMap((z) => z.raten ?? []).map((r) => r.rechnung),
    ...(ctx.sicht.rechnungen ?? []),
  ]
  const r = rechnungen.find((x) => x?.id === id)
  return r?.nummer ? fuelle(t.zuRechnung, { nr: r.nummer }) : t.themen.rechnung
}

/**
 * Formular «Wie können wir helfen?».
 * @param {any} ctx
 * @param {string} fassung Kennung eines Dokuments, wenn die Frage dazu gehört, sonst leer
 * @returns {HTMLElement}
 */
export function anliegenFormular(ctx, fassung) {
  const t = ctx.t.anliegen
  const dokument = (ctx.sicht.dokumente ?? []).find((d) => d.id === fassung) ?? null
  const arten = ['nachricht', 'stoerung', 'mangel'].filter((a) => a === 'nachricht' || erlaubt(ctx.sicht, a).length)
  const alt = lese()
  // «Störung melden» bei der Anlage führt direkt zur Störung; «Frage zum Projekt» sagt uns, worum es geht.
  const gewuenscht = !dokument && arten.includes(fassung) ? fassung : ''
  // «projekt:<id>» oder «rechnung:<id>»: die Frage gehört zu genau diesem Projekt oder dieser Rechnung.
  const [themaName, themaId = ''] = String(fassung).split(':')
  const thema = !dokument && Object.hasOwn(t.themen, themaName) ? themaName : ''
  const bezug = thema ? themaText(ctx, thema, themaId) : ''
  const entwurf = {
    id: alt?.id ?? crypto.randomUUID(),
    wahl: gewuenscht || (!dokument && !thema && arten.includes(alt?.wahl) ? alt.wahl : 'nachricht'),
    text: alt?.text ?? '',
    objekt: alt?.objekt ?? '',
  }
  /** Zeile, die unserer Antwort-Person sagt, von welcher Seite die Frage kommt. Sie zählt zur Länge. */
  const vorspann = thema ? `${bezug}\n` : ''
  const platz = LAENGE - vorspann.length

  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const hilfe = h('p', { klasse: 'leise', id: 'a-hilfe' })
  const gefahr = h('p', { klasse: 'notiz ernst' }, t.gefahr)
  const marke = h('label', { for: 'a-text' })
  const text = h('textarea', { id: 'a-text', rows: 5, maxlength: platz, 'aria-describedby': 'a-hilfe a-zaehler' })
  text.value = entwurf.text.slice(0, platz)
  const zaehler = h('p', { klasse: 'leise zaehler', id: 'a-zaehler', 'aria-live': 'polite' })
  /** Ab vier Fünfteln zeigt die Seite, wie viel Platz bleibt; an der Grenze sagt sie, was zu tun ist. */
  const zaehle = () => {
    const n = text.value.length
    zaehler.textContent =
      n >= platz ? fuelle(t.voll, { max: platz }) : n >= platz * 0.8 ? fuelle(t.zeichen, { n, max: platz }) : ''
    zaehler.classList.toggle('ernst', n >= platz)
  }
  zaehle()
  const haus = h('select', { id: 'a-haus' })
  const hausFeld = h('div', { klasse: 'feld' }, h('label', { for: 'a-haus' }, t.gebaeude), haus)
  const senden = h('button', { type: 'submit', klasse: 'knopf haupt' }, t.senden)
  // Fotos gehören nur zu Störung und Mangel; dort helfen sie der Technik am meisten.
  const fotos = fotoFeld(ctx)

  /** Passt Beschriftung, Hinweis und Gebäudewahl an die gewählte Art an. */
  const stelleEin = () => {
    marke.textContent = t.feld[entwurf.wahl]
    hilfe.textContent = t.hilfe[entwurf.wahl]
    gefahr.hidden = entwurf.wahl !== 'stoerung'
    const haeuser = entwurf.wahl === 'nachricht' ? [] : erlaubt(ctx.sicht, entwurf.wahl)
    if (!haeuser.some((g) => g.id === entwurf.objekt)) entwurf.objekt = haeuser[0]?.id ?? ''
    haus.replaceChildren(
      ...haeuser.map((g) => h('option', { value: g.id, selected: g.id === entwurf.objekt }, adresse(g))),
    )
    hausFeld.hidden = haeuser.length < 2
    if (fotos.element) fotos.element.hidden = entwurf.wahl === 'nachricht' || Boolean(dokument)
  }
  stelleEin()

  const wahl =
    arten.length > 1 && !dokument
      ? h(
          'fieldset',
          { klasse: 'wahl' },
          h('legend', null, t.worum),
          arten.map((a) =>
            h(
              'label',
              null,
              h('input', {
                type: 'radio',
                name: 'a-art',
                value: a,
                checked: a === entwurf.wahl,
                onchange: () => {
                  entwurf.wahl = a
                  stelleEin()
                  merke(entwurf)
                },
              }),
              h('span', null, t.arten[a]),
            ),
          ),
        )
      : null
  text.addEventListener('input', () => {
    zaehle()
    // Der Hinweis «Bitte schreiben Sie uns kurz …» gilt nur, solange nichts dasteht.
    if (meldung.textContent === t.gruende.leer && text.value.trim().length >= 2) meldung.textContent = ''
    entwurf.text = text.value
    merke(entwurf.text.trim() ? entwurf : null)
  })
  haus.addEventListener('change', () => {
    entwurf.objekt = haus.value
    merke(entwurf)
  })

  const formular = h(
    'form',
    { novalidate: true },
    dokument
      ? h(
          'p',
          { klasse: 'notiz gold' },
          h(
            'span',
            null,
            fuelle(t.zuDokument, { titel: dokument.titel ?? '' }),
            ' ',
            h('a', { href: '#hilfe' }, t.ohneDokument),
          ),
        )
      : null,
    thema
      ? h(
          'p',
          { klasse: 'notiz gold' },
          h('span', null, fuelle(t.zuThema, { thema: bezug }), ' ', h('a', { href: '#hilfe' }, t.ohneBezug)),
        )
      : null,
    wahl,
    gefahr,
    hausFeld,
    h('div', { klasse: 'feld' }, marke, text, hilfe, zaehler),
    fotos.element,
    meldung,
    senden,
  )
  formular.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (senden.disabled) return
    const inhalt = text.value.trim()
    if (inhalt.length < 2) return ((meldung.textContent = t.gruende.leer), text.focus())
    senden.disabled = true
    senden.textContent = t.sendet
    meldung.textContent = ''
    merke({ ...entwurf, text: inhalt })
    const r = await ruf('anliegen', {
      id: entwurf.id,
      was: dokument ? 'frage' : entwurf.wahl,
      text: vorspann + inhalt,
      objekt: dokument || entwurf.wahl === 'nachricht' ? null : entwurf.objekt || null,
      fassung: dokument?.id ?? null,
    })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status !== 200) {
      // Dieselbe Kennung bleibt: Ein zweiter Versuch ist für die Datenbank dieselbe Meldung.
      meldung.textContent = grund(ctx, r)
      senden.textContent = t.nochmal
      senden.disabled = false
      return
    }
    merke(null)
    // Die Meldung ist angekommen. Erst jetzt die Fotos: Gelingt eines nicht, steht das im Dank, die Meldung gilt.
    let zuFotos = ''
    if (entwurf.wahl !== 'nachricht' && !dokument) {
      senden.textContent = t.fotosSenden
      const f = await fotos.sende(entwurf.id, entwurf.objekt)
      if (f.abgelaufen) return ctx.abgelaufen()
      zuFotos = f.fehler
        ? t.fotoFehler
        : f.ok === 1
          ? t.fotoDank.eins
          : f.ok
            ? fuelle(t.fotoDank.mehr, { n: f.ok })
            : ''
    }
    const bis = tagLang(r.daten.rueckmeldung_bis, ctx.sprache)
    const telefon = ctx.sicht.kontakt?.telefon
    dank = [
      bis ? fuelle(t.dankBis, { tag: bis }) : t.dank,
      r.daten.nummer ? fuelle(t.dankNummer, { nummer: r.daten.nummer }) : '',
      zuFotos,
      // Eine Störung kann eilen: die Nummer für Dringendes steht gleich in der Bestätigung.
      entwurf.wahl === 'stoerung' && telefon ? fuelle(t.dankDringend, { telefon }) : '',
    ]
      .filter(Boolean)
      .join(' ')
    if (location.hash !== '#hilfe') history.replaceState(null, '', '#hilfe')
    await ctx.neuLaden()
  })

  const gesagt = dank
  dank = ''
  return karte(
    t.titel,
    { id: 'anliegen' },
    gesagt ? h('p', { klasse: 'notiz gut', role: 'status', id: 'a-dank' }, gesagt) : null,
    formular,
  )
}

/**
 * Karte «Ihre Fragen und Meldungen».
 * @param {any} ctx
 * @param {{ kurz?: boolean }} [wie] kurz = nur was noch läuft oder beantwortet ist, höchstens drei (für die Startseite)
 * @returns {HTMLElement | null}
 */
export function anliegenKarte(ctx, wie = {}) {
  const t = ctx.t.anliegen
  const alle = ctx.sicht.anliegen ?? []
  const jung = (a) => [a.am ?? '', a.beantwortet_am ?? ''].sort().at(-1)
  const liste = wie.kurz
    ? alle
        .filter((a) => a.stand !== 'erledigt')
        .sort((a, b) => (jung(a) < jung(b) ? 1 : -1))
        .slice(0, 3)
    : alle
  if (wie.kurz && !liste.length) return null
  return karte(
    t.liste,
    { klasse: 'karte meldungen' },
    liste.length ? anliegenListe(ctx, liste, wie.kurz === true) : h('p', { klasse: 'leise' }, t.leer),
    wie.kurz ? h('a', { klasse: 'knopf klein', href: '#hilfe' }, t.alle) : null,
  )
}
