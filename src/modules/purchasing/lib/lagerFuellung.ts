/**
 * Füllstand je Zone im 3D-Bild (Chris 08.12.2026: «jeder Lagerplatz, der befüllt ist, soll befüllt dargestellt werden
 * anhand wie vieler Artikel im Fach sind; wenn 0, leer lassen»). Es gibt keine Fach-Kapazität, darum zählt die Menge
 * im Vergleich zum vollsten Platz derselben Art (Kleinteile mit Kleinteilen, Schienen mit Schienen …), logarithmisch,
 * damit 30 Schrauben neben 6000 nicht unsichtbar werden. 0 oder weniger = leer (kein Eintrag).
 */

/** Ein Bestand mit den Zonen seines Platzes (aus `zonenAusPlatz`). */
export interface ZonenBestand {
  menge: number
  codes: readonly string[]
}

const ART = /^(R3|K|R|S|M|E)/

/** Art einer Zone für den Vergleich («K5E1» → «K», «R3A1» → «R3» (Kabelwand)). */
export function zonenArt(code: string): string {
  return ART.exec(code)?.[1] ?? code
}

/** Menge je Zone summieren (verteilt auf alle Zonen, wenn ein Platz mehrere meint) und in 0.2–1 umrechnen. */
export function fuellstaende(bestaende: readonly ZonenBestand[]): Map<string, number> {
  const menge = new Map<string, number>()
  for (const b of bestaende) {
    if (!(b.menge > 0) || b.codes.length === 0) continue
    for (const c of b.codes) menge.set(c, (menge.get(c) ?? 0) + b.menge / b.codes.length)
  }
  const hoechst = new Map<string, number>()
  for (const [c, m] of menge) hoechst.set(zonenArt(c), Math.max(hoechst.get(zonenArt(c)) ?? 0, m))
  const stand = new Map<string, number>()
  for (const [c, m] of menge) {
    const max = hoechst.get(zonenArt(c)) ?? m
    stand.set(c, Math.round((0.2 + (0.8 * Math.log1p(m)) / Math.log1p(max)) * 100) / 100)
  }
  return stand
}
