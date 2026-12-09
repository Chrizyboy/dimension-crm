import { alleSeiten } from '@/services/seiten'
import { supabase } from '@/services/supabase'

/** Angenommene Offerte, zu der es noch keinen Auftrag (Projekt) gibt. */
export interface OfferteOhneAuftrag {
  id: string
  nummer: string
  kunde: string
  ort: string | null
  betragRappen: number | null
  kwp: number | null
  datum: string | null
}

/**
 * Angenommene Offerten ohne Auftrag, neueste zuerst (Chris 08.12.2026: «bestehende Offerten müssen in Aufträge
 * übernommen werden»). Daraus werden mit einem Klick Aufträge für die Bauplanung.
 */
export async function ladeOffertenOhneAuftrag(): Promise<OfferteOhneAuftrag[]> {
  if (!supabase) return []
  const db = supabase
  const zeilen = await alleSeiten((von, bis) =>
    db
      .from('offerten_liste')
      .select('id, nummer, name, ort, plz, betrag_rappen, leistung_kwp, entscheid_am, angebot_am')
      .eq('status', 'angenommen')
      .is('projekt_id', null)
      .order('nummer', { ascending: false })
      .order('id')
      .range(von, bis),
  )
  return zeilen
    .filter((z) => z.id)
    .map((z) => ({
      id: z.id ?? '',
      nummer: z.nummer ?? '',
      kunde: z.name ?? '–',
      ort: [z.plz, z.ort].filter(Boolean).join(' ') || null,
      betragRappen: z.betrag_rappen,
      kwp: z.leistung_kwp,
      datum: z.entscheid_am ?? z.angebot_am,
    }))
}

/**
 * Gewählte Offerten als Aufträge übernehmen. `fertig`: schon gebaut, kommt als «Abgeschlossen» und reserviert
 * nichts. Ohne Zahlungsplan und Werkvertrag (bei bestehenden Aufträgen schon erledigt). Gibt die Zahl zurück.
 */
export async function auftraegeUebernehmen(ids: string[], fertig: boolean): Promise<number> {
  if (!supabase) return 0
  const { data, error } = await supabase.rpc('auftraege_uebernehmen', { p_offerten: ids, p_fertig: fertig })
  if (error) throw error
  return data
}
