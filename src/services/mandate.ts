import { alsMandant, type Mandant } from '@/lib/mandat'
import { supabase } from '@/services/supabase'

/** Ein Mandat, in das die angemeldete Person wechseln darf. */
export interface MandatEintrag {
  schluessel: Mandant
  name: string
}

export interface MeineMandate {
  aktiv: Mandant
  mandate: MandatEintrag[]
}

/**
 * Aufruf einer Datenbank-Funktion der Mandate. Die erzeugten Typen (npm run db:typen) kennen sie erst nach dem
 * nächsten Neuerzeugen; bis dahin bewusst ohne Typprüfung der Namen, die Antwort prüft der Aufrufer.
 */
async function rufe(name: string, argumente?: Record<string, unknown>): Promise<unknown> {
  if (!supabase) throw new Error('nicht_verbunden')
  const rpc = supabase.rpc.bind(supabase) as unknown as (
    f: string,
    a?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: Error | null }>
  const { data, error } = await rpc(name, argumente)
  if (error) throw error
  return data
}

/** Aktives Mandat und erlaubte Mandate der angemeldeten Person (Funktion meine_mandate). */
export async function ladeMeineMandate(): Promise<MeineMandate | null> {
  const roh = (await rufe('meine_mandate')) as {
    aktiv?: string
    mandate?: { schluessel: string; name: string }[] | null
  } | null
  if (!roh) return null
  return {
    aktiv: alsMandant(roh.aktiv),
    mandate: (roh.mandate ?? []).map((m) => ({ schluessel: alsMandant(m.schluessel), name: m.name })),
  }
}

/** Wechselt das aktive Mandat; die Datenbank prüft, ob die Person dorthin darf. */
export async function wechsleMandat(mandant: Mandant): Promise<void> {
  await rufe('mandant_wechseln', { p_mandant: mandant })
}

/**
 * Verschiebt einen Kunden mit allem, was an ihm hängt, ins andere Mandat (nur Administration in beiden Mandaten).
 * Gibt zurück, wie viele Datensätze je Tabelle mitgekommen sind.
 */
export async function kundeVerschieben(kontaktId: string, mandant: Mandant): Promise<Record<string, number>> {
  const zaehler = await rufe('kunde_mandant_setzen', { p_kontakt: kontaktId, p_mandant: mandant })
  return (zaehler ?? {}) as Record<string, number>
}
