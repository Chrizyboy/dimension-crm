import type { LagerBewegung } from '../types'
import { db } from './bestellungen'

/**
 * Historie des Lagers (Chris 07.12.2026): die letzten Bewegungen eines Lagerorts aus `lagerbewegungen`, mit Artikel,
 * Projekt und wer gebucht hat. Jede Buchung über `lager_buchen`/`inventur_buchen`/Import legt eine Bewegung an.
 */
export async function ladeLagerVerlauf(lagerortId: string, grenze = 500): Promise<LagerBewegung[]> {
  const { data, error } = await db()
    .from('lagerbewegungen')
    .select(
      'id, art, menge, zeitpunkt, notiz, artikel_id, artikel:artikel_id (name, artikelnummer, einheit), projekt:projekt_id (nummer, titel), person:personen!lagerbewegungen_person_id_fkey (kurzzeichen, name)',
    )
    .eq('lagerort_id', lagerortId)
    .is('geloescht_am', null)
    .order('zeitpunkt', { ascending: false })
    .limit(grenze)
  if (error) throw error
  return data as unknown as LagerBewegung[]
}
