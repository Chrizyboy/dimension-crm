import { describe, expect, it } from 'vitest'
import { bildFuer, dateiLesen, hatPlatzhalter } from './einspielen'

describe('Social Media einspielen', () => {
  it('liest Beiträge und Ideen', () => {
    const text = JSON.stringify({
      beitraege: [{ id: 'p01', thema: 'Wir sind Halora', bild: 'bilder/01-wir.jpg' }],
      ideen: [{ id: 'i3a', thema: 'Projekt in 5 Schritten' }, { thema: 'ohne id' }],
    })
    expect(dateiLesen(text).map((b) => b.id)).toEqual(['p01', 'i3a'])
  })

  it('lehnt eine fremde Datei ab', () => {
    expect(() => dateiLesen('{"hallo": 1}')).toThrow('social.datei')
  })

  it('findet das Bild nur über den Dateinamen', () => {
    const dateien = [{ name: '01-Wir.JPG' }, { name: 'anderes.jpg' }]
    expect(bildFuer({ bild: 'bilder/01-wir.jpg' }, dateien)?.name).toBe('01-Wir.JPG')
    expect(bildFuer({ bild: null }, dateien)).toBeUndefined()
  })

  it('erkennt Platzhalter in eckigen Klammern', () => {
    expect(hatPlatzhalter({ linkedin: { de: 'Warum: [ein Satz von Andreas].' } })).toBe(true)
    expect(hatPlatzhalter({ facebook: { de: 'Alles fertig.' } })).toBe(false)
  })
})
