import type { WebsiteZahl } from '../types'

/**
 * Rechner-Zahlen von halora.ch (Chris 29.12.2026, Rechner-Prüfung Punkt 13): Berechnungen ohne Kontakt werden nur
 * gezählt. Hier wird aus den Tagessummen der Datenbank der Weg vom Öffnen bis zur Anfrage, die Abbruch-Schritte und
 * die Aufteilung nach Quelle gerechnet, damit Kacheln und Tabellen dieselben Zahlen zeigen.
 */

/** Schritte in der Reihenfolge, in der ein Besucher den Rechner durchläuft. */
export const RECHNER_SCHRITTE = [
  'rechner_offen',
  'rechner_start',
  'rechner_ergebnis',
  'rechner_pdf',
  'rechner_bericht',
  'beratung_klick',
  'anfrage_gesendet',
] as const
export type RechnerSchritt = (typeof RECHNER_SCHRITTE)[number]

export interface RechnerStufe {
  schritt: RechnerSchritt
  anzahl: number
  /** Anteil an «geöffnet», null ohne Öffnungen. */
  anteil: number | null
}

export interface RechnerTeil {
  teil: string
  anzahl: number
}

export interface RechnerQuelle {
  quelle: string
  offen: number
  ergebnis: number
  anfragen: number
}

export interface RechnerAuswertung {
  stufen: RechnerStufe[]
  abbrueche: RechnerTeil[]
  offertSchritte: RechnerTeil[]
  quellen: RechnerQuelle[]
  aufrufe: number
  letzterTag: string | null
}

const summe = (zeilen: WebsiteZahl[], ereignis: string) =>
  zeilen.filter((z) => z.ereignis === ereignis).reduce((s, z) => s + z.anzahl, 0)

function jeTeil(zeilen: WebsiteZahl[], ereignis: string): RechnerTeil[] {
  const m = new Map<string, number>()
  for (const z of zeilen) if (z.ereignis === ereignis) m.set(z.teil, (m.get(z.teil) ?? 0) + z.anzahl)
  return [...m]
    .map(([teil, anzahl]) => ({ teil, anzahl }))
    .filter((t) => t.anzahl > 0)
    .sort((a, b) => b.anzahl - a.anzahl || a.teil.localeCompare(b.teil))
}

/** Rechnet die Auswertung aus den Summen je Quelle, Ereignis und Teil. Unbekannte Ereignisse zählen nicht mit. */
export function rechnerAuswerten(zeilen: WebsiteZahl[]): RechnerAuswertung {
  const offen = summe(zeilen, 'rechner_offen')
  const stufen = RECHNER_SCHRITTE.map((schritt) => {
    const anzahl = summe(zeilen, schritt)
    return { schritt, anzahl, anteil: offen ? anzahl / offen : null }
  })
  const q = new Map<string, RechnerQuelle>()
  for (const z of zeilen) {
    const feld =
      z.ereignis === 'rechner_offen'
        ? 'offen'
        : z.ereignis === 'rechner_ergebnis'
          ? 'ergebnis'
          : z.ereignis === 'anfrage_gesendet'
            ? 'anfragen'
            : null
    if (!feld) continue
    const e = q.get(z.quelle) ?? { quelle: z.quelle, offen: 0, ergebnis: 0, anfragen: 0 }
    e[feld] += z.anzahl
    q.set(z.quelle, e)
  }
  const letzter = zeilen.reduce<string | null>(
    (m, z) => (z.letzter_tag && (!m || z.letzter_tag > m) ? z.letzter_tag : m),
    null,
  )
  return {
    stufen,
    abbrueche: jeTeil(zeilen, 'rechner_abbruch'),
    offertSchritte: jeTeil(zeilen, 'offerte_schritt'),
    quellen: [...q.values()]
      .filter((x) => x.offen + x.ergebnis + x.anfragen > 0)
      .sort((a, b) => b.offen - a.offen || b.anfragen - a.anfragen || a.quelle.localeCompare(b.quelle)),
    aufrufe: summe(zeilen, 'view'),
    letzterTag: letzter,
  }
}
