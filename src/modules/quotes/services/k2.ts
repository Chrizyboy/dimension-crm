import type { Json } from '@/types/datenbank'
import { supabase } from '@/services/supabase'
import type { K2Position } from '../lib/k2'

/**
 * K2-Artikelliste in die Stückliste der Offerte übernehmen (ersetzt die K2-Zeilen). Gibt es den Auftrag schon,
 * ersetzt die Datenbank auch dessen K2-Material und reserviert neu. Gibt die Zahl der Teile zurück.
 */
export async function k2ListeUebernehmen(offerteId: string, positionen: readonly K2Position[]): Promise<number> {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  const { data, error } = await supabase.rpc('k2_liste_uebernehmen', {
    p_offerte: offerteId,
    p_positionen: positionen as unknown as Json,
  })
  if (error) throw error
  return data
}
