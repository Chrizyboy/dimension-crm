import { STUFEN, type Grossprojekt, type PipelineRegeln, type Stufe } from '../types'

/** Standard, falls die Einstellung fehlt (gleich wie die Migration). */
const STANDARD_PROZENT: Record<Stufe, number> = {
  qualifizieren: 10,
  erstkontakt: 20,
  besichtigung: 35,
  daten: 50,
  angebot: 65,
  vertrag: 100,
  verloren: 0,
}

/** Wahrscheinlichkeit einer Stufe in Prozent (aus der Einstellung, sonst Standard). */
export function prozent(stufe: Stufe, regeln: PipelineRegeln | undefined): number {
  return regeln?.stufen?.find((s) => s.id === stufe)?.prozent ?? STANDARD_PROZENT[stufe]
}

/** Woher die Leistung eines Projekts stammt, von verbindlich bis grob. */
export type KwpQuelle = 'vertrag' | 'rechner' | 'eignung' | 'schaetzung'

type MitLeistung = Pick<Grossprojekt, 'vertrag_kwp' | 'rechnung' | 'schaetzung'> &
  Partial<Pick<Grossprojekt, 'eignung'>>

/**
 * Die eine Leistung eines Projekts mit ihrer Herkunft: unterschrieben, sonst der eigene Wert im Rechner, sonst die
 * Anlage auf den Verbrauch ausgelegt (Prüfung der Datenbank), sonst die Schätzung vom Dach. Dieselbe Reihenfolge
 * nutzt der Rechner; so zeigen Pipeline, Karte und Akte dieselbe Zahl.
 */
export function kwpMitQuelle(g: MitLeistung): { kwp: number; quelle: KwpQuelle | null } {
  if (g.vertrag_kwp != null) return { kwp: g.vertrag_kwp, quelle: 'vertrag' }
  if (g.rechnung.kwp != null) return { kwp: g.rechnung.kwp, quelle: 'rechner' }
  if (g.eignung?.kwp_empfohlen) return { kwp: g.eignung.kwp_empfohlen, quelle: 'eignung' }
  if (g.schaetzung.kwp != null) return { kwp: g.schaetzung.kwp, quelle: 'schaetzung' }
  return { kwp: 0, quelle: null }
}

/** Leistung in kWp (siehe `kwpMitQuelle`). */
export function kwpVon(g: MitLeistung): number {
  return kwpMitQuelle(g).kwp
}

/** In Arbeit: bewilligt, mit Stufe, weder unterschrieben noch verloren. */
export function inArbeit(g: Pick<Grossprojekt, 'stand' | 'stufe'>): boolean {
  return g.stand === 'bewilligt' && g.stufe !== null && g.stufe !== 'vertrag' && g.stufe !== 'verloren'
}

/**
 * Braucht das Projekt heute jemanden? Schritt heute fällig oder überfällig, oder gar kein nächster Schritt. Sortiert
 * wird nach Datum, Projekte ohne Schritt zuerst (die sind sonst unsichtbar).
 */
export function heuteZuTun<
  T extends Pick<Grossprojekt, 'stand' | 'stufe' | 'naechster_schritt' | 'naechster_schritt_am'>,
>(liste: readonly T[], heute: string): T[] {
  return liste
    .filter((g) => inArbeit(g) && (!g.naechster_schritt || (g.naechster_schritt_am ?? '9999') <= heute))
    .sort((a, b) => (a.naechster_schritt_am ?? '').localeCompare(b.naechster_schritt_am ?? ''))
}

/** Ist der nächste Schritt überfällig? (Datum vor heute, heute als JJJJ-MM-TT) */
export function ueberfaellig(g: Pick<Grossprojekt, 'naechster_schritt_am' | 'stufe'>, heute: string): boolean {
  return !!g.naechster_schritt_am && g.naechster_schritt_am < heute && g.stufe !== 'vertrag' && g.stufe !== 'verloren'
}

/** Gehört das Grossprojekt in die Pipeline (bewilligt, mit Stufe)? */
export function inPipeline(g: Pick<Grossprojekt, 'stand' | 'stufe'>): boolean {
  return g.stand === 'bewilligt' && g.stufe !== null
}

export interface PipelineZahlen {
  /** Offene Projekte (ohne Vertrag und Verloren). */
  offen: number
  kwpOffen: number
  kwpGewichtet: number
  /** Unterschrieben bis Ende des Zieljahrs. */
  kwpVertrag: number
  zielKwp: number
  zielJahr: number
  ueberfaellig: number
  ohneSchritt: number
  /** Investition gewichtet (Rappen), aus der Schätzung skaliert auf die kWp. */
  investitionGewichtet: number
}

/** Kennzahlen der Pipeline für die Leiste oben. Rechnet nur in der App, damit Zahl und Board übereinstimmen. */
export function pipelineZahlen(
  liste: Grossprojekt[],
  regeln: PipelineRegeln | undefined,
  heute: string,
): PipelineZahlen {
  const zielJahr = regeln?.ziel?.jahr ?? 2027
  const z: PipelineZahlen = {
    offen: 0,
    kwpOffen: 0,
    kwpGewichtet: 0,
    kwpVertrag: 0,
    zielKwp: regeln?.ziel?.kwp ?? 2000,
    zielJahr,
    ueberfaellig: 0,
    ohneSchritt: 0,
    investitionGewichtet: 0,
  }
  for (const g of liste) {
    if (!inPipeline(g) || !g.stufe || g.stufe === 'verloren') continue
    const kwp = kwpVon(g)
    if (g.stufe === 'vertrag') {
      if (!g.vertrag_am || Number(g.vertrag_am.slice(0, 4)) <= zielJahr) z.kwpVertrag += kwp
      continue
    }
    const anteil = prozent(g.stufe, regeln) / 100
    z.offen += 1
    z.kwpOffen += kwp
    z.kwpGewichtet += kwp * anteil
    const s = g.schaetzung
    if (s.kwp && s.investition_rappen) z.investitionGewichtet += (s.investition_rappen / s.kwp) * kwp * anteil
    if (ueberfaellig(g, heute)) z.ueberfaellig += 1
    if (!g.naechster_schritt) z.ohneSchritt += 1
  }
  return z
}

/** Projekte je Stufe für das Board, darin überfällige zuerst, dann nach Datum des nächsten Schritts. */
export function nachStufe(liste: Grossprojekt[]): Record<(typeof STUFEN)[number], Grossprojekt[]> {
  const leer = Object.fromEntries(STUFEN.map((s) => [s, [] as Grossprojekt[]])) as Record<
    (typeof STUFEN)[number],
    Grossprojekt[]
  >
  for (const g of liste) {
    if (inPipeline(g) && g.stufe && g.stufe !== 'verloren') leer[g.stufe].push(g)
  }
  for (const s of STUFEN) {
    leer[s].sort((a, b) => (a.naechster_schritt_am ?? '9999').localeCompare(b.naechster_schritt_am ?? '9999'))
  }
  return leer
}

/** Megawatt mit einer Stelle: 3.9 MWp; unter 1 MWp in kWp. */
export function leistung(kwp: number): string {
  return kwp >= 1000 ? `${(kwp / 1000).toFixed(1)} MWp` : `${String(Math.round(kwp))} kWp`
}

/** Heute als JJJJ-MM-TT in Zürcher Zeit (Fälligkeiten sind ganze Tage). */
export function heuteIso(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
}
