import type { TFunction } from 'i18next'
import type { Rapport } from '../types'
import { db } from './baustelle'
import { rapportPdf } from './rapportPdf'
import { ladeRapportKunde, rapportPdfAblegen } from './rapportSenden'

/** Ob und seit wann der Kunde das Inbetriebnahme-Protokoll im Kundenportal sieht. */
export interface ProtokollStand {
  /** Nur ein abgeschlossener IBN-Rapport eines Projekts mit Gebäude, und nur wenn das Portal eingeschaltet ist. */
  moeglich: boolean
  freigegeben_am?: string | null
  freigegeben_von?: string | null
}

/** Stand der Freigabe fürs Kundenportal. */
export async function ladeProtokollStand(rapportId: string): Promise<ProtokollStand> {
  const { data, error } = await db().rpc('rapport_portal_stand', { p_rapport: rapportId })
  if (error) throw error
  return (data as unknown as ProtokollStand | null) ?? { moeglich: false }
}

/**
 * Gibt das Inbetriebnahme-Protokoll fürs Kundenportal frei: das PDF in der Sprache des Kunden erstellen, beim
 * Rapport ablegen und freigeben. Der Klick ist die Freigabe; der Kunde sieht es danach unter «Unterlagen».
 */
export async function protokollFreigeben(r: Rapport, fester: (sprache: 'de' | 'fr') => TFunction): Promise<void> {
  const sprache = (await ladeRapportKunde(r))?.sprache ?? 'de'
  const pdf = await rapportPdfAblegen(r, await rapportPdf(r, fester(sprache), sprache))
  const { error } = await db().rpc('rapport_portal_freigeben', { p_rapport: r.id, p_dokument: pdf.id })
  if (error) throw error
}

/** Nimmt das Protokoll wieder aus dem Kundenportal. Das PDF bleibt beim Rapport. */
export async function protokollZurueckziehen(rapportId: string): Promise<void> {
  const { error } = await db().rpc('rapport_portal_zurueckziehen', { p_rapport: rapportId })
  if (error) throw error
}
