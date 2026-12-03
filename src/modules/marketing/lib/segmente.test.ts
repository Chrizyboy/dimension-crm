import { describe, expect, it } from 'vitest'
import type { Zielkontakt } from '../types'
import { imSegment, segmentZahlen } from './segmente'

const k = (x: Partial<Zielkontakt>): Zielkontakt =>
  ({
    id: Math.random().toString(),
    email: 'a@b.ch',
    sprache: 'de',
    gruppe: 'kunde',
    werbesperre: false,
    versandgrund: 'kunde',
    batterie: false,
    wallbox: false,
    standort: 'muri',
    kanton: 'AG',
    ...x,
  }) as Zielkontakt

describe('Newsletter-Segmente wie V234', () => {
  it('Kunden ohne Batterie und mit Batterie', () => {
    expect(imSegment(k({ batterie: true }), { gruppen: ['kunde'], anlage: 'ohne_batterie' })).toBe(false)
    expect(imSegment(k({ batterie: null }), { gruppen: ['kunde'], anlage: 'ohne_batterie' })).toBe(true)
    expect(imSegment(k({ batterie: true }), { anlage: 'batterie' })).toBe(true)
    expect(imSegment(k({ gruppe: 'interessent' }), { gruppen: ['kunde'] })).toBe(false)
  })
  it('zählt jede Adresse einmal, ohne Gesperrte und ohne Versandgrund', () => {
    const z = segmentZahlen([
      k({ email: 'paar@x.ch' }),
      k({ email: 'Paar@x.ch ' }),
      k({ email: 'fr@x.ch', sprache: 'fr' }),
      k({ email: 'weg@x.ch', werbesperre: true }),
      k({ email: 'neu@x.ch', versandgrund: null, gruppe: 'interessent' }),
      k({ email: 'kaputt' }),
    ])
    expect(z).toEqual({ versendbar: 2, de: 1, fr: 1, ohne: 1, gesperrt: 1, adressen: 4 })
  })
})
