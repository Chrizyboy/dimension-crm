import type { Pruefpunkt } from '../types'

type Wert = string | boolean | null | undefined

/**
 * Ist ein Prüfpunkt des IBN-Protokolls gültig beantwortet? Gleiche Regel wie `intern.pruefpunkt_gueltig`:
 * Ja/Nein nur eingeschaltet, Messwert mit mindestens einer Zahl und keiner Zahl ≤ 0 («420 / 418» ja, «−5» nein).
 */
export function pruefpunktGueltig(p: Pick<Pruefpunkt, 'art'>, wert: Wert): boolean {
  if (wert == null) return false
  if (typeof wert === 'boolean') return wert
  const text = wert.trim()
  if (p.art !== 'wert') return text !== ''
  if (!/[0-9]/.test(text) || /[-−–]\s*[0-9]/.test(text)) return false
  const zahlen = text.match(/[0-9]+(?:[.,][0-9]+)?/g) ?? []
  return zahlen.every((z) => Number(z.replace(',', '.')) > 0)
}

/** Messwert eingetragen, aber keine gültige Zahl (z. B. «abc» oder «−5»). */
export function messwertFalsch(p: Pick<Pruefpunkt, 'art'>, wert: Wert): boolean {
  return p.art === 'wert' && typeof wert === 'string' && wert.trim() !== '' && !pruefpunktGueltig(p, wert)
}

/** Muss der Punkt bei diesem Ablauf (Vorlage des Projekts, z. B. «pv») beantwortet sein? */
export function istPflicht(p: Pick<Pruefpunkt, 'pflicht'>, ablauf: string | null | undefined): boolean {
  return (p.pflicht ?? []).includes(ablauf ?? 'pv')
}
