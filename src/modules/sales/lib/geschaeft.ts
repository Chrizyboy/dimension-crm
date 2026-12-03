import { passtZurSuche } from '@/lib/kontakt'
import type { Geschaeft, Herkunft, StandBedarf, VerkaufFilter } from '../types'

/** Stände eines Leads ohne Offerte. «Termin gehabt» entsteht von selbst, wenn der Termin vorbei ist. */
const LEAD_STAENDE = ['lead_neu', 'lead_offen', 'lead_spaeter', 'termin', 'kein'] as const
/** Stände einer Offerte (Phase 7 baut die Offerte selbst, der Entscheid lässt sich schon hier festhalten). */
const OFFERT_STAENDE = ['offerte', 'pruefung', 'offeriert', 'nachfassen', 'vertagt', 'angenommen', 'verloren'] as const

/**
 * Wohin ein Geschäft gezogen werden darf. Projekte steuert die Bauplanung (Phase 9);
 * ein Lead kann erst «offeriert» werden, wenn es eine Offerte gibt.
 */
export function erlaubteZiele(g: Pick<Geschaeft, 'projektId' | 'offerteId' | 'verkaufschanceId'>): Set<string> {
  if (g.projektId) return new Set()
  if (g.offerteId) {
    const ziele = new Set<string>(OFFERT_STAENDE)
    if (!g.verkaufschanceId) ziele.delete('pruefung')
    return ziele
  }
  return new Set<string>([...LEAD_STAENDE, 'offerte', 'pruefung'])
}

/** Was beim Wechsel in einen Stand abgefragt werden muss (V170, V200). */
export function standBedarf(von: string, nach: string): StandBedarf {
  switch (nach) {
    case 'kein':
    case 'verloren':
      return 'grund'
    case 'lead_spaeter':
    case 'vertagt':
      return 'datumGrund'
    case 'termin':
      return 'termin'
    case 'offeriert':
      return 'gesendet'
    case 'offerte':
    case 'pruefung':
      // Ohne Besuch zur Offerte: das ist eine Richtofferte und braucht eine Notiz.
      return ['lead_neu', 'lead_offen', 'lead_spaeter'].includes(von) ? 'richtofferte' : 'nichts'
    default:
      return 'nichts'
  }
}

const TAG_MS = 86_400_000

/** Ganze Tage zwischen zwei Daten (ISO), positiv, wenn `bis` später ist. */
export function tageZwischen(von: string, bis: string): number {
  return Math.round((Date.parse(bis.slice(0, 10)) - Date.parse(von.slice(0, 10))) / TAG_MS)
}

/** Heute als ISO-Datum in Schweizer Zeit. */
export function heuteIso(jetzt: Date = new Date()): string {
  return jetzt.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
}

/**
 * Seit wie vielen Tagen liegt ein neuer oder offener Lead ohne Bewegung? Gezählt ab dem letzten
 * Kontakt, sonst ab Eingang oder dem Datum zum Nachfassen. Andere Stände: null.
 */
export function liegtSeit(g: Geschaeft, heute: string = heuteIso()): number | null {
  if (g.stand !== 'lead_neu' && g.stand !== 'lead_offen') return null
  const seit = g.wiedervorlageAm ?? g.eingangAm
  if (!seit) return null
  const zuletzt = g.letzterKontakt?.slice(0, 10)
  return tageZwischen(zuletzt && zuletzt >= seit ? zuletzt : seit, heute)
}

/** Liegt ein Lead zu lange? V233: rot ab 5 Tagen ohne Bewegung. */
export function istLiegengeblieben(g: Geschaeft, heute: string = heuteIso()): boolean {
  return (liegtSeit(g, heute) ?? 0) >= 5
}

/** «in 3 Tagen», «morgen», «heute», «seit 2 Tagen fällig» (V180). */
export function inTagen(iso: string, heute: string = heuteIso()): { tage: number } {
  return { tage: tageZwischen(heute, iso) }
}

/** Herkunft eines Geschäfts: gekauft, wenn die Quelle ein Lead-Anbieter ist (Eigenschaft in der Auswahlliste). */
export function herkunftVon(g: Pick<Geschaeft, 'quelle'>, istAnbieter: (quelle: string) => boolean): Herkunft {
  return g.quelle && istAnbieter(g.quelle) ? 'gekauft' : 'gefunden'
}

/**
 * Passt ein Geschäft zu Suche und Filtern? Leere Filter lassen alles durch. `istAnbieter` braucht es nur für die
 * Herkunft (gekauft/gefunden); ohne bleibt dieser Filter aus.
 */
export function passtZuFilter(g: Geschaeft, f: VerkaufFilter, istAnbieter?: (quelle: string) => boolean): boolean {
  // Gespeicherte Ansichten von früher kennen die Herkunft noch nicht.
  const herkunft = f.herkunft ?? []
  if (herkunft.length && istAnbieter && !herkunft.includes(herkunftVon(g, istAnbieter))) return false
  if (f.standorte.length && !f.standorte.includes(g.standort ?? '')) return false
  if (f.personen.length && !f.personen.includes(g.terminPersonId ?? g.personId ?? '')) return false
  if (f.quellen.length && !f.quellen.includes(g.quelle ?? '')) return false
  if (f.regionen.length && !f.regionen.includes(g.regionId ?? '')) return false
  return passtZurSuche(g, f.suche)
}

/** Summen einer Spalte: Anzahl, Wert in Rappen, Leistung in kWp. */
export function summe(liste: readonly Geschaeft[]): { anzahl: number; rappen: number; kwp: number } {
  let rappen = 0
  let kwp = 0
  for (const g of liste) {
    rappen += g.wertRappen ?? 0
    kwp += g.kwp ?? 0
  }
  return { anzahl: liste.length, rappen, kwp: Math.round(kwp * 10) / 10 }
}

/** Stände, die die Lead-Liste zeigt (Abschnitte Neu & offen, Termin, Nachfassen, Zur Offerte, Kein Interesse). */
export const LISTEN_STAENDE: readonly string[] = [
  'lead_neu',
  'lead_offen',
  'termin',
  'nach_termin',
  'lead_spaeter',
  'offerte',
  'pruefung',
  'kein',
]

/** Erscheint das Geschäft in der Lead-Liste? Nur Leads (mit Verkaufschance) in einem der Listen-Stände. */
export function istListenLead(g: Pick<Geschaeft, 'verkaufschanceId' | 'stand'>): boolean {
  return g.verkaufschanceId !== null && LISTEN_STAENDE.includes(g.stand)
}

/** Ist das Geschäft ein offener Lead (noch keine Offerte, nicht verloren)? */
export function istOffenerLead(g: Geschaeft): boolean {
  return g.verkaufschanceId !== null && g.gruppe === 'lead' && g.stand !== 'kein'
}
