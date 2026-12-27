import { describe, expect, it } from 'vitest'
import {
  anfragenJeMonat,
  kanalIst,
  planVorbereiten,
  postenIst,
  solarguideAmpel,
  startMonat,
  type PlanDaten,
  type PlanZahl,
} from './plan'

const z = (monat: number, code: string, w: Partial<PlanZahl> = {}): PlanZahl => ({
  monat,
  code,
  anfragen: 0,
  termine: 0,
  offerten: 0,
  auftraege: 0,
  auftragswert_rappen: 0,
  kontakt_minuten: 0,
  kontakt_n: 0,
  termin_tage: 0,
  termin_n: 0,
  ...w,
})

const plan = planVorbereiten({
  jahr: 2027,
  ziele: {
    solarguide_preis_chf: 85,
    solarguide_plan_pro_monat: Array(12).fill(40),
    eigene_anfragen_ziel_pro_monat: [4, 7, 12, 15, 18, 20, 18, 18, 22, 26, 28, 30],
    regel_solarguide_senken: [],
  },
  budget: {
    posten: [
      { posten: 'Solarguide', chf: 36975 },
      { posten: 'Fahrzeugbeschriftung', chf: 3000 },
    ],
    reserve_chf: 6500,
  },
  kanaele: [
    { id: 'gads', gruppe: 'kostet_geld', name: 'Google Ads', stand: 'geplant' },
    { id: 'seo', gruppe: 'ohne_werbegeld', name: 'SEO', stand: 'geplant' },
  ],
}) as unknown as PlanDaten

describe('Marketingplan', () => {
  it('gibt Kanälen und Budget-Posten ihre Herkunft', () => {
    expect(plan.kanaele[0]?.herkunft).toEqual(['google-ads'])
    expect(plan.kanaele[1]?.herkunft).toEqual([])
    expect(plan.budget.posten[0]).toMatchObject({ werbekanal: 'solarguide', herkunft: 'solarguide' })
    expect(plan.budget.posten[1]).toMatchObject({ herkunft: 'fahrzeug' })
    expect(plan.budget.posten[1]?.werbekanal).toBeUndefined()
  })

  it('trennt gekaufte und eigene Anfragen je Monat', () => {
    const r = anfragenJeMonat([
      z(1, 'solarguide', { anfragen: 38 }),
      z(1, 'website', { anfragen: 3 }),
      z(2, 'telefon', { anfragen: 2 }),
    ])
    expect(r.gekauft[0]).toBe(38)
    expect(r.eigene.slice(0, 2)).toEqual([3, 2])
  })

  it('Ampel: offen ohne Daten, grün wenn alle drei Regeln erfüllt', () => {
    expect(solarguideAmpel([], [], plan, 2)).toMatchObject({ ziel: null, kosten: null, termin: null, gruen: false })
    const zahlen = [
      z(3, 'website', { anfragen: 12, auftraege: 2, termin_tage: 10, termin_n: 2 }),
      z(4, 'google-ads', { anfragen: 15, auftraege: 1 }),
      z(3, 'solarguide', { anfragen: 40, auftraege: 2 }),
    ]
    const kosten = [
      { monat: 3, kanal: 'solarguide', rappen: 340000 },
      { monat: 4, kanal: 'google-ads', rappen: 90000 },
    ]
    expect(solarguideAmpel(zahlen, kosten, plan, 5)).toMatchObject({
      ziel: true,
      kosten: true,
      termin: true,
      gruen: true,
    })
    expect(solarguideAmpel(zahlen, null, plan, 5).kosten).toBeNull()
  })

  it('rechnet Ist je Posten und Kanal', () => {
    const kosten = [
      { monat: 1, kanal: 'solarguide', rappen: 100 },
      { monat: 2, kanal: 'posten:Fahrzeugbeschriftung', rappen: 50 },
    ]
    const [sg, fahrzeug] = plan.budget.posten
    const [gads] = plan.kanaele
    if (!sg || !fahrzeug || !gads) throw new Error('Testdaten fehlen')
    expect(postenIst(sg, kosten)).toBe(100)
    expect(postenIst(fahrzeug, kosten, 2)).toBe(50)
    expect(kanalIst(gads, [z(1, 'google-ads', { anfragen: 3, auftraege: 1 })])).toMatchObject({
      anfragen: 3,
      auftraege: 1,
    })
  })

  it('liest den Startmonat', () => {
    expect(startMonat('Ende Februar, nach deinem Ja')).toBe(2)
    expect(startMonat('laufend')).toBe(1)
    expect(startMonat('März')).toBe(3)
  })
})
