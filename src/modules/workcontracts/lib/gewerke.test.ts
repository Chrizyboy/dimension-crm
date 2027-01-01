import { describe, expect, it } from 'vitest'
import { gewerke, gewerkeText, optionenVorschlag } from './gewerke'
import { vertragInhalt } from './vertragInhalt'
import { BEISPIEL, EINSTELLUNG } from './vertragInhalt.test'
import type { OffertPosition, Werkvertrag } from '../types'

const pos = (bezeichnung: string, optional = false, art: OffertPosition['art'] = 'material'): OffertPosition => ({
  bezeichnung,
  menge: 1,
  einheit: 'Stk',
  art,
  optional,
})

describe('Gewerke im Werkvertrag (Prüfrunde 5, B1)', () => {
  const w: Werkvertrag = {
    ...BEISPIEL,
    sprache: 'de',
    kwp: 11.7,
    anzahlModule: 26,
    batterie: null,
    titel: 'Photovoltaik 11.7 kWp und Wärmepumpe',
    angaben: {},
  }

  it('findet Photovoltaik und Wärmepumpe und nennt beide', () => {
    expect(gewerke(w)).toEqual(['pv', 'waermepumpe'])
    expect(gewerkeText(['pv', 'waermepumpe'], false, '11.7')).toBe('11.7 kWp Photovoltaikanlage und Wärmepumpe')
    expect(gewerkeText(['pv', 'speicher', 'klima'], true)).toBe(
      'installation photovoltaïque, batterie de stockage et climatisation',
    )
  })

  it('Gegenstand und Ziffer 1 nennen die Wärmepumpe', () => {
    const v = vertragInhalt(w, EINSTELLUNG, [pos('Wärmepumpe Luft-Wasser 9 kW')])
    expect(v.gegenstand).toContain('Photovoltaikanlage und Wärmepumpe')
    const einleitung = v.einleitung.map((t) => t.text).join('')
    expect(einleitung).toContain('folgende Anlagen schlüsselfertig')
    expect(einleitung).toContain('Wärmepumpe')
  })

  it('nur Photovoltaik bleibt beim bisherigen Text', () => {
    const v = vertragInhalt({ ...w, titel: 'PV 11.7 kWp' }, EINSTELLUNG)
    expect(v.einleitung.map((t) => t.text).join('')).toContain('schlüsselfertige Photovoltaikanlage')
  })

  it('nicht bestellte Optionen zählen nicht als Gewerk', () => {
    const v = vertragInhalt({ ...w, titel: 'PV 11.7 kWp' }, EINSTELLUNG, [pos('Ladestation 11 kW', true)])
    expect(v.gegenstand).not.toContain('Ladestation')
  })
})

describe('Optionen der gewählten Variante (Prüfrunde 5, S2)', () => {
  it('hakt die Batterie an, wenn die Offerte eine Batterie hat', () => {
    const p = [pos('PV-Module', false), pos('Batteriespeicher 7 kWh', true), pos('Ladestation 11 kW', true)]
    expect(optionenVorschlag({ batterie: '7 kWh', titel: 'Variante B' }, p)).toEqual(['Batteriespeicher 7 kWh'])
    expect(optionenVorschlag({ batterie: null, titel: 'Solar mit Ladestation' }, p)).toEqual(['Ladestation 11 kW'])
    expect(optionenVorschlag({ batterie: null, titel: 'Solar' }, p)).toEqual([])
  })
})
