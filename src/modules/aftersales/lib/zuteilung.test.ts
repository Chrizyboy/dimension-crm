import { describe, expect, it } from 'vitest'
import { mitBisheriger } from './zuteilung'

const anna = { id: 'a', name: 'Anna Admin' }
const milo = { id: 'm', name: 'Milo Monteur' }

describe('mitBisheriger', () => {
  it('zeigt nur Personen mit Zugriff', () => {
    expect(mitBisheriger([anna], [anna, milo], null)).toEqual([{ wert: 'a', text: 'Anna Admin' }])
  })
  it('behält die bisher zuständige Person ohne Zugriff, damit die Anzeige nicht leer ist', () => {
    expect(mitBisheriger([anna], [anna, milo], 'm').map((o) => o.wert)).toEqual(['a', 'm'])
  })
})
