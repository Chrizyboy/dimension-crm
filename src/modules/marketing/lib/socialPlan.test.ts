import { describe, expect, it } from 'vitest'
import { handOffen, naechsteTage, sortierZeit } from './socialPlan'

const basis = {
  veroeffentlicht_am: null,
  geplant_am: null,
  zeit: null,
  erstellt_am: '2026-12-20T10:00:00Z',
}

describe('Social-Plan', () => {
  it('ordnet Beiträge ohne Tag ans Ende', () => {
    const mitTag = sortierZeit({ ...basis, datum: '2027-01-05', zeit: '18:00' })
    const ohne = sortierZeit({ ...basis, datum: null })
    expect(mitTag < ohne).toBe(true)
  })

  it('zählt freigegebene in den nächsten 14 Tagen', () => {
    const jetzt = new Date('2027-01-01T08:00:00Z')
    const r = naechsteTage(
      [
        { ...basis, status: 'entwurf', datum: '2027-01-05' },
        { ...basis, status: 'bei_metricool', datum: '2027-01-07' },
        { ...basis, status: 'entwurf', datum: '2027-02-20' },
        { ...basis, status: 'idee', datum: '2027-01-06' },
      ],
      14,
      jetzt,
    )
    expect(r).toEqual({ frei: 1, alle: 2 })
  })
})

describe('handOffen', () => {
  it('nennt nur freigegebene, noch nicht gepostete Netzwerke von Hand', () => {
    const p = { details: { hand: ['linkedin' as const] }, ergebnis: {} }
    expect(handOffen({ ...p, status: 'bei_metricool' })).toEqual(['linkedin'])
    expect(handOffen({ ...p, status: 'entwurf' })).toEqual([])
    expect(handOffen({ ...p, status: 'geplant', ergebnis: { linkedin: { ok: true } } })).toEqual([])
  })
})
