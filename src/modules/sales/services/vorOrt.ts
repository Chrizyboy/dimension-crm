import { istSchonDa } from '@/lib/netz'
import { supabase } from '@/services/supabase'
import type { Json } from '@/types/datenbank'
import type { VorOrtDaten } from '../lib/vorOrt'
import type { GeraetFoto } from './vorOrtGeraet'

function db() {
  if (!supabase) throw new Error('Supabase ist nicht eingerichtet')
  return supabase
}

/** Fester Speicherpfad eines Vor-Ort-Fotos (wird beim Aufnehmen vergeben, damit ein zweiter Versuch nichts doppelt). */
export function vorOrtFotoPfad(verkaufschanceId: string, ordner: string, name: string): string {
  const endung = (name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const zufall = Math.random().toString(36).slice(2, 8)
  return `verkaufschancen/${verkaufschanceId}/${ordner}-${String(Date.now())}-${zufall}.${endung}`
}

/** Eingaben des Termins in die Datenbank (wiederholbar: gleiche Daten, gleiches Ergebnis). */
export async function vorOrtDatenSenden(verkaufschanceId: string, daten: VorOrtDaten): Promise<void> {
  const { error } = await db()
    .from('verkaufschancen')
    .update({ besichtigung: daten as unknown as Json })
    .eq('id', verkaufschanceId)
  if (error) throw error
}

/**
 * Foto aus dem Gerät hochladen und im Lead ablegen. Wiederholbar: liegt die Datei schon im Speicher (Antwort ging
 * im Funkloch verloren), wird nur der Eintrag ergänzt, und nur wenn es ihn noch nicht gibt.
 */
export async function vorOrtFotoHochladen(f: GeraetFoto): Promise<void> {
  const hoch = await db().storage.from('dokumente').upload(f.pfad, f.blob, { contentType: f.typ })
  if (hoch.error && !istSchonDa(hoch.error)) throw hoch.error
  const schon = await db().from('dokumente').select('id').eq('speicher_pfad', f.pfad).limit(1)
  if (schon.error) throw schon.error
  if (schon.data.length) return
  const { error } = await db()
    .from('dokumente')
    .insert({
      name: f.name || f.ordner,
      mime_typ: f.typ,
      bytes: f.blob.size,
      ordner: f.ordner,
      speicher: 'intern',
      speicher_pfad: f.pfad,
      bezug_tabelle: 'verkaufschancen',
      bezug_id: f.verkaufschanceId,
    })
  if (error) throw error
}

/** Aufgabe zum Lead (Unterlagen nachfordern, Rückfrage an den Aussendienst …); Aufgaben sind intern. */
export async function vorOrtAufgabe(a: {
  verkaufschanceId: string
  personId: string
  titel: string
  text?: string
  faelligAm: string | null
}): Promise<void> {
  const { error } = await db()
    .from('aufgaben')
    .insert({
      titel: a.titel,
      text: a.text ?? null,
      faellig_am: a.faelligAm,
      person_id: a.personId,
      bezug_tabelle: 'verkaufschancen',
      bezug_id: a.verkaufschanceId,
    })
  if (error) throw error
}
