import { describe, expect, it } from 'vitest'
import type { Dossier } from '../types'
import { empfehlung, sortiere, trifftStatus } from './v234'

const d = (x: Partial<Dossier>) =>
  ({
    status: 'pruefen',
    spur: 'angebot',
    gng_entscheid: null,
    prioritaet: null,
    nummer: 'AS-1',
    publiziert_am: null,
    erstellt_am: '2026-12-01T06:52:00Z',
    ...x,
  }) as Dossier

describe('Ausschreibungen wie V234', () => {
  it('bildet Stände auf Offen, Ja und Entschieden ab', () => {
    expect(trifftStatus(d({ status: 'pruefen' }), 'offen')).toBe(true)
    expect(trifftStatus(d({ status: 'bewilligt' }), 'ja')).toBe(true)
    expect(trifftStatus(d({ status: 'bewilligt' }), 'offen')).toBe(false)
    expect(trifftStatus(d({ status: 'verworfen' }), 'entschieden')).toBe(true)
  })
  it('leitet die Empfehlung ab', () => {
    expect(empfehlung(d({}))).toBe('machen')
    expect(empfehlung(d({ spur: 'beobachten', status: 'beobachten' }))).toBe('beobachten')
    expect(empfehlung(d({ status: 'nicht_teilnehmen' }))).toBe('nicht')
    expect(empfehlung(d({ gng_entscheid: 'nogo' }))).toBe('nicht')
  })
  it('sortiert neueste Tage zuerst, dann Machen vor Beobachten', () => {
    const r = sortiere([
      d({ nummer: 'alt', erstellt_am: '2026-11-30T06:00:00Z' }),
      d({ nummer: 'beob', spur: 'beobachten' }),
      d({ nummer: 'machen' }),
    ])
    expect(r.map((x) => x.nummer)).toEqual(['machen', 'beob', 'alt'])
  })
})
