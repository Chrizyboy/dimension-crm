import { describe, expect, it } from 'vitest'
import { smsAbsender } from './versand'

describe('smsAbsender', () => {
  it('Dimension wie bisher', () => {
    expect(smsAbsender({ absender: 'DimSolaire' }, 'dimension')).toBe('DimSolaire')
    expect(smsAbsender(undefined, null)).toBe('DimSolaire')
  })
  it('Halora nie mit dem Absender von Dimension', () => {
    expect(smsAbsender({ absender: 'DimSolaire' }, 'halora')).toBe('Halora')
    expect(smsAbsender({ absender: 'DimSolaire', absender_mandate: { halora: 'HaloraAG' } }, 'halora')).toBe('HaloraAG')
  })
})
