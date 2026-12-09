import { describe, expect, it } from 'vitest'
import { fuellstaende, zonenArt } from './lagerFuellung'

describe('Füllstand im 3D-Bild', () => {
  it('lässt leere Plätze leer und vergleicht nur gleiche Arten', () => {
    const s = fuellstaende([
      { menge: 6000, codes: ['K5D1'] },
      { menge: 30, codes: ['K5A1'] },
      { menge: 0, codes: ['K6A1'] },
      { menge: 5, codes: ['S4'] },
      { menge: 10, codes: [] },
    ])
    expect(s.get('K5D1')).toBe(1)
    expect(s.get('K5A1')).toBeGreaterThan(0.4)
    expect(s.get('K5A1')).toBeLessThan(0.6)
    expect(s.has('K6A1')).toBe(false)
    expect(s.get('S4')).toBe(1)
  })

  it('verteilt einen Platz auf mehrere Zonen und zählt gleiche Zonen zusammen', () => {
    const s = fuellstaende([
      { menge: 40, codes: ['R1C1', 'R1C2'] },
      { menge: 20, codes: ['R1C1'] },
    ])
    expect(s.get('R1C1')).toBe(1)
    expect(s.get('R1C2')).toBeLessThan(1)
    expect(zonenArt('R3A1')).toBe('R3')
    expect(zonenArt('K7Z1')).toBe('K')
  })
})
