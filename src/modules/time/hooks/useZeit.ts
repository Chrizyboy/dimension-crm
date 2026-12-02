import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import { heute, plusTage } from '../lib/zeit'
import { ladePlan, ladePlanAuswahl } from '../services/plan'
import { ladeKalender, ladeTage, ladeZeiten, ladeZeiterfassung } from '../services/zeit'

const mitDb = supabase !== null

/** Übersicht des Bereichs für Jahr und Woche (jede Minute frisch, damit «läuft seit» stimmt). */
export const useZeiterfassung = (jahr: number, montag: string) =>
  useQuery({
    queryKey: ['zeit', 'uebersicht', jahr, montag],
    enabled: mitDb,
    queryFn: () => ladeZeiterfassung(jahr, montag),
    refetchInterval: 60_000,
  })

/** Kalender (Feiertage je Standort, Abwesenheiten) für einen Monat, unabhängig vom oben gewählten Jahr. */
export const useKalender = (von: string, bis: string) =>
  useQuery({
    queryKey: ['zeit', 'kalender', von, bis],
    enabled: mitDb,
    queryFn: () => ladeKalender(von, bis),
  })

/** Tage einer Person im Zeitraum. */
export const useTage = (person: string | null, von: string, bis: string) =>
  useQuery({
    queryKey: ['zeit', 'tage', person, von, bis],
    enabled: mitDb && Boolean(person),
    queryFn: () => ladeTage(person ?? '', von, bis),
  })

/** Gestempelte Zeiten einer Person im Zeitraum. */
export const useZeiten = (person: string | null, von: string, bis: string) =>
  useQuery({
    queryKey: ['zeit', 'zeiten', person, von, bis],
    enabled: mitDb && Boolean(person),
    queryFn: () => ladeZeiten(person ?? '', von, bis),
  })

/** Nach einer Änderung alles der Zeiterfassung neu laden (auch Baustelle und Planung, die dieselben Daten zeigen). */
export function useNeuLaden() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['zeit'] }),
      qc.invalidateQueries({ queryKey: ['baustelle'] }),
      qc.invalidateQueries({ queryKey: ['projekte'] }),
    ])
}

/**
 * Die laufende Zeit mit Pause (pause_seit, pausen) für Stempeluhr und Knopf oben. Gesucht ab gestern, damit auch
 * eine über Mitternacht laufende Zeit gefunden wird.
 */
export function useLaufend(personId: string | null, laufId: string | null) {
  const tag = heute()
  const zeiten = useZeiten(laufId ? personId : null, plusTage(tag, -1), tag)
  return zeiten.data?.find((z) => z.id === laufId) ?? null
}

/** Plan einer Woche (Mo–Fr) fürs ganze Team. */
export const usePlan = (montag: string) =>
  useQuery({
    queryKey: ['zeit', 'plan', montag],
    enabled: mitDb,
    queryFn: () => ladePlan(montag, plusTage(montag, 4)),
  })

/** Auswahl zum Einteilen, erst geladen, wenn jemand einteilt. */
export const usePlanAuswahl = (aktiv: boolean) =>
  useQuery({ queryKey: ['zeit', 'plan-auswahl'], enabled: mitDb && aktiv, queryFn: ladePlanAuswahl })
