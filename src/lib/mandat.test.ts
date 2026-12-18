import { afterEach, describe, expect, it } from 'vitest'
import { alsMandant, gemerktesMandat, zeigeMandat } from './mandat'

describe('Mandat', () => {
  afterEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.mandant
  })

  it('kennt nur Dimension und Halora', () => {
    expect(alsMandant('halora')).toBe('halora')
    expect(alsMandant('etwas')).toBe('dimension')
    expect(alsMandant(null)).toBe('dimension')
  })

  it('setzt Farben und Titel und merkt sich das Mandat', () => {
    zeigeMandat('halora')
    expect(document.documentElement.dataset.mandant).toBe('halora')
    expect(document.title).toBe('Halora Work')
    expect(gemerktesMandat()).toBe('halora')
  })
})
