import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import { vorOrtEinstellung, type VorOrtEinstellung } from '../lib/vorOrt'
import { VOR_ORT_STANDARD } from '../lib/vorOrtStandard'

/**
 * Checklisten des Vor-Ort-Termins: Einstellung `vor_ort` aus der Datenbank, sonst der Standard aus dem Code.
 * Fehlt die Einstellung (oder die Verbindung), arbeitet der Termin trotzdem mit dem Standard.
 */
export function useVorOrtEinstellung(): VorOrtEinstellung {
  const abfrage = useQuery({
    queryKey: ['einstellungen', 'vor_ort'],
    staleTime: 60 * 60_000,
    enabled: supabase !== null,
    queryFn: async () => {
      if (!supabase) return null
      const { data, error } = await supabase
        .from('einstellungen')
        .select('wert')
        .eq('schluessel', 'vor_ort')
        .maybeSingle()
      if (error) throw error
      return data?.wert ?? null
    },
  })
  return vorOrtEinstellung(abfrage.data, VOR_ORT_STANDARD)
}
