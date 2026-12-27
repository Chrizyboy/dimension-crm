import { useQuery } from '@tanstack/react-query'
import { ladeFreigebende, ladeMetricool } from '../services/metricool'

/** Metricool-Einstellungen je Mandat (für Freigabe-Recht und die Karte der Administration). */
export function useMetricool() {
  return useQuery({
    queryKey: ['marketing', 'metricool'],
    queryFn: ladeMetricool,
    staleTime: 60_000,
  })
}

/** Personen zur Wahl der Freigebenden. */
export function useFreigebende(aktiv: boolean) {
  return useQuery({
    queryKey: ['marketing', 'freigebende'],
    queryFn: ladeFreigebende,
    enabled: aktiv,
  })
}
