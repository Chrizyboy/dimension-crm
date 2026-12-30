import { vi } from 'vitest'
import fett from '../../public/halora/schrift/outfit-600.ttf?inline'
import normal from '../../public/halora/schrift/outfit-400.ttf?inline'

/** Hilfen für Tests von PDFs auf dem Halora-Briefblatt. */

/** `fetch` liefert die Halora-Schrift aus `public/`; alles andere gibt es im Test nicht (404). */
export function stubSchrift() {
  const bytes = (dataUrl: string) =>
    Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0))
  vi.stubGlobal('fetch', (url: string) => {
    const datei = url.endsWith('outfit-400.ttf') ? normal : url.endsWith('outfit-600.ttf') ? fett : null
    return Promise.resolve(datei ? new Response(bytes(datei)) : new Response(null, { status: 404 }))
  })
}

/** `fetch` findet nichts: Das PDF muss trotzdem entstehen (Helvetica). */
export function stubOhneDateien() {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })))
}

/** Namen der Schriften in einem PDF (stehen in gepackten Objekten, darum über pdf-lib gelesen). */
export async function schriftenIm(bytes: Uint8Array): Promise<string> {
  const { PDFDocument, PDFDict } = await import('pdf-lib')
  const doc = await PDFDocument.load(bytes)
  return doc.context
    .enumerateIndirectObjects()
    .filter(([, o]) => o instanceof PDFDict)
    .map(([, o]) => o.toString())
    .filter((o) => o.includes('/BaseFont'))
    .join(' ')
}
