// Teil der Attrappe: Varianten A/B/C einer Offerte. Hält sich an denselben Vertrag wie die Edge Function: Die
// Kundin sieht die Varianten mit Preis und PDF und wählt eine; «Zusammenstellen» gibt es erst mit gewählter Variante
// und nur mit den Komponenten dieser Variante; bei der Richtofferte sind es Richtpreise ohne Wahl. Alles erfunden.

import { RICHT } from './attrappeAnfrage.mjs'
import { GRUND, OFFERTE } from './attrappeWahl.mjs'

/** k, Titel DE, Titel FR, kWp, Batterie, Text DE, Text FR, Preis inkl. MWST in Rappen, PDF, wählbare Komponenten */
const LISTE = [
  [
    'A',
    'Solaranlage',
    'Installation solaire',
    10.8,
    null,
    'Ganze Südseite, ohne Speicher.',
    'Tout le pan sud, sans batterie.',
    GRUND,
    true,
    ['a000000001', 'a000000002', 'a000000003', 'a000000004', 'a000000005'],
  ],
  [
    'B',
    'Solaranlage mit Speicher',
    'Installation solaire avec batterie',
    10.8,
    '10 kWh',
    'Wie A, mit Batteriespeicher im Keller.',
    'Comme A, avec batterie à la cave.',
    4_590_890,
    true,
    ['a000000003', 'a000000004', 'a000000005'],
  ],
  [
    'C',
    'Beide Dachseiten',
    'Les deux pans du toit',
    14.4,
    null,
    'Süd- und Westseite belegt, ohne Speicher.',
    'Pans sud et ouest, sans batterie.',
    4_612_000,
    false,
    ['a000000001', 'a000000002', 'a000000003', 'a000000004', 'a000000005'],
  ],
]
const RICHTLISTE = [
  ['A', 'Kleine Anlage', 'Petite installation', 7.2, null, null, null, 2_378_200, false, []],
  ['B', 'Ganzes Dach', 'Toit entier', 10.8, null, null, null, 3_026_800, false, []],
  ['C', 'Ganzes Dach mit Speicher', 'Toit entier avec batterie', 10.8, '10 kWh', null, null, 3_783_500, false, []],
]

/** Für die Tests: Die Offerte hat drei Varianten, keine ist gewählt. */
export function variantenAn(welt) {
  welt.varianten = { gewaehlt: null }
}

const zeile = (fr, [k, de, f, kwp, batterie, td, tf, preis, pdf]) => ({
  k,
  titel: fr ? f : de,
  kwp,
  ...(batterie ? { batterie } : {}),
  ...(td ? { text: fr ? tf : td } : {}),
  preis_inkl_rappen: preis,
  ...(pdf ? { pdf: true } : {}),
})

/** Warum sich die Variante nicht (mehr) wählen lässt: wie intern.portal_variante_fest. */
function fest(welt) {
  if (welt.unterzeichnet || welt.vertrag) return 'vertrag'
  const wunsch = welt.anliegen.find((x) => x.id === welt.wahl?.wunsch)
  return wunsch && !wunsch.antwort ? 'wunsch' : ''
}

/**
 * Ergänzt die Kundensicht um die Varianten. Mit Varianten zeigt «Zusammenstellen» erst nach der Wahl etwas, und dann
 * den Preis und die Komponenten der gewählten Variante.
 * @param {any} welt
 * @param {any} sicht die bisherige Sicht
 */
export function variantenSicht(welt, sicht) {
  const fr = welt.sprache === 'fr'
  const varianten = []
  let wahl = sicht.wahl
  if (welt.varianten && welt.wahl) {
    const g = welt.varianten.gewaehlt
    const grund = fest(welt)
    varianten.push({
      fassung_id: OFFERTE,
      ...(g ? { gewaehlt: g } : {}),
      ...(grund ? { fest: grund } : {}),
      mwst: 8.1,
      liste: LISTE.map((x) => zeile(fr, x)),
    })
    const v = LISTE.find((x) => x[0] === g)
    wahl = v
      ? (sicht.wahl ?? []).map((w) => ({
          ...w,
          grund_inkl_rappen: v[7],
          // Wie in der Datenbank: Regeln zählen nur für das, was es in dieser Variante zu wählen gibt. Was fest
          // dabei ist (der Speicher in B), erfüllt «geht nur mit …» von selbst.
          optionen: w.optionen
            .filter((o) => v[9].includes(o.k))
            .map((o) => ({
              ...o,
              braucht: o.braucht.filter((k) => v[9].includes(k)),
              nicht_mit: o.nicht_mit.filter((k) => v[9].includes(k)),
            })),
        }))
      : []
  }
  if (welt.varianten && welt.richt)
    varianten.push({
      fassung_id: RICHT,
      richtpreis: true,
      fest: 'richtpreis',
      mwst: 8.1,
      // Variante B trägt die Zahlen des PDF («Ihre Investition» und Bandbreite), A und C sind ältere ohne sie.
      liste: RICHTLISTE.map((x) =>
        x[0] === 'B'
          ? { ...zeile(fr, x), preis_inkl_rappen: 3284400, wie_pdf: true, von_rappen: 3000000, bis_rappen: 3600000 }
          : zeile(fr, x),
      ),
    })
  return { ...sicht, wahl, varianten }
}

/** Beantwortet «Variante wählen» und «PDF der Variante»; `null`, wenn die Aktion nicht hierher gehört. */
export function variantenAktion(welt, a, port) {
  if (a.aktion !== 'variante_waehlen' && a.aktion !== 'variante_datei') return null
  if (!welt.varianten || !welt.wahl || a.fassung !== OFFERTE) return [404, { ok: false, fehler: 'dokument' }]
  const v = LISTE.find((x) => x[0] === a.variante)
  if (a.aktion === 'variante_datei') {
    if (!v || !v[8]) return [404, { ok: false, fehler: 'dokument' }]
    welt.zaehler.varianteGeoeffnet++
    return [
      200,
      {
        ok: true,
        titel: `Offerte H-2027-0042, Variante ${v[0]}`,
        url: `http://127.0.0.1:${port}/datei/variante-${v[0].toLowerCase()}.pdf`,
      },
    ]
  }
  if (!v) return [404, { ok: false, fehler: 'variante' }]
  // Dieselbe nochmals: nichts Neues.
  if (welt.varianten.gewaehlt === v[0]) return [200, { ok: true }]
  if (fest(welt)) return [409, { ok: false, fehler: 'geaendert' }]
  welt.varianten.gewaehlt = v[0]
  welt.zaehler.varianteGewaehlt++
  return [200, { ok: true }]
}
