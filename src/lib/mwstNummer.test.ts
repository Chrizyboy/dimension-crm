import { describe, expect, it } from 'vitest'
import { mwstNummerOhneZusatz } from './mwstNummer'

describe('mwstNummerOhneZusatz', () => {
  it('nimmt den Zusatz am Ende weg', () => {
    expect(mwstNummerOhneZusatz('CHE-123.456.789 MWST')).toBe('CHE-123.456.789')
    expect(mwstNummerOhneZusatz('CHE-123.456.789 TVA ')).toBe('CHE-123.456.789')
  })
  it('lässt eine Nummer ohne Zusatz, wie sie ist', () => {
    expect(mwstNummerOhneZusatz('CHE-123.456.789')).toBe('CHE-123.456.789')
  })
})
