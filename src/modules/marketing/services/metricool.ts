import { rufeFunktion } from '@/services/integrationen'
import { supabase } from '@/services/supabase'
import type { MetricoolEinstellung } from '../types'

/**
 * Social Media über Metricool (Chris 27.12.2026): Freigeben und Ablehnen prüft die Datenbank, an Metricool sendet
 * nur der Server (Zeitplan bzw. Edge Function «social»). Der Metricool-Schlüssel ist nie in der App.
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Beitrag ablehnen (Grund ist Pflicht), er geht zurück in den Entwurf. */
export async function ablehnen(id: string, grund: string) {
  const { error } = await db().rpc('social_ablehnen', { p_id: id, p_grund: grund })
  if (error) throw error
}

/** An Metricool übergebenen Beitrag dort löschen und zurück in den Entwurf holen. */
export async function vonMetricoolZurueck(id: string) {
  await rufeFunktion('social', 'metricool_zurueck', { id })
}

/** Einspielen: Beiträge anlegen oder aktualisieren; gibt je Datei-ID die Post-ID und ob ein Bild fehlt. */
export async function einspielen(posts: unknown[]): Promise<{ schluessel: string; id: string; ohne_bild: boolean }[]> {
  const { data, error } = await db().rpc('social_einspielen', { p_posts: posts as never })
  if (error) throw error
  return data
}

/** Bild an einen eingespielten Beitrag hängen. */
export async function bildSetzen(postId: string, dokumentId: string) {
  const { error } = await db()
    .from('social_posts')
    .update({ bilder: [dokumentId] as never })
    .eq('id', postId)
  if (error) throw error
}

/** Metricool-Einstellungen je Mandat. */
export async function ladeMetricool(): Promise<Record<string, MetricoolEinstellung>> {
  const { data, error } = await db().from('einstellungen').select('wert').eq('schluessel', 'metricool').maybeSingle()
  if (error) throw error
  return (data?.wert as { mandate?: Record<string, MetricoolEinstellung> } | null)?.mandate ?? {}
}

/** Metricool eines Mandats einstellen (nur Administration). */
export async function metricoolEinstellen(mandant: string, wert: Partial<MetricoolEinstellung>) {
  const { error } = await db().rpc('metricool_einstellen', {
    p_mandant: mandant,
    p_wert: wert as never,
  })
  if (error) throw error
}

/** Aktive Personen zur Wahl, wer die Beiträge einer Marke freigibt. */
export async function ladeFreigebende(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await db().from('personen').select('id, name').eq('aktiv', true).order('name')
  if (error) throw error
  return data
}
