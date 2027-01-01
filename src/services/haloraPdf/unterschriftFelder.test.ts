import { describe, expect, it } from 'vitest'
import { feldMarke, leseFelder } from './unterschriftFelder'

describe('Unterschriftsfelder im PDF', () => {
  const feld = { feld: 1, seite: 2, x: 311.8, linie: 213.5, breite: 240 }

  it('schreibt ein Feld als Stichwort und liest es genau so wieder', () => {
    expect(feldMarke(feld)).toBe('halora-unterschrift:1:2:31180:21350:24000')
    expect(leseFelder(`${feldMarke({ ...feld, feld: 0, x: 56.7 })} ${feldMarke(feld)}`)).toEqual([
      { ...feld, feld: 0, x: 56.7 },
      feld,
    ])
  })

  it('übergeht alles, was kein Feld ist', () => {
    expect(leseFelder(undefined)).toEqual([])
    expect(leseFelder('Werkvertrag halora-unterschrift:1:2 halora-unterschrift:1:2:a:b:c andere:1:2:3:4:5')).toEqual([])
    expect(leseFelder('halora-unterschrift:1:2:-5:10:10')).toEqual([])
  })
})
