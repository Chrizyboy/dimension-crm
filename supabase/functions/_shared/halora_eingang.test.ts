import { describe, expect, it } from 'vitest'
import { haloraAnfrage, leistungenZuordnen } from './halora_eingang.ts'

const BEISPIEL = {
  firma: 'Halora',
  quelle: 'website',
  nummer: 'H-20261218-ABCD',
  eingang: '2026-12-18T14:10:00.000Z',
  name: 'Max Muster',
  email: 'Max@Example.ch',
  telefon: '079 000 00 00',
  adresse: 'Musterstrasse 1',
  plz: '5630',
  ort: 'Muri AG',
  leistungen: ['Solaranlage', 'Wärmepumpe', 'Beratung'],
  kundenart: 'Privat',
  erreichbar: '',
  nachricht: 'Bitte morgens anrufen',
  details: '',
  seite: '/offerte/',
  dateien: [],
}

describe('haloraAnfrage', () => {
  it('macht aus einer Offert-Anfrage einen Lead mit Kennung, Adresse und Interesse', () => {
    const r = haloraAnfrage(BEISPIEL)
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.kennung).toBe('web:H-20261218-ABCD')
    expect(r.lead.eingang_am).toBe('2026-12-18')
    expect(r.lead.kontakt).toEqual({
      vorname: 'Max',
      nachname: 'Muster',
      email: 'max@example.ch',
      telefon: '079 000 00 00',
    })
    expect(r.lead.objekt).toEqual({ strasse: 'Musterstrasse 1', plz: '5630', ort: 'Muri AG' })
    expect(r.lead.lead.interesse).toEqual(['pv', 'waermepumpe'])
    expect(r.lead.lead.kommentar_kunde).toBe('Bitte morgens anrufen')
    expect(r.lead.lead.notiz_intern).toContain('Weitere Leistungen: Beratung')
    expect(r.lead.herkunft).toMatchObject({ website: 'halora.ch', seite: '/offerte/' })
    expect(JSON.stringify(r.lead)).not.toContain('mandant')
  })

  it('reine Berechnung ohne Mail und Telefon gibt keinen Lead', () => {
    expect(haloraAnfrage({ nummer: 'H-20261218-RECH', art: 'Berechnung', email: '', telefon: '' })).toEqual({
      art: 'kein_lead',
      grund: 'ohne_kontakt',
    })
  })

  it('ohne gültige Nummer: Fehler', () => {
    expect(haloraAnfrage({ ...BEISPIEL, nummer: '' }).art).toBe('fehler')
    expect(haloraAnfrage({ ...BEISPIEL, nummer: 'x y' }).art).toBe('fehler')
  })

  it('Gewerbe wird Gebäudeart gewerbe', () => {
    const r = haloraAnfrage({ ...BEISPIEL, kundenart: 'Gewerbe' })
    expect(r.art === 'ok' && r.lead.objekt.gebaeudeart).toBe('gewerbe')
  })
})

describe('leistungenZuordnen', () => {
  it('ordnet Batterie und Ladestation zu', () => {
    expect(leistungenZuordnen(['Batteriespeicher', 'Ladestation'])).toEqual({
      interesse: ['batterie', 'wallbox'],
      weitere: [],
    })
  })
})
