import { describe, expect, it } from 'vitest'
import { blattArt, datum, leseLagerdaten, zahl } from './lagerImport'

const ARTIKEL = [
  ['Lagersystem Bulle'],
  [
    'Artikelnr',
    'Bezeichnung',
    'Lagerplatz',
    'Verfügbar',
    'Bestand',
    'Reserviert',
    'Einheit',
    'EKP CHF',
    'Lagerwert CHF',
    'Mindestbestand',
    'Status',
    'Kategorie',
    'Inventur-Menge',
    'Lieferant',
    'Bemerkung',
  ],
  ['MOD-001', 'Modul 430 W', 'm1', 30, 36, 6, 'Stk', "1'200.50", 99, 10, 'OK', 'Module', 36, 'Krannich', ''],
  ['KAB-001', 'Solarkabel rot 6 mm²', 'K1', '', '', '', 'm', '', '', '', '', 'Kabel', '', '', 'Ring 100 m'],
  ['', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
]

describe('lagerImport', () => {
  it('liest Zahlen und Daten wie in der Schweiz', () => {
    expect(zahl("12'500.50")).toBe(12500.5)
    expect(zahl('CHF 12,5')).toBe(12.5)
    expect(zahl('−3')).toBe(-3)
    expect(zahl('')).toBeNull()
    expect(datum('1.2.2026')).toBe('2026-02-01')
    expect(datum('2026-11-30')).toBe('2026-11-30')
    expect(datum(new Date('2026-11-30T00:00:00Z'))).toBe('2026-11-30')
  })

  it('erkennt Blätter am Namen oder an der Kopfzeile', () => {
    expect(blattArt('Lagerplätze', [])).toBe('plaetze')
    expect(blattArt('Mouvements', [])).toBe('bewegungen')
    expect(blattArt('lager.csv', ['Auftrag', 'Artikelnr', 'Menge', 'Datum geplant', 'Status'])).toBe('reservierungen')
    expect(blattArt('x.csv', ['Datum', 'Artikelnr', 'Lagerplatz', 'Auftrag', 'Menge (+/−)', 'Wer'])).toBe('bewegungen')
    expect(blattArt('x.csv', ['Code', 'Bereich', 'Beschreibung'])).toBe('plaetze')
  })

  it('liest Artikel ohne die berechneten Spalten, EKP in Rappen', () => {
    const d = leseLagerdaten([{ name: 'Artikel', daten: ARTIKEL }])
    expect(d.artikel).toHaveLength(2)
    expect(d.artikel[0]).toMatchObject({
      artikelnummer: 'MOD-001',
      name: 'Modul 430 W',
      lagerplatz: 'M1',
      ekp_rappen: 120050,
      mindestmenge: 10,
      inventur: 36,
      lieferant: 'Krannich',
    })
    expect(d.artikel[1]).toMatchObject({ ekp_rappen: null, inventur: null, bemerkung: 'Ring 100 m', einheit: 'm' })
  })

  it('liest Bewegungen und Reservierungen, leere Mengen fallen weg', () => {
    const d = leseLagerdaten([
      {
        name: 'Bewegungen',
        daten: [
          ['Datum', 'Artikelnr', 'Lagerplatz', 'Auftrag', 'Menge (+/−)', 'Wer', 'Bemerkung'],
          ['20.11.2026', 'MOD-001', 'M1', '101701', -6, 'CR', ''],
          ['20.11.2026', 'MOD-001', 'M1', '', '', 'CR', ''],
        ],
      },
      {
        name: 'Reservierungen',
        daten: [
          ['Auftrag', 'Artikelnr', 'Menge', 'Datum geplant', 'Status'],
          ['101701', 'MOD-001', 20, '05.12.2026', 'Geplant'],
        ],
      },
      { name: 'Notizen', daten: [['irgendwas']] },
    ])
    expect(d.bewegungen).toEqual([
      {
        datum: '2026-11-20',
        artikelnummer: 'MOD-001',
        lagerplatz: 'M1',
        auftrag: '101701',
        menge: -6,
        wer: 'CR',
        bemerkung: '',
      },
    ])
    expect(d.reservierungen).toEqual([
      { auftrag: '101701', artikelnummer: 'MOD-001', menge: 20, datum: '2026-12-05', status: 'geplant' },
    ])
  })
  it('liest die Zählliste (Platz, Artikel, Menge), leere Plätze fallen weg', () => {
    const d = leseLagerdaten([
      {
        name: 'Artikel',
        daten: [
          ['Inventur Lager Bulle'],
          [
            'Platz',
            'Artikelnr',
            'Artikel',
            'Menge',
            'Einheit',
            'EKP CHF',
            'Mindestbestand',
            'Kategorie',
            'Lieferant',
            'Bemerkung',
          ],
          ['u1-a1', '', 'Wechselrichter 10 kW', 3, 'Stk', "2'450.00", 1, 'Wechselrichter', '', ''],
          ['U1-A2', '', '', '', '', '', '', '', '', ''],
        ],
      },
    ])
    expect(d.artikel).toHaveLength(1)
    expect(d.artikel[0]).toMatchObject({
      name: 'Wechselrichter 10 kW',
      lagerplatz: 'U1-A1',
      inventur: 3,
      ekp_rappen: 245000,
      mindestmenge: 1,
    })
  })
})
