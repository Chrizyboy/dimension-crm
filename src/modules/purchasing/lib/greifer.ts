import type { GreiferZeile } from '../types'

/** Menge, die aus dem Lager gegriffen wird (höchstens, was da ist). */
export function greifMenge(z: GreiferZeile): number {
  return Math.max(0, Math.min(z.menge - z.entnommen, z.frei + z.reserviert))
}

/**
 * Greiferzettel getrennt (Chris 08.12.2026: «alles, was zu bestellen ist, nicht zusammen, sondern getrennt»):
 * «Aus dem Lager» hat alles, was zu greifen ist (oder schon gegriffen), «Zu bestellen» alles, was fehlt. Was nur
 * teilweise da ist, steht in beiden: greifen, was da ist, bestellen, was fehlt.
 */
export function greiferTeile(zeilen: readonly GreiferZeile[]): { greifen: GreiferZeile[]; bestellen: GreiferZeile[] } {
  return {
    greifen: zeilen.filter((z) => greifMenge(z) > 0 || z.zu_bestellen === 0),
    bestellen: zeilen.filter((z) => z.zu_bestellen > 0),
  }
}
