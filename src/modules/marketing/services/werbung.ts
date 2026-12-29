import { supabase } from '@/services/supabase'
import type {
  WerbeAuftrag,
  Werbeanfrage,
  WerbeEinstellung,
  WerbeEntscheid,
  WerbeEntscheidZeile,
  WerbeKampagne,
  Werbekosten,
  WebsiteZahl,
} from '../types'

/**
 * Datenzugriff der Werbe-Kontrolle (Entscheid 0069). Alles über Datenbank-Funktionen, die nur zeigen, wer Werbekosten
 * sehen darf, und nur das aktive Mandat. Das CRM ändert in Google Ads nichts.
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Einstellung `werbung` (Bereiche, Kanäle, Regel). */
export async function ladeWerbeEinstellung(): Promise<WerbeEinstellung> {
  const { data, error } = await db().from('einstellungen').select('wert').eq('schluessel', 'werbung').maybeSingle()
  if (error) throw error
  return (data?.wert ?? { bereiche: [], kanaele: [], regel: {} }) as unknown as WerbeEinstellung
}

export async function ladeWerbeKampagnen(): Promise<WerbeKampagne[]> {
  const { data, error } = await db().rpc('werbung_kampagnen')
  if (error) throw error
  return data as unknown as WerbeKampagne[]
}

export async function ladeWerbeanfragen(von: string, bis: string): Promise<Werbeanfrage[]> {
  const { data, error } = await db().rpc('werbung_anfragen', { p_von: von, p_bis: bis })
  if (error) throw error
  return data
}

export async function ladeWerbekosten(von: string, bis: string): Promise<Werbekosten[]> {
  const { data, error } = await db().rpc('werbung_kosten', { p_von: von, p_bis: bis })
  if (error) throw error
  return data as unknown as Werbekosten[]
}

export async function ladeWerbeEntscheide(): Promise<WerbeEntscheidZeile[]> {
  const { data, error } = await db().rpc('werbung_entscheide')
  if (error) throw error
  return data as unknown as WerbeEntscheidZeile[]
}

export async function ladeWerbeAuftraege(): Promise<WerbeAuftrag[]> {
  const { data, error } = await db().rpc('werbung_auftraege')
  if (error) throw error
  return data
}

/** Kampagne anlegen oder ändern; gibt die ID zurück. */
export async function speichereWerbeKampagne(k: Partial<WerbeKampagne> & { name: string; bereich: string }) {
  const { data, error } = await db().rpc('werbe_kampagne_speichern', { p: k as never })
  if (error) throw error
  return data
}

export async function werbeKampagnePapierkorb(id: string) {
  const { error } = await db().rpc('werbe_kampagne_papierkorb', { p_id: id })
  if (error) throw error
}

/** Kosten eines Kanals ohne Schnittstelle für einen Monat (0 = entfernen). */
export async function erfasseWerbekosten(kampagne: string, monat: string, kostenRappen: number, klicks = 0) {
  const { error } = await db().rpc('werbe_kosten_erfassen', {
    p_kampagne: kampagne,
    p_monat: monat,
    p_kosten: kostenRappen,
    p_klicks: klicks,
  })
  if (error) throw error
}

/** Auftragssumme und Deckungsbeitrag eines Auftrags aus Werbung. */
export async function setzeWerbeAuftrag(lead: string, betrag: number | null, db_: number | null) {
  const { error } = await db().rpc('werbung_auftrag_setzen', {
    p_verkaufschance: lead,
    p_betrag: betrag,
    p_db: db_,
  } as never)
  if (error) throw error
}

/** Entscheid der Monatsprüfung (führt das Tagesbudget im CRM nach; in Google trägt man es selbst ein). */
export async function werbungEntscheiden(e: {
  kampagne: string
  monat: string
  budget: number
  entscheid: WerbeEntscheid
  vorschlag: string | null
  grund: string
  zahlen: Record<string, unknown>
}) {
  const { error } = await db().rpc('werbung_entscheiden', {
    p_kampagne: e.kampagne,
    p_monat: e.monat,
    p_budget_neu: e.budget,
    p_entscheid: e.entscheid,
    p_vorschlag: e.vorschlag,
    p_grund: e.grund,
    p_zahlen: e.zahlen,
  } as never)
  if (error) throw error
}

/** Rechner-Zahlen der Website im Zeitraum (nur Halora liefert welche; leer, solange die Website nichts schickt). */
export async function ladeWebsiteZahlen(von: string, bis: string): Promise<WebsiteZahl[]> {
  const { data, error } = await db().rpc('website_zahlen', { p_von: von, p_bis: bis })
  if (error) throw error
  return data
}
