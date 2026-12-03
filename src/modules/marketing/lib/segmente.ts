import type { NewsletterSegment, Zielkontakt } from '../types'
import { mitMail } from './zielgruppe'

/** Segmente des Newsletters wie in V234 (Partner, Architekt:innen usw. folgen mit einer Kontaktart). */
export const SEGMENTE_V234 = [
  { id: 'kunden', segment: { gruppen: ['kunde'] } },
  { id: 'batterie', segment: { gruppen: ['kunde'], anlage: 'batterie' } },
  { id: 'ohneBatterie', segment: { gruppen: ['kunde'], anlage: 'ohne_batterie' } },
  { id: 'ohneWallbox', segment: { gruppen: ['kunde'], anlage: 'ohne_wallbox' } },
  { id: 'interessenten', segment: { gruppen: ['interessent', 'offerte'] } },
  { id: 'deutschschweiz', segment: { standort: 'muri' } },
  { id: 'romandie', segment: { standort: 'bulle' } },
] as const satisfies readonly { id: string; segment: NewsletterSegment }[]

/** Gehört der Kontakt zum Segment? Gleiche Regeln wie `newsletter_empfaenger_fuer` in der Datenbank. */
export function imSegment(k: Zielkontakt, s: NewsletterSegment): boolean {
  if (s.gruppen?.length && !s.gruppen.includes(k.gruppe)) return false
  if (s.sprache && k.sprache !== s.sprache) return false
  if (s.standort && k.standort !== s.standort) return false
  if (s.kantone?.length && !s.kantone.includes(k.kanton ?? '')) return false
  if (s.anlage === 'batterie' && !k.batterie) return false
  if (s.anlage === 'ohne_batterie' && k.batterie) return false
  if (s.anlage === 'ohne_wallbox' && k.wallbox) return false
  return true
}

export interface SegmentZahlen {
  /** Mail-Adressen mit Versandgrund, ohne Sperre (jede Adresse einmal). */
  versendbar: number
  de: number
  fr: number
  /** Adressen ohne Versandgrund (Einwilligung fehlt). */
  ohne: number
  gesperrt: number
  /** Alle gültigen Adressen im Segment. */
  adressen: number
}

/**
 * Zählt Mail-Adressen wie V234: jede Adresse einmal (Paare und Firmen teilen oft eine), versendbar nur mit
 * Versandgrund und ohne Sperre.
 */
export function segmentZahlen(alle: Zielkontakt[], s: NewsletterSegment = {}): SegmentZahlen {
  const adresse = (k: Zielkontakt) => (k.email ?? '').trim().toLowerCase()
  const mit = alle.filter((k) => mitMail(k) && imSegment(k, s))
  const ok = new Map<string, Zielkontakt>()
  for (const k of mit) if (k.versandgrund && !k.werbesperre && !ok.has(adresse(k))) ok.set(adresse(k), k)
  const gesperrt = new Set(mit.filter((k) => k.werbesperre).map(adresse))
  const ohne = new Set(mit.filter((k) => !k.werbesperre && !k.versandgrund).map(adresse))
  for (const a of ok.keys()) ohne.delete(a)
  const liste = [...ok.values()]
  return {
    versendbar: liste.length,
    de: liste.filter((k) => k.sprache !== 'fr').length,
    fr: liste.filter((k) => k.sprache === 'fr').length,
    ohne: ohne.size,
    gesperrt: gesperrt.size,
    adressen: new Set(mit.map(adresse)).size,
  }
}
