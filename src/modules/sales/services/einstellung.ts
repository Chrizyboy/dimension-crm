import { supabase } from '@/services/supabase'
import { mitStandard, VERKAUF_STANDARD, type VerkaufEinstellung } from '../lib/einstellung'

/** ISO-Datum `tage` Tage vor/nach heute. */
function umTage(tage: number): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + tage)
  return d.toISOString().slice(0, 10)
}

/**
 * Einstellungen des Verkaufs (Uhr, Arbeitszeit, Richtpreis); fehlt die Zeile, gelten die Standardwerte. Die Feiertage
 * kommen dazu aus derselben Rechnung wie in der Datenbank (`verkauf_feiertage`, wie die Zeiterfassung), damit die Uhr
 * am Neujahr nicht läuft (Prüfrunde 5, K5-12). Fehlt die Funktion (Cloud noch alt), bleibt die Liste der Einstellung.
 */
export async function ladeVerkaufEinstellung(): Promise<VerkaufEinstellung> {
  if (!supabase) return VERKAUF_STANDARD
  const [zeile, frei] = await Promise.all([
    supabase.from('einstellungen').select('wert').eq('schluessel', 'verkauf').maybeSingle(),
    supabase.rpc('verkauf_feiertage', { p_von: umTage(-90), p_bis: umTage(60) }),
  ])
  if (zeile.error) throw zeile.error
  const e = mitStandard(zeile.data?.wert)
  const tage = frei.error ? [] : ((frei.data ?? []) as unknown as string[])
  return tage.length ? { ...e, feiertage: [...new Set([...e.feiertage, ...tage])] } : e
}
