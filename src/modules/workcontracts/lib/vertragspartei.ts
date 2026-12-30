import type { Mandant } from '@/lib/mandat'
import type { WerkvertragEinstellung } from '../types'
import { AGB_DE } from './agbDe'
import { AGB_FR } from './agbFr'

/** Name der Vertragspartei, wenn die Einstellung keinen nennt (Mandat Dimension, Vorlage Muri). */
export const FIRMA_STANDARD = 'Dimension Solaire'

/** Angaben, die ein Mandat für sich überschreibt; die Zahlungsbedingungen bleiben gemeinsam. */
const JE_MANDAT = [
  'firma',
  'marke',
  'unterzeichner',
  'ansprechperson',
  'telefon_de',
  'telefon_fr',
  'email',
  'adresse',
  'uid',
  'web',
] as const

type Roh = Partial<WerkvertragEinstellung> & { mandate?: Partial<Record<Mandant, Partial<WerkvertragEinstellung>>> }

/**
 * Einstellung «werkvertrag» für das aktive Mandat: Was unter `mandate.<mandat>` steht, gilt dort (z. B. Halora
 * Energie AG mit eigener Adresse); alles andere kommt aus den gemeinsamen Angaben. Die Kontaktangaben eines
 * Mandats mit eigenem Block fallen nie auf die gemeinsamen zurück, sonst stünde eine fremde Nummer im Vertrag.
 */
export function einstellungFuerMandat(
  standard: WerkvertragEinstellung,
  wert: unknown,
  mandant: Mandant,
): WerkvertragEinstellung {
  const { mandate, ...gemeinsam } = (wert ?? {}) as Roh
  const eigen = mandate?.[mandant]
  const basis = { ...standard, ...gemeinsam }
  if (!eigen) return basis
  return { ...basis, ansprechperson: '', telefon_de: null, telefon_fr: null, email: null, adresse: '', ...eigen }
}

/**
 * Wert zum Speichern: Hat das aktive Mandat einen eigenen Block, gehen seine Angaben dorthin und die
 * gemeinsamen bleiben unberührt; sonst wie bisher in die gemeinsamen Angaben.
 */
export function einstellungZumSpeichern(wert: unknown, e: WerkvertragEinstellung, mandant: Mandant): Roh {
  const alt = (wert ?? {}) as Roh
  if (!alt.mandate?.[mandant]) return { ...alt, ...e }
  const eigen = Object.fromEntries(JE_MANDAT.filter((k) => e[k] !== undefined).map((k) => [k, e[k]]))
  const gemeinsam = Object.fromEntries(Object.entries(e).filter(([k]) => !(JE_MANDAT as readonly string[]).includes(k)))
  return { ...alt, ...gemeinsam, mandate: { ...alt.mandate, [mandant]: { ...alt.mandate[mandant], ...eigen } } }
}

/** AGB in der Sprache des Vertrags, mit dem Namen der Vertragspartei statt «Dimension Solaire». */
export function agbFuer(firma: string, fr: boolean): readonly (readonly [string, readonly string[]])[] {
  const agb = fr ? AGB_FR : AGB_DE
  if (firma === FIRMA_STANDARD) return agb
  return agb.map(([titel, absaetze]) => [titel, absaetze.map((a) => a.replaceAll(FIRMA_STANDARD, firma))] as const)
}
