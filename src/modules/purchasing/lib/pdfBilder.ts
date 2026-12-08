/**
 * Seiten eines PDFs als Bilder (pdf.js), für die Vorschau vor dem Drucken. Bilder statt eingebettetem PDF-Viewer,
 * weil der in der Desktop-App und in eingebetteten Fenstern nicht überall erscheint. pdf.js lädt erst beim Gebrauch.
 */
export async function pdfBilder(bytes: Uint8Array, breitePx = 1100): Promise<string[]> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  // pdf.js übernimmt den Puffer; eine Kopie lässt die Bytes fürs Drucken und Speichern ganz.
  const aufgabe = pdfjs.getDocument({ data: bytes.slice() })
  const doc = await aufgabe.promise
  try {
    const bilder: string[] = []
    for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
      const seite = await doc.getPage(i)
      const basis = seite.getViewport({ scale: 1 })
      const ansicht = seite.getViewport({ scale: breitePx / basis.width })
      const leinwand = document.createElement('canvas')
      leinwand.width = Math.round(ansicht.width)
      leinwand.height = Math.round(ansicht.height)
      await seite.render({ canvas: leinwand, viewport: ansicht }).promise
      bilder.push(leinwand.toDataURL('image/png'))
    }
    return bilder
  } finally {
    void aufgabe.destroy()
  }
}
