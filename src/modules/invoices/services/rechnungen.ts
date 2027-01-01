import { abaninja } from '@/services/integrationen'
import { supabase } from '@/services/supabase'
import type { TablesUpdate } from '@/types/datenbank'
import type {
  EntwurfVorgabe,
  Firma,
  Meilenstein,
  OffenerRapport,
  Position,
  Rechnung,
  RechnungFilter,
  Tranche,
} from '../types'
import { FIRMA_SPALTEN as FIRMA } from '@/services/rechnungsdaten'
import { heuteZuerich } from '../lib/rechnung'

/**
 * Datenzugriff für Rechnungen. Die Regeln (Nummer, Fälligkeit, fest nach dem Stellen, Mahnstufen,
 * Zahlungsstand) liegen in der Datenbank (rechnung_*), hier wird nur aufgerufen.
 */
export function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Rechnungen nach Filter, neueste zuerst. */
export async function ladeRechnungen(filter: RechnungFilter, projektId?: string): Promise<Rechnung[]> {
  let q = db().from('rechnungen_liste').select('*')
  if (projektId) q = q.eq('projekt_id', projektId)
  if (filter === 'offen') q = q.in('status', ['gestellt', 'teilbezahlt'])
  if (filter === 'ueberfaellig') q = q.eq('ueberfaellig', true)
  if (filter === 'entwuerfe') q = q.eq('status', 'entwurf')
  if (filter === 'bezahlt') q = q.eq('status', 'bezahlt')
  if (filter === 'gemahnt') q = q.in('status', ['gestellt', 'teilbezahlt']).gt('mahnstufe', 0)
  if (filter === 'nichtVersendet') q = q.in('status', ['gestellt', 'teilbezahlt']).eq('versendet', false)
  if (filter === 'sperre') q = q.in('status', ['gestellt', 'teilbezahlt']).gte('mahnsperre_bis', heuteZuerich())
  const { data, error } = await q
    .order('datum', { ascending: false, nullsFirst: true })
    .order('erstellt_am', { ascending: false })
    .limit(2000)
  if (error) throw error
  return data as unknown as Rechnung[]
}

export { ladeRechnung } from '@/services/rechnungsdaten'

/** Tranchen aus dem Zahlungsplan ohne Rechnung, nach Fälligkeit. */
export async function ladeTranchen(): Promise<Tranche[]> {
  const { data, error } = await db()
    .from('offene_tranchen')
    .select('*')
    .order('faellig_am', { ascending: true, nullsFirst: false })
    .order('projekt_nummer')
  if (error) throw error
  return data as unknown as Tranche[]
}

/** Abgeschlossene, kostenpflichtige Rapporte ohne Rechnung. */
export async function ladeOffeneRapporte(): Promise<OffenerRapport[]> {
  const { data, error } = await db().from('offene_service_rapporte').select('*').order('datum', { ascending: false })
  if (error) throw error
  return data as unknown as OffenerRapport[]
}

/** Firmen (Standorte) mit Bank und Zahlungsfrist. */
export async function ladeFirmen(): Promise<Firma[]> {
  const { data, error } = await db().from('firmen').select(FIRMA).is('geloescht_am', null).order('kuerzel')
  if (error) throw error
  return data
}

/** Firmenangaben ändern (nur mit Recht «finanzen», prüft die Datenbank). */
export async function firmaSpeichern(id: string, p: TablesUpdate<'firmen'>): Promise<void> {
  const { error } = await db().from('firmen').update(p).eq('id', id)
  if (error) throw error
}

/** Entwurf anlegen (aus Tranche, Projekt, Rapport, Wartungsvertrag oder frei). Gibt die ID zurück. */
export async function entwurfAnlegen(v: EntwurfVorgabe): Promise<string> {
  const { data, error } = await db().rpc('rechnung_entwurf', { p: v as never })
  if (error) throw error
  return data
}

/** Entwurf ändern. */
export async function entwurfSpeichern(
  id: string,
  p: Partial<{ titel: string; positionen: Position[]; inkl_mwst: boolean; sprache: string; notiz: string | null }>,
): Promise<void> {
  const { error } = await db().rpc('rechnung_speichern', { p_id: id, p: p as never })
  if (error) throw error
}

/** Stellen: Nummer und Fälligkeit setzt die Datenbank. Gibt die Nummer zurück. */
export async function stellen(id: string, datum?: string): Promise<string> {
  const { data, error } = await db().rpc('rechnung_stellen', { p_id: id, ...(datum ? { p_datum: datum } : {}) })
  if (error) throw error
  return data
}

/** Stornieren (gestellt) oder Entwurf in den Papierkorb. */
export async function stornieren(id: string, grund: string): Promise<void> {
  const { error } = await db().rpc('rechnung_stornieren', { p_id: id, p_grund: grund })
  if (error) throw error
}

/**
 * Mahnen für den Versand per Post (nur die Freigabe-Person): Stufe 0 merkt die Erinnerung, sonst nächste Stufe.
 * Per Mail zählt die Stufe erst, wenn die Mail aus dem Ausgangskorb gesendet ist. Gibt die neue Stufe zurück.
 */
export async function mahnen(id: string): Promise<number> {
  const { data, error } = await db().rpc('rechnung_mahnen', { p_id: id })
  if (error) throw error
  return data
}

/** Zahlung erfassen (Stand der Rechnung und Zahlungsplan rechnet die Datenbank nach). */
export async function zahlungErfassen(e: {
  rechnung_id: string
  betrag_rappen: number
  datum: string
  notiz: string | null
}): Promise<void> {
  const { error } = await db().from('rechnung_zahlungen').insert(e)
  if (error) throw error
}

/** Betrag einer Tranche im Zahlungsplan (Rappen), zum Vergleich vor dem Stellen; null, wenn es sie nicht gibt. */
export async function ladeTrancheBetrag(id: string): Promise<number | null> {
  const { data, error } = await db().from('zahlungsplan').select('betrag_rappen').eq('id', id).maybeSingle()
  if (error) throw error
  return data?.betrag_rappen ?? null
}

/** Meilenstein einer Tranche (erreicht? und wonach: Unterschrift, Baubeginn, Montage, IBN, Datum). */
export async function ladeTrancheMeilenstein(id: string): Promise<Meilenstein | null> {
  const { data, error } = await db().rpc('tranche_meilenstein', { p_id: id })
  if (error) throw error
  return (data as Meilenstein | null) ?? null
}

/** Halora: Freigabe und letzter Fehler der Übergabe an AbaNinja (nicht in der Liste, nur in der Akte). */
export async function ladeHaloraStand(id: string): Promise<{
  freigegeben_am: string | null
  freigegeben_name: string | null
  fehler: string | null
}> {
  const { data, error } = await db()
    .from('rechnungen')
    .select('freigegeben_am, abaninja_fehler, person:personen!rechnungen_freigegeben_von_fkey(name)')
    .eq('id', id)
    .single()
  if (error) throw error
  return {
    freigegeben_am: data.freigegeben_am,
    freigegeben_name: data.person?.name ?? null,
    fehler: data.abaninja_fehler,
  }
}

/** Offene Mängel des Projekts (Hinweis beim Stellen der Schlussrechnung). */
export async function ladeOffeneMaengel(projektId: string): Promise<number> {
  const { data, error } = await db().rpc('projekt_maengel_offen', { p_projekt: projektId })
  if (error) throw error
  return data
}

/** Darf ich im aktiven Mandat Kundenrechnungen freigeben (Halora: nur Chris oder Andy)? */
export async function darfFreigeben(): Promise<boolean> {
  const { data, error } = await db().rpc('rechnung_darf_freigeben')
  if (error) throw error
  return data
}

/** Gestellte Rechnung als Entwurf an AbaNinja. */
export const anAbaninja = (id: string) => abaninja.rechnungUebergeben(id)

/**
 * Abgleich mit AbaNinja: Rechnungen und Lieferantenrechnungen lesen (Server-Funktion) und mit dem eigenen
 * Login anwenden. Rechnungen, die direkt in AbaNinja gestellt wurden, übernimmt die Datenbank, wenn sie den Kunden
 * findet. Gibt die Zähler zurück (gelesen, abgeglichen, neu übernommen, ohne Kunde, Zahlungen, Lieferantenrechnungen).
 */
export async function abgleichen(): Promise<{
  gelesen: number
  rechnungen: number
  rechnungen_neu: number
  ohne_kunde: number
  zahlungen: number
  belege_neu: number
  belege_zugeordnet: number
}> {
  const daten = await abaninja.abgleich()
  const { data, error } = await db().rpc('abaninja_abgleich_anwenden', {
    p: { rechnungen: daten.rechnungen, belege: daten.belege } as never,
  })
  if (error) throw error
  return data as never
}

/** Projekte eines Kunden für «Neue Rechnung». */
export async function ladeKundenProjekte(
  kontaktId: string,
): Promise<{ id: string; nummer: string; titel: string | null; vertragswert_rappen: number | null }[]> {
  const { data, error } = await db()
    .from('projekte')
    .select('id, nummer, titel, vertragswert_rappen')
    .eq('kontakt_id', kontaktId)
    .is('geloescht_am', null)
    .order('erstellt_am', { ascending: false })
  if (error) throw error
  return data
}

/** Wartungsverträge eines Kunden für «Neue Rechnung». */
export async function ladeKundenWartung(
  kontaktId: string,
): Promise<{ id: string; nummer: string | null; preis_rappen: number | null; status: string }[]> {
  const { data, error } = await db()
    .from('wartungsvertraege')
    .select('id, nummer, preis_rappen, status')
    .eq('kontakt_id', kontaktId)
    .is('geloescht_am', null)
  if (error) throw error
  return data
}

/**
 * Offene Raten eines Projekts (Zahlungsplan ohne Rechnung): Anzahl und Summe in Rappen. Für den Hinweis im Dialog
 * «Neue Rechnung», damit neben einer offenen Rate keine zweite Forderung über denselben Betrag entsteht.
 */
export async function ladeOffeneRaten(projektId: string): Promise<{ anzahl: number; summe: number }> {
  const { data, error } = await db().from('offene_tranchen').select('betrag_rappen').eq('projekt_id', projektId)
  if (error) throw error
  return { anzahl: data.length, summe: data.reduce((a, x) => a + (x.betrag_rappen ?? 0), 0) }
}

/** Wer im aktiven Mandat freigibt, mit Namen (Kundenrechnung, hochgeladene Lieferantenrechnung, GL-Visum, Mahnlauf). */
export interface FreigabeNamen {
  rechnung: string[]
  eingang: string[]
  visum_gl: string[]
  mahnung: string[]
}

/** Namen der Freigebenden aus der Datenbank, damit kein Text fest «Chris oder Andy» sagt (Prüfrunde 5). */
export async function ladeFreigabeNamen(): Promise<FreigabeNamen> {
  const { data, error } = await db().rpc('freigabe_namen')
  if (error) throw error
  return data as unknown as FreigabeNamen
}

/** Halora: Entwurf zur Freigabe geben (Glocke an die Freigebenden). Gibt zurück, wie viele benachrichtigt wurden. */
export async function freigabeAnfragen(id: string): Promise<number> {
  const { data, error } = await db().rpc('rechnung_freigabe_anfragen', { p_id: id })
  if (error) throw error
  return data
}
