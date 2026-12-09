import { useMemo } from 'react'
import { fuellstaende } from '../lib/lagerFuellung'
import { zonenAusPlatz } from '../lib/lagerRaum'
import { useLager } from './useEinkauf'

/**
 * Füllstand je Zone aus dem aktuellen Lagerbestand. Liest dieselbe Abfrage wie die Seite «Lager»; nach jeder Buchung
 * lädt sie neu, darum ändert sich das 3D-Bild im Tagesgeschäft von selbst.
 */
export function useLagerFuellung(): ReadonlyMap<string, number> {
  const lager = useLager()
  return useMemo(
    () => fuellstaende((lager.data ?? []).map((z) => ({ menge: z.menge, codes: zonenAusPlatz(z.lagerplatz) }))),
    [lager.data],
  )
}
