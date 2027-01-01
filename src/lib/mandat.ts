/**
 * Mandate (Entscheid 0068): Dimension Solaire und Halora Energie in derselben Datenbank. Welches Mandat aktiv ist,
 * bestimmt die Datenbank (personen.mandant_aktiv); hier nur, wie die Oberfläche es zeigt (Farben, Logo, Titel).
 * Das zuletzt aktive Mandat merkt sich das Gerät, damit schon die Anmeldeseite in den richtigen Farben erscheint.
 */
export type Mandant = 'dimension' | 'halora'

const MERKER = 'dimension-work.mandant'

/** Titel im Fenster und in der Taskleiste: für alle «Halora Work», auch im Mandat Dimension (Chris 18.12.2026). */
export const FENSTERTITEL: Record<Mandant, string> = { dimension: 'Halora Work', halora: 'Halora Work' }

/** Liest einen Wert aus der Datenbank als Mandat; Unbekanntes gilt als Dimension Solaire. */
export function alsMandant(wert: unknown): Mandant {
  return wert === 'halora' ? 'halora' : 'dimension'
}

/**
 * Zuletzt auf diesem Gerät aktives Mandat (für den ersten Anblick vor der Anmeldung). Ein neues Gerät zeigt Halora
 * (Chris 31.12.2026: überall «Halora Work»); nach der Anmeldung gilt das Mandat der Person.
 */
export function gemerktesMandat(): Mandant {
  try {
    const wert = localStorage.getItem(MERKER)
    return wert ? alsMandant(wert) : 'halora'
  } catch {
    return 'halora'
  }
}

/** Setzt Farben (data-mandant auf <html>), Fenstertitel und den Merker des Geräts. */
export function zeigeMandat(mandant: Mandant): void {
  document.documentElement.dataset.mandant = mandant
  document.title = FENSTERTITEL[mandant]
  try {
    localStorage.setItem(MERKER, mandant)
  } catch {
    // Ohne Speicher (privates Fenster) zeigt die App beim nächsten Start kurz die Standardfarben.
  }
}
