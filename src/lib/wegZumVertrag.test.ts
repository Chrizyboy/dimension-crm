import { describe, expect, it } from 'vitest'
import { offenIn, wegZumVertrag, type WegDaten } from './wegZumVertrag'

const lead = (teil: Partial<NonNullable<WegDaten['lead']>> = {}): WegDaten['lead'] => ({
  id: 'l',
  stand: 'termin',
  termin_am: null,
  vor_ort_ergebnis: null,
  vor_ort_am: null,
  vor_ort_offen: null,
  ...teil,
})
const offerte = (teil: Partial<NonNullable<WegDaten['offerte']>> = {}): WegDaten['offerte'] => ({
  id: 'o',
  nummer: '200001',
  status: 'in_arbeit',
  richtofferte: false,
  betrag: true,
  pdf: true,
  varianten: 0,
  variante: null,
  angebot_am: null,
  email: 'kunde@beispiel.ch',
  ...teil,
})

describe('wegZumVertrag', () => {
  it('beginnt beim Termin, solange vor Ort nichts abgeschlossen ist', () => {
    const w = wegZumVertrag({ lead: lead({ termin_am: '2027-01-05T09:00:00Z' }), offerte: null, vertrag: null })
    expect(w.aktuell).toBe('termin')
    expect(offenIn(w, 'termin').map((p) => p.schluessel)).toEqual(['vorOrt', 'offertbereit'])
  })

  it('zeigt bei einem anderen Ergebnis, was nach dem Termin noch offen ist', () => {
    const w = wegZumVertrag({
      lead: lead({ vor_ort_ergebnis: 'unterlagen', vor_ort_offen: 'Stromrechnung fehlt' }),
      offerte: null,
      vertrag: null,
    })
    expect(offenIn(w, 'termin')).toEqual([
      { schluessel: 'offertbereit', erledigt: false, zusatz: 'Stromrechnung fehlt' },
    ])
  })

  it('geht nach «Offertbereit» zur Offerte und verlangt bei Varianten die Wahl', () => {
    const w = wegZumVertrag({
      lead: lead({ vor_ort_ergebnis: 'offertbereit' }),
      offerte: offerte({ varianten: 3 }),
      vertrag: null,
    })
    expect(w.aktuell).toBe('offerte')
    expect(offenIn(w, 'offerte').map((p) => p.schluessel)).toEqual(['variante', 'versendet', 'angenommen'])
  })

  it('nimmt eine Richtofferte nie als verbindlich', () => {
    const w = wegZumVertrag({
      lead: null,
      offerte: offerte({ richtofferte: true, status: 'offeriert' }),
      vertrag: null,
    })
    expect(offenIn(w, 'offerte').map((p) => p.schluessel)).toEqual(['verbindlich', 'versendet', 'angenommen'])
  })

  it('zählt eine versendete Offerte als erledigten Termin (ohne erfassten Besuch)', () => {
    const w = wegZumVertrag({ lead: lead(), offerte: offerte({ status: 'offeriert' }), vertrag: null })
    expect(w.schritte[0]?.fertig).toBe(true)
  })

  it('führt den Vertrag bis zur Unterschrift, die Auftragsbestätigung ohne', () => {
    const vertrag = {
      id: 'w',
      status: 'erstellt',
      art: 'werkvertrag',
      ziele: 0,
      beginn: null,
      pdf: true,
      versendet_am: null,
      unterschrieben_am: null,
      projekt: false,
    }
    const w = wegZumVertrag({ lead: null, offerte: offerte({ status: 'angenommen' }), vertrag })
    expect(w.aktuell).toBe('vertrag')
    expect(offenIn(w, 'vertrag').map((p) => p.schluessel)).toEqual([
      'ziele',
      'beginn',
      'vertragVersendet',
      'unterschrieben',
    ])
    const ab = wegZumVertrag({
      lead: null,
      offerte: offerte({ status: 'angenommen' }),
      vertrag: {
        ...vertrag,
        art: 'auftragsbestaetigung',
        ziele: 1,
        beginn: 'KW 12',
        versendet_am: '2027-01-02T10:00:00Z',
      },
    })
    expect(ab.aktuell).toBeNull()
  })

  it('ist beendet, wenn der Kunde kein Interesse hat', () => {
    expect(wegZumVertrag({ lead: lead({ stand: 'kein' }), offerte: null, vertrag: null }).beendet).toBe(true)
  })
})
