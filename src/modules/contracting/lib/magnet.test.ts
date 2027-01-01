import { describe, expect, it } from 'vitest'
import { fehlt, magnetGruende, magnetMax, summe } from './magnet'
import type { Grossprojekt } from '../types'

const details: Grossprojekt['punkte_details'] = [
  { was: 'groesse', punkte: 35, wert: 820 },
  { was: 'eigenverbrauch', punkte: 25, wert: 'kuehlung' },
  { was: 'entscheid', punkte: 8, wert: 'unbekannt' },
  { was: 'anlass', punkte: 10, wert: 'neubau' },
  { was: 'naehe', punkte: 7, wert: 38 },
  { was: 'youdera', punkte: 10, wert: 'gruen' },
]

describe('magnetGruende', () => {
  it('zeigt die stärksten PV-Gründe, nicht die schwachen und nicht die Youdera-Ampel', () => {
    expect(magnetGruende({ punkte_details: details }).map((g) => g.was)).toEqual([
      'groesse',
      'eigenverbrauch',
      'anlass',
    ])
  })
  it('höchstens so viele wie verlangt', () => {
    expect(magnetGruende({ punkte_details: details }, 5)).toHaveLength(4)
  })
  it('alte Bewertung ohne Magnet: keine Gründe', () => {
    expect(magnetGruende({ punkte_details: [{ was: 'dach', punkte: 30, wert: 2000 }] })).toEqual([])
  })
})

describe('fehlt', () => {
  it('Eigentümer und Person aus Akte oder Recherche', () => {
    expect(fehlt({ bauherr: null, ansprechperson: null, recherche: null })).toEqual(['eigentuemer', 'person'])
    expect(
      fehlt({
        bauherr: null,
        ansprechperson: null,
        recherche: { eigentuemer: { name: 'Kühl AG' }, ansprechpersonen: [{ name: 'Eva Muster' }] },
      } as unknown as Pick<Grossprojekt, 'bauherr' | 'ansprechperson' | 'recherche'>),
    ).toEqual([])
  })
})

describe('summe', () => {
  it('zählt kWp und Investition', () => {
    const l: { schaetzung: { kwp?: number; investition_rappen?: number; investition_verkauf_rappen?: number } }[] = [
      { schaetzung: { kwp: 300, investition_rappen: 30_000_000 } },
      { schaetzung: { kwp: 200, investition_rappen: 99, investition_verkauf_rappen: 20_000_000 } },
    ]
    expect(summe(l, (g) => g.schaetzung.kwp ?? 0)).toEqual({ kwp: 500, rappen: 50_000_000 })
  })

  it('nimmt die Höchstpunkte aus den Einstellungen', () => {
    expect(magnetMax({ magnet: { groesse_max: 40, anlass: { neubau: 12, fossil: 3 } } })).toMatchObject({
      groesse: 40,
      anlass: 12,
      naehe: 10,
    })
  })
})
