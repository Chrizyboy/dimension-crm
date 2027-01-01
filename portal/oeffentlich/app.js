// Einstieg der Oberfläche «Mein Halora»: lädt, was die Person sehen darf, und zeigt die gewählte Seite.
// Die Seite rechnet nichts selbst aus. Stand, Sätze und Rechte kommen fertig aus der Datenbank (portal_sicht).

import { zeigeAnfrage } from './anfrage.js'
import { zeigeAnlage } from './anlage.js'
import { zeigeAnmelden } from './anmelden.js'
import { ruf } from './api.js'
import { adresse, anrede, h, zeichen } from './bausteine.js'
import { neueAntworten } from './anliegenListe.js'
import { angeboteneSprachen, bereiteSprachen, holeKontakt, kontaktLinks } from './kontakt.js'
import { zeigeHilfe } from './hilfe.js'
import { zeigeOfferte } from './offerte.js'
import { zeigeProjekt } from './projekt.js'
import { zeigeRechnungen } from './rechnungen.js'
import { zeigeStart } from './start.js'
import { fuelle, texte } from './texte.js'
import { zeigeUnterlagen } from './unterlagen.js'
import { zeigeVertrag } from './vertrag.js'
import { zeigeZugang } from './zugang.js'

const REITER = [
  ['start', 'haus'],
  // Nur solange es zu einer Offerte etwas zu wählen gibt.
  ['offerte', 'regler'],
  // Sobald der Auftrag bestätigt ist: der Weg bis zur Übergabe.
  ['projekt', 'fahne'],
  // Sobald die Anlage in Betrieb ist: Komponenten, Garantie, Überwachung, Service.
  ['anlage', 'sonne'],
  ['unterlagen', 'ordner'],
  ['hilfe', 'hilfe'],
]
const SEITEN = {
  start: zeigeStart,
  anfrage: zeigeAnfrage,
  anlage: zeigeAnlage,
  offerte: zeigeOfferte,
  projekt: zeigeProjekt,
  unterlagen: zeigeUnterlagen,
  rechnungen: zeigeRechnungen,
  vertrag: zeigeVertrag,
  hilfe: zeigeHilfe,
  zugang: zeigeZugang,
}
/** Unterseiten gehören zu einem Reiter, der dabei markiert bleibt. */
const GEHOERT_ZU = { vertrag: 'unterlagen', rechnungen: 'unterlagen', zugang: 'hilfe' }

/** Sprache vor der Anmeldung: gemerkte Wahl, sonst die Sprache des Browsers. Danach gilt die Sprache der Person. */
function startSprache() {
  let gemerkt = ''
  try {
    gemerkt = localStorage.getItem('mh_sprache') ?? ''
  } catch {
    // Ohne Speicher (privater Modus) gilt einfach die Sprache des Browsers.
  }
  if (gemerkt === 'de' || gemerkt === 'fr') return gemerkt
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'de'
}

const zustand = { sprache: startSprache(), sicht: null, hinweis: '', zuletzt: '', geladen: 0, stoerung: '' }
/** Nach so vielen Millisekunden holt ein Seitenwechsel den Stand neu (zweites Gerät, Antwort von Halora). */
const FRISCH_MS = 30_000
const el = (id) => document.getElementById(id)

/** Was eine Seite vom Rahmen braucht. */
const ctx = {
  get t() {
    return texte(zustand.sprache)
  },
  get sprache() {
    return zustand.sprache
  },
  /** Sprachen, die Halora anbietet. Mit nur einer gibt es nirgends eine Sprachwahl. */
  get sprachen() {
    return angeboteneSprachen()
  },
  get sicht() {
    return zustand.sicht
  },
  /** Holt den Stand neu aus der Datenbank und zeichnet die Seite neu. */
  neuLaden: async () => {
    await lade()
    zeichne()
  },
  /** Der Stand hat sich geändert, während eine andere Seite offen ist: der nächste Seitenwechsel lädt neu. */
  veraltet: () => {
    zustand.geladen = 0
  },
  /** Die Datenbank kennt die Sitzung nicht mehr: zurück zur Anmeldung, mit einem Satz dazu. */
  abgelaufen: () => {
    zustand.sicht = null
    zustand.hinweis = texte(zustand.sprache).fehler.sitzung
    zeichne()
  },
  /** Nach dem Abmelden: zurück zur Anmeldung, mit dem Satz, dass es geklappt hat. */
  abgemeldet: () => {
    zustand.sicht = null
    zustand.hinweis = texte(zustand.sprache).anmelden.abgemeldet
    // Die Adresse zeigt danach keine Seite mehr an, die es ohne Anmeldung nicht gibt.
    history.replaceState(null, '', location.pathname)
    sageAllenFenstern()
    zeichne()
  },
  /** Sprache vor der Anmeldung wechseln. */
  setzeSprache: (s) => {
    zustand.sprache = s
    try {
      localStorage.setItem('mh_sprache', s)
    } catch {
      // Ohne Speicher gilt die Wahl nur bis zum Neuladen.
    }
    zeichne()
  },
  /** Fehlertext zu einer Antwort des Servers. */
  fehlerText: (r) => {
    const f = texte(zustand.sprache).fehler
    if (r.status === 0) return f.verbindung
    if (r.status === 503) return f.nicht_eingerichtet
    return f.allgemein
  },
}

/**
 * Abmelden gilt in jedem offenen Fenster dieses Browsers: Das Fenster, in dem abgemeldet wird, sagt es den anderen
 * über den gemeinsamen Speicher. Ohne Speicher (privater Modus) merkt es das andere Fenster beim nächsten Klick.
 */
function sageAllenFenstern() {
  try {
    localStorage.setItem('mh_abgemeldet', String(Date.now()))
  } catch {
    // Der Server kennt die Sitzung ohnehin nicht mehr.
  }
}

/** Lädt die Sicht. «angemeldet: false» oder 401 heisst nur: nicht angemeldet. */
async function lade() {
  const r = await ruf('sicht')
  if (r.status === 200 && r.daten.sicht) {
    zustand.geladen = Date.now()
    zustand.sicht = r.daten.sicht
    zustand.sprache = r.daten.sicht.person?.sprache === 'fr' ? 'fr' : 'de'
    zustand.hinweis = ''
    zustand.stoerung = ''
    return
  }
  // Kurz ohne Verbindung: Was schon geladen ist, bleibt stehen. Niemand soll deswegen bei der Anmeldung landen.
  if (r.status === 0 && zustand.sicht) return
  zustand.sicht = null
  // Der Server antwortet nicht oder mit einem Fehler: Das ist keine Abmeldung. Die Seite sagt, was los ist, und
  // bietet an, es noch einmal zu versuchen, statt nach einem neuen Code zu fragen.
  zustand.stoerung = r.status !== 401 && r.daten.angemeldet !== false ? ctx.fehlerText(r) : ''
}

/** Seite bei einer Störung: ein Satz, ein Knopf «Noch einmal versuchen», darunter wie man uns erreicht. */
function zeigeStoerung() {
  const t = texte(zustand.sprache)
  const knopf = h('button', { type: 'button', klasse: 'knopf haupt voll' }, t.stoerung.nochmal)
  knopf.addEventListener('click', async () => {
    if (knopf.disabled) return
    knopf.disabled = true
    await lade()
    zeichne()
  })
  // «Rufen Sie uns an» braucht die Nummer: aus dem letzten Stand, sonst frisch geholt (gelingt das nicht, bleibt es leer).
  const erreichen = h('div', { klasse: 'erreichen' })
  const fuelleKontakt = (k) => void (k && erreichen.replaceChildren(...kontaktLinks(k, t.hilfe)))
  if (zustand.sicht?.kontakt) fuelleKontakt(zustand.sicht.kontakt)
  else void holeKontakt(zustand.sprache).then(fuelleKontakt, () => {})
  return [
    h('h1', { klasse: 'seitentitel' }, t.stoerung.titel),
    h(
      'section',
      { klasse: 'karte' },
      h('p', { klasse: 'notiz ernst', role: 'alert' }, zeichen('warnung'), h('span', null, zustand.stoerung)),
      h('p', null, t.stoerung.text),
      knopf,
      erreichen,
    ),
  ]
}

/** Seite und Zusatz aus der Adresse: «#vertrag/<id>» → ['vertrag', '<id>']. */
function ziel() {
  const [seite = '', teil = ''] = location.hash.replace(/^#/, '').split('/')
  if (Object.hasOwn(SEITEN, seite)) return [seite, teil]
  // Eine Adresse, die es nicht gibt (Tippfehler, alter Link): Start zeigen und die Adresse richtigstellen.
  if (seite && zustand.sicht) history.replaceState(null, '', '#start')
  return ['start', '']
}

/** Zwei Buchstaben für den Knopf «Ihr Zugang» oben rechts: Vor- und Nachname, sonst die Firma. */
function kurz(person) {
  const teile = [person?.vorname, person?.nachname].filter(Boolean)
  const worte = teile.length
    ? teile
    : String(person?.firma ?? '')
        .split(/\s+/)
        .filter(Boolean)
  return worte
    .slice(0, 2)
    .map((w) => w.slice(0, 1).toUpperCase())
    .join('')
}

/** Der runde Knopf oben rechts führt zu «Ihr Zugang». Ohne Anmeldung gibt es ihn nicht. */
function zeichneKonto(seite) {
  const konto = el('konto')
  konto.hidden = !zustand.sicht
  if (!zustand.sicht) return
  konto.setAttribute('aria-label', ctx.t.zugang.titel)
  if (seite === 'zugang') konto.setAttribute('aria-current', 'page')
  else konto.removeAttribute('aria-current')
  konto.replaceChildren(h('span', { 'aria-hidden': 'true' }, kurz(zustand.sicht.person) || '?'))
}

/** Baut die Reiter (unten am Handy, oben in der Kopfzeile am PC) und markiert die aktuelle Seite. */
function zeichneReiter(seite) {
  const nav = el('reiter')
  nav.hidden = !zustand.sicht
  nav.setAttribute('aria-label', ctx.t.bereiche)
  // Bereiche, die es nur zeitweise gibt: «Offerte», solange etwas zu wählen ist, «Projekt», sobald eines läuft,
  // «Anlage», sobald eine in Betrieb ist.
  const nur = {
    offerte: (zustand.sicht?.wahl ?? []).length > 0,
    projekt: (zustand.sicht?.projekte ?? []).length > 0,
    anlage: (zustand.sicht?.anlagen ?? []).length > 0,
  }
  const neu = seite === 'hilfe' ? 0 : neueAntworten(zustand.sicht?.anliegen)
  nav.replaceChildren(
    ...REITER.filter(([name]) => nur[name] !== false).map(([name, bild]) =>
      h(
        'a',
        {
          href: `#${name}`,
          'aria-current': name === seite || GEHOERT_ZU[seite] === name ? 'page' : null,
        },
        zeichen(bild),
        h('span', null, ctx.t.reiter[name]),
        // Eine Antwort von Halora, die noch niemand gelesen hat: ein Punkt am Bereich «Hilfe», mit Worten dazu.
        name === 'hilfe' && neu
          ? h(
              'b',
              { klasse: 'neu-punkt' },
              h(
                'span',
                { klasse: 'nur-vorlesen' },
                fuelle(Number(neu) > 1 ? ctx.t.neuesZeichenMehr : ctx.t.neuesZeichen, { n: neu }),
              ),
            )
          : null,
      ),
    ),
  )
  pruefePlatz()
}

/**
 * Haben die Beschriftungen der Leiste unten keinen Platz (grosse Schrift, schmales Handy, lange Wörter), zeigt die
 * Leiste nur noch die Zeichen und den Namen des aktuellen Bereichs. Vorlese-Programme hören weiter alle Namen.
 */
function pruefePlatz() {
  const nav = el('reiter')
  delete nav.dataset.eng
  if (nav.hidden) return
  const eng = [...nav.querySelectorAll('a > span')].some((s) => s.scrollWidth > s.clientWidth + 1)
  if (eng) nav.dataset.eng = ''
}

/** Nur Web-Adressen mit https werden ein Link. */
function sicher(adr) {
  try {
    return new URL(adr).protocol === 'https:' ? adr : ''
  } catch {
    return ''
  }
}

/**
 * Fusszeile auf jeder Seite, auch vor der Anmeldung: wer hinter dem Portal steht, mit Adresse, Impressum und
 * Datenschutz. Die Angaben kommen aus den Einstellungen im CRM; fehlt etwas, fehlt nur dieser Teil.
 */
function zeichneFuss(k) {
  const fuss = el('fuss')
  const t = ctx.t.fuss
  const link = (adr, wort) =>
    sicher(adr)
      ? h(
          'a',
          { href: adr, target: '_blank', rel: 'noopener noreferrer' },
          wort,
          h('span', { klasse: 'nur-vorlesen' }, ` ${t.neuesFenster}`),
        )
      : null
  const teile = [
    k?.firma || k?.adresse ? h('span', null, [k.firma, k.adresse].filter(Boolean).join(' · ')) : null,
    link(k?.impressum, t.impressum),
    link(k?.datenschutz, t.datenschutz),
  ].filter(Boolean)
  fuss.hidden = !teile.length
  fuss.replaceChildren(...teile)
}

/** Nur ein Seitenwechsel lässt den Inhalt aufsteigen. Ein Neuladen nach einem Entscheid bleibt ruhig stehen. */
function bewege(inhalt, wechsel) {
  if (wechsel) inhalt.dataset.neu = ''
  else delete inhalt.dataset.neu
}

/**
 * Karten und Zeilen kommen nach einem Seitenwechsel nacheinander: Jedes Kind bekommt seine Nummer als «--n».
 * Die Nummer wird über das Stil-Objekt gesetzt (die Seite erlaubt keine Stil-Angaben im HTML).
 */
function staffle(inhalt) {
  const gruppen = inhalt.querySelectorAll('.spalte, .bausteine, .varianten, .wahl.bilder')
  for (const gruppe of gruppen) {
    let n = 0
    for (const kind of gruppe.children) {
      if (kind instanceof HTMLElement && kind.tagName !== 'LEGEND')
        kind.style.setProperty('--n', String(Math.min(n++, 8)))
    }
  }
}

/** Zeichnet die ganze Seite neu. Der Fokus geht nach einem Seitenwechsel in den Inhalt, damit er vorgelesen wird. */
function zeichne() {
  // Eine Sprache, die Halora nicht (mehr) anbietet, wird nie gezeigt: auch nicht aus einer alten Wahl des Geräts.
  if (!angeboteneSprachen().includes(zustand.sprache)) zustand.sprache = angeboteneSprachen()[0]
  const t = ctx.t
  document.documentElement.lang = zustand.sprache
  el('sprung').textContent = t.sprung
  el('hausbild-hinweis').textContent = t.beispielbild
  const inhalt = el('inhalt')
  // Ab hier steht echter Inhalt da: «Einen Moment bitte …» ist vorbei (auch für Vorleseprogramme).
  inhalt.removeAttribute('aria-busy')
  if (!zustand.sicht) {
    const seite = zustand.stoerung ? 'stoerung' : 'anmelden'
    el('rahmen').dataset.seite = 'anmelden'
    zeichneReiter('')
    zeichneKonto('')
    el('gruss-zeile').textContent = t.anmelden.zeile
    el('gruss-titel').textContent = t.anmelden.titel
    document.title = `${zustand.stoerung ? t.stoerung.titel : t.anmelden.kopf} · Mein Halora`
    bewege(inhalt, zustand.zuletzt !== seite)
    inhalt.replaceChildren(...(zustand.stoerung ? zeigeStoerung() : zeigeAnmelden(ctx, zustand.hinweis)))
    zustand.zuletzt = seite
    const sprache = zustand.sprache
    void holeKontakt(sprache).then((k) => {
      if (!zustand.sicht && zustand.sprache === sprache) zeichneFuss(k)
    })
    return
  }
  zeichneFuss(zustand.sicht.kontakt)
  const [seite, teil] = ziel()
  el('rahmen').dataset.seite = seite
  zeichneReiter(seite)
  zeichneKonto(seite)
  const haus = zustand.sicht.gebaeude?.[0]
  el('gruss-zeile').textContent = haus ? adresse(haus) : ''
  el('gruss-titel').textContent =
    [t.start.gruss, anrede(zustand.sicht.person, t.anreden)].filter(Boolean).join(', ') + '.'
  const knoten = SEITEN[seite](ctx, teil)
  const schluessel = `${seite}/${teil}`
  bewege(inhalt, zustand.zuletzt !== schluessel)
  // Eine Seite darf «nichts» zurückgeben (eine Karte ohne Inhalt): Das wird nie als Text gezeichnet.
  inhalt.replaceChildren(...knoten.filter(Boolean))
  staffle(inhalt)
  document.title = `${inhalt.querySelector('h1')?.textContent ?? 'Mein Halora'} · Mein Halora`
  if (zustand.zuletzt && zustand.zuletzt !== schluessel) {
    window.scrollTo(0, 0)
    inhalt.focus({ preventScroll: true })
  }
  zustand.zuletzt = schluessel
}

window.addEventListener('hashchange', async () => {
  // Wer länger auf einer Seite war, bekommt beim Wechsel den neuen Stand statt des alten.
  if (zustand.sicht && Date.now() - zustand.geladen > FRISCH_MS) await lade()
  zeichne()
})
// «Zum Inhalt springen» bleibt auf der Seite: Der Fokus geht in den Inhalt, die Adresse ändert sich nicht.
el('sprung').addEventListener('click', (e) => {
  e.preventDefault()
  el('inhalt').focus()
  el('inhalt').scrollIntoView()
})
// Zurück im Reiter (Handy aus der Tasche, zweites Fenster): neuer Stand. Wer gerade schreibt, wird nicht gestört,
// dort holt der nächste Seitenwechsel den Stand.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !zustand.sicht || Date.now() - zustand.geladen <= FRISCH_MS) return
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return ctx.veraltet()
  await lade()
  zeichne()
})
// In einem anderen Fenster abgemeldet: Dieses Fenster zeigt sofort die Anmeldung, nicht mehr den alten Stand.
window.addEventListener('storage', (e) => {
  if (e.key !== 'mh_abgemeldet' || !e.newValue || !zustand.sicht) return
  zustand.sicht = null
  zustand.hinweis = texte(zustand.sprache).anmelden.abgemeldet
  history.replaceState(null, '', location.pathname)
  zeichne()
})
// Drucken: Zugeklapptes (erledigte Schritte, frühere Einträge) gehört aufs Papier. Danach ist es wieder zu.
let vorDruck = []
window.addEventListener('beforeprint', () => {
  vorDruck = [...document.querySelectorAll('details:not([open])')]
  for (const d of vorDruck) d.open = true
})
window.addEventListener('afterprint', () => {
  for (const d of vorDruck) d.open = false
  vorDruck = []
})
window.addEventListener('resize', pruefePlatz)
await Promise.all([lade(), bereiteSprachen(zustand.sprache, zeichne)])
zeichne()
