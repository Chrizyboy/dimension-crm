import { describe, expect, it } from 'vitest'
import {
  feldWert,
  mitFeld,
  startBereiche,
  vorOrtEinstellung,
  vorOrtPunkte,
  vorOrtStand,
  type VorOrtDaten,
} from './vorOrt'
import { VOR_ORT_STANDARD as E } from './vorOrtStandard'
import { vorOrtTermine } from './vorOrtTermine'
import type { Geschaeft } from '../types'

describe('Vor-Ort-Checkliste', () => {
  it('liest und schreibt die alten Felder oben, neue unter «werte»', () => {
    let d: VorOrtDaten = { flaeche: '40' }
    d = mitFeld(d, 'neigung', '30')
    d = mitFeld(d, 'baujahr', '1975')
    expect(d).toEqual({ flaeche: '40', neigung: '30', werte: { baujahr: '1975' } })
    expect(feldWert(d, 'baujahr')).toBe('1975')
    expect(feldWert(null, 'flaeche')).toBe('')
  })

  it('schlägt die Bereiche aus dem Interesse vor, gewählte gewinnen', () => {
    expect(startBereiche(null, ['waermepumpe', 'wallbox'], E)).toEqual(['waermepumpe'])
    expect(startBereiche(null, [], E)).toEqual(['pv'])
    expect(startBereiche({ bereiche: ['dach', 'erfunden'] }, ['pv'], E)).toEqual(['dach'])
  })

  it('zählt gemeinsame Punkte nur einmal und freiwillige gar nicht', () => {
    const solar = vorOrtPunkte({}, ['pv'], [], E)
    const beide = vorOrtPunkte({}, ['pv', 'dach'], [], E)
    // Dach bringt Zustand Dämmung, Gerüst und zwei Fotos dazu; Fläche, Material, Zustand und Dachfoto hat Solar schon.
    expect(beide.length - solar.length).toBe(4)
    expect(solar.some((p) => p.schluessel === 'notiz')).toBe(false)
    expect(vorOrtPunkte({}, ['waermepumpe'], [], E).some((p) => p.schluessel === 'tank')).toBe(false)
  })

  it('ein Foto im passenden Ordner erledigt den Punkt', () => {
    const p = vorOrtPunkte({ flaeche: '40' }, ['pv'], ['besichtigung_zaehler', 'anderes'], E)
    expect(p.find((x) => x.schluessel === 'zaehler')?.erledigt).toBe(true)
    expect(p.find((x) => x.schluessel === 'flaeche')?.erledigt).toBe(true)
    expect(p.find((x) => x.schluessel === 'verteilung')?.erledigt).toBe(false)
    expect(vorOrtStand(p).text).toBe(`2/${String(p.length)}`)
  })

  it('eine Einstellung aus der Datenbank ersetzt nur gültige Teile', () => {
    expect(vorOrtEinstellung(null, E)).toBe(E)
    const eigen = { schluessel: 'pv', text: { de: 'PV', fr: 'PV' }, felder: [], fotos: [] }
    expect(vorOrtEinstellung({ bereiche: [eigen] }, E).bereiche).toEqual([eigen])
    expect(vorOrtEinstellung({ bereiche: [{ falsch: 1 }] }, E).bereiche).toBe(E.bereiche)
  })
})

describe('Termine für die Kachel «Vor Ort»', () => {
  const g = (id: string, terminAm: string, terminPersonId = 'andere', stand = 'termin') =>
    ({ id, verkaufschanceId: id, stand, terminAm, terminPersonId }) as unknown as Geschaeft
  const jetzt = new Date(2027, 0, 5, 8, 0)
  it('heute eigene zuerst, dann nach Zeit; ohne Termin heute die nächsten 7 Tage', () => {
    const liste = [
      g('a', new Date(2027, 0, 5, 14, 0).toISOString()),
      g('b', new Date(2027, 0, 5, 16, 0).toISOString(), 'ich'),
      g('c', new Date(2027, 0, 5, 9, 0).toISOString(), 'andere', 'offerte'),
      g('d', new Date(2027, 0, 9, 9, 0).toISOString()),
      g('e', new Date(2027, 0, 20, 9, 0).toISOString()),
    ]
    const r = vorOrtTermine(liste, 'ich', jetzt)
    expect(r.heute.map((x) => x.id)).toEqual(['b', 'a'])
    expect(r.spaeter.map((x) => x.id)).toEqual(['d'])
  })
})
