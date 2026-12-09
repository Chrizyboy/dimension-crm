import { GESTELLE } from './lagerGestelle'
import { gestellVon, zielImLager, zonenAusPlatz, ZONEN } from './lagerRaum'

it('erkennt den Code am Anfang des freien Platzes', () => {
  expect(zonenAusPlatz('R1A1')).toEqual(['R1A1'])
  expect(zonenAusPlatz('r2-c')).toEqual(['R2C1'])
  expect(zonenAusPlatz('R1A')).toEqual(['R1A1'])
  expect(zonenAusPlatz('R2')).toEqual(['R2A1', 'R2B1', 'R2C1', 'R2D1'])
  expect(zonenAusPlatz('U1')).toEqual(['R1D1', 'R2D1'])
  expect(zonenAusPlatz('S 4 links')).toEqual(['S4'])
  expect(zonenAusPlatz('R3B1')).toEqual(['R3B1'])
  expect(zonenAusPlatz('KW5')).toEqual(['R3C1'])
  expect(zonenAusPlatz('Regal 2 oben')).toEqual([])
  expect(zonenAusPlatz('U9')).toEqual([])
  expect(zonenAusPlatz('')).toEqual([])
  expect(zonenAusPlatz(null)).toEqual([])
})

it('findet Fach, Ebene und Gestell der Kleinteile', () => {
  expect(zonenAusPlatz('K5E1')).toEqual(['K5E1'])
  expect(zonenAusPlatz('k6j3')).toEqual(['K6J3'])
  expect(zonenAusPlatz('K6-J-2')).toEqual(['K6J2'])
  expect(zonenAusPlatz('K6J')).toEqual(['K6J1', 'K6J2', 'K6J3'])
  // Fach gibt es nicht → ganze Ebene; «links» ist keine Ebene.
  expect(zonenAusPlatz('K5E3')).toEqual(['K5E1'])
  expect(zonenAusPlatz('K4 links')).toEqual(['K4A1', 'K4B1', 'K4C1', 'K4D1'])
  expect(zonenAusPlatz('K8A1')).toEqual([])
})

it('jeder Platz der Kleinteile-Liste vom 07.12.2026 hat sein Fach', () => {
  const plaetze = ['K5A1', 'K5K2', 'K5L1', 'K6K1', 'K6J3', 'K4D1', 'K4C1', 'K7J1', 'K6F1', 'K6B1', 'K7I1']
  for (const p of plaetze) expect(zonenAusPlatz(p)).toEqual([p])
})

it('zeigt die Zone des Platzes, sonst den ganzen Bereich', () => {
  expect(zielImLager('kabel', 'R1C1').map((z) => z.code)).toEqual(['R1C1'])
  expect(zielImLager('paletten', null).map((z) => z.code)).toEqual(['M1', 'M2', 'E1', 'E2'])
  expect(zielImLager('kleinteile', 'Kiste blau').length).toBe(ZONEN.filter((z) => z.fach).length)
  expect(zielImLager(null, '')).toEqual([])
})

it('jeder Bereich der Auswahlliste hat Zonen im Raum, Codes sind eindeutig', () => {
  for (const b of ['kabel', 'schienen', 'paletten', 'uk_wr', 'kleinteile'])
    expect(ZONEN.some((z) => z.bereich === b)).toBe(true)
  expect(new Set(ZONEN.map((z) => z.code)).size).toBe(ZONEN.length)
})

it('Gestelle stehen im Raum und überlappen nicht', () => {
  for (const [i, g] of GESTELLE.entries()) {
    expect(g.x[1]).toBeLessThan(2.93)
    expect(g.d[1]).toBeLessThanOrEqual(7)
    const n = GESTELLE[i + 1]
    if (n) expect(n.x[0]).toBeGreaterThanOrEqual(g.x[1] - 1e-9)
  }
})

it('kennt das Gestell einer Wahl', () => {
  expect(gestellVon('K7')).toBe('K7')
  expect(gestellVon('K7A1')).toBe('K7')
  expect(gestellVon('R1A1')).toBeNull()
  expect(gestellVon(null)).toBeNull()
  expect(zonenAusPlatz('K7').length).toBeGreaterThan(5)
})
