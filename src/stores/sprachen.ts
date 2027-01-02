import { create } from 'zustand'
import { gemerktesAngebot, merkeAngebot, wirksameSprache, type SprachAngebot } from '@/lib/sprachen'
import type { Sprache } from '@/types/modul'
import { meldeFehler } from '@/services/fehler'
import { ladeMeineSprachen } from '@/services/mandate'

interface SprachenZustand extends SprachAngebot {
  laden: () => Promise<void>
}

/**
 * Welche Sprachen die angemeldete Person sieht (Chris 01.01.2027: Halora nur noch Deutsch). Die Regel steht in der
 * Datenbank (`meine_sprachen`); bis die Antwort da ist, gilt das zuletzt auf diesem Gerät Gemerkte.
 */
export const useSprachen = create<SprachenZustand>()((set) => ({
  ...gemerktesAngebot(),
  laden: async () => {
    try {
      const angebot = await ladeMeineSprachen()
      if (!angebot) return
      merkeAngebot(angebot)
      set(angebot)
    } catch (fehler) {
      meldeFehler(fehler, 'sprachen')
    }
  },
}))

/**
 * Sprache einer Mail oder eines PDFs an Kunden im aktiven Mandat: die Sprache des Datensatzes, wenn das Mandat sie
 * führt, sonst die erste geführte (Halora: immer Deutsch). Die Sprache am Datensatz bleibt dabei stehen.
 */
export function kundenSprache(wunsch: string | null | undefined): Sprache {
  return wirksameSprache(wunsch === 'fr' ? 'fr' : 'de', useSprachen.getState().kunden)
}
