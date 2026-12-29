import { supabase } from './supabase'

/** Das Grossprojekt, zu dem ein Lead gehört. */
export interface GrossprojektZuLead {
  id: string
  nummer: string | null
  name: string
}

/**
 * Sucht das Grossprojekt zu einem Lead (Entscheid 0073): Ein eigener Fund oder eine Website-Anfrage derselben Firma
 * und der Lead sind EIN Vorgang, die Arbeit läuft im Grossprojekt. Gibt null zurück, wenn der Lead zu keinem gehört.
 */
export async function grossprojektZuLead(leadId: string): Promise<GrossprojektZuLead | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('grossprojekte')
    .select('id, nummer, bauherr, titel')
    .eq('verkaufschance_id', leadId)
    .is('geloescht_am', null)
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data ? { id: data.id, nummer: data.nummer, name: data.bauherr?.trim() || data.titel } : null
}

/**
 * Mandate, in denen ein eigener Fund als ein Vorgang im Grossprojekt läuft (nächster Schritt dort, keine
 * 24-Stunden-Uhr am Lead). Dieselbe Einstellung liest die Datenbank (`intern.gp_automatik`).
 */
export async function ladeEinVorgangMandate(): Promise<string[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('einstellungen')
    .select('wert')
    .eq('schluessel', 'grossprojekte')
    .maybeSingle()
  if (error) throw error
  const wert = (data?.wert ?? {}) as { pipeline?: { automatik?: { mandate?: string[] } } }
  return wert.pipeline?.automatik?.mandate ?? []
}
