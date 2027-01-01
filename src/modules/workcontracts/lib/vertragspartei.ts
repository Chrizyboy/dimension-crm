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

/**
 * Ziffern der AGB, die ein Mandat mit eigener Marke anders fasst als die Vorlage Muri (Schlüssel = Ziffer).
 * Halora 12.3: 5 Jahre Gewährleistung ab Abnahme statt «2 Jahre Werkgarantie» (Chris 30.12.2026, Entscheid 0075);
 * das deckt sich mit Ziffer 15.5 und dem Baumängelrecht seit 1.1.2026. Dimension behält den alten Wortlaut.
 */
const AGB_EIGEN: Record<'halora', Record<'de' | 'fr', Record<string, string>>> = {
  halora: {
    de: {
      '12.3.':
        '12.3. Die Gewährleistung für das Werk beträgt 5 Jahre ab Abnahme. Es gelten die Bestimmungen von Ziffer 15.',
      // «Dimension Solaire» wird wie überall durch die Vertragspartei ersetzt.
      // Prüfrunde 5 (B1, K5-06): Halora baut auch Wärmepumpen, Klima, Ladestationen und Dächer, und jeder Vertrag
      // hat einen eigenen Zahlungsplan. Chris 01.01.2027 (Karte): «Beide Ziffern anpassen».
      'Diese AGB gelten für Verträge über die Erstellung oder Lieferung von Solaranlagen oder Teilen davon an Endkunden.':
        'Diese AGB gelten für Verträge über die Erstellung oder Lieferung von Solaranlagen, Batteriespeichern, Ladestationen, Wärmepumpen, Klimaanlagen und Dacharbeiten oder Teilen davon an Endkunden.',
      '9.1.':
        '9.1. Die Zahlungen richten sich nach dem Zahlungsplan im Werkvertrag. Ist keiner festgelegt, verlangt die Dimension Solaire 55 % des Werklohns bei Vertragsunterzeichnung und 45 % bei Inbetriebnahme.',
    },
    fr: {
      '12.3.':
        '12.3. La garantie pour les défauts de l’ouvrage est de 5 ans dès la réception. Les dispositions du chiffre 15 s’appliquent.',
      'Les présentes CG s’appliquent aux contrats portant sur la réalisation ou la livraison d’installations solaires ou de parties de celles-ci à des clients finaux.':
        'Les présentes CG s’appliquent aux contrats portant sur la réalisation ou la livraison d’installations solaires, de batteries de stockage, de bornes de recharge, de pompes à chaleur, de climatisations et de travaux de toiture, ou de parties de ceux-ci, à des clients finaux.',
      '9.1.':
        '9.1. Les paiements suivent le plan de paiement du contrat d’entreprise. À défaut, Dimension Solaire exige 55 % du prix de l’ouvrage à la signature du contrat et 45 % à la mise en service.',
    },
  },
}

/**
 * AGB in der Sprache des Vertrags, mit dem Namen der Vertragspartei statt «Dimension Solaire». Ein Mandat mit
 * eigener Marke bekommt zusätzlich seine abweichenden Ziffern (`AGB_EIGEN`).
 */
export function agbFuer(
  firma: string,
  fr: boolean,
  marke?: 'halora',
): readonly (readonly [string, readonly string[]])[] {
  const agb = fr ? AGB_FR : AGB_DE
  if (firma === FIRMA_STANDARD && !marke) return agb
  const eigen = marke ? AGB_EIGEN[marke][fr ? 'fr' : 'de'] : {}
  const ziffer = (absatz: string) => absatz.slice(0, absatz.indexOf(' '))
  return agb.map(
    ([titel, absaetze]) =>
      [titel, absaetze.map((a) => (eigen[ziffer(a)] ?? eigen[a] ?? a).replaceAll(FIRMA_STANDARD, firma))] as const,
  )
}
