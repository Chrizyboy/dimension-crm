import { useQuery } from '@tanstack/react-query'
import type { WegDaten } from '@/lib/wegZumVertrag'
import { supabase } from './supabase'

/** Von wo aus die Liste geöffnet wird: Lead (Verkaufschance) oder Offerte. */
export interface WegAnker {
  verkaufschanceId?: string | null
  offerteId?: string | null
}

/** Lädt die Tatsachen eines Verkaufs in einer Abfrage (`weg_zum_vertrag`, mit RLS der Person). */
export async function ladeWeg(a: WegAnker): Promise<WegDaten> {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  const { data, error } = await supabase.rpc('weg_zum_vertrag', {
    ...(a.verkaufschanceId ? { p_verkaufschance_id: a.verkaufschanceId } : {}),
    ...(a.offerteId ? { p_offerte_id: a.offerteId } : {}),
  })
  if (error) throw error
  return data as unknown as WegDaten
}

/** Gemeinsame Liste vom Termin bis zum Vertrag für Lead, Offerte und Vertrag. */
export function useWegZumVertrag(a: WegAnker) {
  return useQuery({
    queryKey: ['weg-zum-vertrag', a.verkaufschanceId ?? null, a.offerteId ?? null],
    queryFn: () => ladeWeg(a),
    enabled: !!(a.verkaufschanceId || a.offerteId),
    staleTime: 10_000,
  })
}
