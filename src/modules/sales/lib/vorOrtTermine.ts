import type { Geschaeft } from '../types'

const TAG_MS = 24 * 60 * 60_000

/** Lokaler Tag als «JJJJ-MM-TT», damit ein Termin um 00:30 nicht beim Vortag landet. */
function tag(d: Date): string {
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Kundentermine für die Kachel «Vor Ort»: heute (eigene zuerst, dann nach Zeit) und, falls heute keiner ist,
 * die der nächsten 7 Tage. Nur Geschäfte im Stand «Termin».
 */
export function vorOrtTermine(
  geschaefte: readonly Geschaeft[],
  ichId: string | null,
  jetzt: Date,
): { heute: Geschaeft[]; spaeter: Geschaeft[] } {
  const mitTermin = geschaefte.filter((g) => g.stand === 'termin' && g.terminAm && g.verkaufschanceId)
  const eigeneZuerst = (a: Geschaeft, b: Geschaeft) => {
    const ea = a.terminPersonId === ichId ? 0 : 1
    const eb = b.terminPersonId === ichId ? 0 : 1
    return ea - eb || (a.terminAm ?? '').localeCompare(b.terminAm ?? '')
  }
  const heuteTag = tag(jetzt)
  const heute = mitTermin.filter((g) => tag(new Date(g.terminAm ?? '')) === heuteTag).sort(eigeneZuerst)
  const bis = jetzt.getTime() + 7 * TAG_MS
  const spaeter = mitTermin
    .filter((g) => {
      const z = new Date(g.terminAm ?? '').getTime()
      return z > jetzt.getTime() && z <= bis && tag(new Date(z)) !== heuteTag
    })
    .sort(eigeneZuerst)
  return { heute, spaeter }
}
