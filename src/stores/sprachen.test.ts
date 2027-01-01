import { describe, expect, it } from 'vitest'
import { kundenSprache, useSprachen } from './sprachen'

describe('kundenSprache', () => {
  it('Halora nur Deutsch: Französisch am Kunden wird Deutsch', () => {
    useSprachen.setState({ kunden: ['de'] })
    expect(kundenSprache('fr')).toBe('de')
    expect(kundenSprache(null)).toBe('de')
  })
  it('Dimension zweisprachig: Französisch bleibt', () => {
    useSprachen.setState({ kunden: ['de', 'fr'] })
    expect(kundenSprache('fr')).toBe('fr')
    expect(kundenSprache('it')).toBe('de')
  })
})
