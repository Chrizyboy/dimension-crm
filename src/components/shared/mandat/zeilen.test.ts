import { describe, expect, it } from 'vitest'
import { verschiebenZeilen } from './zeilen'

describe('verschiebenZeilen', () => {
  it('nennt die Kette in ihrer Reihenfolge und fasst den Rest zusammen', () => {
    expect(verschiebenZeilen({ aufgaben: 2, projekte: 1, verkaufschancen: 1, dokumente: 3 })).toEqual([
      { schluessel: 'verkaufschancen', anzahl: 1 },
      { schluessel: 'projekte', anzahl: 1 },
      { schluessel: 'weitere', anzahl: 5 },
    ])
  })
  it('ohne Zähler keine Zeilen', () => {
    expect(verschiebenZeilen({})).toEqual([])
  })
})
