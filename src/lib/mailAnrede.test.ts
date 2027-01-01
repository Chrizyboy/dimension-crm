import i18n from 'i18next'
import { describe, expect, it } from 'vitest'
import { mailAnrede } from './mailAnrede'

describe('mailAnrede', () => {
  it('mit Namen je Sprache', () => {
    expect(mailAnrede(i18n.getFixedT('de'), 'Anna Muster')).toBe('Guten Tag Anna Muster')
    expect(mailAnrede(i18n.getFixedT('fr'), 'Anna Muster')).toBe('Bonjour Anna Muster,')
  })
  it('ohne Namen die kurze Form', () => {
    expect(mailAnrede(i18n.getFixedT('de'), '–')).toBe('Guten Tag')
    expect(mailAnrede(i18n.getFixedT('fr'), null)).toBe('Bonjour,')
  })
})
