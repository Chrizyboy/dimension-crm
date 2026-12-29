import { describe, expect, it } from 'vitest'
import { haloraAnfrage, leistungenZuordnen, werbeHerkunft } from './halora_eingang.ts'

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

  it('merkt den Stand der Rechner-Annahmen', () => {
    const r = haloraAnfrage({ ...BEISPIEL, annahmen_version: '2026-12-29' })
    if (r.art !== 'ok') throw new Error('kein Lead')
    expect(r.lead.herkunft).toMatchObject({ annahmen_version: '2026-12-29' })
    expect(r.lead.lead.notiz_intern).toContain('Rechner-Annahmen: 2026-12-29')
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

describe('Halora: Werbe-Herkunft (Entscheid 0069)', () => {
  it('übernimmt Klick-ID, utm_* und Einstieg, leere Werte nicht', () => {
    const r = haloraAnfrage({
      ...BEISPIEL,
      gclid: 'Cj0KCQ',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: '123',
      utm_term: 'solaranlage kosten',
      utm_content: '',
      einstieg: '/solarrechner/',
    })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.herkunft).toMatchObject({
      gclid: 'Cj0KCQ',
      utm_source: 'google',
      utm_campaign: '123',
      utm_term: 'solaranlage kosten',
      einstieg: '/solarrechner/',
    })
    expect(r.lead.herkunft).not.toHaveProperty('utm_content')
  })

  it('liest auch ein Objekt «herkunft»', () => {
    expect(werbeHerkunft({ herkunft: { wbraid: 'W1', fbclid: 'F1', referrer: 'https://www.google.com/' } })).toEqual({
      wbraid: 'W1',
      fbclid: 'F1',
      referrer: 'https://www.google.com/',
    })
  })

  it('Klima und Dach werden Interessen', () => {
    expect(leistungenZuordnen(['Klimaanlage', 'Dachsanierung']).interesse).toEqual(['klima', 'dach'])
  })
})
