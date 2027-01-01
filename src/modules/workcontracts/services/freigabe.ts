import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Wo die Freigabe eines Werkvertrags steht (Spalte `werkvertraege.freigabe`, gelesen über `werkvertrag_freigabe`). */
export interface VertragFreigabeStand {
  /** Gilt im Mandat die Regel «nur die Zeichnenden geben frei und unterschreiben»? */
  regel: boolean
  /** Darf die angemeldete Person freigeben und senden? */
  darf: boolean
  /** Namen derer, die freigeben. */
  freigeber: string[]
  stand: 'angefragt' | 'zurueck' | 'freigegeben' | null
  /** Zeitpunkt des letzten Schritts (ISO). */
  am: string | null
  angefragtVon: string | null
  /** Habe ich selbst angefragt? */
  vonMir: boolean
  notiz: string | null
  grund: string | null
  /** Wer freigegeben oder zurückgegeben hat. */
  von: string | null
  weg: 'mail' | 'portal' | 'hand' | null
}

interface Roh {
  regel?: boolean
  darf?: boolean
  freigeber?: string[]
  stand?: string | null
  am?: string | null
  angefragt_von?: string | null
  von_mir?: boolean | null
  notiz?: string | null
  grund?: string | null
  von?: string | null
  weg?: string | null
}

const STAENDE = ['angefragt', 'zurueck', 'freigegeben'] as const
const WEGE = ['mail', 'portal', 'hand'] as const

/** Liest den Stand der Freigabe; die Datenbank sagt auch, ob die Regel im Mandat gilt und ob ich darf. */
export async function ladeVertragFreigabe(id: string): Promise<VertragFreigabeStand> {
  const { data, error } = await db().rpc('werkvertrag_freigabe', { p_id: id })
  if (error) throw error
  const d = (data ?? {}) as unknown as Roh
  return {
    regel: d.regel === true,
    darf: d.darf === true,
    freigeber: d.freigeber ?? [],
    stand: STAENDE.find((s) => s === d.stand) ?? null,
    am: d.am ?? null,
    angefragtVon: d.angefragt_von ?? null,
    vonMir: d.von_mir === true,
    notiz: d.notiz ?? null,
    grund: d.grund ?? null,
    von: d.von ?? null,
    weg: WEGE.find((x) => x === d.weg) ?? null,
  }
}

/** «Freigabe anfragen»: Glocke an die Zeichnenden. Liefert `true`, wenn schon eine Anfrage lief. */
export async function frageFreigabeAn(id: string, notiz: string): Promise<boolean> {
  const { data, error } = await db().rpc('werkvertrag_freigabe_anfragen', {
    p_id: id,
    ...(notiz.trim() ? { p_notiz: notiz.trim() } : {}),
  })
  if (error) throw error
  return (data as { schon?: boolean } | null)?.schon === true
}

/** «Zurück an …»: gibt den Vertrag mit Grund an die Person zurück, die gefragt hat. */
export async function gibFreigabeZurueck(id: string, grund: string): Promise<void> {
  const { error } = await db().rpc('werkvertrag_freigabe_zurueck', { p_id: id, p_grund: grund })
  if (error) throw error
}
