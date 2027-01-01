import { beforeEach, describe, expect, it } from 'vitest'
import { alsSprachen, gemerktesAngebot, merkeAngebot, sprachOptionen, wirksameSprache } from './sprachen'

describe('Sprachen je Mandat', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('liest die Liste der Datenbank und lässt Unbekanntes weg', () => {
    expect(alsSprachen(['de'])).toEqual(['de'])
    expect(alsSprachen(['fr', 'de', 'it'])).toEqual(['de', 'fr'])
  })

  it('ohne Eintrag gelten beide Sprachen, wie bisher', () => {
    expect(alsSprachen(undefined)).toEqual(['de', 'fr'])
    expect(alsSprachen([])).toEqual(['de', 'fr'])
    expect(alsSprachen('de')).toEqual(['de', 'fr'])
  })

  it('zeigt die gewünschte Sprache nur, wenn das Mandat sie anbietet', () => {
    expect(wirksameSprache('fr', ['de'])).toBe('de')
    expect(wirksameSprache('fr', ['de', 'fr'])).toBe('fr')
    expect(wirksameSprache('de', ['de'])).toBe('de')
  })

  it('baut die Auswahl nur aus angebotenen Sprachen', () => {
    expect(sprachOptionen(['de'])).toEqual([{ wert: 'de', text: 'Deutsch' }])
    expect(sprachOptionen(['de', 'fr']).map((o) => o.text)).toEqual(['Deutsch', 'Français'])
  })

  it('merkt sich das Angebot im Gerät; ein neues Gerät kennt beide', () => {
    expect(gemerktesAngebot()).toEqual({ oberflaeche: ['de', 'fr'], kunden: ['de', 'fr'] })
    merkeAngebot({ oberflaeche: ['de'], kunden: ['de'] })
    expect(gemerktesAngebot()).toEqual({ oberflaeche: ['de'], kunden: ['de'] })
    localStorage.setItem('dimension-work.sprachen', 'kaputt')
    expect(gemerktesAngebot()).toEqual({ oberflaeche: ['de', 'fr'], kunden: ['de', 'fr'] })
  })
})
