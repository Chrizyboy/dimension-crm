import { describe, expect, it } from 'vitest'
import type { PlanDaten, PlanPerson } from '../types'
import { planFeld, planGruppen, planWoche } from './plan'

const tage = ['2026-12-07', '2026-12-08', '2026-12-09']
const person = (id: string, standort: string | null): PlanPerson => ({
  id,
  name: id,
  kurzzeichen: null,
  standort,
  tage: tage.map((tag) => ({ tag, soll_h: 8, feiertag: tag === '2026-12-08' ? 'Mariä Empfängnis' : null, frei_h: 0 })),
})
const daten: PlanDaten = {
  ich: 'fi',
  darf: true,
  leitung: false,
  personen: [person('fi', 'bulle'), person('cr', 'muri')],
  abwesenheiten: [
    {
      id: null,
      person_id: 'cr',
      art: 'abwesend',
      von: '2026-12-09',
      bis: '2026-12-09',
      halbtag: false,
      status: 'bewilligt',
    },
  ],
  eintraege: [{ art: 'projekt', person_id: 'fi', tag: '2026-12-07', ziel: 'p1', nummer: 'P-2604' }],
  posten: [],
}

describe('Plan', () => {
  it('kennt Feiertag, Abwesenheit und Einträge eines Feldes', () => {
    const fi = daten.personen[0] as PlanPerson
    const cr = daten.personen[1] as PlanPerson
    expect(planFeld(daten, fi, '2026-12-07')).toMatchObject({ frei: true, eintraege: [{ nummer: 'P-2604' }] })
    expect(planFeld(daten, fi, '2026-12-08').frei).toBe(false)
    expect(planFeld(daten, cr, '2026-12-09')).toMatchObject({ frei: false, abwesenheit: { art: 'abwesend' } })
  })

  it('zählt eingeteilte Arbeitstage der Woche', () => {
    expect(planWoche(daten, daten.personen[0] as PlanPerson, tage)).toEqual({ tage: 2, eingeteilt: 1 })
    expect(planWoche(daten, daten.personen[1] as PlanPerson, tage)).toEqual({ tage: 1, eingeteilt: 0 })
  })

  it('ordnet Muri vor Bulle', () => {
    expect(planGruppen(daten.personen).map((g) => g.standort)).toEqual(['muri', 'bulle'])
  })
})
