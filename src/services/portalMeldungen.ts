import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Eine Frage oder Meldung aus dem Kundenportal, wie sie Kundenakte, Aufgabe und Service-Fall zeigen. */
export interface PortalMeldung {
  id: string
  art: 'frage' | 'nachricht' | 'stoerung' | 'mangel'
  text: string
  am: string
  /** Wer im Portal geschrieben hat (kann eine weitere Person am Gebäude sein). */
  von: string | null
  /** Bei Störung und Mangel der Stand des Service-Falls, sonst offen oder beantwortet. */
  stand: 'offen' | 'in_arbeit' | 'beantwortet' | 'erledigt'
  /** Nummer des Service-Falls, nur bei Störung und Mangel. */
  nummer: string | null
  /** Bis zu diesem Tag haben wir der Kundin eine Rückmeldung zugesagt. */
  rueckmeldung_bis: string | null
  ueberfaellig: boolean
  antwort: string | null
  beantwortet_am: string | null
  beantwortet_von: string | null
  service_fall_id: string | null
  aufgabe_id: string | null
  /** Bei einer Rückfrage die erste Meldung des Themas, sonst leer. */
  zu_id?: string | null
  /** Fotos, die die Kundin an eine Störung oder einen Mangel gehängt hat (liegen bei den Dateien des Service-Falls). */
  anhaenge?: { id: string; name: string }[]
}

/** Lädt die Fragen und Meldungen aus dem Portal zu einem Kunden und seinen Gebäuden, neueste zuerst. */
export async function ladePortalMeldungen(kontaktId: string): Promise<PortalMeldung[]> {
  const { data, error } = await db().rpc('portal_anliegen_liste', { p_kontakt: kontaktId })
  if (error) throw error
  return (data as unknown as PortalMeldung[] | null) ?? []
}

/**
 * Beantwortet eine Meldung. Die Antwort steht danach im Portal; die Kundin bekommt eine kurze Mail ohne den Inhalt.
 * Der Klick ist die Freigabe dieser Mail. Jede Meldung hat genau eine Antwort.
 */
export async function portalMeldungBeantworten(id: string, antwort: string): Promise<void> {
  const { error } = await db().rpc('portal_anliegen_beantworten', { p_id: id, p_antwort: antwort })
  if (error) throw error
}

/**
 * Das Thema, zu dem eine Aufgabe oder ein Service-Fall gehört: die erste Meldung der Kundin und ihre Rückfragen,
 * älteste zuerst. Leer, wenn es keine Meldung aus dem Portal dazu gibt.
 */
export async function ladePortalThemaZu(
  kontaktId: string,
  bezug: { aufgabeId?: string; serviceFallId?: string },
): Promise<PortalMeldung[]> {
  const alle = await ladePortalMeldungen(kontaktId)
  const treffer = alle.find(
    (m) =>
      (bezug.aufgabeId !== undefined && m.aufgabe_id === bezug.aufgabeId) ||
      (bezug.serviceFallId !== undefined && m.service_fall_id === bezug.serviceFallId),
  )
  if (!treffer) return []
  const wurzel = treffer.zu_id ?? treffer.id
  return alle.filter((m) => m.id === wurzel || m.zu_id === wurzel).sort((a, b) => a.am.localeCompare(b.am))
}
