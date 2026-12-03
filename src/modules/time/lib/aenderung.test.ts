import { describe, expect, it } from 'vitest'
import { zeitVermerk } from './aenderung'

describe('zeitVermerk', () => {
  it('gestempelt ohne Änderung: kein Vermerk', () => {
    expect(zeitVermerk({ nachgetragen_am: null, aenderungen: [] })).toEqual({
      nachgetragen: false,
      geaendert: false,
      verlauf: [],
    })
  })

  it('geändert: zeigt wann, wer und die Zeit davor', () => {
    const v = zeitVermerk({
      nachgetragen_am: null,
      aenderungen: [
        {
          am: '2026-12-02T15:40:00Z',
          von: 'p1',
          wer: 'DS',
          was: 'geaendert',
          alt: { start: '2026-12-02T06:30:00Z', stopp: '2026-12-02T16:00:00Z', pause_min: 30, intern: 'buero' },
        },
      ],
    })
    expect(v.geaendert).toBe(true)
    expect(v.verlauf[0]).toEqual({ am: '02.12. 16:40', wer: 'DS', was: 'geaendert', vorher: '07:30–17:00, Pause 30' })
  })

  it('ohne Verlauf aus älteren Daten: nichts', () => {
    expect(zeitVermerk({}).geaendert).toBe(false)
  })
})
