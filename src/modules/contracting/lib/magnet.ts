import type { Grossprojekt, GrossprojektRegeln, PunkteTeil } from '../types'

/** Die Bausteine des PV-Magnets. */
type MagnetTeil = 'groesse' | 'eigenverbrauch' | 'entscheid' | 'anlass' | 'naehe'

/** Höchstpunkte je Baustein des PV-Magnets, wenn die Einstellungen (noch) nicht geladen sind (Entscheid 0082). */
export const MAGNET_MAX: Record<MagnetTeil, number> = {
  groesse: 35,
  eigenverbrauch: 25,
  entscheid: 20,
  anlass: 10,
  naehe: 10,
}

const hoechster = (werte: Record<string, number> | { punkte: number }[] | undefined): number | undefined => {
  if (!werte) return undefined
  const zahlen = Array.isArray(werte) ? werte.map((w) => w.punkte) : Object.values(werte)
  return zahlen.length ? Math.max(...zahlen) : undefined
}

/**
 * Höchstpunkte je Baustein aus `einstellungen.grossprojekte.magnet` (so rechnet auch `intern.gp_bewerten`), sonst
 * `MAGNET_MAX`. Ändert die Administration die Werte, stimmen Karte und Bewertung weiter.
 */
export function magnetMax(regeln?: Pick<GrossprojektRegeln, 'magnet'>): Record<MagnetTeil, number> {
  const m = regeln?.magnet
  return {
    groesse: m?.groesse_max ?? MAGNET_MAX.groesse,
    eigenverbrauch: hoechster(m?.eigenverbrauch) ?? MAGNET_MAX.eigenverbrauch,
    entscheid: hoechster(m?.entscheid) ?? MAGNET_MAX.entscheid,
    anlass: hoechster(m?.anlass) ?? MAGNET_MAX.anlass,
    naehe: hoechster(m?.naehe) ?? MAGNET_MAX.naehe,
  }
}

/** Ein Grund, warum ein Treffer ein guter Grossauftrag ist: Baustein und Wert aus der Bewertung. */
export interface MagnetGrund {
  was: PunkteTeil['was']
  wert: string | number | null
}

/**
 * Die stärksten Gründe eines Treffers in Worten für die Karte: nur Bausteine des PV-Magnets, die mindestens die Hälfte
 * ihrer Punkte bringen, die stärksten zuerst (gemessen am Anteil), höchstens `max`. So sieht man in zwei Sekunden,
 * warum sich der Anruf lohnt, statt eine Punktzahl zu deuten.
 */
export function magnetGruende(
  g: Pick<Grossprojekt, 'punkte_details'>,
  max = 3,
  hoechst: Partial<Record<PunkteTeil['was'], number>> = MAGNET_MAX,
): MagnetGrund[] {
  return g.punkte_details
    .flatMap((t) => {
      const m = hoechst[t.was]
      return m && t.punkte * 2 >= m ? [{ was: t.was, wert: t.wert, anteil: t.punkte / m }] : []
    })
    .sort((a, b) => b.anteil - a.anteil)
    .slice(0, max)
    .map(({ was, wert }) => ({ was, wert }))
}

/**
 * Was fehlt, damit man den Treffer angehen kann: Eigentümer (wer entscheidet) und eine Ansprechperson. Aus der Akte
 * oder dem Vorschlag der Recherche.
 */
export function fehlt(g: Pick<Grossprojekt, 'bauherr' | 'ansprechperson' | 'recherche'>): ('eigentuemer' | 'person')[] {
  const r = g.recherche
  const aus: ('eigentuemer' | 'person')[] = []
  if (!g.bauherr?.trim() && !r?.eigentuemer?.name) aus.push('eigentuemer')
  if (!g.ansprechperson?.name && !r?.ansprechpersonen?.[0]?.name) aus.push('person')
  return aus
}

/**
 * Möglicher PV-Auftrag in Rappen, gleich wie «Auftrag für uns» in der Akte: die Anlage auf den Verbrauch ausgelegt
 * (Youdera-Prüfung), sonst das ganze geeignete Dach. Wärme zählt hier bewusst nicht (PV-Magnet).
 */
export function auftragPv(g: Pick<Grossprojekt, 'schaetzung' | 'eignung'>): number {
  const anlage = g.eignung.investition_chf
  return anlage && anlage > 0 ? anlage * 100 : (g.schaetzung.investition_rappen ?? 0)
}

/** Summe über Projekte in Arbeit: Leistung in kWp (dieselbe wie in der Akte, siehe `kwpMitQuelle`). */
export function summe<T>(liste: T[], kwp: (g: T) => number): number {
  return liste.reduce((s, g) => s + kwp(g), 0)
}
