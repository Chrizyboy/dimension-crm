// Seite «Offerte zusammenstellen»: Die Kundin sieht, was sie zur Offerte dazu wählen kann und was es kostet. Hat der
// Berater es freigeschaltet, entsteht aus der Auswahl gleich der Werkvertrag zum Unterschreiben; sonst geht die
// Auswahl als Wunsch an Halora. Wählbar ist nur, was in der Offerte als Option steht; Namen, Preise und was
// zusammengeht, kommen aus der Datenbank. Die Seite zählt nur die gelieferten Preise zusammen. Gültig ist, was die
// Datenbank beim Senden prüft und rechnet.

import { ruf } from './api.js'
import { chf, h, karte, marke, spalten, tagKurz, tagLang, zeichen } from './bausteine.js'
import { bildKachel, bildKarte, bildQuellen, bildZu, vorhabenBild } from './bilder.js'
import { hausSzene, merkmale, optionenBilder, variantenMerkmale } from './bildWahl.js'
import { fehlt, gleich, schalte, summe } from './offerteWahl.js'
import { fuelle } from './texte.js'
import { oeffneDokument } from './unterlagen.js'
import { gewaehlteVariante } from './varianten.js'

const MERK = 'mh_wahl'
/** Ein Satz, der nach dem Senden oder Neuladen einmal über der Auswahl steht: [Text, Ton]. */
let nachricht = null

/** Angefangene Auswahl aus dem Gerät: So bleibt sie nach einem Neuladen stehen, mit derselben Kennung. */
function lese(fassung) {
  try {
    const e = JSON.parse(sessionStorage.getItem(MERK) ?? 'null')
    return e && e.fassung === fassung && typeof e.id === 'string' && Array.isArray(e.auswahl) ? e : null
  } catch {
    return null
  }
}

/** Auswahl merken oder (ohne Wert) vergessen. Ohne Speicher gilt sie nur bis zum Neuladen. */
function merke(entwurf) {
  try {
    if (entwurf) sessionStorage.setItem(MERK, JSON.stringify(entwurf))
    else sessionStorage.removeItem(MERK)
  } catch {
    // Privater Modus ohne Speicher: kein Fehler für die Kundin.
  }
}

/** Eine gemerkte Auswahl gilt nur, soweit sie mit den heutigen Regeln noch geht. */
function gueltig(optionen, liste) {
  let s = new Set()
  // Zweimal: beim ersten Durchgang kann etwas noch gesperrt sein, dessen Stütze erst danach kommt.
  for (let lauf = 0; lauf < 2; lauf++) for (const k of liste) if (!s.has(k)) s = schalte(optionen, s, k).gewaehlt
  return s
}

/** «A, B und C» */
function reihe(namen, wort) {
  return namen.length > 1 ? `${namen.slice(0, -1).join(', ')}${wort}${namen.at(-1)}` : (namen[0] ?? '')
}

/** Menge nur, wenn sie etwas sagt: «2 St.» ja, «1 St.» nein. */
function menge(o) {
  return Number(o.menge) > 1 ? ` · ${o.menge} ${o.einheit ?? ''}`.trimEnd() : ''
}

/**
 * Seite «Offerte».
 * @param {any} ctx
 * @param {string} teil Kennung der Fassung aus der Adresse, sonst die neueste
 * @returns {Node[]}
 */
export function zeigeOfferte(ctx, teil) {
  const t = ctx.t.offerte
  const alle = ctx.sicht.wahl ?? []
  const w = alle.find((x) => x.fassung_id === teil) ?? alle[0]
  if (!w)
    return [
      h('h1', { klasse: 'seitentitel' }, t.titel),
      h(
        'section',
        { klasse: 'karte' },
        h('p', { klasse: 'satz' }, t.leer),
        h('a', { klasse: 'knopf', href: '#unterlagen' }, zeichen('ordner'), t.zuUnterlagen),
      ),
    ]

  const optionen = w.optionen ?? []
  const variante = gewaehlteVariante(ctx, w.fassung_id)
  const name = (k) => optionen.find((o) => o.k === k)?.name ?? ''
  const offen = w.wunsch?.offen ? w.wunsch : null
  /** Namen einer Auswahl in der Reihenfolge der Offerte, oder «ohne Zusätze». */
  const namenVon = (liste) => {
    const namen = optionen.filter((o) => (liste ?? []).includes(o.k)).map((o) => o.name)
    return namen.length ? reihe(namen, t.und) : t.ohneZusatz
  }
  const beantwortet = w.wunsch && !w.wunsch.offen && w.wunsch.antwort ? w.wunsch : null
  const gesendet = gueltig(optionen, offen?.auswahl ?? [])

  // ---------- Werkvertrag aus der Auswahl ----------
  // `v` sagt die Datenbank: ob aus der Auswahl ein Werkvertrag entstehen darf und ob schon einer bereitliegt.
  const tv = t.vertrag
  const v = w.vertrag ?? null
  const unterschrieben = v?.stand === 'unterzeichnet'
  /** Eine Fassung liegt zum Unterschreiben bereit. */
  const bereit = v?.fassung_id && !unterschrieben ? v : null
  /** Ändern geht nicht mehr: unterschrieben, oder es fehlt nur noch eine weitere Unterschrift. */
  const fest = !!v && !v.moeglich && (unterschrieben || !!bereit)
  /** Ohne Erlaubnis und ohne Fassung bleibt es beim Wunsch an Halora. */
  const mitVertrag = !!v && (v.moeglich || fest)
  const imVertrag = new Set(v?.fassung_id ? (v.auswahl ?? []) : [])

  const entwurf = fest ? null : lese(w.fassung_id)
  let gewaehlt = entwurf
    ? gueltig(optionen, entwurf.auswahl)
    : new Set(mitVertrag && v.fassung_id ? imVertrag : gesendet)
  const kennung = entwurf?.id ?? crypto.randomUUID()

  const meldung = h('p', { klasse: 'meldung', role: 'alert' })
  const hinweis = h('p', { klasse: 'baustein-folge', role: 'status' })
  const einmal = nachricht
  nachricht = null

  // ---------- Die Bilder ----------
  // Jede Option hat ihr eigenes Bild. Das grosse Bild zeigt bei einer Solaranlage das Haus, wie es offeriert ist,
  // und folgt der Auswahl; Wärmepumpe, Klima und Dach behalten das Bild ihres Themas.
  const bilder = optionenBilder(optionen.map((o) => o.name))
  const liste = (ctx.sicht.varianten ?? []).find((x) => x.fassung_id === w.fassung_id)?.liste ?? []
  const wieOfferiert = variante
    ? variantenMerkmale(liste)[liste.findIndex((x) => x.k === variante.k)]
    : { ...merkmale(w.titel), gross: false }
  const szene =
    wieOfferiert && !['waermepumpe', 'klima', 'dach'].includes(bildZu(w.titel).art ?? '')
      ? hausSzene(wieOfferiert, ctx.t.beispielbild)
      : null

  // ---------- Die Bausteine ----------
  const zeilen = optionen.map((o, i) => {
    // Der Name fürs Vorlesen ist Komponente und Preis; Empfehlung und Grund einer Sperre folgen als Beschreibung.
    const empfohlen = o.empfohlen ? marke(t.empfohlen, 'laeuft') : null
    if (empfohlen) empfohlen.id = `baustein-e-${i}`
    const kasten = h('input', {
      type: 'checkbox',
      'aria-labelledby': `baustein-n-${i} baustein-p-${i}`,
      'aria-describedby': `${empfohlen ? `baustein-e-${i} ` : ''}baustein-h-${i}`,
    })
    const zeichenFeld = h('span', { klasse: 'baustein-haken', 'aria-hidden': 'true' })
    const grund = h('small', { id: `baustein-h-${i}`, klasse: 'baustein-hinweis' })
    const bild = bilder[i]
    const label = h(
      'label',
      { klasse: 'baustein mit-bild' },
      kasten,
      zeichenFeld,
      bildKachel(bild),
      h(
        'span',
        { klasse: 'baustein-text' },
        h('strong', { id: `baustein-n-${i}` }, o.name, menge(o)),
        empfohlen,
        grund,
      ),
      h('span', { id: `baustein-p-${i}`, klasse: 'baustein-preis' }, `+ ${chf(o.preis_inkl_rappen)}`),
    )
    kasten.addEventListener('change', () => {
      const r = schalte(optionen, gewaehlt, o.k)
      if (!r.gesperrt) {
        gewaehlt = r.gewaehlt
        const folgen = []
        if (r.ersetzt.length) folgen.push(fuelle(t.ersetzt, { neu: o.name, alt: reihe(r.ersetzt.map(name), t.und) }))
        if (r.entfaellt.length)
          folgen.push(
            fuelle(r.entfaellt.length > 1 ? t.entfallen : t.entfaellt, { namen: reihe(r.entfaellt.map(name), t.und) }),
          )
        hinweis.textContent = folgen.join(' ')
        merke({ fassung: w.fassung_id, id: kennung, auswahl: [...gewaehlt], bemerkung: bemerkung.value })
      }
      zeige()
    })
    return { o, kasten, zeichenFeld, grund, label, bild }
  })

  // ---------- Die Zusammenfassung ----------
  const rechnung = h('ul', { klasse: 'rechnung' })
  const preis = h('strong', null)
  const preisWort = h('span', null)
  const leistePreis = h('strong', null)
  const leisteWort = h('small', null)
  const bemerkung = h('textarea', { id: 'o-bemerkung', rows: 2, maxlength: 500, 'aria-describedby': 'o-zaehler' })
  bemerkung.value = entwurf?.bemerkung ?? ''
  // Wie bei den Nachrichten: Ab vier Fünfteln steht da, wie viel Platz bleibt, damit nichts still abgeschnitten wird.
  const zaehler = h('p', { klasse: 'leise zaehler', id: 'o-zaehler', 'aria-live': 'polite' })
  const zaehle = () => {
    const n = bemerkung.value.length
    zaehler.textContent = n >= 400 ? fuelle(ctx.t.anliegen.zeichen, { n, max: 500 }) : ''
    zaehler.classList.toggle('ernst', n >= 500)
  }
  zaehle()
  bemerkung.addEventListener('input', () => {
    zaehle()
    merke({ fassung: w.fassung_id, id: kennung, auswahl: [...gewaehlt], bemerkung: bemerkung.value })
  })
  const senden = h('button', { type: 'button', klasse: 'knopf haupt voll' }, offen ? t.aendern : t.senden)
  // Liegt der Vertrag mit genau dieser Auswahl schon bereit, führt der Knopf direkt zur Unterschrift.
  const zumVertrag = v?.fassung_id
    ? h(
        'a',
        { klasse: `knopf voll ${fest ? 'dunkel' : 'haupt'}`, href: `#vertrag/${v.fassung_id}` },
        zeichen(fest ? 'datei' : 'stift'),
        unterschrieben ? tv.ansehen : bereit && v.moeglich ? tv.zumVertrag : tv.ansehen,
      )
    : null
  const satz = Number(w.mwst).toLocaleString(ctx.sprache === 'fr' ? 'fr-CH' : 'de-CH')
  const bemerkungFeld = h(
    'div',
    { klasse: 'feld' },
    h('label', { for: 'o-bemerkung' }, mitVertrag ? tv.bemerkung : t.bemerkung),
    bemerkung,
    zaehler,
  )
  const fuss = h('p', { klasse: 'leise' }, mitVertrag ? '' : t.unverbindlich)

  /** Bringt alles, was von der Auswahl abhängt, auf den Stand. Die Kästchen bleiben dieselben (Fokus bleibt). */
  function zeige() {
    for (const z of zeilen) {
      const an = gewaehlt.has(z.o.k)
      const noetig = an ? [] : fehlt(z.o, gewaehlt)
      const weicht = an ? [] : (z.o.nicht_mit ?? []).filter((k) => gewaehlt.has(k))
      z.kasten.checked = an
      z.kasten.disabled = fest || noetig.length > 0
      z.label.dataset.stand = an ? 'an' : noetig.length ? 'zu' : 'aus'
      z.zeichenFeld.replaceChildren(zeichen(noetig.length ? 'schloss' : 'haken'))
      z.grund.textContent = noetig.length
        ? fuelle(t.nurMit, { namen: reihe(noetig.map(name), t.oder) })
        : weicht.length
          ? fuelle(t.statt, { namen: reihe(weicht.map(name), t.und) })
          : ''
    }
    const zeile = (text, betrag) => h('li', null, h('span', null, text), h('span', { klasse: 'betrag' }, betrag))
    const dabei = optionen.filter((o) => gewaehlt.has(o.k))
    szene?.zeige(dabei.map((o) => o.name))
    rechnung.replaceChildren(
      zeile(t.wieGeschickt, chf(w.grund_inkl_rappen)),
      ...(dabei.length
        ? dabei.map((o) => zeile(o.name, `+ ${chf(o.preis_inkl_rappen)}`))
        : [h('li', { klasse: 'leise' }, t.nichts)]),
    )
    const neu = chf(summe(w.grund_inkl_rappen, optionen, gewaehlt))
    if (preis.textContent && preis.textContent !== neu) {
      // Der Preis rückt kurz nach, damit man sieht, dass er sich geändert hat.
      for (const p of [preis, leistePreis]) {
        delete p.dataset.neu
        void p.offsetWidth
        p.dataset.neu = ''
      }
    }
    preis.textContent = neu
    leistePreis.textContent = neu
    preisWort.textContent = unterschrieben ? tv.preisFertig : dabei.length ? t.neu : t.preis
    leisteWort.textContent = preisWort.textContent
    if (mitVertrag) {
      // Ein Vertrag ohne Zusätze ist auch einer: «so wie offeriert». Darum ist der Knopf nie gesperrt.
      const derselbe = !!v.fassung_id && gleich(gewaehlt, imVertrag)
      senden.hidden = fest || derselbe
      senden.disabled = false
      senden.textContent = bereit ? tv.neuErstellen : tv.erstellen
      if (zumVertrag) zumVertrag.hidden = !(fest || derselbe)
      // Liegt genau dieser Vertrag bereit, gibt es nichts mehr mitzugeben: Die Bemerkung ging beim Erstellen mit.
      bemerkungFeld.hidden = fest || derselbe
      fuss.textContent = fest
        ? ''
        : `${derselbe ? tv.hinweisBereit : tv.hinweis}${v.fuer_halora ? ` ${fuelle(tv.fuerUns, { name: v.fuer_halora })}` : ''}`
      return
    }
    // Senden lohnt sich nur, wenn es etwas zu sagen gibt: eine Auswahl, oder eine andere als die schon gesendete.
    senden.disabled = offen ? gleich(gewaehlt, gesendet) : gewaehlt.size === 0
  }

  /** Erstellt den Werkvertrag mit genau dieser Auswahl und führt zur Unterschrift. */
  async function erstelleVertrag() {
    senden.disabled = true
    senden.setAttribute('aria-busy', 'true')
    senden.textContent = tv.laeuft
    meldung.textContent = ''
    const r = await ruf('vertrag-erstellen', {
      id: kennung,
      fassung: w.fassung_id,
      auswahl: [...gewaehlt],
      bemerkung: bemerkung.value,
    })
    senden.removeAttribute('aria-busy')
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status === 200 && r.daten.ok && r.daten.fassung) {
      merke(null)
      // Der nächste Seitenwechsel holt den neuen Stand: Dort liegt der Vertrag zum Unterschreiben.
      ctx.veraltet()
      location.hash = `#vertrag/${r.daten.fassung}`
      return
    }
    // Offerte, Regeln oder Vertrag haben sich geändert: neuen Stand holen statt eine alte Auswahl zu zeigen.
    if ((r.status === 400 && r.daten.fehler === 'auswahl') || r.status === 409 || r.status === 404) {
      merke(null)
      nachricht = [
        r.status === 400
          ? t.gruende.auswahl
          : r.daten.fehler === 'vertrag_besteht'
            ? tv.gruende.besteht
            : t.gruende.geaendert,
        'ernst',
      ]
      return ctx.neuLaden()
    }
    meldung.textContent =
      r.status === 429
        ? ctx.t.anliegen.gruende.gebremst
        : r.status === 400 && r.daten.fehler === 'text'
          ? t.gruende.text
          : r.status === 500 || r.status === 502
            ? tv.gruende.technik
            : ctx.fehlerText(r)
    zeige()
  }

  senden.addEventListener('click', async () => {
    if (mitVertrag) return erstelleVertrag()
    senden.disabled = true
    meldung.textContent = ''
    const r = await ruf('offerte-wunsch', {
      id: kennung,
      fassung: w.fassung_id,
      auswahl: [...gewaehlt],
      bemerkung: bemerkung.value,
    })
    if (r.status === 401) return ctx.abgelaufen()
    if (r.status === 200 && r.daten.ok) {
      merke(null)
      nachricht = [t.dank, 'gut']
      return ctx.neuLaden()
    }
    // Die Offerte oder ihre Regeln haben sich geändert: neuen Stand holen statt eine alte Auswahl zu zeigen.
    if ((r.status === 400 && r.daten.fehler === 'auswahl') || r.status === 409 || r.status === 404) {
      merke(null)
      nachricht = [r.status === 400 ? t.gruende.auswahl : t.gruende.geaendert, 'ernst']
      return ctx.neuLaden()
    }
    meldung.textContent =
      r.status === 429
        ? ctx.t.anliegen.gruende.gebremst
        : r.status === 400 && r.daten.fehler === 'text'
          ? t.gruende.text
          : ctx.fehlerText(r)
    zeige()
  })

  const oeffnen = h(
    'button',
    {
      type: 'button',
      klasse: 'knopf klein',
      onclick: async () => {
        oeffnen.disabled = true
        meldung.textContent = await oeffneDokument(ctx, w.fassung_id)
        oeffnen.disabled = false
      },
    },
    zeichen('datei'),
    t.oeffnen,
  )
  const zusammenfassung = karte(
    t.auswahl,
    { klasse: 'karte offerte-summe' },
    einmal ? h('p', { klasse: `notiz ${einmal[1]}`, role: 'status' }, einmal[0]) : null,
    unterschrieben
      ? h('p', { klasse: 'notiz gut', role: 'status' }, zeichen('haken'), h('span', null, tv.unterschrieben))
      : bereit
        ? h(
            'p',
            { klasse: 'notiz gold', role: 'status' },
            zeichen('stift'),
            h(
              'span',
              null,
              fuelle(v.moeglich ? tv.bereit : tv.bereitWartet, { namen: namenVon(v.auswahl) }),
              v.moeglich ? ` ${tv.bereitAendern}` : '',
            ),
          )
        : null,
    offen
      ? h(
          'p',
          { klasse: 'notiz gold' },
          zeichen('uhr'),
          h(
            'span',
            null,
            fuelle(t.beiUns, { tag: tagKurz(offen.am), bis: tagLang(offen.rueckmeldung_bis, ctx.sprache) }),
            ' ',
            fuelle(t.gewuenscht, { namen: namenVon(offen.auswahl) }),
          ),
        )
      : null,
    beantwortet
      ? h(
          'div',
          { klasse: 'notiz gut offerte-antwort' },
          zeichen('brief'),
          h(
            'span',
            null,
            h(
              'strong',
              null,
              fuelle(t.antwort, { name: beantwortet.beantwortet_von ?? '', tag: tagKurz(beantwortet.beantwortet_am) }),
            ),
            h('br'),
            beantwortet.antwort,
            h('br'),
            h(
              'small',
              null,
              fuelle(t.ihrWunsch, { tag: tagKurz(beantwortet.am), namen: namenVon(beantwortet.auswahl) }),
            ),
          ),
        )
      : null,
    rechnung,
    h('p', { klasse: 'neu-preis' }, preisWort, preis),
    h('p', { klasse: 'leise mwst' }, fuelle(t.mwst, { satz })),
    bemerkungFeld,
    meldung,
    senden,
    zumVertrag,
    fuss,
  )
  const leiste = h(
    'div',
    { klasse: 'preisleiste' },
    h('span', null, leisteWort, leistePreis),
    h(
      'button',
      {
        type: 'button',
        klasse: 'knopf klein',
        onclick: () => {
          zusammenfassung.scrollIntoView({ behavior: 'smooth', block: 'start' })
        },
      },
      t.zurAuswahl,
    ),
  )
  zeige()

  const quellen = bildQuellen(
    zeilen.map((z) => z.bild),
    ctx.t.bilder,
  )
  const seite = spalten(
    [
      bildKarte(
        t.grund,
        szene?.el ?? vorhabenBild(w.titel, ctx.t.beispielbild),
        null,
        h(
          'div',
          { klasse: 'baustein fest' },
          h('span', { klasse: 'baustein-haken', 'aria-hidden': 'true' }, zeichen('haken')),
          h(
            'span',
            { klasse: 'baustein-text' },
            h('strong', null, w.titel),
            // Bei mehreren Varianten steht, für welche hier zusammengestellt wird.
            h(
              'small',
              { klasse: 'baustein-hinweis' },
              [variante ? fuelle(t.varianten.kurz, { k: variante.k }) : '', variante?.titel ?? '', t.fest]
                .filter(Boolean)
                .join(' · '),
            ),
          ),
          h('span', { klasse: 'baustein-preis' }, chf(w.grund_inkl_rappen)),
        ),
        h(
          'div',
          { klasse: 'zeile-knoepfe' },
          oeffnen,
          h('a', { klasse: 'knopf klein', href: `#hilfe/${w.fassung_id}` }, zeichen('hilfe'), t.fragen),
        ),
      ),
      karte(
        unterschrieben ? tv.dazuFertig : t.dazu,
        null,
        // Was eine Wahl auslöst («… fällt damit weg»), steht oben in der Karte, wo man es sieht.
        hinweis,
        h(
          'ul',
          { klasse: 'bausteine' },
          zeilen.map((z) => h('li', null, z.label)),
        ),
        // Wessen Bilder das sind, und dass es Beispielbilder sind.
        quellen ? h('p', { klasse: 'bild-quelle' }, quellen) : null,
      ),
      leiste,
    ],
    [zusammenfassung],
  )
  seite.classList.add('offerte-spalten')
  return [
    h('h1', { klasse: 'seitentitel' }, unterschrieben ? tv.titelFertig : t.titel),
    h(
      'p',
      { klasse: 'offerte-einleitung' },
      unterschrieben ? tv.einleitungFertig : mitVertrag ? tv.einleitung : t.einleitung,
    ),
    seite,
  ]
}
