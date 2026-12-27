import { describe, expect, it } from 'vitest'
import { mandatAusBasic, mandatAusSchluessel, rueckmeldungCsv, zeilenLesen } from './werbung.ts'

const LANG = 'a'.repeat(30)
const ANDERS = 'b'.repeat(30)

describe('Werbung: Schlüssel und Mandat', () => {
  it('Schlüssel bestimmt das Mandat, zu kurze gelten nicht', () => {
    expect(mandatAusSchluessel(LANG, { halora: LANG })).toBe('halora')
    expect(mandatAusSchluessel(ANDERS, { halora: LANG, dimension: ANDERS })).toBe('dimension')
    expect(mandatAusSchluessel('falsch', { halora: LANG })).toBeNull()
    expect(mandatAusSchluessel('', { halora: LANG })).toBeNull()
    expect(mandatAusSchluessel('kurz', { halora: 'kurz' })).toBe('nicht_eingerichtet')
  })

  it('HTTP-Basic: Benutzer = Mandat, Passwort muss stimmen', () => {
    const basic = (b: string, p: string) => `Basic ${btoa(`${b}:${p}`)}`
    expect(mandatAusBasic(basic('halora', LANG), { halora: LANG })).toBe('halora')
    expect(mandatAusBasic(basic('Halora', LANG), { halora: LANG })).toBe('halora')
    expect(mandatAusBasic(basic('dimension', LANG), { halora: LANG })).toBeNull()
    expect(mandatAusBasic(basic('halora', 'x'), { halora: LANG })).toBeNull()
    expect(mandatAusBasic(null, { halora: LANG })).toBeNull()
    expect(mandatAusBasic(basic('halora', LANG), {})).toBe('nicht_eingerichtet')
  })
})

describe('Werbung: Zeilen und CSV', () => {
  it('nimmt eine Liste oder { zeilen }', () => {
    expect(zeilenLesen([{ a: 1 }, null])).toEqual({ ok: true, zeilen: [{ a: 1 }] })
    expect(zeilenLesen({ zeilen: [] })).toEqual({ ok: true, zeilen: [] })
    expect(zeilenLesen({})).toEqual({ ok: false, fehler: 'zeilen_fehlen' })
  })

  it('CSV wie Googles Vorlage, Zeitzone Zürich', () => {
    const csv = rueckmeldungCsv([
      {
        gclid: 'Cj0K',
        conversion_name: 'Auftrag',
        conversion_time: '2026-12-27 12:00:00',
        wert: '8000.5',
        waehrung: 'CHF',
      },
      { gclid: '', conversion_name: 'Auftrag', conversion_time: '2026-12-27 12:00:00', wert: 1, waehrung: 'CHF' },
    ])
    expect(csv.split('\r\n')).toEqual([
      'Parameters:TimeZone=Europe/Zurich',
      'Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency',
      'Cj0K,Auftrag,2026-12-27 12:00:00,8000.50,CHF',
      '',
    ])
  })

  it('entschärft Formeln und Kommas', () => {
    const csv = rueckmeldungCsv([
      { gclid: '=HYPERLINK(1)', conversion_name: 'Auftrag, gross', conversion_time: 't', wert: 1, waehrung: 'CHF' },
    ])
    expect(csv).toContain(`'=HYPERLINK(1),"Auftrag, gross",t,1.00,CHF`)
  })
})
