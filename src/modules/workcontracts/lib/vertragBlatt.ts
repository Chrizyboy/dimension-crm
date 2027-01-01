import { formatDatum } from '@/lib/format'
import { HALORA_WEB } from '@/lib/haloraMarke'
import type { Werkvertrag, WerkvertragEinstellung } from '../types'
import { mwstNummerOhneZusatz } from '@/lib/mwstNummer'

/**
 * Angaben für den Werkvertrag auf dem Halora-Briefblatt (Chris 30.12.2026: «in dem Style, wie wir ihn für das
 * Projekt in Hünenberg rausgeschickt haben»): Firmenangaben im Kopf, die zwei Kästen der Parteien, Beschriftungen
 * der Tabellen und Unterschriften. Der eigentliche Vertragstext bleibt derselbe wie in `vertragInhalt`.
 */
export interface VertragBlatt {
  /** Titel des Dokuments, z. B. «Werkvertrag». */
  dokument: string
  nummer: string
  /** Graue Zeile unter dem Titel: Nummer, Gegenstand, Objekt, Ort und Datum. */
  unterzeile: string
  /** Kopf rechts unter dem Firmennamen: Adresse, UID, Mail und Website. */
  kopfZeilen: string[]
  seite: [string, string]
  unternehmerTitel: string
  /** Adresse und UID der Unternehmerin (ohne Namen und ohne «vertreten durch»). */
  unternehmerZeilen: string[]
  vertretenDurch: string
  kundeTitel: string
  kundeZeilen: string[]
  position: string
  /** Erste Zeile der Preistabelle: die Anlage gemäss Offerte. */
  anlage: string
  werklohn: string
  rate: string
  total: string
  zahlHinweis: string
  bestimmungenTitel: string
  bestimmungen: string
  agbTitel: string
  /** Ort und Datum der Ausstellung, z. B. «Muri, 30.12.2026». */
  ortDatum: string
  ortDatumLabel: string
}

/** Baut die Angaben fürs Briefblatt in der Sprache des Vertrags. */
export function vertragBlatt(
  w: Werkvertrag,
  e: WerkvertragEinstellung,
  o: { firma: string; gegenstand: string; ort: string; ab: boolean },
): VertragBlatt {
  const fr = w.sprache === 'fr'
  const T = (de: string, f: string) => (fr ? f : de)
  const zeile = (a: { strasse: string | null; plz: string | null; ort: string | null }) =>
    [a.strasse, [a.plz, a.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const kontakt = w.kontaktAdresse.strasse || w.kontaktAdresse.ort ? w.kontaktAdresse : w.objekt
  const roh = e.uid?.trim() || (w.firma.name === o.firma ? w.firma.mwstNr : null)
  const uid = roh ? mwstNummerOhneZusatz(roh) : null
  const ortDatum = [o.ort, w.erstelltDatum ? formatDatum(w.erstelltDatum) : ''].filter(Boolean).join(', ')
  const weiblich = /^(frau|madame|mme)/i.test(w.anrede ?? '')
  const adresse = e.adresse
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const offerte = [
    w.offerteNummer,
    w.angebotAm ? T(`vom ${formatDatum(w.angebotAm)}`, `du ${formatDatum(w.angebotAm)}`) : '',
  ]
    .filter(Boolean)
    .join(' ')
  return {
    dokument: o.ab ? T('Auftragsbestätigung', 'Confirmation de commande') : T('Werkvertrag', 'Contrat d’entreprise'),
    nummer: w.nummer,
    unterzeile: [T(`Nr. ${w.nummer}`, `N° ${w.nummer}`), o.gegenstand, zeile(w.objekt), ortDatum]
      .filter(Boolean)
      .join(' · '),
    kopfZeilen: [
      e.adresse,
      uid ? T(`UID / MWST ${uid}`, `IDE / TVA ${uid}`) : '',
      [e.email, e.web?.trim() || HALORA_WEB].filter(Boolean).join(' · '),
    ].filter(Boolean),
    seite: [T('Seite', 'Page'), T('von', 'sur')],
    unternehmerTitel: T('Unternehmerin', 'Entrepreneur'),
    unternehmerZeilen: [...adresse, uid ? T(`UID ${uid}`, `IDE ${uid}`) : ''].filter(Boolean),
    vertretenDurch: T('vertreten durch', 'représentée par'),
    kundeTitel: fr ? 'Maître d’ouvrage' : weiblich ? 'Bestellerin' : 'Besteller',
    kundeZeilen: [
      w.name,
      kontakt.strasse ?? '',
      [kontakt.plz, kontakt.ort].filter(Boolean).join(' '),
      w.email ?? '',
      w.telefon ?? '',
    ].filter(Boolean),
    position: T('Position', 'Position'),
    anlage: offerte
      ? T(`${o.gegenstand} gemäss Offerte ${offerte}`, `${o.gegenstand} selon l’offre ${offerte}`)
      : o.gegenstand,
    werklohn: o.ab
      ? T('Preis pauschal, inkl. MWST', 'Prix forfaitaire, TVA incluse')
      : T('Werklohn pauschal, inkl. MWST', 'Prix forfaitaire de l’ouvrage, TVA incluse'),
    rate: T('Rate', 'Tranche'),
    total: 'Total',
    zahlHinweis: T(
      'Alle Beträge inkl. MWST. Zahlungsfristen stehen auf den Rechnungen.',
      'Tous les montants TVA incluse. Les délais de paiement figurent sur les factures.',
    ),
    bestimmungenTitel: T('Weitere Bestimmungen', 'Autres dispositions'),
    bestimmungen: o.ab
      ? T(
          `Es gelten die nachstehenden Allgemeinen Geschäftsbedingungen der ${o.firma}. Sie sind Bestandteil der vom Kunden unterzeichneten Offerte.`,
          `Les conditions générales de ${o.firma} ci-après s’appliquent. Elles font partie intégrante de l’offre signée par le client.`,
        )
      : T(
          `Es gelten die nachstehenden Allgemeinen Geschäftsbedingungen der ${o.firma}. Mit seiner Unterschrift bestätigt der Kunde, sie gelesen und akzeptiert zu haben.`,
          `Les conditions générales de ${o.firma} ci-après s’appliquent. Par sa signature, le client confirme les avoir lues et acceptées.`,
        ),
    agbTitel: T(`Allgemeine Geschäftsbedingungen ${o.firma}`, `Conditions générales ${o.firma}`),
    ortDatum,
    ortDatumLabel: T('Ort, Datum', 'Lieu, date'),
  }
}
