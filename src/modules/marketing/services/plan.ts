import { supabase } from '@/services/supabase'
import type { PlanDaten, PlanKosten, PlanZahl } from '../lib/plan'

/**
 * Marketingplan (Chris 27.12.2026): Plan, Plan-Aufgaben, Ist-Kosten und Zahlen aus den Leads. Regeln (wer darf,
 * echte Aufgaben für Chris und Loris, Stand der Kanäle) liegen in der Datenbank.
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Eine Aufgabe des Plans. */
export interface PlanAufgabe {
  id: string
  monat: number
  text: string
  wer_id: string | null
  wer: string | null
  notiz: string | null
  erledigt_am: string | null
  aufgabe_id: string | null
}

/** Plan eines Jahres (im aktiven Mandat), null wenn noch nicht eingespielt. */
export async function ladePlan(jahr: number): Promise<PlanDaten | null> {
  const { data, error } = await db()
    .from('marketing_plaene')
    .select('daten')
    .eq('jahr', jahr)
    .is('geloescht_am', null)
    .maybeSingle()
  if (error) throw error
  return data ? ({ ...(data.daten as object), jahr } as PlanDaten) : null
}

/** Aufgaben des Plans nach Monat und Reihenfolge. */
export async function ladePlanAufgaben(jahr: number): Promise<PlanAufgabe[]> {
  const { data, error } = await db()
    .from('marketing_plan_aufgaben')
    .select('id, monat, text, wer_id, wer, notiz, erledigt_am, aufgabe_id')
    .eq('jahr', jahr)
    .is('geloescht_am', null)
    .order('monat')
    .order('reihenfolge')
  if (error) throw error
  return data
}

/** Aufgabe speichern (ohne id: neu). Gibt die id zurück. */
export async function aufgabeSpeichern(
  jahr: number,
  a: Omit<PlanAufgabe, 'id' | 'wer' | 'aufgabe_id' | 'erledigt_am'> & {
    id?: string
    erledigt: boolean
  },
): Promise<string> {
  const { data, error } = await db().rpc('marketing_aufgabe_speichern', {
    p_id: a.id ?? (null as never),
    p_jahr: jahr,
    p_monat: a.monat,
    p_text: a.text,
    p_wer_id: a.wer_id ?? (null as never),
    p_notiz: a.notiz ?? (null as never),
    p_erledigt: a.erledigt,
  })
  if (error) throw error
  return data
}

/** Aufgabe in den Papierkorb (die echte Aufgabe gleich mit). */
export async function aufgabeLoeschen(id: string) {
  const { error } = await db().rpc('marketing_aufgabe_loeschen', { p_id: id })
  if (error) throw error
}

/** Plan aus der Datei einspielen (nur Administration). Gibt die Zahl der Aufgaben zurück. */
export async function planEinspielen(daten: Record<string, unknown>): Promise<number> {
  const { data, error } = await db().rpc('marketingplan_einspielen', { p_daten: daten as never })
  if (error) throw error
  return data
}

/** Stand eines Kanals setzen. */
export async function kanalStand(jahr: number, kanal: string, stand: string) {
  const { error } = await db().rpc('marketing_kanal_stand', { p_jahr: jahr, p_kanal: kanal, p_stand: stand })
  if (error) throw error
}

/** Ist-Kosten eines Postens ohne Werbe-Kanal für einen Monat. */
export async function kostenSetzen(jahr: number, monat: number, posten: string, rappen: number) {
  const { error } = await db().rpc('marketing_kosten_setzen', {
    p_jahr: jahr,
    p_monat: monat,
    p_posten: posten,
    p_rappen: rappen,
  })
  if (error) throw error
}

/** Zahlen je Monat und Herkunft aus den Leads. */
export async function ladePlanZahlen(jahr: number): Promise<PlanZahl[]> {
  const { data, error } = await db().rpc('marketingplan_zahlen', { p_jahr: jahr })
  if (error) throw error
  return data
}

/** Ist-Kosten je Monat und Kanal/Posten (nur mit Recht Preise oder Finanzen). */
export async function ladePlanKosten(jahr: number): Promise<PlanKosten[]> {
  const { data, error } = await db().rpc('marketingplan_kosten', { p_jahr: jahr })
  if (error) throw error
  return data
}
