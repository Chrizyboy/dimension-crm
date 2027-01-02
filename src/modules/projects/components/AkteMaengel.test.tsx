import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as dienst from '../services/leitstand'
import type { Mangel } from '../types'
import { AkteMaengel } from './AkteMaengel'

let portalAn = true
vi.mock('@/hooks/usePortalAktiv', () => ({ usePortalAktiv: () => portalAn }))
vi.mock('../hooks/useProjekte', () => ({ useNeuLaden: () => () => Promise.resolve() }))
vi.mock('../services/leitstand', () => ({
  mangelSpeichern: vi.fn(() => Promise.resolve()),
  mangelErledigen: vi.fn(() => Promise.resolve()),
  mangelFuerKunde: vi.fn(() => Promise.resolve()),
}))

const mangel = (rest: Partial<Mangel>): Mangel => ({
  id: 'm1',
  art: 'mangel',
  text: 'Blende fehlt',
  ort: null,
  frist: null,
  status: 'offen',
  erledigt_am: null,
  erledigt_notiz: null,
  verantwortlich_id: null,
  verantwortlich: null,
  subunternehmer_id: null,
  subunternehmer: null,
  quelle: 'hand',
  fuer_kunde: false,
  ...rest,
})

describe('AkteMaengel: Häkchen «Für Kunde sichtbar»', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    portalAn = true
  })

  it('erfasst ohne Häkchen intern und mit Häkchen für den Kunden', async () => {
    const nutzer = userEvent.setup()
    render(<AkteMaengel projektId="p1" maengel={[]} />)
    const feld = screen.getByLabelText('Was ist noch offen? Wo genau?')
    await nutzer.type(feld, 'Kabel zu kurz')
    await nutzer.click(screen.getByRole('button', { name: 'Erfassen' }))
    await waitFor(() => {
      expect(dienst.mangelSpeichern).toHaveBeenCalledTimes(1)
    })
    expect(vi.mocked(dienst.mangelSpeichern).mock.calls[0]?.[2]).toMatchObject({
      text: 'Kabel zu kurz',
      fuer_kunde: false,
    })

    await nutzer.type(feld, 'Blende liefern wir nach')
    await nutzer.click(screen.getByRole('checkbox', { name: 'Für Kunde sichtbar' }))
    // Erst mit Häkchen steht da, was der Kunde sieht.
    expect(screen.getByText(/Der Kunde sieht diesen Text im Kundenportal/)).toBeInTheDocument()
    await nutzer.click(screen.getByRole('button', { name: 'Erfassen' }))
    await waitFor(() => {
      expect(dienst.mangelSpeichern).toHaveBeenCalledTimes(2)
    })
    expect(vi.mocked(dienst.mangelSpeichern).mock.calls[1]?.[2]).toMatchObject({ fuer_kunde: true })
    // Nach dem Erfassen ist das Häkchen wieder aus: der nächste Punkt geht nicht aus Versehen an den Kunden.
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'Für Kunde sichtbar' })).not.toBeChecked()
    })
  })

  it('schaltet das Häkchen an der Liste, aber nur bei von Hand erfassten Punkten', async () => {
    const nutzer = userEvent.setup()
    render(
      <AkteMaengel
        projektId="p1"
        maengel={[
          mangel({}),
          mangel({ id: 'm2', text: 'Ziegel gesprungen', quelle: 'abnahme', herkunft: 'R-1' }),
          mangel({ id: 'm3', text: 'Kanal offen', fuer_kunde: true }),
        ]}
      />,
    )
    expect(screen.queryByRole('button', { name: /«Ziegel gesprungen» dem Kunden/ })).not.toBeInTheDocument()
    expect(screen.getByText(/für Kunde sichtbar/)).toBeInTheDocument()
    await nutzer.click(screen.getByRole('button', { name: '«Blende fehlt» dem Kunden im Kundenportal zeigen' }))
    await waitFor(() => {
      expect(dienst.mangelFuerKunde).toHaveBeenCalledWith('m1', true)
    })
    await nutzer.click(screen.getByRole('button', { name: '«Kanal offen» im Kundenportal nicht mehr zeigen' }))
    await waitFor(() => {
      expect(dienst.mangelFuerKunde).toHaveBeenCalledWith('m3', false)
    })
  })

  it('zeigt ohne Kundenportal weder Häkchen noch Schalter und erfasst intern', async () => {
    portalAn = false
    const nutzer = userEvent.setup()
    render(<AkteMaengel projektId="p1" maengel={[mangel({ fuer_kunde: true })]} />)
    expect(screen.queryByRole('checkbox', { name: 'Für Kunde sichtbar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Kundenportal/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/für Kunde sichtbar/)).not.toBeInTheDocument()
    await nutzer.type(screen.getByLabelText('Was ist noch offen? Wo genau?'), 'Kabel zu kurz')
    await nutzer.click(screen.getByRole('button', { name: 'Erfassen' }))
    await waitFor(() => {
      expect(dienst.mangelSpeichern).toHaveBeenCalledTimes(1)
    })
    expect(vi.mocked(dienst.mangelSpeichern).mock.calls[0]?.[2]).toMatchObject({ fuer_kunde: false })
  })
})
