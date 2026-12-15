import { create } from 'zustand'
import { gemerktesMandat, zeigeMandat, type Mandant } from '@/lib/mandat'
import { meldeFehler } from '@/services/fehler'
import { ladeMeineMandate, wechsleMandat, type MandatEintrag } from '@/services/mandate'

interface MandatZustand {
  /** Mandat, in dem die Person gerade arbeitet. */
  aktiv: Mandant
  /** Mandate, in die sie wechseln darf; mehr als eines = Umschalter oben sichtbar. */
  mandate: MandatEintrag[]
  wechselt: boolean
  laden: () => Promise<void>
  wechseln: (mandant: Mandant) => Promise<void>
}

/** Aktives Mandat der angemeldeten Person (Entscheid 0068). Die Datenbank filtert, die Oberfläche zeigt nur an. */
export const useMandat = create<MandatZustand>()((set, get) => ({
  aktiv: gemerktesMandat(),
  mandate: [],
  wechselt: false,
  laden: async () => {
    try {
      const m = await ladeMeineMandate()
      if (!m) return
      zeigeMandat(m.aktiv)
      set({ aktiv: m.aktiv, mandate: m.mandate })
    } catch (fehler) {
      meldeFehler(fehler, 'mandat')
    }
  },
  wechseln: async (mandant) => {
    if (mandant === get().aktiv || get().wechselt) return
    set({ wechselt: true })
    try {
      await wechsleMandat(mandant)
      zeigeMandat(mandant)
      // Alle geladenen Listen gehören zum alten Mandat: neu starten ist am sichersten und dauert unter einer Sekunde.
      window.location.hash = '#/'
      window.location.reload()
    } catch (fehler) {
      meldeFehler(fehler, 'mandat')
      set({ wechselt: false })
    }
  },
}))
