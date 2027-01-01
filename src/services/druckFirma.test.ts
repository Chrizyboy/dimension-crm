import i18n from 'i18next'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ladeSprache } from '@/i18n'
import { useMandat } from '@/stores/mandat'
import { druckFirma, starteFirmaInTexten } from './druckFirma'

describe('Firma in Texten je Mandat', () => {
  let abmelden = () => {}
  beforeAll(async () => {
    await ladeSprache('de')
    await ladeSprache('fr')
    abmelden = starteFirmaInTexten()
  })
  afterAll(() => {
    abmelden()
  })

  it('Dimension behält den bisherigen Wortlaut', () => {
    useMandat.setState({ aktiv: 'dimension' })
    expect(i18n.getFixedT('de')('mail.offerte.betreff', { nummer: '101' })).toBe(
      'Ihre Offerte 101 von Dimension Solaire',
    )
    expect(druckFirma().name).toBe('Dimension Solaire')
  })

  it('Halora schreibt Halora Energie AG, auch auf Französisch, und folgt dem Umschalter', () => {
    useMandat.setState({ aktiv: 'halora' })
    expect(i18n.getFixedT('de')('mail.werkvertrag.betreff', { nummer: '2' })).toContain('Halora Energie AG')
    expect(i18n.getFixedT('fr')('mail.nachfassen.betreff', { nummer: '2' })).toContain('Halora Energie AG')
    expect(i18n.getFixedT('de')('mail.offerte.text', { name: 'X', absender: 'Y' })).not.toContain('Dimension')
    useMandat.setState({ aktiv: 'dimension' })
  })
})
