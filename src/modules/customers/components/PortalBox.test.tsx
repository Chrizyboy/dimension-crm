import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as portal from '../services/portal'
import type { PortalStand, PortalZugang } from '../services/portal'
import { PortalBox } from './PortalBox'

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@/hooks/useAuswahl', () => ({
  useAuswahl: () => ({ text: (s: string) => (s === 'eigentuemer' ? 'Eigentümer' : s) }),
}))
vi.mock('../services/portal', () => ({
  ladePortalStand: vi.fn(),
  portalEinladen: vi.fn(() => Promise.resolve()),
  portalEntsperren: vi.fn(() => Promise.resolve()),
  portalSperren: vi.fn(() => Promise.resolve()),
  ladePortalVorschau: vi.fn(),
  ladePortalProtokoll: vi.fn(),
}))

const zugang: PortalZugang = {
  id: 'z1',
  status: 'eingeladen',
  email: 'peter.muster@example.ch',
  eingeladen_am: '2026-12-30T09:00:00Z',
  erste_anmeldung_am: null,
  letzte_anmeldung_am: null,
  gesperrt_am: null,
  gesperrt_grund: null,
  einladung: 'wartet',
}

function zeige(stand: PortalStand, email: string | null = 'peter.muster@example.ch') {
  vi.mocked(portal.ladePortalStand).mockResolvedValue(stand)
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PortalBox kontaktId="k1" email={email} />
    </QueryClientProvider>,
  )
}

describe('PortalBox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('zeigt nichts, solange das Portal im Mandat ausgeschaltet ist', async () => {
    const { container } = zeige({ an: false, zugang: null })
    await waitFor(() => {
      expect(portal.ladePortalStand).toHaveBeenCalledWith('k1')
    })
    expect(container).toBeEmptyDOMElement()
  })

  it('lädt ohne Zugang zur Einladung ein, die im Ausgangskorb landet', async () => {
    zeige({ an: true, zugang: null })
    await userEvent.click(await screen.findByRole('button', { name: 'Ins Portal einladen' }))
    expect(portal.portalEinladen).toHaveBeenCalledWith('k1')
  })

  it('sperrt die Einladung ohne Mail-Adresse und sagt warum', async () => {
    zeige({ an: true, zugang: null }, null)
    expect(await screen.findByRole('button', { name: 'Ins Portal einladen' })).toBeDisabled()
    expect(screen.getByText(/braucht es eine Mail-Adresse/)).toBeInTheDocument()
  })

  it('sagt ehrlich, dass die Einladung noch auf die Freigabe wartet', async () => {
    zeige({ an: true, zugang })
    expect(await screen.findByText('Einladung wartet auf Freigabe')).toBeInTheDocument()
    expect(screen.getByText(/geht erst mit der Freigabe hinaus/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Einladung nochmals senden' })).not.toBeInTheDocument()
  })

  it('bietet nach dem Versand das nochmalige Senden an', async () => {
    zeige({ an: true, zugang: { ...zugang, einladung: 'gesendet' } })
    expect(await screen.findByText('Eingeladen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Einladung nochmals senden' })).toBeInTheDocument()
  })

  it('zeigt in der Vorschau Gebäude, Rolle und Rechte wie im Portal', async () => {
    vi.mocked(portal.ladePortalVorschau).mockResolvedValue({
      person: { anrede: 'Herr', vorname: 'Peter', nachname: 'Muster', firma: null, sprache: 'de' },
      absender: 'Halora Energie',
      ansprechperson: { name: 'Loris Pisciotta', email: null },
      gebaeude: [
        {
          id: 'o1',
          strasse: 'Musterweg 1',
          plz: '5630',
          ort: 'Muri',
          rolle: 'eigentuemer',
          unterschreiben: true,
          preise: true,
        },
      ],
      erledigt: [{ art: 'termin_bestaetigt', am: '2026-12-29T10:00:00Z', text: 'Ihr Termin ist bestätigt.' }],
    })
    zeige({ an: true, zugang: { ...zugang, status: 'aktiv', letzte_anmeldung_am: '2026-12-30T10:00:00Z' } })
    await userEvent.click(await screen.findByRole('button', { name: 'So sieht es der Kunde' }))
    expect(await screen.findByText('Guten Tag Peter Muster')).toBeInTheDocument()
    expect(screen.getByText('Musterweg 1, 5630 Muri')).toBeInTheDocument()
    expect(screen.getByText('Eigentümer')).toBeInTheDocument()
    expect(screen.getByText('darf unterschreiben')).toBeInTheDocument()
    expect(screen.getByText(/Ihr Termin ist bestätigt/)).toBeInTheDocument()
  })

  it('sperrt nur mit Grund und gibt einen gesperrten Zugang wieder frei', async () => {
    const { unmount } = zeige({ an: true, zugang: { ...zugang, status: 'aktiv' } })
    await userEvent.click(await screen.findByRole('button', { name: 'Zugang sperren' }))
    const dialog = await screen.findByRole('dialog', { name: 'Zugang sperren' })
    const knopf = Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent === 'Zugang sperren')
    expect(knopf).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/Grund/), 'Haus verkauft')
    await userEvent.click(knopf as HTMLElement)
    expect(portal.portalSperren).toHaveBeenCalledWith('z1', 'Haus verkauft')
    unmount()

    zeige({
      an: true,
      zugang: { ...zugang, status: 'gesperrt', gesperrt_am: '2026-12-30T11:00:00Z', gesperrt_grund: 'Haus verkauft' },
    })
    expect(await screen.findByText(/Grund: Haus verkauft/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Wieder freigeben' }))
    expect(portal.portalEntsperren).toHaveBeenCalledWith('z1')
  })
})
