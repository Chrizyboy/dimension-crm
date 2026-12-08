import type { LagerZeile } from '../types'
import { zonenAusPlatz } from './lagerRaum'

/** Was ein gescannter Code im Lager bedeutet. */
export type LagerCode =
  | { art: 'platz'; platz: string }
  | { art: 'artikel'; code: string; zeilen: LagerZeile[] }
  | { art: 'unbekannt'; code: string }

/**
 * Code vereinheitlichen, damit «0190 04025», «019004025» und «EAN 4019787469876» gleich verglichen werden:
 * Vorsilbe EAN/GTIN weg, nur Buchstaben und Ziffern, Grossbuchstaben.
 */
export function codeNormal(roh: string | null | undefined): string {
  return (roh ?? '')
    .replace(/^\s*(EAN|GTIN|ART\.?-?NR\.?)\s*[:#]?\s*/i, '')
    .replace(/[^0-9a-z]/gi, '')
    .toUpperCase()
}

/** Platz aus dem QR-Code eines Etiketts (Link mit `platz=`) oder ein getippter/gescannter Platz-Code wie «K5B1». */
export function platzAusCode(roh: string): string | null {
  const link = /[?&]platz=([^&#\s]+)/i.exec(roh)
  const p = link?.[1] ? decodeURIComponent(link[1]) : roh.trim()
  if (p.length > 8 || /\s/.test(p)) return null
  return zonenAusPlatz(p).length ? p.toUpperCase() : null
}

/**
 * Gescannten Code deuten (Chris 08.12.2026: «mit dem Handy scannen und sehen, wo was ist»): zuerst Platz-Etikett,
 * dann Artikelnummer oder gemerkter Code (EAN der Packung) eines Artikels im Lager, sonst unbekannt.
 */
export function deuteCode(roh: string, zeilen: readonly LagerZeile[], codes: ReadonlyMap<string, string[]>): LagerCode {
  const platz = platzAusCode(roh)
  if (platz) return { art: 'platz', platz }
  const code = codeNormal(roh)
  const passt = zeilen.filter(
    (z) =>
      code.length >= 4 &&
      (codeNormal(z.artikelnummer) === code || (codes.get(z.artikel_id) ?? []).some((c) => codeNormal(c) === code)),
  )
  return passt.length ? { art: 'artikel', code, zeilen: passt } : { art: 'unbekannt', code }
}

/** Link für den QR-Code auf dem Etikett: öffnet die Seite Lager bei diesem Platz, auch mit der Handy-Kamera. */
export function platzLink(platz: string, basis = 'https://work.dimension-solaire.ch/'): string {
  return `${basis}#/stock?platz=${encodeURIComponent(platz)}`
}
