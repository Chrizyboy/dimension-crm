import { describe, expect, it } from 'vitest'
import { BEISPIEL, EINSTELLUNG } from './vertragInhalt.test'
import { vertragInhalt } from './vertragInhalt'
import { agbFuer, einstellungFuerMandat, einstellungZumSpeichern, FIRMA_STANDARD } from './vertragspartei'

const HALORA = {
  firma: 'Halora Energie AG',
  marke: 'halora',
  adresse: 'Aarauerstrasse 7, 5630 Muri',
  unterzeichner: 'Chris Rosenberg',
  telefon_de: '+41 56 675 87 45',
  email: 'info@halora.ch',
}
const WERT = { ...EINSTELLUNG, mandate: { halora: HALORA } }

/** Aller Text eines Vertrags, um nach einem Firmennamen zu suchen. */
function allerText(v: ReturnType<typeof vertragInhalt>): string {
  return JSON.stringify(v)
}

describe('Vertragspartei je Mandat', () => {
  it('Dimension bleibt, wie es war', () => {
    const e = einstellungFuerMandat(EINSTELLUNG, WERT, 'dimension')
    expect(e).toEqual(EINSTELLUNG)
    const v = vertragInhalt({ ...BEISPIEL, sprache: 'de' }, e)
    expect(v.parteien).toContain('Dimension Solaire')
    expect(v.marke).toBe('dimension')
    expect(v.agb).toBe(agbFuer(FIRMA_STANDARD, false))
    expect(allerText(v)).not.toContain('Halora')
  })

  it('Halora: eigene Firma, Adresse und Kontakt, Zahlungsbedingungen gemeinsam', () => {
    const e = einstellungFuerMandat(EINSTELLUNG, WERT, 'halora')
    expect(e.firma).toBe('Halora Energie AG')
    expect(e.adresse).toBe('Aarauerstrasse 7, 5630 Muri')
    expect(e.kondition_pv).toBe('40_30_30')
    // Nie die Nummer oder Ansprechperson der Dimension Solaire im Halora-Vertrag.
    expect(e.telefon_fr).toBeNull()
    expect(e.ansprechperson).toBe('')
  })

  it('Halora-Vertrag nennt Dimension Solaire nirgends, auch nicht in den AGB', () => {
    const e = einstellungFuerMandat(EINSTELLUNG, WERT, 'halora')
    for (const sprache of ['de', 'fr'] as const) {
      const v = vertragInhalt({ ...BEISPIEL, sprache }, e)
      expect(v.parteien.startsWith('Halora Energie AG')).toBe(true)
      expect(v.firmaUnterschrift).toContain('Halora Energie AG')
      expect(v.agbTitel).toContain('Halora Energie AG')
      expect(v.marke).toBe('halora')
      const text = allerText(v)
      // Die Beispiel-Firma am Auftrag heisst «Dimension Solaire Sàrl»: weder Name noch Kontakt dürfen durchschlagen.
      expect(text).not.toContain('Dimension Solaire')
      expect(text).toContain('+41 56 675 87 45')
      expect(text).toContain('info@halora.ch')
    }
  })

  it('Speichern im Mandat Halora ändert nur dessen Angaben', () => {
    const e = {
      ...einstellungFuerMandat(EINSTELLUNG, WERT, 'halora'),
      unterzeichner: 'Andreas Meyer',
      kondition_pv: '30_40_30',
    }
    const neu = einstellungZumSpeichern(WERT, e, 'halora')
    expect(neu.unterzeichner).toBe('Chris Rosenberg')
    expect(neu.adresse).toBe(EINSTELLUNG.adresse)
    expect(neu.kondition_pv).toBe('30_40_30')
    expect(neu.mandate?.halora?.unterzeichner).toBe('Andreas Meyer')
    expect(neu.mandate?.halora?.firma).toBe('Halora Energie AG')
  })

  it('Speichern im Mandat Dimension lässt den Halora-Block stehen', () => {
    const neu = einstellungZumSpeichern(WERT, { ...EINSTELLUNG, unterzeichner: 'Erich Muster' }, 'dimension')
    expect(neu.unterzeichner).toBe('Erich Muster')
    expect(neu.mandate?.halora).toEqual(HALORA)
  })
})
