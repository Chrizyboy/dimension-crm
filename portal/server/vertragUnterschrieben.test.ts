import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { feldMarke } from '../../src/services/haloraPdf/unterschriftFelder.ts'
import { pruefBild } from './pruefBild.ts'
import { unterschriebenesPdf } from './vertragUnterschrieben.ts'

/** Eine erfundene Fassung mit zwei Seiten; auf Wunsch mit den Stichworten zu den Unterschriftsfeldern. */
async function fassung(mitFeldern: boolean): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.addPage([595.28, 841.89]).drawText('Werkvertrag')
  doc.addPage([595.28, 841.89]).drawText('Unterschriften')
  if (mitFeldern)
    doc.setKeywords([
      feldMarke({ feld: 0, seite: 1, x: 56.7, linie: 600, breite: 240 }),
      feldMarke({ feld: 1, seite: 1, x: 311.8, linie: 600, breite: 240 }),
    ])
  return doc.save()
}

const kunde = {
  name: 'Hans Meier',
  am: '2027-01-14T09:30:00Z',
  weg: 'portal',
  kanal: 'sms',
  zeichnung: { striche: [[40, 200, 120, 80, 200, 220, 300, 60]] },
}
describe('Unterschriebener Werkvertrag', () => {
  it('setzt beide Unterschriften in die Felder der Fassung, ohne eine Seite anzuhängen', async () => {
    const vorher = await fassung(true)
    const pdf = await unterschriebenesPdf({
      fassung: vorher,
      sprache: 'de',
      ort: 'Muri',
      unterschriften: [kunde],
      halora: { name: 'Max Muster', am: kunde.am, bild: pruefBild() },
    })
    const doc = await PDFDocument.load(pdf)
    expect(doc.getPageCount()).toBe(2)
    expect(pdf.length).toBeGreaterThan(vorher.length)
    // Die gelesene Fassung selbst bleibt, wie sie war.
    expect((await PDFDocument.load(vorher)).getPageCount()).toBe(2)
  })

  it('hängt bei einem Dokument ohne Felder eine Seite «Unterschriften» an', async () => {
    const pdf = await unterschriebenesPdf({
      fassung: await fassung(false),
      sprache: 'fr',
      unterschriften: [kunde],
      halora: null,
    })
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(3)
  })

  it('kommt ohne Zeichnung und ohne Bild aus (nur Code per SMS, Unterschrift von Halora zurückgezogen)', async () => {
    const pdf = await unterschriebenesPdf({
      fassung: await fassung(true),
      sprache: 'de',
      unterschriften: [{ ...kunde, zeichnung: null }],
      halora: { name: 'Max Muster', am: kunde.am, bild: null },
    })
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(2)
  })
})
