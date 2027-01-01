import type { Grossprojekt, PunkteTeil } from '../types'

/** Höchstpunkte je Baustein des PV-Magnets (wie `intern.gp_bewerten`, Entscheid 0080). */
export const MAGNET_MAX: Partial<Record<PunkteTeil['was'], number>> = {
  groesse: 35,
  eigenverbrauch: 25,
  entscheid: 20,
  anlass: 10,
  naehe: 10,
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
export function magnetGruende(g: Pick<Grossprojekt, 'punkte_details'>, max = 3): MagnetGrund[] {
  return g.punkte_details
    .flatMap((t) => {
      const m = MAGNET_MAX[t.was]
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

/** Summe über Projekte in Arbeit: Leistung in kWp und geschätzte Investition in Rappen (der mögliche Auftragswert). */
export function summe<T extends Pick<Grossprojekt, 'schaetzung'>>(
  liste: T[],
  kwp: (g: T) => number,
): { kwp: number; rappen: number } {
  return liste.reduce((s, g) => ({ kwp: s.kwp + kwp(g), rappen: s.rappen + (g.schaetzung.investition_rappen ?? 0) }), {
    kwp: 0,
    rappen: 0,
  })
}
