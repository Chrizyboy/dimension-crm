import { describe, expect, it } from 'vitest'
import type { LagerZeile } from '../types'
import { codeNormal, deuteCode, platzAusCode, platzLink } from './lagerCode'

const zeile = (artikel_id: string, artikelnummer: string | null, lagerplatz: string) =>
  ({ id: `z-${artikel_id}`, artikel_id, artikel: artikel_id, artikelnummer, lagerplatz }) as LagerZeile

describe('lagerCode', () => {
  it('vereinheitlicht Nummern', () => {
    expect(codeNormal('0190 04025')).toBe('019004025')
    expect(codeNormal('EAN 4019787469876')).toBe('4019787469876')
    expect(codeNormal(null)).toBe('')
  })
  it('liest Platz aus Etikett-Link und Code', () => {
    expect(platzAusCode(platzLink('K5B1'))).toBe('K5B1')
    expect(platzAusCode('k5b1')).toBe('K5B1')
    expect(platzAusCode('4019787469876')).toBeNull()
  })
  it('findet Artikel über Nummer oder gemerkten Code', () => {
    const zeilen = [zeile('a', '0190 04025', 'K5A1'), zeile('b', null, 'K5E1')]
    const codes = new Map([['b', ['4019787469876']]])
    expect(deuteCode('019004025', zeilen, codes)).toMatchObject({ art: 'artikel', zeilen: [{ artikel_id: 'a' }] })
    expect(deuteCode('EAN 4019787469876', zeilen, codes)).toMatchObject({
      art: 'artikel',
      zeilen: [{ artikel_id: 'b' }],
    })
    expect(deuteCode('9999999999', zeilen, codes)).toEqual({ art: 'unbekannt', code: '9999999999' })
    expect(deuteCode('K5E1', zeilen, codes)).toEqual({ art: 'platz', platz: 'K5E1' })
  })
})
