import { describe, expect, it } from 'vitest'
import { istPflicht, messwertFalsch, pruefpunktGueltig } from './pruefpunkte'

const wert = { art: 'wert' as const }
const janein = { art: 'ja_nein' as const }

describe('pruefpunktGueltig', () => {
  it('nimmt nur Zahlen grösser null als Messwert', () => {
    expect(pruefpunktGueltig(wert, '420 / 418')).toBe(true)
    expect(pruefpunktGueltig(wert, '0,8')).toBe(true)
    expect(pruefpunktGueltig(wert, '−5')).toBe(false)
    expect(pruefpunktGueltig(wert, '-5')).toBe(false)
    expect(pruefpunktGueltig(wert, 'abc')).toBe(false)
    expect(pruefpunktGueltig(wert, '0')).toBe(false)
    expect(messwertFalsch(wert, 'abc')).toBe(true)
    expect(messwertFalsch(wert, '')).toBe(false)
  })
  it('zählt Ja/Nein nur eingeschaltet', () => {
    expect(pruefpunktGueltig(janein, true)).toBe(true)
    expect(pruefpunktGueltig(janein, false)).toBe(false)
  })
})

describe('istPflicht', () => {
  it('gilt nach dem Ablauf des Projekts, ohne Ablauf wie PV', () => {
    expect(istPflicht({ pflicht: ['pv'] }, 'pv')).toBe(true)
    expect(istPflicht({ pflicht: ['pv'] }, 'waermepumpe')).toBe(false)
    expect(istPflicht({ pflicht: ['pv'] }, null)).toBe(true)
    expect(istPflicht({}, 'pv')).toBe(false)
  })
})
