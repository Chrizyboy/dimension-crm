import { create } from 'zustand'
import { gemerktesAngebot, merkeAngebot, type SprachAngebot } from '@/lib/sprachen'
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
