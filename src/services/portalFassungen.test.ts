import { describe, expect, it } from 'vitest'
import { gueltigeFassung, istPdf, sha256Hex, type PortalFassung } from './portalFassungen'

function fassung(n: number, zurueck: string | null): PortalFassung {
  return {
    id: String(n),
    fassung: n,
    titel: null,
    bytes: 10,
    speicher_pfad: `halora/offerte/x/${String(n)}.pdf`,
    freigegeben_am: '2026-12-30T08:00:00Z',
    annahme_bis: null,
    zurueckgezogen_am: zurueck,
    zurueckgezogen_grund: zurueck ? 'Ersetzt' : null,
  }
}

describe('Fassungen fürs Kundenportal', () => {
  it('erkennt ein PDF am Anfang der Datei, nicht am Namen', () => {
    expect(istPdf(new TextEncoder().encode('%PDF-1.7 …').buffer)).toBe(true)
    expect(istPdf(new TextEncoder().encode('<html>').buffer)).toBe(false)
    expect(istPdf(new ArrayBuffer(0))).toBe(false)
  })

  it('rechnet die Prüfsumme so, wie die Datenbank sie erwartet (64 Zeichen, klein)', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc').buffer)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('zeigt als gültig nur die freigegebene, nicht zurückgezogene Fassung', () => {
    expect(gueltigeFassung([fassung(2, null), fassung(1, '2026-12-30T09:00:00Z')])?.fassung).toBe(2)
    expect(gueltigeFassung([fassung(1, '2026-12-30T09:00:00Z')])).toBeNull()
    expect(gueltigeFassung([])).toBeNull()
  })
})
