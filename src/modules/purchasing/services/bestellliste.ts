import type { BestellZeile, GreiferZiel } from '../types'
import { db } from './bestellungen'

/**
 * Bestellliste (Chris 08.12.2026): was für Aufträge, Offerten oder das Lager zu bestellen ist, mit Häkchen «bestellt»
 * und «eingetroffen». Ändern nur über die Datenbank-Funktionen `bestellliste_*`.
 */

/** Liste laden; `alle` zeigt auch schon Eingetroffenes. */
export async function ladeBestellliste(alle = false): Promise<BestellZeile[]> {
  const { data, error } = await db().rpc('bestellliste', { p_alle: alle })
  if (error) throw error
  return data
}

/** Alles, was auf dem Greiferzettel zu bestellen ist, auf die Bestellliste setzen (wiederholbar). */
export async function bestelllisteErstellen(ziel: GreiferZiel): Promise<number> {
  const { data, error } = await db().rpc(
    'bestellliste_erstellen',
    ziel.art === 'projekt' ? { p_projekt: ziel.id } : { p_offerte: ziel.id },
  )
  if (error) throw error
  return data
}

/** Häkchen «bestellt» oder «eingetroffen» setzen bzw. wegnehmen. */
export async function bestelllisteSetzen(
  id: string,
  was: { bestellt?: boolean; eingetroffen?: boolean; menge?: number },
): Promise<void> {
  const { error } = await db().rpc('bestellliste_setzen', {
    p_id: id,
    ...(was.bestellt === undefined ? {} : { p_bestellt: was.bestellt }),
    ...(was.eingetroffen === undefined ? {} : { p_eingetroffen: was.eingetroffen }),
    ...(was.menge === undefined ? {} : { p_menge: was.menge }),
  })
  if (error) throw error
}

/** Artikel fürs Lager auf die Bestellliste setzen («Nachbestellen?» nach dem Zählen). */
export async function lagerNachbestellen(artikelId: string): Promise<void> {
  const { error } = await db().rpc('bestellliste_nachbestellen', { p_artikel: artikelId })
  if (error) throw error
}

/** Bestand zählen: weicht er ab, bucht die Datenbank eine Inventur. */
export async function lagerBestandPruefen(
  artikelId: string,
  gezaehlt: number,
): Promise<{ korrigiert: boolean; auf_liste: boolean }> {
  const { data, error } = await db().rpc('lager_bestand_pruefen', { p_artikel: artikelId, p_gezaehlt: gezaehlt })
  if (error) throw error
  const d = data as { korrigiert?: boolean; auf_liste?: boolean } | null
  return { korrigiert: !!d?.korrigiert, auf_liste: !!d?.auf_liste }
}

/** Welche Artikel nachzuzählen sind (10 oder weniger, seit der letzten Zählung verändert). */
export async function ladePruefenOffen(artikelIds: string[]): Promise<Set<string>> {
  if (!artikelIds.length) return new Set()
  const { data, error } = await db().rpc('lager_pruefen_offen', { p_artikel: artikelIds })
  if (error) throw error
  return new Set(data)
}
