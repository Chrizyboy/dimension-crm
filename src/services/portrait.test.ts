import { describe, expect, it } from 'vitest'
import { portraitAusschnitt } from './portrait'

describe('portraitAusschnitt', () => {
  it('nimmt bei Querformat die Mitte', () => {
    expect(portraitAusschnitt(1200, 800)).toEqual({ x: 200, y: 0, kante: 800 })
  })
  it('rückt bei Hochformat nach oben, wo das Gesicht liegt', () => {
    expect(portraitAusschnitt(800, 1200)).toEqual({ x: 0, y: 100, kante: 800 })
  })
  it('lässt ein Quadrat ganz', () => {
    expect(portraitAusschnitt(500, 500)).toEqual({ x: 0, y: 0, kante: 500 })
  })
})
