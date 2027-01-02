import { supabase } from '@/services/supabase'
import { positionenAusDb } from '../lib/positionen'
import type { AuftragSchritt, OffertPosition, Werkvertrag } from '../types'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Positionen der Offerte (Stückliste); einzeln geladen, damit die Vertragsliste klein bleibt. */
export async function ladePositionen(offerteId: string | null): Promise<OffertPosition[]> {
  if (!offerteId) return []
  const { data, error } = await db().from('offerten').select('stueckliste').eq('id', offerteId).maybeSingle()
  if (error) throw error
  return positionenAusDb(data?.stueckliste)
}

/**
 * Fahrplan-Schritte des Projekts, die für den Stand des Auftrags zählen. Prüfrunde 6 (Abwicklung N4): nur der
 * Schritt selbst; Elektro-Kontrolle, SiNa und Abnahme laufen oft noch, wenn die Anlage schon in Betrieb ist.
 */
const MONTAGE = ['montage']
const IBN = ['ibn']

/**
 * Stand des Auftrags von der unterschriebenen Offerte bis zur Schlussrechnung. Dokument und Anzahlung kommen
 * vom Vertrag, Montage, Inbetriebnahme und Schlussrechnung aus dem Fahrplan des Projekts (erledigt oder
 * nicht nötig). Beim Werkvertrag kommt die Unterschrift des Kunden als eigener Schritt dazu.
 */
export async function ladeAuftragStand(w: Werkvertrag): Promise<AuftragSchritt[]> {
  const schritte = w.projektId
    ? ((
        await db()
          .from('projekt_schritte')
          .select('schluessel, stand, erledigt_am')
          .eq('projekt_id', w.projektId)
          .is('geloescht_am', null)
      ).data ?? [])
    : []
  const projekt = w.projektId
    ? (await db().from('projekte').select('status, bau_status').eq('id', w.projektId).maybeSingle()).data
    : null
  // Bau-Stand des Projekts zählt mit: «ibn» = Montage fertig, «fertig» oder abgeschlossen = auch in Betrieb.
  const bauFertig = projekt?.bau_status === 'fertig' || projekt?.status === 'abgeschlossen'
  const montageFertig = bauFertig || projekt?.bau_status === 'ibn'
  const fertig = (keys: string[], schonFertig = false) => {
    const passend = schritte.filter((s) => keys.includes(s.schluessel))
    const erledigt =
      schonFertig || (passend.length > 0 && passend.every((s) => s.stand === 'erledigt' || s.stand === 'nicht_noetig'))
    const daten = passend.map((s) => s.erledigt_am).filter((d): d is string => !!d)
    return { erledigt, datum: erledigt && daten.length ? (daten.sort().at(-1) ?? null) : null }
  }
  return standAus(w, {
    montage: fertig(MONTAGE, montageFertig),
    ibn: fertig(IBN, bauFertig),
    schluss: fertig(['schluss']),
  })
}

/** Reine Berechnung des Stands (für Tests ohne Datenbank). */
export function standAus(
  w: Werkvertrag,
  projekt: Record<'montage' | 'ibn' | 'schluss', { erledigt: boolean; datum: string | null }>,
): AuftragSchritt[] {
  const letzte = w.zahlungsplan.at(-1)
  const schluss = projekt.schluss.erledigt || (w.zahlungsplan.length > 1 && !!letzte?.bezahltAm)
  return [
    { schluessel: 'offerte', erledigt: true, datum: w.erstelltDatum },
    // Prüfrunde 6 (Abwicklung N4): «versendet» nur, wenn wirklich gesendet; unterschrieben ohne Versand (z. B. im
    // Kundenportal oder vor Ort) lässt den Schritt weg, statt ihn falsch abzuhaken.
    ...(!w.versendetAm && w.unterschriebenAm
      ? []
      : [{ schluessel: 'versendet' as const, erledigt: !!w.versendetAm, datum: w.versendetAm }]),
    ...(w.angaben.art === 'auftragsbestaetigung'
      ? []
      : [{ schluessel: 'unterschrieben' as const, erledigt: !!w.unterschriebenAm, datum: w.unterschriebenAm }]),
    {
      schluessel: 'anzahlung',
      erledigt: !!w.anzahlung?.bezahltAm || !!w.zahlungsplan[0]?.bezahltAm,
      datum: w.anzahlung?.bezahltAm ?? w.zahlungsplan[0]?.bezahltAm ?? null,
    },
    { schluessel: 'montage', ...projekt.montage },
    { schluessel: 'ibn', ...projekt.ibn },
    { schluessel: 'schluss', erledigt: schluss, datum: projekt.schluss.datum ?? letzte?.bezahltAm ?? null },
  ]
}
