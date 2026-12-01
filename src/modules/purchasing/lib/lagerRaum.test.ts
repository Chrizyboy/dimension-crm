import { codeAusPlatz, zielImLager, ZONEN } from './lagerRaum'

it('erkennt den Code am Anfang des freien Platzes', () => {
  expect(codeAusPlatz('U3')).toBe('U3')
  expect(codeAusPlatz('u3-a2')).toBe('U3')
  expect(codeAusPlatz('S 4 links')).toBe('S4')
  expect(codeAusPlatz('K05')).toBe('K5')
  expect(codeAusPlatz('Regal 2 oben')).toBeNull()
  expect(codeAusPlatz('U9')).toBeNull()
  expect(codeAusPlatz('')).toBeNull()
})

it('zeigt die Zone des Platzes, sonst den ganzen Bereich', () => {
  expect(zielImLager('kabel', 'U2').map((z) => z.code)).toEqual(['U2'])
  expect(zielImLager('kleinteile', 'Kiste blau').map((z) => z.code)).toEqual(['T1', 'T2', 'T3', 'T4'])
  expect(zielImLager('paletten', null).map((z) => z.code)).toEqual(['M1', 'M2', 'E1', 'E2'])
  expect(zielImLager(null, '')).toEqual([])
})

it('jeder Bereich der Auswahlliste hat Zonen im Raum', () => {
  for (const b of ['kabel', 'schienen', 'paletten', 'uk_wr', 'kleinteile'])
    expect(ZONEN.some((z) => z.bereich === b)).toBe(true)
})
