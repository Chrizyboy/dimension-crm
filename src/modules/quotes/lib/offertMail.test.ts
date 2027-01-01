import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { richtofferteText } from './offertMail'

describe('Mail zur Richtofferte (Vorgabe Abschnitt 8)', () => {
  const tk = i18n.getFixedT('de')
  const werte = { investition_rappen: 4_241_200, von_rappen: 3_800_000, bis_rappen: 4_700_000, termin_ab: '2027-01-12' }

  it('nennt Investition, Bandbreite und Termin ab wie im PDF, mit dem Satz zu Halora', () => {
    const text = richtofferteText(tk, { anrede: 'Guten Tag Beat Muster', absender: 'Test Person', halora: true, werte })
    expect(text).toContain("Ihre Investition nach Förderung: rund CHF 42'412")
    expect(text).toContain("CHF 38'000 bis CHF 47'000")
    expect(text).toContain('Termin vor Ort (möglich ab 12.01.2027)')
    expect(text).toContain('Halora Energie übernimmt das Deutschschweizer Geschäft von Dimension Solaire.')
    expect(text).not.toMatch(/\{\{|undefined/)
  })

  it('ohne gespeicherte Zahlen und ohne Halora bleibt der Text vollständig', () => {
    const text = richtofferteText(tk, { anrede: 'Guten Tag', absender: 'X', halora: false, werte: null })
    expect(text).not.toContain('CHF')
    expect(text).not.toContain('Halora')
    expect(text).toContain('nach einem kurzen Termin vor Ort. Antworten')
    expect(text).not.toMatch(/\{\{|undefined/)
  })
})
