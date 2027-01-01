import { describe, expect, it } from 'vitest'
import { variantenFehler } from './variantenPruefung'

const z = (teil: Partial<Parameters<typeof variantenFehler>[0][number]>) => ({
  k: 'A',
  titel: 'Mit Batterie',
  betrag: "38'450.00",
  kwp: '11.7',
  batterie: '10 kWh',
  ...teil,
})

describe('Varianten prüfen (Prüfrunde 5, S5/K5-14)', () => {
  it('lässt gültige Varianten und leere Zeilen durch', () => {
    expect(variantenFehler([z({}), z({ k: 'B', titel: '', betrag: '' })])).toBeNull()
  })
  it('weist Unsinn mit dem Buchstaben der Variante ab', () => {
    expect(variantenFehler([z({ betrag: 'abc' })])).toEqual({ k: 'A', schluessel: 'betrag' })
    expect(variantenFehler([z({ betrag: '-5abc' })])).toEqual({ k: 'A', schluessel: 'betrag' })
    expect(variantenFehler([z({ betrag: '' })])).toEqual({ k: 'A', schluessel: 'betrag' })
    expect(variantenFehler([z({}), z({ k: 'B', kwp: 'viel' })])).toEqual({ k: 'B', schluessel: 'kwp' })
    expect(variantenFehler([z({ titel: 'x'.repeat(300) })])).toEqual({ k: 'A', schluessel: 'titel' })
    expect(variantenFehler([z({ batterie: '?'.repeat(100) })])).toEqual({ k: 'A', schluessel: 'batterie' })
  })
})
