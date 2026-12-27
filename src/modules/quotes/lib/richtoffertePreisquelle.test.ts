import { describe, expect, it } from 'vitest'
import { RICHTOFFERTE_PREISE } from './richtoffertePreise'
import { preiseAusEturnity, type QuellOfferte } from './richtoffertePreisquelle'
import type { StuecklistenPosition } from '../types'

const p = (
  gruppe: string,
  bezeichnung: string,
  menge: number,
  ep: number,
  typ: StuecklistenPosition['typ'] = null,
): StuecklistenPosition => ({
  gruppe,
  typ,
  bezeichnung,
  menge,
  einheit: 'St.',
  epRappen: ep,
  preisRappen: Math.round(menge * ep),
  art: 'material',
  optional: false,
})

const neu: QuellOfferte = {
  nummer: '200050',
  datum: '2026-12-20',
  stueckliste: [
    p('Photovoltaikmodule', 'Aiko * Neostar 3P54 490 W Full Black', 30, 10_100, 'modul'),
    p('Unterkonstruktion', 'K2 Systems Schrägdach', 1, 150_000),
    p('Montage', 'Module + Unterkonstruktion', 30, 12_500),
  ],
}
const alt: QuellOfferte = {
  nummer: '200017',
  datum: '2026-09-25',
  stueckliste: [p('Montage', 'Module + Unterkonstruktion', 20, 11_000), p('Planung', 'Administration', 1, 140_000)],
}

describe('preiseAusEturnity', () => {
  it('nimmt Preisliste vor Offerte und die jüngste Offerte vor älteren', () => {
    const r = preiseAusEturnity(
      RICHTOFFERTE_PREISE,
      [neu, alt],
      [{ name: 'Aiko Neostar 490 W Full Black', artikelnummer: 'A490', vkRappen: 9_800 }],
    )
    expect(r.preise.modul_aufdach).toBe(9_800)
    expect(r.quellen.modul_aufdach).toEqual({ art: 'preisliste', name: 'Aiko Neostar 490 W Full Black' })
    expect(r.preise.montage_pro_modul).toBe(12_500)
    expect(r.quellen.montage_pro_modul).toMatchObject({ art: 'offerte', name: '200050' })
    expect(r.preise.administration).toBe(140_000)
    // K2 als eine Zeile: durch die 30 Module geteilt.
    expect(r.preise.uk_pro_modul).toBe(5_000)
    expect(r.quellen.leerrohr).toEqual({ art: 'richtwert' })
    expect(r.anzahlOfferten).toBe(2)
  })

  it('schlägt Wechselrichter ohne Preis nicht vor', () => {
    const r = preiseAusEturnity(RICHTOFFERTE_PREISE, [], [])
    expect(r.preise.wechselrichter.map((w) => w.name)).toEqual(['SigenStor EC 17.0 TP', 'SigenStor EC 25.0 TP'])
  })
})
