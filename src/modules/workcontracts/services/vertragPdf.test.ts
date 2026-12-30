import { describe, expect, it } from 'vitest'
import { BEISPIEL, EINSTELLUNG } from '../lib/vertragInhalt.test'
import { vertragInhalt } from '../lib/vertragInhalt'
import { werkvertragPdf } from './vertragPdf'

describe('Werkvertrag-PDF', () => {
  it('erstellt Vertrag und AGB auf Deutsch und Französisch', async () => {
    for (const sprache of ['de', 'fr'] as const) {
      const bytes = await werkvertragPdf(vertragInhalt({ ...BEISPIEL, sprache }, EINSTELLUNG))
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(bytes)
      // Seite 1 Parteien, Seite 2 Werklohn, danach die AGB (zweispaltig, zwei Seiten)
      expect(doc.getPageCount()).toBeGreaterThanOrEqual(4)
      expect(doc.getPageCount()).toBeLessThanOrEqual(5)
    }
  })

  it('Mandat Halora: Schriftzug als Vektor, Halora Energie AG als Verfasserin', async () => {
    const e = { ...EINSTELLUNG, firma: 'Halora Energie AG', marke: 'halora' as const }
    const bytes = await werkvertragPdf(vertragInhalt({ ...BEISPIEL, sprache: 'de' }, e))
    const { PDFDocument } = await import('pdf-lib')
    const doc = await PDFDocument.load(bytes)
    expect(doc.getAuthor()).toBe('Halora Energie AG')
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(4)
  })

  it('setzt die eigene Unterschrift in den Kasten', async () => {
    // 1×1-PNG genügt: geprüft wird, dass das Bild eingebettet wird.
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    )
    const ohne = await werkvertragPdf(vertragInhalt(BEISPIEL, EINSTELLUNG))
    const mit = await werkvertragPdf({ ...vertragInhalt(BEISPIEL, EINSTELLUNG), unterschriftBild: png })
    expect(mit.byteLength).toBeGreaterThan(ohne.byteLength)
  })

  it('Auftragsbestätigung mit Zielen, Positionen und offenen Optionen', async () => {
    const w = {
      ...BEISPIEL,
      angaben: {
        art: 'auftragsbestaetigung' as const,
        ziele: ['eigenverbrauch', 'ueberschussladen'],
        bemerkungen: 'Accès par la cour',
      },
    }
    const positionen = [
      { bezeichnung: 'Batterie 5 kWh', menge: 2, einheit: 'Stk', art: 'material' as const, optional: false },
      { bezeichnung: 'Module 5 kWh', menge: 1, einheit: 'Stk', art: 'material' as const, optional: true },
      { bezeichnung: 'Montage', menge: 1, einheit: 'pauschal', art: 'leistung' as const, optional: false },
    ]
    const bytes = await werkvertragPdf(vertragInhalt(w, EINSTELLUNG, positionen))
    const { PDFDocument } = await import('pdf-lib')
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThanOrEqual(4)
  })
})
