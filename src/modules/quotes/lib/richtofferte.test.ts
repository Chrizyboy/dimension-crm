import { describe, expect, it } from 'vitest'
import {
  blockSumme,
  checkliste,
  einmalverguetung,
  eingabeAusLead,
  moduleAusFlaeche,
  rechneRichtofferte,
  richtofferteFehler,
  richtofferteVarianten,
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
  wp: 'keine',
  dach: 'keine',
  dachM2: null,
  varianten: true,
  weitere: [],
  mwstProzent: 8.1,
}

describe('rechneRichtofferte', () => {
  it('rechnet den Jahresertrag nach der Vorgabe (kWh/kWp aus sonnendach.ch, 850–1250)', () => {
    // Fässler: 25'115 kWh auf 137 m² bei 17 % = 1'078 kWh/kWp, × 25.48 kWp ≈ 27'000 kWh wie im freigegebenen PDF.
    expect(rechneRichtofferte(faessler, P, R).ertragKwh).toBe(27_000)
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

describe('Varianten und Richtpreise (Chris 1.1.2027)', () => {
  it('rechnet A Solar, B mit Speicher, C mit Speicher und Ladestation; C ist die angekreuzte Offerte', () => {
    const v = richtofferteVarianten(faessler, P, R)
    expect(v.map((x) => x.k)).toEqual(['A', 'B', 'C'])
    expect(v.map((x) => x.titel.k)).toEqual([
      'offerten.ro.variante.solar',
      'offerten.ro.variante.speicher',
      'offerten.ro.variante.beides',
    ])
    expect(v[0]?.ergebnis.speicherKwh).toBe(0)
    expect(v[1]?.ergebnis.speicherKwh).toBeGreaterThan(0)
    expect(v[2]?.ergebnis.exklRappen).toBe(rechneRichtofferte(faessler, P, R).exklRappen)
    // Jede Variante ist teurer als die vorherige, die Solaranlage bleibt gleich gross.
    const exkl = v.map((x) => x.ergebnis.exklRappen)
    expect([...exkl].sort((a, b) => a - b)).toEqual(exkl)
    expect(new Set(exkl).size).toBe(3)
    expect(new Set(v.map((x) => x.ergebnis.kwp)).size).toBe(1)
  })

  it('keine Varianten ohne Solaranlage, mit nur einem Produkt oder ausgeschaltet', () => {
    expect(richtofferteVarianten({ ...faessler, solar: false }, P, R)).toEqual([])
    expect(richtofferteVarianten({ ...faessler, speicher: false, ladestation: false }, P, R)).toEqual([])
    expect(richtofferteVarianten({ ...faessler, varianten: false }, P, R)).toEqual([])
    expect(richtofferteVarianten({ ...faessler, speicher: false }, P, R).map((x) => x.titel.k)).toEqual([
      'offerten.ro.variante.solar',
      'offerten.ro.variante.ladestation',
    ])
  })

  it('Wärmepumpe und Dach sind Richtpreise mit Spanne, nie im Total', () => {
    const ohne = rechneRichtofferte(faessler, P, R)
    const mit = rechneRichtofferte({ ...faessler, wp: 'sonde', dach: 'daemmung', dachM2: 150 }, P, R)
    expect(mit.exklRappen).toBe(ohne.exklRappen)
    const wp = mit.optionen.find((o) => o.text.k === 'offerten.ro.option.wp_sonde')
    expect(wp).toMatchObject({ vonRappen: P.wp_sonde_von, bisRappen: P.wp_sonde_bis, richtwert: true })
    const dach = mit.optionen.find((o) => o.text.k === 'offerten.ro.option.dach_daemmung')
    expect(dach).toMatchObject({ vonRappen: 3_800_000, bisRappen: 6_000_000, richtwert: true })
    expect(mit.annahmen.map((a) => a.k)).toEqual(
      expect.arrayContaining(['offerten.ro.annahme.wp', 'offerten.ro.annahme.dach']),
    )
  })

  it('nur Wärmepumpe gewünscht: keine Solaranlage, aber ein Richtpreis', () => {
    const e = eingabeAusLead(
      {
        flaecheM2: null,
        ertragKwh: null,
        verbrauchKwh: 9000,
        gebaeudeart: null,
        interesse: ['waermepumpe'],
        heizung: 'Öl',
      },
      8.1,
    )
    expect(e.solar).toBe(false)
    expect(e.wp).toBe('luft')
    const r = rechneRichtofferte(e, P, R)
    expect(r.exklRappen).toBe(0)
    expect(r.optionen.some((o) => o.richtwert)).toBe(true)
  })

  it('ohne Dachfläche keine «0 m²» (Prüfrunde 6, Kundin N6)', () => {
    const r = rechneRichtofferte({ ...faessler, flaecheM2: null, module: 24 }, P, R)
    const texte = r.bloecke.flatMap((b) => b.positionen.map((p) => p.warum?.k))
    expect(texte).toContain('offerten.ro.warum.modulAufdachOhne')
    expect(texte).not.toContain('offerten.ro.warum.modulAufdach')
    expect(r.annahmen.map((a) => a.k)).toContain('offerten.ro.annahme.ziegeldachOhne')
  })
})
