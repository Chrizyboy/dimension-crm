import { istDesktopApp } from '@/lib/plattform'

/**
 * Mandate (Entscheid 0068): Dimension Solaire und Halora Energie in derselben Datenbank. Welches Mandat aktiv ist,
 * bestimmt die Datenbank (personen.mandant_aktiv); hier nur, wie die Oberfläche es zeigt (Farben, Logo, Titel).
 * Das zuletzt aktive Mandat merkt sich das Gerät, damit schon die Anmeldeseite in den richtigen Farben erscheint.
 */
export type Mandant = 'dimension' | 'halora'

const MERKER = 'dimension-work.mandant'

/** Titel im Fenster und in der Taskleiste je Mandat. */
export const FENSTERTITEL: Record<Mandant, string> = { dimension: 'Dimension Work', halora: 'Halora Work' }

/**
 * Symbol im Browser-Tab, am Handy und in der Taskleiste je Mandat. Halora: dasselbe wie im Tab der Halora-Website
 * (schwarzes Quadrat, «h», goldener Punkt; Chris 18.12.2026). Pfade relativ, weil die Desktop-App lokal lädt.
 */
export const SYMBOLE: Record<Mandant, { tab: string; handy: string; fenster: string }> = {
  dimension: { tab: './icon.svg?v=2', handy: './apple-touch-icon.png?v=2', fenster: './icon-512.png' },
  halora: { tab: './halora/icon.svg', handy: './halora/apple-touch-icon.png', fenster: './halora/icon-256.png' },
}

/** Liest einen Wert aus der Datenbank als Mandat; Unbekanntes gilt als Dimension Solaire. */
export function alsMandant(wert: unknown): Mandant {
  return wert === 'halora' ? 'halora' : 'dimension'
}

/** Zuletzt auf diesem Gerät aktives Mandat (für den ersten Anblick vor der Anmeldung). */
export function gemerktesMandat(): Mandant {
  try {
    return alsMandant(localStorage.getItem(MERKER))
  } catch {
    return 'dimension'
  }
}

/** Setzt Farben (data-mandant auf <html>), Fenstertitel und den Merker des Geräts. */
export function zeigeMandat(mandant: Mandant): void {
  document.documentElement.dataset.mandant = mandant
  document.title = FENSTERTITEL[mandant]
  setzeLink('icon', SYMBOLE[mandant].tab)
  setzeLink('apple-touch-icon', SYMBOLE[mandant].handy)
  void setzeFensterSymbol(mandant)
  try {
    localStorage.setItem(MERKER, mandant)
  } catch {
    // Ohne Speicher (privates Fenster) zeigt die App beim nächsten Start kurz die Standardfarben.
  }
}

/** Tauscht das Symbol eines <link rel=…> im Kopf der Seite (Tab, Handy-Startbildschirm). */
function setzeLink(rel: string, href: string): void {
  const link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (link && link.getAttribute('href') !== href) link.setAttribute('href', href)
}

/**
 * In der Windows-App auch das Fenster- und Taskleisten-Symbol. Die Verknüpfung auf dem Desktop bleibt die der
 * installierten App; das lässt sich nicht je Mandat ändern. Im Browser passiert hier nichts.
 */
async function setzeFensterSymbol(mandant: Mandant): Promise<void> {
  if (!istDesktopApp()) return
  try {
    const bild = await fetch(SYMBOLE[mandant].fenster).then((r) => r.arrayBuffer())
    const { getCurrentWindow } = await import('@tauri-apps/api/window')
    await getCurrentWindow().setIcon(new Uint8Array(bild))
  } catch {
    // Ohne Symbol bleibt das der installierten App; das Mandat erkennt man weiter an Farben und Logo.
  }
}
