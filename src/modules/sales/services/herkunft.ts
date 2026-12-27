import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Herkunft-Code eines Leads (erkannt oder von Hand gewählt). */
export async function ladeHerkunftCode(verkaufschanceId: string): Promise<string | null> {
  const { data, error } = await db()
    .from('verkaufschancen')
    .select('herkunft_code, herkunft')
    .eq('id', verkaufschanceId)
    .maybeSingle()
  if (error) throw error
  return data?.herkunft_code ?? null
}

/** Herkunft von Hand wählen (Telefon, Messe, Empfehlung …); leer = wieder automatisch erkennen. */
export async function setzeHerkunft(verkaufschanceId: string, code: string) {
  const { error } = await db().rpc('lead_herkunft_setzen', { p_id: verkaufschanceId, p_code: code })
  if (error) throw error
}
