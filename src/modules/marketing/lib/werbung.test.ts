import { describe, expect, it } from 'vitest'
import type { Werbeanfrage, WerbeKampagne, Werbekosten } from '../types'
import {
  OHNE_ZUORDNUNG,
  monatsVerlauf,
  pfad,
  pruefMonat,
  werbeSumme,
  werbeTabelle,
  werbeVorschlag,
  zeitraumGrenzen,
  zielwertVorschlag,
} from './werbung'

const kosten = (w: Partial<Werbekosten>): Werbekosten => ({
  monat: '2027-01-01',
  kanal: 'google-ads',
  ebene: 'kampagne',
  kampagne_ref: '111',
  kampagne_name: 'Solar',
  werbe_kampagne_id: 'k-solar',
  bereich: 'solar',
  anzeigengruppe: null,
  schluessel: '',
  keyword: null,
  anzeige: null,
  zielseite: null,
  impressionen: 0,
  klicks: 0,
  kosten_rappen: 0,
  conversions: 0,
  ...w,
})
const anfrage = (w: Partial<Werbeanfrage>): Werbeanfrage => ({
  verkaufschance_id: Math.random().toString(),
  nummer: 'L1',
  eingang_am: '2027-01-10',
  kanal: 'google-ads',
  werbe_kampagne_id: 'k-solar',
  kampagne_ref: '111',
  bereich: 'solar',
  keyword: null,
  anzeige: null,
  zielseite: null,
  gclid: 'g',
  besichtigung_am: null,
  offerte_am: null,
  auftrag_am: null,
  verloren_am: null,
  betrag_rappen: null,
  deckungsbeitrag_rappen: null,
  ...w,
})
const solar: WerbeKampagne = {
  id: 'k-solar',
  name: 'Solar',
  kanal: 'google-ads',
  bereich: 'solar',
  extern_id: '111',
  status: 'laeuft',
  tagesbudget_rappen: 1200,
  zielwert_rappen: 10000,
  saison_monate: [],
  start_ab: null,
  reihenfolge: 10,
  notiz: null,
}

describe('Werbe-Kontrolle: Zählen', () => {
  const k = [
    kosten({ klicks: 100, kosten_rappen: 30000 }),
    kosten({ ebene: 'keyword', keyword: 'Solaranlage Kosten', schluessel: '7', klicks: 60, kosten_rappen: 20000 }),
    kosten({
      ebene: 'anzeige',
      schluessel: '55',
      zielseite: 'https://halora.ch/solarrechner?x=1',
      klicks: 100,
      kosten_rappen: 30000,
    }),
  ]
  const a = [
    anfrage({ keyword: 'solaranlage kosten', anzeige: '55', zielseite: '/solarrechner/', offerte_am: '2027-01-15' }),
    anfrage({ auftrag_am: '2027-01-20', offerte_am: '2027-01-15', deckungsbeitrag_rappen: 600000 }),
    anfrage({ werbe_kampagne_id: null, kampagne_ref: '' }),
  ]

  it('Kacheln zählen Kosten nur einmal (Ebene Kampagne)', () => {
    const s = werbeSumme(a, k)
    expect(s.kosten_rappen).toBe(30000)
    expect(s.anfragen).toBe(3)
    expect(s.kosten_je_anfrage).toBe(10000)
    expect(s.db_je_franken).toBe(20)
  })

  it('Google ohne Kampagne landet in «ohne Zuordnung», zuletzt', () => {
    const t = werbeTabelle('kampagne', a, k, (s) => s)
    expect(t.map((z) => [z.schluessel, z.anfragen])).toEqual([
      ['k-solar', 2],
      [OHNE_ZUORDNUNG, 1],
    ])
  })

  it('Suchbegriff, Anzeige und Zielseite ordnen nach eigenem Schlüssel zu', () => {
    expect(werbeTabelle('keyword', a, k, (s) => s)[0]).toMatchObject({
      schluessel: 'solaranlage kosten',
      anfragen: 1,
      offerten: 1,
    })
    expect(werbeTabelle('anzeige', a, k, (s) => s)[0]).toMatchObject({ schluessel: '55', anfragen: 1 })
    expect(werbeTabelle('zielseite', a, k, (s) => s)[0]).toMatchObject({ schluessel: '/solarrechner/', anfragen: 1 })
  })

  it('Bereich zeigt auch Kanäle ohne Kosten (z. B. Messe)', () => {
    const t = werbeTabelle('kanal', [...a, anfrage({ kanal: 'messe', werbe_kampagne_id: null })], k, (s) => s)
    expect(t.find((z) => z.schluessel === 'messe')?.anfragen).toBe(1)
  })

  it('Verlauf je Monat', () => {
    const m = monatsVerlauf(
      solar,
      [...a, anfrage({ eingang_am: '2027-02-03' })],
      [...k, kosten({ monat: '2027-02-01', kosten_rappen: 5000 })],
    )
    expect(m.map((x) => [x.monat, x.anfragen, x.kosten_rappen])).toEqual([
      ['2027-01-01', 2, 30000],
      ['2027-02-01', 1, 5000],
    ])
  })
})

describe('Werbe-Kontrolle: Regeln', () => {
  const monat = (w: Partial<ReturnType<typeof werbeSumme>>) => ({ ...werbeSumme([], []), monat: '2027-01-01', ...w })

  it('günstig und mit Offerte: +20 bis 30 %, nie verdoppeln', () => {
    const v = werbeVorschlag(solar, monat({ kosten_rappen: 30000, anfragen: 5, offerten: 1 }), 2, null)
    expect(v).toMatchObject({ art: 'erhoehen', budget: 1500, von: 1450, bis: 1550 })
    expect(v.budget).toBeLessThan(2 * solar.tagesbudget_rappen)
  })

  it('günstig ohne Offerte: gleich lassen', () => {
    expect(werbeVorschlag(solar, monat({ kosten_rappen: 30000, anfragen: 5 }), 2, null).art).toBe('gleich')
  })

  it('zu teuer: erst umbauen, danach kürzen', () => {
    const m = monat({ kosten_rappen: 60000, anfragen: 2, auftraege: 1 })
    expect(werbeVorschlag(solar, m, 2, null)).toMatchObject({ art: 'umbauen', budget: 1200 })
    expect(werbeVorschlag(solar, m, 2, 'umbauen')).toMatchObject({ art: 'kuerzen', budget: 950 })
  })

  it('Saison: Klima nur Mai bis August', () => {
    const klima = { ...solar, saison_monate: [5, 6, 7, 8], tagesbudget_rappen: 800 }
    expect(werbeVorschlag(klima, undefined, 9, null)).toMatchObject({ art: 'pausieren', budget: 0 })
    expect(werbeVorschlag({ ...klima, tagesbudget_rappen: 0 }, undefined, 9, null).grund).toBe('saison_ruht')
    expect(werbeVorschlag({ ...klima, tagesbudget_rappen: 0 }, undefined, 5, null).art).toBe('starten')
  })

  it('ohne Zielwert oder Daten: gleich lassen', () => {
    expect(werbeVorschlag({ ...solar, zielwert_rappen: null }, undefined, 2, null).grund).toBe('ohne_ziel')
    expect(werbeVorschlag(solar, undefined, 2, null).grund).toBe('ohne_daten')
  })

  it('Zielwert = DB je Auftrag × Abschlussquote × 0,5, ohne Auftrag keiner', () => {
    const a = [anfrage({ auftrag_am: 'x', deckungsbeitrag_rappen: 800000 }), anfrage({}), anfrage({}), anfrage({})]
    expect(zielwertVorschlag(a)).toBe(100000)
    expect(zielwertVorschlag([anfrage({})])).toBeNull()
  })
})

describe('Werbe-Kontrolle: Hilfen', () => {
  it('Pfad ohne Domain und Parameter', () => {
    expect(pfad('https://www.halora.ch/Waermepumpen?gclid=1')).toBe('/waermepumpen/')
    expect(pfad('/solarrechner/')).toBe('/solarrechner/')
    expect(pfad(null)).toBeNull()
  })

  it('Prüfmonat: ab dem 20. der laufende Monat', () => {
    expect(pruefMonat(new Date(2026, 11, 27))).toEqual({ monat: '2026-12-01', naechster: 1 })
    expect(pruefMonat(new Date(2027, 0, 5))).toEqual({ monat: '2026-12-01', naechster: 1 })
  })

  it('Zeiträume', () => {
    const h = new Date(2027, 2, 15)
    expect(zeitraumGrenzen('30t', h)).toEqual({ von: '2027-02-14', bis: '2027-03-15' })
    expect(zeitraumGrenzen('jahr', h).von).toBe('2027-01-01')
    expect(zeitraumGrenzen('12m', h).von).toBe('2026-03-16')
  })
})
