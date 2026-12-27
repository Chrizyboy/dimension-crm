import type {
  Werbeanfrage,
  WerbeKampagne,
  Werbekosten,
  WerbeGruppierung,
  WerbeZeile,
  WerbeMonat,
  WerbeVorschlag,
  WerbeZeitraum,
} from '../types'

/**
 * Rechnungen der Werbe-Kontrolle (Entscheid 0069). Die Datenbank liefert Anfragen (mit Stufen) und Kosten je Monat;
 * gezählt wird hier, damit Kacheln, Tabelle und Monatsprüfung dieselben Zahlen zeigen.
 */

/** Schlüssel der Zeile, in der Anfragen ohne passenden Kosteneintrag landen. */
export const OHNE_ZUORDNUNG = '__ohne__'

/** Von/bis (ISO-Datum) eines Zeitraums, gerechnet ab `heute`. */
export function zeitraumGrenzen(z: WerbeZeitraum, heute: Date = new Date()): { von: string; bis: string } {
  const iso = (d: Date) =>
    `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const von = new Date(heute)
  if (z === '30t') von.setDate(von.getDate() - 29)
  else if (z === '90t') von.setDate(von.getDate() - 89)
  else if (z === '12m') von.setFullYear(von.getFullYear() - 1, von.getMonth(), von.getDate() + 1)
  else if (z === 'jahr') von.setMonth(0, 1)
  else von.setFullYear(2020, 0, 1)
  return { von: iso(von), bis: iso(heute) }
}

/** Nur der Pfad einer Adresse («https://halora.ch/solarrechner?x=1» → «/solarrechner/»), damit Zielseiten passen. */
export function pfad(url: string | null | undefined): string | null {
  if (!url) return null
  let p = url.trim()
  try {
    p = new URL(p, 'https://x.invalid').pathname
  } catch {
    p = p.split(/[?#]/)[0] ?? p
  }
  p = p.toLowerCase().replace(/\/{2,}/g, '/')
  if (!p.startsWith('/')) p = `/${p}`
  return p.endsWith('/') || /\.[a-z0-9]+$/.test(p) ? p : `${p}/`
}

/** Kosten ohne Doppelzählung: Summen nur aus der Ebene «Kampagne» (Keywords und Anzeigen sind Teile davon). */
const kampagnenEbene = (k: Werbekosten[]) => k.filter((z) => z.ebene === 'kampagne')

/** Teilen mit «–» statt Unendlich. */
export const teile = (a: number, b: number): number | null => (b > 0 ? a / b : null)

interface Gruppen {
  kosten: (k: Werbekosten) => string | null
  anfrage: (a: Werbeanfrage) => string | null
  ebene: Werbekosten['ebene']
  /** Gilt «ohne Zuordnung» nur für Google-Anfragen (Keyword, Anzeige, Zielseite gibt es nur dort). */
  nurGoogle: boolean
}

const kampagneKey = (kanal: string, ref: string, id: string | null) => id ?? `${kanal}:${ref}`

const GRUPPEN: Record<WerbeGruppierung, Gruppen> = {
  bereich: { ebene: 'kampagne', nurGoogle: false, kosten: (k) => k.bereich, anfrage: (a) => a.bereich },
  kanal: { ebene: 'kampagne', nurGoogle: false, kosten: (k) => k.kanal, anfrage: (a) => a.kanal },
  kampagne: {
    ebene: 'kampagne',
    nurGoogle: false,
    kosten: (k) => kampagneKey(k.kanal, k.kampagne_ref, k.werbe_kampagne_id),
    anfrage: (a) =>
      (a.werbe_kampagne_id ?? a.kampagne_ref) ? kampagneKey(a.kanal, a.kampagne_ref, a.werbe_kampagne_id) : null,
  },
  keyword: {
    ebene: 'keyword',
    nurGoogle: true,
    kosten: (k) => k.keyword?.toLowerCase().trim() ?? null,
    anfrage: (a) => a.keyword?.toLowerCase().trim() ?? null,
  },
  anzeige: { ebene: 'anzeige', nurGoogle: true, kosten: (k) => k.schluessel || null, anfrage: (a) => a.anzeige },
  zielseite: { ebene: 'anzeige', nurGoogle: true, kosten: (k) => pfad(k.zielseite), anfrage: (a) => pfad(a.zielseite) },
}

function leereZeile(schluessel: string, text: string): WerbeZeile {
  return {
    schluessel,
    text,
    klicks: 0,
    kosten_rappen: 0,
    anfragen: 0,
    besichtigungen: 0,
    offerten: 0,
    auftraege: 0,
    db_rappen: 0,
    anfragen_je_klick: null,
    kosten_je_anfrage: null,
    db_je_franken: null,
  }
}

function abschliessen(z: WerbeZeile): WerbeZeile {
  return {
    ...z,
    anfragen_je_klick: teile(z.anfragen, z.klicks),
    kosten_je_anfrage: z.anfragen ? Math.round(z.kosten_rappen / z.anfragen) : null,
    db_je_franken: teile(z.db_rappen, z.kosten_rappen),
  }
}

function zaehleAnfrage(z: WerbeZeile, a: Werbeanfrage) {
  z.anfragen++
  if (a.besichtigung_am) z.besichtigungen++
  if (a.offerte_am) z.offerten++
  if (a.auftrag_am) {
    z.auftraege++
    z.db_rappen += a.deckungsbeitrag_rappen ?? 0
  }
}

/**
 * Tabelle nach Bereich, Kanal, Kampagne, Suchbegriff, Anzeige oder Zielseite. Anfragen ohne passenden Kosteneintrag
 * (z. B. Google ohne utm_campaign) kommen in «(ohne Zuordnung)», damit nichts verloren geht. Teuerste zuerst.
 */
export function werbeTabelle(
  g: WerbeGruppierung,
  anfragen: Werbeanfrage[],
  kosten: Werbekosten[],
  text: (schluessel: string, beispiel: Werbekosten | Werbeanfrage) => string,
): WerbeZeile[] {
  const regel = GRUPPEN[g]
  const zeilen = new Map<string, WerbeZeile>()
  for (const k of kosten.filter((x) => x.ebene === regel.ebene)) {
    const s = regel.kosten(k) ?? OHNE_ZUORDNUNG
    const z = zeilen.get(s) ?? leereZeile(s, s === OHNE_ZUORDNUNG ? '' : text(s, k))
    z.klicks += k.klicks
    z.kosten_rappen += k.kosten_rappen
    zeilen.set(s, z)
  }
  for (const a of anfragen) {
    if (regel.nurGoogle && a.kanal !== 'google-ads') continue
    const eigen = regel.anfrage(a)
    // Bereich und Kanal zeigen auch Anfragen ohne Kosten (z. B. Messe ohne erfasste Kosten) in ihrer eigenen Zeile.
    const s = eigen && (zeilen.has(eigen) || !regel.nurGoogle) ? eigen : OHNE_ZUORDNUNG
    const z = zeilen.get(s) ?? leereZeile(s, s === OHNE_ZUORDNUNG ? '' : text(s, a))
    zaehleAnfrage(z, a)
    zeilen.set(s, z)
  }
  return [...zeilen.values()]
    .map(abschliessen)
    .sort((a, b) =>
      a.schluessel === OHNE_ZUORDNUNG ? 1 : b.schluessel === OHNE_ZUORDNUNG ? -1 : b.kosten_rappen - a.kosten_rappen,
    )
}

/** Kacheln oben: Kosten, Anfragen, Kosten je Anfrage, Deckungsbeitrag aus Aufträgen, DB je Werbefranken. */
export function werbeSumme(anfragen: Werbeanfrage[], kosten: Werbekosten[]): WerbeZeile {
  const z = leereZeile('summe', '')
  for (const k of kampagnenEbene(kosten)) {
    z.klicks += k.klicks
    z.kosten_rappen += k.kosten_rappen
  }
  for (const a of anfragen) zaehleAnfrage(z, a)
  return abschliessen(z)
}

/** Gehört eine Anfrage oder Kostenzeile zur Kampagne? */
export function zurKampagne(k: WerbeKampagne) {
  return (x: Werbeanfrage | Werbekosten) => x.werbe_kampagne_id === k.id
}

/** Monat (JJJJ-MM-01) eines Datums. */
export const monatVon = (iso: string) => `${iso.slice(0, 7)}-01`

/** Werte einer Kampagne Monat für Monat (älteste zuerst), für Verlauf und Monatsprüfung. */
export function monatsVerlauf(k: WerbeKampagne, anfragen: Werbeanfrage[], kosten: Werbekosten[]): WerbeMonat[] {
  const passt = zurKampagne(k)
  const monate = new Map<string, { a: Werbeanfrage[]; k: Werbekosten[] }>()
  const fach = (m: string) => monate.get(m) ?? { a: [], k: [] }
  for (const x of kampagnenEbene(kosten).filter(passt))
    monate.set(x.monat, { ...fach(x.monat), k: [...fach(x.monat).k, x] })
  for (const x of anfragen.filter(passt)) {
    const m = monatVon(x.eingang_am)
    monate.set(m, { ...fach(m), a: [...fach(m).a, x] })
  }
  return [...monate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monat, w]) => {
      const s = werbeSumme(w.a, w.k)
      return { monat, ...s }
    })
}

/**
 * Vorschlag für den Zielwert «höchstens CHF … je Anfrage»: Deckungsbeitrag je Auftrag × Anteil Anfragen, die zum
 * Auftrag werden × Faktor (Standard 0,5). Ohne Auftrag mit Deckungsbeitrag kein Vorschlag (nichts erfinden).
 */
export function zielwertVorschlag(anfragen: Werbeanfrage[], faktor = 0.5): number | null {
  const auftraege = anfragen.filter((a) => a.auftrag_am && a.deckungsbeitrag_rappen !== null)
  if (!auftraege.length || !anfragen.length) return null
  const db = auftraege.reduce((s, a) => s + (a.deckungsbeitrag_rappen ?? 0), 0) / auftraege.length
  const quote = anfragen.filter((a) => a.auftrag_am).length / anfragen.length
  const wert = Math.round((db * quote * faktor) / 100) * 100
  return wert > 0 ? wert : null
}

/** Auf 50 Rappen runden (Tagesbudgets sind klein: CHF 8 × 1.2 soll nicht CHF 10 ergeben). */
const franken = (rappen: number) => Math.round(rappen / 50) * 50

/**
 * Vorschlag der Monatsprüfung nach fester Regel (Chris 27.12.2026) für den Monat `naechster` (1–12):
 * - Saison: ausserhalb der Saison pausieren, zu Saisonbeginn starten.
 * - Kosten je Anfrage unter Zielwert und mindestens eine Offerte oder ein Auftrag: Budget +20 bis 30 %.
 * - Kosten stimmen, aber noch kein Auftrag und keine Offerte: gleich lassen.
 * - Kosten über Zielwert: umbauen (teure Suchbegriffe pausieren, Seite verbessern); erst wenn der Vormonat schon
 *   «umbauen» war, kürzen. Nie verdoppeln.
 */
export function werbeVorschlag(
  k: WerbeKampagne,
  m: WerbeMonat | undefined,
  naechster: number,
  letzterEntscheid: string | null,
  regel = { min: 20, max: 30 },
): WerbeVorschlag {
  const alt = k.tagesbudget_rappen
  const saison = k.saison_monate.length ? k.saison_monate.includes(naechster) : true
  if (!saison)
    return alt > 0
      ? { art: 'pausieren', grund: 'saison_aus', budget: 0 }
      : { art: 'gleich', grund: 'saison_ruht', budget: 0 }
  if (k.saison_monate.length && (alt === 0 || k.status === 'pausiert'))
    return { art: 'starten', grund: 'saison_an', budget: alt }
  if (!k.zielwert_rappen) return { art: 'gleich', grund: 'ohne_ziel', budget: alt }
  if (!m || (m.kosten_rappen === 0 && m.anfragen === 0)) return { art: 'gleich', grund: 'ohne_daten', budget: alt }
  const kpa = m.anfragen ? m.kosten_rappen / m.anfragen : Infinity
  if (kpa > k.zielwert_rappen) {
    if (letzterEntscheid === 'umbauen') return { art: 'kuerzen', grund: 'zu_teuer_wieder', budget: franken(alt * 0.8) }
    return { art: 'umbauen', grund: 'zu_teuer', budget: alt }
  }
  if (m.offerten + m.auftraege === 0) return { art: 'gleich', grund: 'noch_kein_auftrag', budget: alt }
  const neu = Math.min(franken(alt * (1 + (regel.min + regel.max) / 200)), alt * 2 - 100)
  return {
    art: 'erhoehen',
    grund: 'lohnt',
    budget: Math.max(neu, alt),
    von: franken(alt * (1 + regel.min / 100)),
    bis: franken(alt * (1 + regel.max / 100)),
  }
}

/**
 * Welcher Monat wird geprüft? Ab dem 20. der laufende (Prüfung am Monatsende), sonst der Vormonat. `naechster` ist
 * der Monat (1–12), für den das neue Budget gilt.
 */
export function pruefMonat(heute = new Date()): { monat: string; naechster: number } {
  const d = new Date(heute.getFullYear(), heute.getMonth() - (heute.getDate() >= 20 ? 0 : 1), 1)
  return {
    monat: `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
    naechster: ((d.getMonth() + 1) % 12) + 1,
  }
}
