import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ladePlan, ladePlanAufgaben, ladePlanKosten, ladePlanZahlen } from '../services/plan'

const PLAN = ['marketing', 'plan'] as const

/** Plan des Jahres. */
export function usePlan(jahr: number) {
  return useQuery({ queryKey: [...PLAN, 'daten', jahr], queryFn: () => ladePlan(jahr) })
}

/** Aufgaben des Plans. */
export function usePlanAufgaben(jahr: number) {
  return useQuery({ queryKey: [...PLAN, 'aufgaben', jahr], queryFn: () => ladePlanAufgaben(jahr) })
}

/** Zahlen aus den Leads je Monat und Herkunft. */
export function usePlanZahlen(jahr: number) {
  return useQuery({ queryKey: [...PLAN, 'zahlen', jahr], queryFn: () => ladePlanZahlen(jahr) })
}

/** Ist-Kosten (nur mit Recht Preise/Finanzen). */
export function usePlanKosten(jahr: number, darf: boolean) {
  return useQuery({ queryKey: [...PLAN, 'kosten', jahr], queryFn: () => ladePlanKosten(jahr), enabled: darf })
}

/** Nach einer Änderung alles vom Plan neu laden. */
export function usePlanNeuLaden() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: PLAN })
}
