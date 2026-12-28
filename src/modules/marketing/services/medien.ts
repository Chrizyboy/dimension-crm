import { dokumentAdresse } from '@/services/dokumente'
import { supabase } from '@/services/supabase'
import { istVideo, medienPruefen } from '../lib/medien'
import { bildHochladen } from './social'

/** Adresse und Art eines Fotos oder Videos zum Anzeigen. */
export interface Medium {
  url: string
  mime: string
}

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/**
 * Foto oder Video zum Beitrag hochladen und als Dokument im Ordner «marketing» ablegen; gibt die Dokument-ID zurück.
 * Fotos werden verkleinert (bildHochladen), Videos gehen unverändert, weil die Netzwerke selbst umrechnen.
 */
export async function medienHochladen(postId: string, datei: File): Promise<string> {
  const fehler = medienPruefen(datei)
  if (fehler) throw new Error(fehler)
  if (!istVideo(datei.type)) return bildHochladen(postId, datei)
  const name = datei.name.replace(/[^\w.-]+/g, '_')
  const pfad = `marketing/${postId}/${String(Date.now())}-${name}`
  const hoch = await db().storage.from('dokumente').upload(pfad, datei, { contentType: datei.type })
  if (hoch.error) throw hoch.error
  const { data, error } = await db()
    .from('dokumente')
    .insert({
      name: datei.name,
      mime_typ: datei.type,
      bytes: datei.size,
      ordner: 'marketing',
      speicher: 'intern',
      speicher_pfad: pfad,
      bezug_tabelle: 'social_posts',
      bezug_id: postId,
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

/** Kurz gültige Adressen (5 Minuten) und MIME-Typ der Dokumente, für Vorschau und Abspielen. */
export async function medienAdressen(ids: readonly string[]): Promise<Record<string, Medium>> {
  if (!ids.length) return {}
  const { data, error } = await db()
    .from('dokumente')
    .select('id, sharepoint_url, speicher_pfad, mime_typ')
    .in('id', [...ids])
  if (error) throw error
  const paare = await Promise.all(
    data.map(async (d) => [d.id, { url: (await dokumentAdresse(d)) ?? '', mime: d.mime_typ ?? 'image/jpeg' }] as const),
  )
  return Object.fromEntries(paare)
}
