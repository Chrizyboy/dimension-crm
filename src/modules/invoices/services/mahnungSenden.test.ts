import i18n from 'i18next'
import { describe, expect, it } from 'vitest'
import type { RechnungVoll } from '../types'
import { mahnMail } from './mahnungSenden'

const r = {
  nummer: 'R2027-1',
  titel: 'Anzahlungsrechnung 200010',
  offen_rappen: 1540400,
  faellig_am: '2027-01-12',
  firma_daten: { name: 'Halora Energie AG' },
  empfaenger: { name: 'Berta Beispiel' },
} as unknown as RechnungVoll

describe('mahnMail (Prüfrunde 5/6, B1)', () => {
  for (const stufe of [0, 1, 2, 3]) {
    it(`Stufe ${String(stufe)}: kein Platzhalter bleibt stehen, Absender und Firma stehen drin`, () => {
      const m = mahnMail(r, stufe, i18n.getFixedT('de'), 10, 'Anna Admin')
      expect(m.betreff + m.text).not.toMatch(/\{\{/)
      expect(m.text).toContain('Anna Admin')
      expect(m.text).toContain('Halora Energie AG')
      expect(m.text.startsWith('Guten Tag Berta Beispiel')).toBe(true)
    })
  }
})
