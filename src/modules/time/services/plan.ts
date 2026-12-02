import { supabase } from '@/services/supabase'
import type { PlanArt, PlanAuswahl, PlanDaten } from '../types'

/**
 * Datenzugriff des Reiters «Plan». Wer einteilen darf (Zeit-Leitung, Recht «planung») und was fremde Personen
 * sehen, entscheidet die Datenbank (`zeit_plan`, `plan_einteilen`, `plan_entfernen`).
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Plan eines Zeitraums (höchstens 6 Wochen): Personen, Abwesenheiten, Einträge, Posten. */
export async function ladePlan(von: string, bis: string): Promise<PlanDaten> {
  const { data, error } = await db().rpc('zeit_plan', { p_von: von, p_bis: bis })
  if (error) throw error
  return data as unknown as PlanDaten
}

/** Laufende Projekte und offene Service-Fälle zum Einteilen. */
export async function ladePlanAuswahl(): Promise<PlanAuswahl> {
  const { data, error } = await db().rpc('plan_auswahl')
  if (error) throw error
  return data as unknown as PlanAuswahl
}

/** Person an einem Tag einteilen (Projekt, Service-Fall mit Uhrzeit oder interner Posten). */
export async function planEinteilen(p: {
  person_id: string
  tag: string
  art: PlanArt
  ziel: string
  zeit?: string
}): Promise<void> {
  const { error } = await db().rpc('plan_einteilen', { p })
  if (error) throw error
}

/** Person an einem Tag aus einem Eintrag nehmen. */
export async function planEntfernen(p: { person_id: string; tag: string; art: PlanArt; ziel: string }): Promise<void> {
  const { error } = await db().rpc('plan_entfernen', { p })
  if (error) throw error
}
