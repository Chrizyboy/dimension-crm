import type { TFunction } from 'i18next'
import { rechnungPdf } from '@/services/rechnungPdf'
import { ladeRechnung, rechnungPdfAblegen } from '@/services/rechnungsdaten'
import { rufeFunktion, type VerbindungsStatus } from '@/services/integrationen'
import { anAbaninja, db } from './rechnungen'

/**
 * Halora (Chris 1.1.2027): Stellen ist die Freigabe. Danach liegt das PDF im Halora-Stil bei der Rechnung
 * (auch fürs Kundenportal) und die Rechnung geht als Entwurf an das AbaNinja-Konto von Halora. Scheitert die
 * Übergabe (z. B. Konto noch nicht eingerichtet, kein Netz), holt der Zeitplan sie jede Stunde nach; darum wirft
 * diese Funktion nie. Gibt zurück, ob die Rechnung schon in AbaNinja ist.
 */
export async function haloraNachStellen(id: string, t: (sprache: string) => TFunction): Promise<boolean> {
  try {
    const r = await ladeRechnung(id)
    if (r.firma_daten.mandant !== 'halora') return false
    const { data } = await db().from('rechnungen').select('dokument_id').eq('id', id).single()
    if (!data?.dokument_id) await rechnungPdfAblegen(r, await rechnungPdf(r, t(r.sprache)))
    if (r.abaninja_uuid) return true
    // Nur wenn die Server-Funktion das Halora-Konto kennt: Eine ältere Fassung in der Cloud würde die Rechnung
    // sonst ins Konto von Dimension schreiben (Karte 1.1.2027: nie ins Dimension-Konto).
    const status = await rufeFunktion<VerbindungsStatus>('verbindungen', 'status')
    if (status.eingerichtet.abaninja_halora !== true) return false
    await anAbaninja(id)
    return true
  } catch {
    return false
  }
}
