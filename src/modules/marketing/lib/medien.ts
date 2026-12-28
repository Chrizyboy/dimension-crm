// Fotos und Videos zu Social-Beiträgen: was angenommen wird und wie gross es sein darf.

/** Grösste Datei, die der Speicher annimmt (Supabase-Grenze 50 MB). */
export const MEDIEN_MAX_BYTES = 50 * 1024 * 1024

/** Dateiarten für das Feld «Foto oder Video»: alle Bilder, Videos nur in Formaten, die Netzwerke annehmen. */
export const MEDIEN_ANNEHMEN = 'image/*,video/mp4,video/quicktime,video/webm'

const VIDEOS = new Set(['video/mp4', 'video/quicktime', 'video/webm'])

/** Ist die Datei ein Video (nach MIME-Typ)? */
export function istVideo(mime: string | null | undefined): boolean {
  return Boolean(mime?.startsWith('video/'))
}

/**
 * Prüft eine Datei vor dem Hochladen. Gibt einen Fachfehler-Schlüssel zurück oder null. Bilder werden danach
 * verkleinert, darum gilt die Grösse nur für Videos.
 */
export function medienPruefen(f: { type: string; size: number }): 'social.medium_art' | 'social.video_gross' | null {
  if (f.type.startsWith('image/')) return null
  if (!VIDEOS.has(f.type)) return 'social.medium_art'
  return f.size > MEDIEN_MAX_BYTES ? 'social.video_gross' : null
}
