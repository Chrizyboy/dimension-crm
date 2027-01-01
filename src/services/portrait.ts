import { supabase } from '@/services/supabase'

// Eigenes Foto (Chris 1.1.2027: «auch das Bild vom Berater»): erscheint im Kundenportal und in Kundenmails neben
// dem Namen. Nur die Person selbst hinterlegt es (Datenbank-Funktion `portrait_setzen`, Trigger `portrait_nur_selbst`),
// in «Mein Konto». Es liegt klein und quadratisch als Daten-Adresse an der Person, damit Portal und Mail es ohne
// weiteren Abruf einbetten können.

/** Kantenlänge des gespeicherten Bilds in Pixeln (im Portal 56 bis 96 px gross gezeigt, doppelt für scharfe Anzeige). */
export const PORTRAIT_KANTE = 240
/** Mehr nimmt die Datenbank nicht an (Zeichen der Daten-Adresse). */
const HOECHSTENS = 120_000

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Eigenes Foto als Daten-Adresse, oder null, wenn keines hinterlegt ist. */
export async function ladePortrait(personId: string): Promise<string | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('personen').select('portrait').eq('id', personId).maybeSingle()
  if (error) throw error
  return data?.portrait ?? null
}

/** Eigenes Foto hinterlegen oder mit null entfernen. */
export async function setzePortrait(bild: string | null): Promise<void> {
  // Die erzeugten Typen kennen bei Funktionen kein null; die Datenbank-Funktion nimmt es zum Entfernen an.
  const { error } = await db().rpc('portrait_setzen', { p_bild: bild as string })
  if (error) throw error
}

/**
 * Ausschnitt für ein quadratisches Bild: die Mitte, bei Hochformat etwas nach oben gerückt, weil das Gesicht auf
 * Porträts im oberen Drittel liegt.
 */
export function portraitAusschnitt(breite: number, hoehe: number): { x: number; y: number; kante: number } {
  const kante = Math.min(breite, hoehe)
  const x = Math.round((breite - kante) / 2)
  const y = hoehe > breite ? Math.round((hoehe - kante) * 0.25) : 0
  return { x, y, kante }
}

/** Bringt ein Foto auf ein kleines Quadrat und gibt es als Daten-Adresse zurück (JPEG). */
export async function bildAlsPortrait(quelle: Blob): Promise<string> {
  const bild = await createImageBitmap(quelle)
  try {
    const leinwand = document.createElement('canvas')
    leinwand.width = PORTRAIT_KANTE
    leinwand.height = PORTRAIT_KANTE
    const stift = leinwand.getContext('2d')
    if (!stift) throw new Error('Das Bild kann hier nicht verkleinert werden')
    const a = portraitAusschnitt(bild.width, bild.height)
    // JPEG kennt kein Durchsichtig: ein freigestelltes PNG bekäme sonst einen schwarzen Grund.
    stift.fillStyle = '#fff'
    stift.fillRect(0, 0, PORTRAIT_KANTE, PORTRAIT_KANTE)
    stift.imageSmoothingQuality = 'high'
    stift.drawImage(bild, a.x, a.y, a.kante, a.kante, 0, 0, PORTRAIT_KANTE, PORTRAIT_KANTE)
    // JPEG, nicht WebP: Outlook am PC zeigt WebP als eingebettetes Bild in Mails oft nicht an.
    for (const guete of [0.85, 0.7, 0.55]) {
      const adresse = leinwand.toDataURL('image/jpeg', guete)
      if (adresse.startsWith('data:image/jpeg;base64,') && adresse.length <= HOECHSTENS) return adresse
    }
    throw new Error('Das Bild ist auch verkleinert zu gross')
  } finally {
    bild.close()
  }
}
