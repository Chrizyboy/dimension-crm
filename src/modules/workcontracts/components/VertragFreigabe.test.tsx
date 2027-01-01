import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import type { VertragFreigabeStand } from '../services/freigabe'
import type { Werkvertrag } from '../types'
import { darfAufheben, darfSenden, darfUnterschriebenSetzen } from '../lib/freigabe'
import { VertragFreigabe } from './VertragFreigabe'

const dienst = vi.hoisted(() => ({ frageFreigabeAn: vi.fn(), gibFreigabeZurueck: vi.fn() }))
vi.mock('../services/freigabe', () => dienst)
vi.mock('@/services/meldungen', () => ({ melde: vi.fn() }))

const W = { id: 'w1', nummer: '200101', name: 'Petra Probe', status: 'erstellt' } as Werkvertrag
const REGEL: VertragFreigabeStand = {
  regel: true,
  darf: false,
  freigeber: ['Andreas Meyer', 'Chris Rosenberg'],
  stand: null,
  am: null,
  angefragtVon: null,
  vonMir: false,
  notiz: null,
  grund: null,
  von: null,
  weg: null,
}

function zeige(stand: VertragFreigabeStand | undefined, w: Werkvertrag = W) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <VertragFreigabe w={w} stand={stand} />
    </QueryClientProvider>,
  )
}

describe('VertragFreigabe', () => {
  it('stornieren und in den Papierkorb legen: mit Regel nur, wer zeichnet, ohne Regel alle wie bisher', () => {
    expect(darfAufheben(REGEL)).toBe(false)
    expect(darfAufheben({ ...REGEL, darf: true })).toBe(true)
    expect(darfAufheben({ ...REGEL, regel: false })).toBe(true)
    expect(darfAufheben(undefined)).toBe(true)
  })

  beforeEach(() => {
    vi.clearAllMocks()
    dienst.frageFreigabeAn.mockResolvedValue(false)
    dienst.gibFreigabeZurueck.mockResolvedValue(undefined)
  })

  it('zeigt ohne Regel nichts und sperrt nichts', () => {
    const { container } = zeige({ ...REGEL, regel: false })
    expect(container).toBeEmptyDOMElement()
    expect(darfSenden({ ...REGEL, regel: false })).toBe(true)
    // Kennt die Datenbank die Regel noch nicht, bleibt alles wie bisher.
    expect(darfSenden(undefined)).toBe(true)
  })

  it('wer nicht zeichnet, sieht wer freigibt und fragt mit einer Nachricht an', async () => {
    zeige(REGEL)
    expect(screen.getByText('Werkverträge freigeben können: Andreas Meyer, Chris Rosenberg.')).toBeInTheDocument()
    expect(darfSenden(REGEL)).toBe(false)
    await userEvent.type(screen.getByLabelText('Nachricht dazu (freiwillig)'), 'Kunde wartet')
    await userEvent.click(screen.getByRole('button', { name: 'Freigabe anfragen' }))
    await waitFor(() => {
      expect(dienst.frageFreigabeAn).toHaveBeenCalledWith('w1', 'Kunde wartet')
    })
  })

  it('zeigt die laufende Anfrage ohne zweiten Knopf', () => {
    zeige({ ...REGEL, stand: 'angefragt', am: '2027-01-01T10:00:00Z', vonMir: true, notiz: 'Kunde wartet' })
    expect(
      screen.getByText(/Freigabe angefragt am .* Es wartet auf Andreas Meyer, Chris Rosenberg\./),
    ).toBeInTheDocument()
    expect(screen.getByText('«Kunde wartet»')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('nach der Rückgabe steht der Grund da und man fragt erneut an', () => {
    zeige({ ...REGEL, stand: 'zurueck', von: 'Chris Rosenberg', grund: 'Zahlungsbedingung stimmt nicht' })
    expect(
      screen.getByText('Chris Rosenberg hat den Vertrag zurückgegeben: Zahlungsbedingung stimmt nicht'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Erneut anfragen' })).toBeInTheDocument()
  })

  it('wer zeichnet, sieht die Anfrage und gibt nur mit Grund zurück', async () => {
    zeige({
      ...REGEL,
      darf: true,
      stand: 'angefragt',
      am: '2027-01-01T10:00:00Z',
      angefragtVon: 'Loris Pisciotta',
      notiz: 'Kunde wartet',
    })
    expect(screen.getByText(/Loris Pisciotta bittet um die Freigabe/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Zurück an Loris Pisciotta' }))
    await userEvent.click(screen.getByRole('button', { name: 'Zurückgeben' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Bitte einen Grund angeben.')
    expect(dienst.gibFreigabeZurueck).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText(/Was muss geändert werden/), 'Preis prüfen')
    await userEvent.click(screen.getByRole('button', { name: 'Zurückgeben' }))
    await waitFor(() => {
      expect(dienst.gibFreigabeZurueck).toHaveBeenCalledWith('w1', 'Preis prüfen')
    })
  })

  it('wer zeichnet, sieht ohne Anfrage nichts', () => {
    const { container } = zeige({ ...REGEL, darf: true })
    expect(container).toBeEmptyDOMElement()
  })

  it('nennt nach der Freigabe Person und Weg', () => {
    zeige({ ...REGEL, stand: 'freigegeben', von: 'Andreas Meyer', weg: 'portal', am: '2027-01-01T10:00:00Z' })
    expect(screen.getByRole('status')).toHaveTextContent(
      /Freigegeben: Andreas Meyer hat den Vertrag am .* fürs Kundenportal freigegeben\./,
    )
  })

  it('«Unterschrieben» eintragen geht für andere erst nach Freigabe oder Versand', () => {
    expect(darfUnterschriebenSetzen(REGEL, W)).toBe(false)
    expect(darfUnterschriebenSetzen({ ...REGEL, stand: 'freigegeben' }, W)).toBe(true)
    expect(darfUnterschriebenSetzen(REGEL, { ...W, status: 'versendet' })).toBe(true)
    expect(darfUnterschriebenSetzen({ ...REGEL, darf: true }, W)).toBe(true)
  })
})
