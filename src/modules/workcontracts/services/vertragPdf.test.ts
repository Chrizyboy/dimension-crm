import { describe, expect, it } from 'vitest'
import { BEISPIEL, EINSTELLUNG } from '../lib/vertragInhalt.test'
import { vertragInhalt } from '../lib/vertragInhalt'
import { schriftenIm, stubOhneDateien, stubSchrift } from '@/test/haloraSchrift'
import { werkvertragPdf } from './vertragPdf'

const HALORA = {
  ...EINSTELLUNG,
  firma: 'Halora Energie AG',
  marke: 'halora' as const,
  adresse: 'Aarauerstrasse 7, 5630 Muri',
  email: 'info@halora.ch',
  web: 'www.halora.ch',
}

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

  it('Mandat Halora: Briefblatt mit der Schrift Outfit, Vertrag und AGB, Deutsch und Französisch', async () => {
    stubSchrift()
    const { PDFDocument } = await import('pdf-lib')
    for (const sprache of ['de', 'fr'] as const) {
      const v = vertragInhalt({ ...BEISPIEL, sprache }, HALORA)
      expect(v.blatt?.unterzeile).toContain('193001')
      const bytes = await werkvertragPdf(v)
      const doc = await PDFDocument.load(bytes)
      expect(doc.getAuthor()).toBe('Halora Energie AG')
      expect(doc.getPageCount()).toBeGreaterThanOrEqual(3)
      expect(doc.getPageCount()).toBeLessThanOrEqual(5)
      expect(await schriftenIm(bytes)).toContain('Outfit')
    }
  })

  it('Mandat Halora: Auftragsbestätigung mit eigener Unterschrift, auch ohne Schrift-Dateien', async () => {
    stubOhneDateien()
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    )
    const w = {
      ...BEISPIEL,
      sprache: 'de' as const,
      angaben: { art: 'auftragsbestaetigung' as const, ziele: ['eigenverbrauch'] },
    }
    const v = vertragInhalt(w, HALORA)
    const ohne = await werkvertragPdf(v)
    const mit = await werkvertragPdf({ ...v, unterzeichner: 'Andreas Meyer', unterschriftBild: png })
    expect(mit.byteLength).toBeGreaterThan(ohne.byteLength)
    expect(await schriftenIm(ohne)).not.toContain('Outfit')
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
