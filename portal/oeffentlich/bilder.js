// Bilder zu dem, was in Offerte, Projekt und Anlage steht. Ein Produktbild erscheint nur, wenn der Hersteller in den
// Daten genannt ist (sonst würde ein Bild eine Marke versprechen, die nicht offeriert ist); ohne Hersteller steht ein
// Themenbild, ohne erkennbare Art ein Zeichen. Die Bilder sind Schmuck: Sie tragen keinen Text fürs Vorlesen, der Name
// daneben sagt alles.

import { h, zeichen } from './bausteine.js'
import { feinZu } from './bildGewerke.js'

/** Art aus dem Namen einer Position oder Komponente (DE und FR). Die Reihenfolge entscheidet bei mehreren Treffern. */
const ARTEN = [
  ['notstrom', /notstrom|ersatzstrom|backup|secours|inselbetrieb/i],
  ['lastmanagement', /lastmanagement|gestion de (la )?charge|load ?management/i],
  ['optimierer', /optimierer|optimiseur|optimizer/i],
  ['energiemanager', /energiemanag|gestionnaire d.énergie|smart ?meter|solar ?manager|steuerung/i],
  ['ladestation', /ladestation|wallbox|borne|charger|wattpilot|elektroauto|voiture/i],
  ['speicher', /speicher|batter|stockage|luna|sigenstor|reserva/i],
  ['wechselrichter', /wechselrichter|onduleur|inverter|sun2000|gen24|symo|primo/i],
  ['waermepumpe', /w(ä|ae)rmepumpe|pompe à chaleur|heizung|chauffage|luft.?wasser|sole.?wasser|air.?eau/i],
  ['klima', /klima|climatis|split|truhenger(ä|ae)t|deckenkassette/i],
  ['wartung', /wartung|entretien|maintenance/i],
  ['solar', /modul|panneau|pv|solar|photovolta/i],
  ['dach', /dach|toit|spengler|ferblant/i],
]
const HERSTELLER = [
  ['sigenergy', /sigen/i],
  ['huawei', /huawei|luna2000|sun2000|scharger/i],
  ['fronius', /fronius|gen24|reserva|wattpilot/i],
]
/** Von diesen Geräten liegt ein Bild des Herstellers vor. */
const PRODUKTE = new Set([
  'sigenergy-speicher',
  'sigenergy-wechselrichter',
  'sigenergy-ladestation',
  'huawei-speicher',
  'huawei-wechselrichter',
  'huawei-ladestation',
  'fronius-speicher',
  'fronius-wechselrichter',
])
/** Themenbild je Art; ein Wechselrichter ohne Hersteller bekommt ein Zeichen. */
const THEMA = {
  solar: 'solar',
  speicher: 'speicher',
  ladestation: 'laden',
  waermepumpe: 'waermepumpe',
  klima: 'klima-wand',
  dach: 'dach-ziegel',
  wartung: 'module',
  notstrom: 'notstrom',
  lastmanagement: 'lastmanagement',
  optimierer: 'optimierer',
  energiemanager: 'energiemanager',
}
const ZEICHEN = { wechselrichter: 'sonne' }
const NAME = { sigenergy: 'Sigenergy', huawei: 'Huawei', fronius: 'Fronius' }

const finde = (liste, text) => liste.find(([, muster]) => muster.test(text))?.[0] ?? null

/** Speicher für Wärme (Warmwasser, Puffer) sind keine Batterie: Sie dürfen kein Batteriebild auslösen. */
const WASSER =
  /(warm|brauch|trink)wasser\p{L}*|puffer\p{L}*|w(ä|ae)rmespeicher|boiler|chauffe-eau|ballon\p{L}*|eau chaude|accumulateur\p{L}*/giu

/**
 * Text ohne das, was ausdrücklich nicht dabei ist: «Ganze Südseite, ohne Speicher» ist kein Speicher.
 * Gestrichen wird von «ohne», «kein», «sans», «pas de» bis zum nächsten Satzzeichen oder «mit», «aber»; dazu die
 * Worte für Wärmespeicher.
 * @param {string} text
 * @returns {string}
 */
export const bereinigt = (text) => ohneNein(text).replace(WASSER, ' ')

/** Nur das Verneinte gestrichen; die Worte für Wärmespeicher bleiben (sie haben bei der Wärmepumpe ihr eigenes Bild). */
const ohneNein = (text) =>
  String(text ?? '').replace(
    /(^|[^\p{L}])(ohne|kein\p{L}*|sans|pas d[e'’])(?=[^\p{L}])[^,.;:()]*?(?=[,.;:()]|[^\p{L}](mit|aber|avec|mais)[^\p{L}]|$)/giu,
    '$1',
  )

const themaDatei = (thema, gross) => `/bild/thema/${thema}${gross ? '' : '-k'}.webp`

/** Themenbild einer Art (`solar`, `speicher`, `notstrom` …), klein oder mit `gross` in voller Breite; sonst nichts. */
export const themenBild = (art, gross = false) => (THEMA[art] ? themaDatei(THEMA[art], gross) : null)

/**
 * Welches Bild zu einem Namen passt.
 * @param {...(string | null | undefined)} worte Name, Art, Hersteller, Modell: was die Daten hergeben
 * @returns {{ art: string | null, datei: string | null, gross: string | null, quelle: string | null, zeichen: string, wuensche: string[] }}
 *   `wuensche`: bei Wärmepumpe, Klima und Dach die grossen Bilder, die der Reihe nach passen
 */
export function bildZu(...worte) {
  const klar = ohneNein(worte.filter(Boolean).join(' '))
  const text = klar.replace(WASSER, ' ')
  const haupt = finde(ARTEN, text)
  const marke = finde(HERSTELLER, text)
  if (haupt && marke && PRODUKTE.has(`${marke}-${haupt}`)) {
    const datei = `/bild/produkt/${marke}-${haupt}.webp`
    return { art: haupt, datei, gross: datei, quelle: NAME[marke], zeichen: '', wuensche: [] }
  }
  // Wärmepumpe, Klima, Dach: das Bild der Bauart oder des Zubehörs, auch für «Warmwasserspeicher» allein.
  const fein = feinZu(klar, haupt)
  const art = haupt ?? fein?.art ?? null
  const thema = fein?.thema ?? (art ? THEMA[art] : null)
  return {
    art,
    datei: thema ? themaDatei(thema, false) : null,
    gross: thema ? themaDatei(thema, true) : null,
    quelle: null,
    zeichen: (art && ZEICHEN[art]) || 'haus',
    wuensche: (fein?.wuensche ?? []).map((name) => themaDatei(name, true)),
  }
}

/**
 * Kleine Bildfläche neben einer Zeile: Produktbild, Themenbild oder Zeichen.
 * @param {ReturnType<typeof bildZu>} b
 * @returns {HTMLElement}
 */
export function bildKachel(b) {
  if (!b.datei) return h('span', { klasse: 'bild-kachel leer', 'aria-hidden': 'true' }, zeichen(b.zeichen))
  return h(
    'span',
    { klasse: `bild-kachel${b.quelle ? ' produkt' : ''}`, 'aria-hidden': 'true' },
    h('img', { src: b.datei, alt: '', width: 240, height: 240, loading: 'lazy', decoding: 'async' }),
  )
}

/**
 * Grosses Bild über oder neben einer Karte, mit dem Hinweis «Beispielbild».
 * @param {string} datei Adresse des Bildes
 * @param {string} hinweis Wort unten rechts im Bild
 * @param {string} [klasse]
 * @returns {HTMLElement}
 */
export function bildFlaeche(datei, hinweis, klasse = '') {
  return h(
    'figure',
    { klasse: `bild-flaeche ${klasse}`.trim() },
    h('img', { src: datei, alt: '', width: 960, height: 640, loading: 'lazy', decoding: 'async' }),
    hinweis ? h('figcaption', null, hinweis) : null,
  )
}

/** «Bilder: Huawei, Sigenergy. Beispielbilder.» für alle Hersteller, deren Bild auf der Seite steht. */
export function bildQuellen(bilder, t) {
  const namen = [...new Set(bilder.map((b) => b.quelle).filter(Boolean))].sort()
  return namen.length ? `${t.quelle.replace('{namen}', namen.join(', '))} ${t.beispiele}` : ''
}

/**
 * Karte mit einem Bild oben (am Handy) und, mit `neben`, am PC rechts neben dem Text.
 * @param {string} titel
 * @param {HTMLElement} bild aus `bildFlaeche`
 * @param {{ klasse?: string, neben?: boolean, id?: string }} [eig]
 * @param {...(Node | string | null | undefined | false)} kinder
 * @returns {HTMLElement}
 */
export function bildKarte(titel, bild, eig, ...kinder) {
  const { klasse = '', neben = false, ...rest } = eig ?? {}
  const inhalt = [titel ? h('h2', { klasse: 'karten-titel' }, titel) : null, ...kinder]
  return h(
    'section',
    { klasse: `karte mit-bild${neben ? ' neben' : ''} ${klasse}`.trim(), ...rest },
    bild,
    neben ? h('div', { klasse: 'karten-inhalt' }, inhalt) : inhalt,
  )
}

/** Hausfoto (Beispielbild) oder, bei Wärmepumpe, Klima und Dach, das Bild zum Vorhaben. */
export function vorhabenBild(titel, hinweis, klasse = '') {
  const b = bildZu(titel)
  const eigenes = ['waermepumpe', 'klima', 'dach'].includes(b.art ?? '') ? b.gross : null
  return bildFlaeche(eigenes ?? '/bild/haus-900.webp', hinweis, klasse)
}

/**
 * Rundes Bild einer Person von Halora: ihr Foto, wenn sie eines hinterlegt hat, sonst der Anfangsbuchstabe.
 * @param {string} name
 * @param {string | null | undefined} foto Bild als data-Adresse (aus der Datenbank, geprüft)
 * @returns {HTMLElement}
 */
export function personBild(name, foto) {
  if (typeof foto === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(foto))
    return h(
      'span',
      { klasse: 'rund foto', 'aria-hidden': 'true' },
      h('img', { src: foto, alt: '', width: 56, height: 56 }),
    )
  return h('span', { klasse: 'rund', 'aria-hidden': 'true' }, String(name ?? '').slice(0, 1))
}

/** Foto zu einem Namen aus der Sicht (`portraits`: Name → Bild), sonst nichts. */
export const fotoVon = (ctx, name) => (name && ctx.sicht.portraits ? ctx.sicht.portraits[name] : null) ?? null
