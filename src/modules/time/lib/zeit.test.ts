import { describe, expect, it } from 'vitest'
import {
  arbeitstage,
  jahrDerWoche,
  kalenderwoche,
  minuten,
  monatsTage,
  plusTage,
  stundenText,
  tageText,
  wochenStart,
  zeitpunkt,
  zuerich,
} from './zeit'

describe('Zeiterfassung rechnen', () => {
  it('findet den Montag der Woche', () => {
    expect(wochenStart('2026-11-11')).toBe('2026-11-09')
    expect(wochenStart('2026-11-15')).toBe('2026-11-09')
    expect(wochenStart('2026-11-16')).toBe('2026-11-16')
  })

  it('rechnet Schweizer Zeit im Winter und im Sommer', () => {
    expect(zeitpunkt('2026-11-11', '07:30')).toBe('2026-11-11T06:30:00.000Z')
    expect(zeitpunkt('2026-07-01', '07:30')).toBe('2026-07-01T05:30:00.000Z')
    expect(zuerich('2026-11-11T06:30:00Z')).toEqual({ datum: '2026-11-11', zeit: '07:30' })
  })

  it('zeigt Stunden und Saldo', () => {
    expect(stundenText(8.5)).toBe('8:30')
    expect(stundenText(12.25, true)).toBe('+12:15')
    expect(stundenText(-0.75, true)).toBe('−0:45')
    expect(stundenText(0, true)).toBe('0:00')
    expect(tageText(20.5)).toBe('20.5')
    expect(tageText(8)).toBe('8')
  })

  it('zieht die Pause ab', () => {
    expect(minuten('2026-11-09T06:00:00Z', '2026-11-09T15:30:00Z', 60)).toBe(510)
  })

  it('zählt Arbeitstage ohne Wochenende und Feiertage', () => {
    expect(arbeitstage('2026-12-21', '2026-12-31', ['2026-12-25', '2026-12-26'])).toBe(8)
    expect(arbeitstage('2026-11-13', '2026-11-13', [], true)).toBe(0.5)
    expect(arbeitstage('2026-11-14', '2026-11-13', [])).toBe(0)
  })

  it('nimmt in der Woche über Neujahr ab dem 1. Januar das neue Jahr', () => {
    // Woche Montag 28.12.2026 bis Sonntag 03.01.2027.
    expect(jahrDerWoche('2026-12-28', '2026-12-31')).toBe(2026)
    expect(jahrDerWoche('2026-12-28', '2027-01-01')).toBe(2027)
    expect(jahrDerWoche('2026-12-28', '2027-01-03')).toBe(2027)
    // Zurückgeblättert aus dem neuen Jahr: die Woche gehört zum Jahr ihres Montags.
    expect(jahrDerWoche('2026-12-28', '2027-01-04')).toBe(2026)
    expect(jahrDerWoche('2027-06-14', '2027-06-16')).toBe(2027)
  })

  it('kennt die Tage eines Monats', () => {
    expect(monatsTage(2026, 2)).toHaveLength(28)
    expect(monatsTage(2028, 2).at(-1)).toBe('2028-02-29')
    expect(plusTage('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('kalenderwoche', () => {
  it('rechnet ISO-Wochen über den Jahreswechsel', () => {
    expect(kalenderwoche('2026-12-28')).toBe(53)
    expect(kalenderwoche('2027-01-01')).toBe(53)
    expect(kalenderwoche('2027-01-04')).toBe(1)
    expect(kalenderwoche('2026-11-02')).toBe(45)
    expect(kalenderwoche('2025-12-29')).toBe(1)
  })
})
