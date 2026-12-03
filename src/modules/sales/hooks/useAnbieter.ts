import { useCallback } from 'react'
import { useAuswahl } from '@/hooks/useAuswahl'

/** Ist eine Quelle ein Lead-Anbieter (gekaufte Leads) statt eigene Leads? Steht in der Auswahlliste. */
export function useAnbieter(): (quelle: string) => boolean {
  const quellen = useAuswahl('quelle')
  // Gleiche Funktion, solange sich die Liste nicht ändert: Filter und Zahlen rechnen sonst bei jedem Zeichnen neu.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `finde` hängt nur an den geladenen Werten
  return useCallback((q: string) => quellen.finde(q)?.eigenschaften.anbieter === true, [quellen.werte])
}
