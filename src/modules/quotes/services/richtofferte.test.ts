import { describe, expect, it } from 'vitest'
import { zahlAusText } from './richtofferte'

describe('Zahlen aus der Besichtigung (Prüfrunde 5, S3)', () => {
  it('liest Flächen und Verbrauch mit Einheit und Apostroph', () => {
    expect(zahlAusText('45')).toBe(45)
    expect(zahlAusText('45 m²')).toBe(45)
    expect(zahlAusText("6'500 kWh")).toBe(6500)
    expect(zahlAusText('62,5')).toBe(62.5)
    expect(zahlAusText('')).toBeNull()
    expect(zahlAusText('unbekannt')).toBeNull()
    expect(zahlAusText(undefined)).toBeNull()
  })
})
