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

  it('Halora: Ziffer 12.3 nennt 5 Jahre Gewährleistung ab Abnahme, Dimension bleibt bei der Vorlage', () => {
    const absatz = (agb: ReturnType<typeof agbFuer>) => agb.flatMap(([, a]) => a).filter((a) => a.startsWith('12.3.'))
    const halora = einstellungFuerMandat(EINSTELLUNG, WERT, 'halora')
    expect(absatz(vertragInhalt({ ...BEISPIEL, sprache: 'de' }, halora).agb)).toEqual([
      '12.3. Die Gewährleistung für das Werk beträgt 5 Jahre ab Abnahme. Es gelten die Bestimmungen von Ziffer 15.',
    ])
    expect(absatz(vertragInhalt({ ...BEISPIEL, sprache: 'fr' }, halora).agb)).toEqual([
      '12.3. La garantie pour les défauts de l’ouvrage est de 5 ans dès la réception. Les dispositions du chiffre 15 s’appliquent.',
    ])
    // Nur 12.3, der Geltungsbereich (2), 9.1 (Prüfrunde 5) sowie 8.2, 15.3 und 20.1 (wie halora.ch) weichen ab.
    const v = vertragInhalt({ ...BEISPIEL, sprache: 'de' }, halora).agb
    const vorlage = agbFuer('Halora Energie AG', false)
    expect(v.map(([t, a]) => [t, a.length])).toEqual(vorlage.map(([t, a]) => [t, a.length]))
    expect(v.flatMap(([, a]) => a).filter((a, i) => a !== vorlage.flatMap(([, b]) => b)[i])).toHaveLength(6)
    const alle = v.flatMap(([, a]) => a).join(' ')
    expect(alle).toContain('Wärmepumpen, Klimaanlagen')
    expect(alle).toContain('8.2. Hält die Unmöglichkeit der Lieferung nach 4 Wochen noch an')
    expect(alle).toContain('Die Halora Energie AG muss das Werk innert angemessener Frist entfernen')
    expect(alle).toContain('auf Kosten der Halora Energie AG entfernen lassen.')
    expect(alle).toContain('20.1. Streitbeilegung:')
    expect(alle).not.toContain('Schiedsklausel')
    expect(alle).toContain(
      '9.1. Die Zahlungen richten sich nach dem Zahlungsplan im Werkvertrag. Ist keiner festgelegt, verlangt die Halora Energie AG',
    )

    const dimension = einstellungFuerMandat(EINSTELLUNG, WERT, 'dimension')
    expect(absatz(vertragInhalt({ ...BEISPIEL, sprache: 'de' }, dimension).agb)).toEqual([
      '12.3. Die Werkgarantie beläuft sich gemäss Obligationenrecht auf 2 Jahre nach Inbetriebnahme.',
    ])
    expect(absatz(vertragInhalt({ ...BEISPIEL, sprache: 'fr' }, dimension).agb)[0]).toContain('2 ans')
    expect(
      vertragInhalt({ ...BEISPIEL, sprache: 'de' }, dimension)
        .agb.flatMap(([, a]) => a)
        .join(' '),
    ).toContain('20.1. Schiedsklausel:')
  })

  it('Halora-Briefblatt: Kopf, Parteien und UID erst, wenn sie eingetragen ist', () => {
    const e = einstellungFuerMandat(EINSTELLUNG, WERT, 'halora')
    const ohne = vertragInhalt({ ...BEISPIEL, sprache: 'de', anrede: 'Frau' }, e).blatt
    expect(ohne?.dokument).toBe('Werkvertrag')
    expect(ohne?.kundeTitel).toBe('Bestellerin')
    expect(ohne?.kopfZeilen).toEqual(['Aarauerstrasse 7, 5630 Muri', 'info@halora.ch · www.halora.ch'])
    expect(ohne?.unternehmerZeilen).toEqual(['Aarauerstrasse 7', '5630 Muri'])
    const mit = vertragInhalt({ ...BEISPIEL, sprache: 'de' }, { ...e, uid: 'CHE-123.456.789' }).blatt
    expect(mit?.kundeTitel).toBe('Besteller')
    expect(mit?.kopfZeilen[1]).toBe('UID / MWST CHE-123.456.789')
    expect(mit?.unternehmerZeilen).toContain('UID CHE-123.456.789')
    // Dimension hat kein Briefblatt: dort bleibt die Vorlage Muri.
    expect(vertragInhalt(BEISPIEL, EINSTELLUNG).blatt).toBeUndefined()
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
