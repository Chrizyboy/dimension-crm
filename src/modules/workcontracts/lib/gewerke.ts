import type { OffertPosition, Werkvertrag } from '../types'

/** Was der Vertrag erstellt; Photovoltaik und Speicher aus den Eckdaten, der Rest aus Titel und Positionen. */
export type Gewerk = 'pv' | 'speicher' | 'ladestation' | 'waermepumpe' | 'klima' | 'dach'

const MUSTER: Record<Exclude<Gewerk, 'pv' | 'speicher'>, RegExp> = {
  ladestation: /ladestation|wallbox|borne de recharge|station de recharge/i,
  waermepumpe: /w[äa]rmepumpe|pompe [àa] chaleur|\bPAC\b/i,
  klima: /klima|climatisation|split/i,
  dach: /dachsanierung|dach (neu|eindeck)|d[äa]mmung|toiture|couverture/i,
}

// Prüfrunde 6 (N2): Puffer-, Warmwasser- und Kombispeicher einer Wärmepumpe sind keine Batterie.
const BATTERIE = /batterie|akku|stromspeicher|energiespeicher|stockage|sigenstor|luna2000|\d\s*kWh\b/i
const WAERMESPEICHER = /puffer|warmwasser|brauchwasser|kombi|boiler|w[äa]rmespeicher|hygiene|tampon|eau chaude|ballon/i

/** Steht im Text ein Batteriespeicher (und nicht ein Wärmespeicher)? */
export function istBatterie(text: string): boolean {
  return BATTERIE.test(text) && !WAERMESPEICHER.test(text)
}

const NAMEN: Record<Gewerk, { de: string; fr: string }> = {
  pv: { de: 'Photovoltaikanlage', fr: 'installation photovoltaïque' },
  speicher: { de: 'Batteriespeicher', fr: 'batterie de stockage' },
  ladestation: { de: 'Ladestation', fr: 'borne de recharge' },
  waermepumpe: { de: 'Wärmepumpe', fr: 'pompe à chaleur' },
  klima: { de: 'Klimaanlage', fr: 'climatisation' },
  dach: { de: 'Dacharbeiten', fr: 'travaux de toiture' },
}

/**
 * Gewerke des Auftrags (Prüfrunde 5, B1: ein Vertrag über Photovoltaik und Wärmepumpe nannte nur die
 * Photovoltaikanlage). Nicht bestellte Optionen zählen nicht.
 */
export function gewerke(
  w: Pick<Werkvertrag, 'kwp' | 'anzahlModule' | 'batterie' | 'titel'>,
  bestellt: readonly Pick<OffertPosition, 'bezeichnung'>[] = [],
): Gewerk[] {
  const texte = [w.titel ?? '', ...bestellt.map((p) => p.bezeichnung)]
  const treffer = (m: RegExp) => texte.some((t) => m.test(t))
  const liste: Gewerk[] = []
  if ((w.kwp ?? 0) > 0 || (w.anzahlModule ?? 0) > 0) liste.push('pv')
  if (w.batterie || texte.some(istBatterie)) liste.push('speicher')
  for (const g of Object.keys(MUSTER) as (keyof typeof MUSTER)[]) if (treffer(MUSTER[g])) liste.push(g)
  return liste
}

/** «Photovoltaikanlage, Batteriespeicher und Wärmepumpe» in der Sprache des Vertrags. */
export function gewerkeText(liste: readonly Gewerk[], fr: boolean, kwp?: string | null): string {
  const namen = liste.map((g) => {
    const n = NAMEN[g][fr ? 'fr' : 'de']
    if (g !== 'pv' || !kwp) return n
    return fr ? `${n} de ${kwp} kWc` : `${kwp} kWp ${n}`
  })
  if (namen.length <= 1) return namen[0] ?? ''
  return `${namen.slice(0, -1).join(', ')} ${fr ? 'et' : 'und'} ${namen.at(-1) ?? ''}`
}

/**
 * Optionen der Offerte, die schon zum Auftrag gehören (Prüfrunde 5, S2: Variante «mit Batteriespeicher» gewählt,
 * im Dialog stand die Batterie als nicht bestellt). Vorschlag für die Häkchen, der Mensch kann ändern.
 */
export function optionenVorschlag(
  o: { batterie: string | null; titel?: string | null },
  positionen: readonly OffertPosition[],
): string[] {
  const text = `${o.titel ?? ''} ${o.batterie ?? ''}`
  return positionen
    .filter((p) => p.optional)
    .filter(
      (p) =>
        (!!o.batterie && istBatterie(p.bezeichnung)) ||
        (MUSTER.ladestation.test(text) && MUSTER.ladestation.test(p.bezeichnung)) ||
        (MUSTER.waermepumpe.test(text) && MUSTER.waermepumpe.test(p.bezeichnung)),
    )
    .map((p) => p.bezeichnung)
}
