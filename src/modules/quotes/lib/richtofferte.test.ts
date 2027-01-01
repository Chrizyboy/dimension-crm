import { describe, expect, it } from 'vitest'
import {
  blockSumme,
  checkliste,
  einmalverguetung,
  eingabeAusLead,
  moduleAusFlaeche,
  rechneRichtofferte,
  richtofferteFehler,
  waehleWechselrichter,
  type RoEingabe,
} from './richtofferte'
import { RICHTOFFERTE_PREISE as P, RICHTOFFERTE_REGELN as R } from './richtoffertePreise'

// Referenzfall Fässler aus der Übergabe «Richtofferten Halora» (beispiele.json): muss auf den Rappen stimmen.
const faessler: RoEingabe = {
  system: 'aufdach',
  flaecheM2: 137,
  ertragKwh: 25_115,
  verbrauchKwh: 29_000,
  gebaeude: 'mfh',
  ziegeldach: true,
  waermepumpe: true,
  module: null,
  solar: true,
  speicher: true,
  speicherModule: null,
  ladestation: true,
  ladestationMeter: 15,
  klima: true,
  weitere: [],
  mwstProzent: 8.1,
}

describe('rechneRichtofferte', () => {
  it('nimmt den Jahresertrag aus der Eingabe, anteilig und nie mehr als das ganze Dach', () => {
    const ganz = rechneRichtofferte({ ...faessler, module: 200 }, P, R)
    expect(ganz.ertragKwh).toBe(25_000)
    const halb = rechneRichtofferte({ ...faessler, module: Math.floor(137 / 2 / R.modul_m2_aufdach) }, P, R)
    expect(halb.ertragKwh).toBeLessThanOrEqual(12_500)
    expect(halb.ertragKwh).toBeGreaterThan(11_000)
  })

  it('rechnet Fässler wie die Referenz-Offerte', () => {
    const r = rechneRichtofferte(faessler, P, R)
    expect(r.module).toBe(52)
    expect(r.kwp).toBe(25.48)
    expect(r.speicherModule).toBe(2)
    expect(r.speicherKwh).toBe(18.1)
    expect(r.bloecke.map(blockSumme)).toEqual([3_894_855, 694_580, 182_535])
    expect(r.exklRappen).toBe(4_771_970)
    expect(r.mwstRappen).toBe(386_530)
    expect(r.inklRappen).toBe(5_158_500)
    expect(r.eivRappen).toBe(917_280)
    expect(r.investitionRappen).toBe(4_241_200)
    expect(r.bandbreite).toEqual([3_800_000, 4_700_000])
    expect(r.kontrolleOk).toBe(true)
    expect(r.optionen[0]?.vonRappen).toBe(321_911)
    expect(r.optionen).toHaveLength(3)
    expect(r.annahmen.map((a) => a.k)).toContain('offerten.ro.annahme.zev')
  })

  it('nimmt Burkard als reine Speicher-Nachrüstung mit eigenen Positionen', () => {
    const r = rechneRichtofferte(
      {
        ...faessler,
        solar: false,
        speicher: false,
        ladestation: false,
        klima: false,
        weitere: [
          { text: 'GoodWe ESA All-in-One Set 25 kW / 24 kWh', rappen: 856_640 },
          { text: 'Montage und Inbetriebnahme (Richtpreis)', rappen: 110_000 },
        ],
      },
      P,
      R,
    )
    expect(r.kwp).toBe(0)
    expect(r.exklRappen).toBe(966_640)
    expect(r.mwstRappen).toBe(78_300)
    expect(r.eivRappen).toBe(0)
  })

  it('rechnet Indach mit grösserer Bandbreite und ohne Ziegelschutz', () => {
    const r = rechneRichtofferte({ ...faessler, system: 'indach', module: 52, ladestation: false, klima: false }, P, R)
    expect(r.kwp).toBe(24.7)
    expect(r.bloecke[0]?.positionen.some((p) => p.text.k.endsWith('marzari'))).toBe(false)
    expect(r.annahmen.map((a) => a.k)).toContain('offerten.ro.annahme.unterdach')
    const [von, bis] = r.bandbreite
    expect(bis - von).toBeGreaterThan(r.investitionRappen * 0.25)
  })
})

describe('Bausteine', () => {
  it('wählt den Wechselrichter nach PV-Eingang', () => {
    expect(waehleWechselrichter(20, P).name).toBe('SigenStor EC 17.0 TP')
    expect(waehleWechselrichter(30, P).name).toBe('SigenStor EC 25.0 TP')
    expect(waehleWechselrichter(60, P).anzahl).toBe(2)
  })

  it('rechnet die Einmalvergütung über 30 kWp mit dem tieferen Satz', () => {
    expect(einmalverguetung(33.48, R)).toBe(1_184_400)
  })

  it('zählt Module aus der Fläche', () => {
    expect(moduleAusFlaeche({ system: 'aufdach', flaecheM2: null }, R)).toBe(0)
  })

  it('ergänzt die Checkliste je nach Fall', () => {
    const r = rechneRichtofferte(faessler, P, R)
    expect(checkliste(faessler, r)).toContain('offerten.ro.check.zev')
  })
})

describe('eingabeAusLead', () => {
  it('übernimmt Dach, Verbrauch und Interessen', () => {
    const e = eingabeAusLead(
      {
        flaecheM2: 80,
        ertragKwh: 14_000,
        verbrauchKwh: 6000,
        gebaeudeart: 'mehrfamilienhaus',
        interesse: ['pv', 'wallbox'],
        heizung: 'Wärmepumpe',
      },
      8.1,
    )
    expect(e).toMatchObject({
      flaecheM2: 80,
      gebaeude: 'mfh',
      solar: true,
      speicher: false,
      ladestation: true,
      waermepumpe: true,
    })
  })
})

describe('richtofferteFehler', () => {
  it('lässt Module ohne Handeingabe und passende Werte durch', () => {
    expect(richtofferteFehler(faessler, R)).toBeNull()
    expect(richtofferteFehler({ ...faessler, module: 20, flaecheM2: 84 }, R)).toBeNull()
    expect(richtofferteFehler({ ...faessler, module: 20, flaecheM2: null }, R)).toBeNull()
  })
  it('meldet Module auf 0 m² und mehr Module als Platz', () => {
    expect(richtofferteFehler({ ...faessler, module: 99_999, flaecheM2: 0 }, R)).toBe('offerten.ro.fehler.ohneFlaeche')
    expect(richtofferteFehler({ ...faessler, module: 99_999, flaecheM2: 84 }, R)).toBe(
      'offerten.ro.fehler.zuVieleModule',
    )
  })
})
