import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import {
  ladeWerbeAuftraege,
  ladeWerbeanfragen,
  ladeWerbeEinstellung,
  ladeWerbeEntscheide,
  ladeWerbeKampagnen,
  ladeWerbekosten,
  ladeWebsiteZahlen,
} from '../services/werbung'

const mitDb = supabase !== null

/** Werbe-Kontrolle: alles unter ['marketing', 'werbung', …], damit «neu laden» nach Aktionen alles trifft. */
export const useWerbeEinstellung = () =>
  useQuery({
    queryKey: ['marketing', 'werbung', 'einstellung'],
    queryFn: ladeWerbeEinstellung,
    enabled: mitDb,
    staleTime: 10 * 60_000,
  })

export const useWerbeKampagnen = (an = true) =>
  useQuery({ queryKey: ['marketing', 'werbung', 'kampagnen'], queryFn: ladeWerbeKampagnen, enabled: mitDb && an })

export const useWerbeanfragen = (von: string, bis: string, an = true) =>
  useQuery({
    queryKey: ['marketing', 'werbung', 'anfragen', von, bis],
    queryFn: () => ladeWerbeanfragen(von, bis),
    enabled: mitDb && an,
  })

export const useWerbekosten = (von: string, bis: string, an = true) =>
  useQuery({
    queryKey: ['marketing', 'werbung', 'kosten', von, bis],
    queryFn: () => ladeWerbekosten(von, bis),
    enabled: mitDb && an,
  })

export const useWerbeEntscheide = (an = true) =>
  useQuery({ queryKey: ['marketing', 'werbung', 'entscheide'], queryFn: ladeWerbeEntscheide, enabled: mitDb && an })

export const useWerbeAuftraege = (an = true) =>
  useQuery({ queryKey: ['marketing', 'werbung', 'auftraege'], queryFn: ladeWerbeAuftraege, enabled: mitDb && an })

/** Rechner-Zahlen von halora.ch (stündlich vom Zeitplan geholt). */
export const useWebsiteZahlen = (von: string, bis: string, an = true) =>
  useQuery({
    queryKey: ['marketing', 'werbung', 'website', von, bis],
    queryFn: () => ladeWebsiteZahlen(von, bis),
    enabled: mitDb && an,
  })
