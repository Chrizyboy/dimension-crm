import type { Database } from '@/types/datenbank'
import type { Mandant } from '@/lib/mandat'
import { positionenAusDb } from '../lib/positionen'
import { vertragInhalt } from '../lib/vertragInhalt'
import { einstellungFuerMandat } from '../lib/vertragspartei'
import { EINSTELLUNG_STANDARD, vertragAusZeile } from '../lib/vertragZeile'
import { werkvertragPdf } from './vertragPdf'

/** Was es für das PDF braucht, so wie die Datenbank es liefert (`portal_vertrag_vorbereiten`). */
export interface VertragDaten {
  /** Zeile der Ansicht `werkvertraege_liste`, mit dem Zahlungsplan. */
  zeile: unknown
  /** Wert der Einstellung «werkvertrag» (mit den Blöcken je Mandat). */
  einstellung: unknown
  /** `offerten.stueckliste`. */
  stueckliste: unknown
  mandant: Mandant
  /** Wer für die Unternehmerin unterschreibt; sonst die Person aus den Einstellungen. */
  unterzeichner?: string | null
}

/**
 * Werkvertrag als PDF aus rohen Daten, ohne App und ohne Anmeldung: derselbe Weg wie im CRM (Zeile → Vertrag →
 * Inhalt → Dokument). Der Server des Kundenportals erzeugt so den Vertrag aus der Auswahl des Kunden, und er sieht
 * genau gleich aus wie einer aus dem CRM.
 */
export async function vertragPdfAusDaten(d: VertragDaten): Promise<Uint8Array> {
  const w = vertragAusZeile(d.zeile as Database['public']['Views']['werkvertraege_liste']['Row'])
  const e = einstellungFuerMandat(EINSTELLUNG_STANDARD, d.einstellung, d.mandant)
  const name = d.unterzeichner?.trim()
  return werkvertragPdf(vertragInhalt(w, name ? { ...e, unterzeichner: name } : e, positionenAusDb(d.stueckliste)))
}
