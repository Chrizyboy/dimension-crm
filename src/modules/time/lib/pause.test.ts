import { describe, expect, it } from 'vitest'
import { mindestPause, pauseFehlt, pauseLaeuft, proTag } from './pause'

describe('Pausen nach Arbeitsgesetz', () => {
  it('kennt die Mindestpause', () => {
    expect(mindestPause(5 * 60)).toBe(0)
    expect(mindestPause(6 * 60)).toBe(15)
    expect(mindestPause(8 * 60)).toBe(30)
    expect(mindestPause(9.5 * 60)).toBe(60)
  })

  it('meldet nur zu kurze Pausen', () => {
    expect(pauseFehlt(8 * 60, 45)).toBe(0)
    expect(pauseFehlt(8 * 60, 15)).toBe(30)
    expect(pauseFehlt(10 * 60, 0)).toBe(60)
  })

  it('zählt eine laufende Pause bis jetzt', () => {
    expect(pauseLaeuft('2026-12-02T11:04:00Z', new Date('2026-12-02T11:16:00Z'))).toBe(12)
    expect(pauseLaeuft(null)).toBe(0)
  })

  it('rechnet Arbeit und Pause je Tag', () => {
    const jetzt = new Date('2026-12-02T12:00:00Z')
    const tage = proTag(
      [
        { start: '2026-12-01T06:00:00Z', stopp: '2026-12-01T16:00:00Z', pause_min: 30 },
        { start: '2026-12-02T07:00:00Z', stopp: null, pause_min: 15, pause_seit: '2026-12-02T11:45:00Z' },
      ],
      (z) => z.start.slice(0, 10),
      jetzt,
    )
    expect(tage.get('2026-12-01')).toEqual({ arbeit: 570, pause: 30 })
    expect(tage.get('2026-12-02')).toEqual({ arbeit: 270, pause: 30 })
  })

  it('zählt die Lücke zwischen Gehen und Kommen als Pause', () => {
    const tage = proTag(
      [
        { start: '2026-12-01T12:50:00Z', stopp: '2026-12-01T17:30:00Z', pause_min: 0 },
        { start: '2026-12-01T07:15:00Z', stopp: '2026-12-01T12:05:00Z', pause_min: 0 },
      ],
      (z) => z.start.slice(0, 10),
    )
    expect(tage.get('2026-12-01')).toEqual({ arbeit: 570, pause: 45 })
  })
})
