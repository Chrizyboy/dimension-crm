import { describe, expect, it } from 'vitest'
import { fachFehlerSchluessel } from './fachfehler'

describe('fachFehlerSchluessel', () => {
  it('kennt auch Bereiche mit Unterstrich (termin_link.…)', () => {
    expect(fachFehlerSchluessel({ message: 'termin_link.keine_seite' })).toBe('fachfehler.termin_link_keine_seite')
    expect(fachFehlerSchluessel({ message: 'termin_link.stand' })).toBe('fachfehler.termin_link_stand')
  })
  it('lässt technische Fehler durch', () => {
    expect(fachFehlerSchluessel({ message: 'duplicate key value violates unique constraint' })).toBeNull()
    expect(fachFehlerSchluessel(null)).toBeNull()
  })
})
