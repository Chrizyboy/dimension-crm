import { describe, expect, it } from 'vitest'
import { anfrage, guete, normalisiere } from './lagerSuche'

const tk = { artikel: 'HECO-TOPIX Tellerkopf T25 6,0 x 80 mm, Edelstahl A2', nummer: '6118', platz: 'K5E1' }
const wr = { artikel: 'Wechselrichter Fronius Symo GEN24 10.0 Plus', nummer: 'WR-F10', platz: 'U1' }
const kabel = { artikel: 'Solarkabel 6 mm² schwarz', nummer: 'KAB-6', platz: 'KW1' }
const treffer = (s: string, f: typeof tk) => guete(anfrage(s), f) > 0

describe('Lager-Suche', () => {
  it('vereinheitlicht Masse', () => {
    expect(normalisiere('6,0 × 80 mm')).toBe('6x80mm')
    expect(normalisiere('Dübel Ø 8')).toContain('duebel')
  })
  it('findet Masse in anderer Schreibweise, aber nicht falsche Masse', () => {
    expect(treffer('6x80', tk)).toBe(true)
    expect(treffer('tellerkopf 6 x 80mm', tk)).toBe(true)
    expect(treffer('6x60', tk)).toBe(false)
  })
  it('verzeiht Tippfehler und Mehrzahl', () => {
    expect(treffer('tellerkpf', tk)).toBe(true)
    expect(treffer('wechselrichtern', wr)).toBe(true)
    expect(treffer('fronuis', wr)).toBe(true)
  })
  it('kennt Kürzel', () => {
    expect(treffer('wr fronius', wr)).toBe(true)
    expect(treffer('tk edelstahl', tk)).toBe(true)
    expect(treffer('inox', tk)).toBe(true)
  })
  it('findet Platz und Nummer und bewertet sie höher', () => {
    expect(treffer('K5E', tk)).toBe(true)
    expect(treffer('k5-e1', tk)).toBe(true)
    expect(treffer('wr-f10', wr)).toBe(true)
    expect(guete(anfrage('KW1'), kabel)).toBeGreaterThan(guete(anfrage('kabel'), kabel))
  })
  it('alle Wörter müssen passen', () => {
    expect(treffer('fronius huawei', wr)).toBe(false)
  })
})
