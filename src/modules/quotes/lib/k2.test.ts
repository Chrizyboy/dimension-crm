import { describe, expect, it } from 'vitest'
import { istK2Bericht, leseK2Liste } from './k2'

// Aufbau wie ein K2-Base-Bericht (pdf.js-Zeilen), Werte frei erfunden.
const BERICHT = [
  '| Connecting Strength',
  'K2 Base Bericht',
  '100001 - Muster -',
  'Photovoltaikanlage',
  'Kunde  Hans Muster',
  '| Artikelliste',
  'Position  Art-Nr.  Artikel  Anzahl  Gewicht',
  '1  2004112  Wood screw 8x100  60  1,6 kg',
  '2  2004393  SingleRail 36; 4.80 m  9  33,2 kg',
  'Summe  34,8 kg',
  'Artikelliste',
  'Position  Art-Nr.  Artikel  Anzahl  Gewicht',
  '1  2004112  Wood screw 8x100  144  3,9 kg',
  '2  2004393  SingleRail 36; 4.80 m  16  59,1 kg',
  '3  2003145  SingleRail Climber Set 36/50  24  1,6 kg',
  'Summe  64,6 kg',
  'K2 Base Report 3.2.118.0 | 25.11.2026 | 100001 - Muster - Photovoltaikanlage  35/36',
]

describe('K2-Bericht', () => {
  it('erkennt den Bericht und liest nur die Gesamtliste', () => {
    expect(istK2Bericht(BERICHT)).toBe(true)
    expect(istK2Bericht(['DETAILKOSTEN', 'Solarstromanlage  20’789.80'])).toBe(false)
    expect(leseK2Liste(BERICHT)).toEqual({
      nummer: '100001',
      positionen: [
        { artikelnummer: '2004112', name: 'Wood screw 8x100', menge: 144 },
        { artikelnummer: '2004393', name: 'SingleRail 36; 4.80 m', menge: 16 },
        { artikelnummer: '2003145', name: 'SingleRail Climber Set 36/50', menge: 24 },
      ],
    })
  })

  it('gibt eine leere Liste ohne Artikelliste', () => {
    expect(leseK2Liste(['K2 Base Bericht', 'Kunde  Hans Muster']).positionen).toEqual([])
  })
})
