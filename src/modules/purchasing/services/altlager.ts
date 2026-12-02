import type { Altbestand } from '../types'
import { db } from './bestellungen'

/**
 * Bestand im alten Lager (Chris 02.12.2026): gezählte Liste, getrennt vom neuen Lager. Keine Buchungen, keine
 * Reservierung; was ins neue Lager kommt, wird dort normal eingebucht.
 */

/** Alle Zeilen des alten Lagers, nach Typ und Bezeichnung. */
export async function ladeAltbestand(): Promise<Altbestand[]> {
  const { data, error } = await db()
    .from('lager_altbestand')
    .select('id, bezeichnung, nummer, typ, hersteller, menge, zustand, verkauf, notiz')
    .is('geloescht_am', null)
    .order('typ', { nullsFirst: false })
    .order('bezeichnung')
  if (error) throw error
  return data
}

/** Zeile anlegen oder ändern. */
export async function altbestandSpeichern(z: Omit<Altbestand, 'id'> & { id?: string }): Promise<void> {
  const { id, ...felder } = z
  const { error } = id
    ? await db().from('lager_altbestand').update(felder).eq('id', id)
    : await db().from('lager_altbestand').insert(felder)
  if (error) throw error
}
