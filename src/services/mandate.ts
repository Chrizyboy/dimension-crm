import { alsMandant, type Mandant } from '@/lib/mandat'
import { alsSprachen, type SprachAngebot } from '@/lib/sprachen'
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
  // Ohne `bind`: dessen Typ wird mit den vielen erzeugten Funktionen zu tief (TS2589).
  const client = supabase as unknown as {
    rpc: (f: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: Error | null }>
  }
  const { data, error } = await client.rpc(name, argumente)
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

/**
 * Sprachen der App und der Kundinnen und Kunden im aktiven Mandat (Funktion meine_sprachen). Halora bietet nur
 * Deutsch an; die Monteure behalten in der App ihre Sprache.
 */
export async function ladeMeineSprachen(): Promise<SprachAngebot | null> {
  const roh = (await rufe('meine_sprachen')) as { oberflaeche?: unknown; kunden?: unknown } | null
  if (!roh) return null
  return { oberflaeche: alsSprachen(roh.oberflaeche), kunden: alsSprachen(roh.kunden) }
}

/** Wechselt das aktive Mandat; die Datenbank prüft, ob die Person dorthin darf. */
export async function wechsleMandat(mandant: Mandant): Promise<void> {
  await rufe('mandant_wechseln', { p_mandant: mandant })
}

/** Tabellen, deren Akten ins andere Mandat verschoben werden können (Knopf in der Akte). */
export type MandatTabelle =
  'kontakte' | 'verkaufschancen' | 'offerten' | 'projekte' | 'service_faelle' | 'werkvertraege'

/** Antwort von mandat_verschieben: was mitkommt (je Tabelle) und welche Kunden/Gebäude kopiert werden. */
export interface VerschiebenAntwort {
  zaehler: Record<string, number>
  kopiert: { tabelle: 'kontakte' | 'objekte'; name: string }[]
}

/**
 * Verschiebt eine Akte mit ihrer ganzen Auftrags-Kette ins andere Mandat (nur Administration in beiden Mandaten).
 * Mit `probe` wird nur gezählt, für die Rückfrage. Die Regeln (Kette, Kunde mitnehmen oder kopieren) stehen in
 * der Datenbank-Funktion mandat_verschieben.
 */
export async function mandatVerschieben(
  tabelle: MandatTabelle,
  id: string,
  mandant: Mandant,
  probe = false,
): Promise<VerschiebenAntwort> {
  const roh = (await rufe('mandat_verschieben', {
    p_tabelle: tabelle,
    p_id: id,
    p_mandant: mandant,
    p_probe: probe,
  })) as Partial<VerschiebenAntwort> | null
  return { zaehler: roh?.zaehler ?? {}, kopiert: roh?.kopiert ?? [] }
}
