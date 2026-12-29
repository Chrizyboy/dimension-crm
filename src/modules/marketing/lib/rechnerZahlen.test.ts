import { describe, expect, it } from 'vitest'
import { rechnerAuswerten } from './rechnerZahlen'
import type { WebsiteZahl } from '../types'

const z = (ereignis: string, anzahl: number, quelle = '', teil = '', letzter_tag: string | null = '2026-12-28') =>
  ({ ereignis, anzahl, quelle, teil, besucher: 0, letzter_tag }) satisfies WebsiteZahl

describe('rechnerAuswerten', () => {
  it('rechnet den Weg, Abbrüche und Quellen', () => {
    const a = rechnerAuswerten([
      z('rechner_offen', 30, 'google-ads'),
      z('rechner_offen', 10),
      z('rechner_ergebnis', 20, 'google-ads'),
      z('anfrage_gesendet', 2, 'google-ads', '', '2026-12-29'),
      z('rechner_abbruch', 4, '', 'solarrechner-dach'),
      z('rechner_abbruch', 6, 'google-ads', 'solarrechner-dach'),
      z('rechner_abbruch', 3, '', 'solarrechner-verbrauch'),
      z('offerte_schritt', 5, '', 'adresse'),
      z('view', 100),
      z('unbekannt', 7),
    ])
    expect(a.stufen.find((s) => s.schritt === 'rechner_offen')).toEqual({
      schritt: 'rechner_offen',
      anzahl: 40,
      anteil: 1,
    })
    expect(a.stufen.find((s) => s.schritt === 'rechner_ergebnis')?.anteil).toBe(0.5)
    expect(a.stufen.find((s) => s.schritt === 'rechner_pdf')?.anzahl).toBe(0)
    expect(a.abbrueche).toEqual([
      { teil: 'solarrechner-dach', anzahl: 10 },
      { teil: 'solarrechner-verbrauch', anzahl: 3 },
    ])
    expect(a.offertSchritte).toEqual([{ teil: 'adresse', anzahl: 5 }])
    expect(a.quellen).toEqual([
      { quelle: 'google-ads', offen: 30, ergebnis: 20, anfragen: 2 },
      { quelle: '', offen: 10, ergebnis: 0, anfragen: 0 },
    ])
    expect(a.aufrufe).toBe(100)
    expect(a.letzterTag).toBe('2026-12-29')
  })

  it('ohne Öffnungen kein Anteil', () => {
    const a = rechnerAuswerten([z('anfrage_gesendet', 1)])
    expect(a.stufen.every((s) => s.anteil === null)).toBe(true)
    expect(rechnerAuswerten([]).letzterTag).toBeNull()
  })
})
