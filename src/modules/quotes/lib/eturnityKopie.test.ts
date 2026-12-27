import { describe, expect, it } from 'vitest'
import { eturnityAdresse, eturnityText } from './eturnityKopie'
import type { Eingang } from '../types'

const texte = {
  kunde: 'Kunde',
  adresse: 'Adresse',
  telefon: 'Telefon',
  interesse: 'Interesse',
  kommentar: 'Kommentar',
  hinweis: 'Hinweis',
  notiz: 'Notiz',
}

function eingang(x: Partial<Eingang>): Eingang {
  return {
    id: 'l1',
    leadNummer: 'L001',
    kontaktId: 'k1',
    name: 'Muster Hans',
    plz: '5630',
    ort: 'Muri AG',
    strasse: 'Dorfstrasse 1',
    telefon: '+41761234567',
    interesse: ['pv', 'batterie'],
    standort: 'muri',
    sprache: 'de',
    terminAm: null,
    terminPersonId: null,
    terminPersonName: null,
    richtofferte: true,
    zurOfferteAm: null,
    status: 'neu',
    von: null,
    seit: null,
    hinweis: null,
    hinweisVon: null,
    rueckfrage: null,
    kommentarKunde: 'Verbrauch 6000 kWh',
    notizIntern: '  ',
    offerteId: null,
    offerteNummer: null,
    betragRappen: null,
    kwp: null,
    suchtext: '',
    ...x,
  }
}

describe('eturnityText', () => {
  it('schreibt eine Angabe pro Zeile und lässt leere weg', () => {
    const text = eturnityText(eingang({}), texte, (s) => (s === 'pv' ? 'Photovoltaik' : 'Batterie'))
    expect(text).toBe(
      [
        'Kunde: Muster Hans',
        'Adresse: Dorfstrasse 1, 5630 Muri AG',
        'Telefon: +41 76 123 45 67',
        'Interesse: Photovoltaik, Batterie',
        'Kommentar: Verbrauch 6000 kWh',
      ].join('\n'),
    )
  })

  it('kommt ohne Adresse und Interesse aus', () => {
    const text = eturnityText(
      eingang({ strasse: null, plz: null, ort: null, interesse: [], telefon: null }),
      texte,
      (s) => s,
    )
    expect(text).toBe('Kunde: Muster Hans\nKommentar: Verbrauch 6000 kWh')
  })
})

describe('eturnityAdresse', () => {
  it('setzt Strasse, PLZ und Ort zusammen', () => {
    expect(eturnityAdresse({ strasse: null, plz: '1630', ort: 'Bulle' })).toBe('1630 Bulle')
  })
})
