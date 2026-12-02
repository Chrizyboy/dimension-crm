import { describe, expect, it } from 'vitest'
import { offertSchritte } from './schritte'
import { offerte } from './testOfferte'

describe('offertSchritte', () => {
  it('Unterschriebene Offerte ohne Termin: alle Schritte erledigt', () => {
    const o = offerte({ terminAm: null, zurOfferteAm: null, status: 'angenommen', werkvertragStatus: 'unterschrieben' })
    expect(offertSchritte(o).every((s) => s.fertig)).toBe(true)
  })
  it('Offerte in Arbeit ohne Termin: nichts vorgezogen', () => {
    const o = offerte({ terminAm: null, zurOfferteAm: null, status: 'in_arbeit', angebotAm: null })
    expect(offertSchritte(o).find((s) => s.id === 'termin')?.fertig).toBe(false)
  })
})
