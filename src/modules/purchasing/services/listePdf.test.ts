import { describe, expect, it, vi } from 'vitest'
import { etikettPdf } from './etikettPdf'
import { listePdf } from './listePdf'

vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })))

describe('listePdf', () => {
  it('baut ein PDF mit Folgeseiten und überlangen Namen', async () => {
    const { PDFDocument } = await import('pdf-lib')
    const bytes = await listePdf({
      titel: 'Greiferzettel',
      untertitel: '200018 · Rindlisbacher',
      sprache: 'de',
      fuss: 'Visum ____',
      gruppen: [
        {
          titel: 'Aus dem Lager',
          spalten: [
            { titel: 'Platz', breite: 60, mono: true },
            { titel: 'Artikel', breite: 380 },
            { titel: 'Menge', breite: 55, rechts: true },
          ],
          zeilen: Array.from({ length: 80 }, (_, i) => [`K5A${String(i)}`, `Artikel ${'x'.repeat(200)} → ü`, '3 Stk']),
        },
        {
          titel: 'Zu bestellen',
          spalten: [
            { titel: 'Artikel', breite: 440 },
            { titel: 'Eingetroffen', breite: 55, kaestchen: true },
          ],
          zeilen: [
            ['Modul', 'x'],
            ['Kabel', ''],
          ],
        },
      ],
    })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBeGreaterThan(1)
  })

  it('Etikett hat 90 × 50 mm', async () => {
    const { PDFDocument } = await import('pdf-lib')
    const bytes = await etikettPdf({
      platz: 'K5A1',
      bereich: 'Kleinteile',
      artikel: 'Climber',
      artikelnummer: '2002460',
      fuss: 'Dimension Solaire',
      link: 'https://work.dimension-solaire.ch/#/stock?platz=K5A1',
    })
    const seite = (await PDFDocument.load(bytes)).getPage(0)
    expect(Math.round((seite.getWidth() * 25.4) / 72)).toBe(90)
    expect(Math.round((seite.getHeight() * 25.4) / 72)).toBe(50)
  })
})
