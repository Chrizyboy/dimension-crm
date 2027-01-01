import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as meldungen from '@/services/portalMeldungen'
import * as portal from '../services/portal'
import type { PortalMeldung } from '../services/portal'
import { PortalMeldungen } from './PortalMeldungen'

let an = true
vi.mock('@/hooks/usePortalAktiv', () => ({ usePortalAktiv: () => an }))
vi.mock('../services/portal', () => ({ ladePortalMeldungen: vi.fn() }))
// Geantwortet wird über den gemeinsamen Dienst (auch Aufgabe und Service-Fall nutzen ihn).
vi.mock('@/services/portalMeldungen', () => ({ portalMeldungBeantworten: vi.fn(() => Promise.resolve()) }))

const frage: PortalMeldung = {
  id: 'm1',
  art: 'frage',
  text: 'Ist der Speicher im Preis inbegriffen?',
  am: '2026-12-30T08:00:00Z',
  von: 'Peter Muster',
  stand: 'offen',
  nummer: null,
  rueckmeldung_bis: '2027-01-04',
  ueberfaellig: false,
  antwort: null,
  beantwortet_am: null,
  beantwortet_von: null,
  service_fall_id: null,
  aufgabe_id: 'a1',
}

function zeige(liste: PortalMeldung[]) {
  vi.mocked(portal.ladePortalMeldungen).mockResolvedValue(liste)
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PortalMeldungen kontaktId="k1" />
    </QueryClientProvider>,
  )
}

describe('PortalMeldungen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    an = true
  })

  it('zeigt nichts und fragt nichts ab, solange das Portal ausgeschaltet ist', () => {
    an = false
    const { container } = zeige([frage])
    expect(container).toBeEmptyDOMElement()
    expect(portal.ladePortalMeldungen).not.toHaveBeenCalled()
  })

  it('zeigt nichts, wenn der Kunde noch nichts geschrieben hat', async () => {
    const { container } = zeige([])
    await waitFor(() => {
      expect(portal.ladePortalMeldungen).toHaveBeenCalledWith('k1')
    })
    expect(container).toBeEmptyDOMElement()
  })

  it('zeigt die Frage mit zugesagtem Tag und schickt die Antwort ins Portal', async () => {
    zeige([frage])
    expect(await screen.findByText('Ist der Speicher im Preis inbegriffen?')).toBeInTheDocument()
    expect(screen.getByText('1 offen')).toBeInTheDocument()
    expect(screen.getByText(/Antwort zugesagt bis 04\.01\.2027/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Antworten' }))
    expect(screen.getByRole('button', { name: 'Antwort senden' })).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Antwort an den Kunden'), 'Ja, 10 kWh sind enthalten.')
    await userEvent.click(screen.getByRole('button', { name: 'Antwort senden' }))
    expect(meldungen.portalMeldungBeantworten).toHaveBeenCalledWith('m1', 'Ja, 10 kWh sind enthalten.')
  })

  it('zeigt eine beantwortete Meldung ohne Antwort-Knopf: eine Antwort wird nie überschrieben', async () => {
    zeige([
      {
        ...frage,
        stand: 'beantwortet',
        antwort: 'Ja, ist enthalten.',
        beantwortet_von: 'Loris Pisciotta',
        beantwortet_am: '2026-12-30T10:00:00Z',
      },
    ])
    expect(await screen.findByText('Ja, ist enthalten.')).toBeInTheDocument()
    expect(screen.getByText('Antwort von Loris Pisciotta am 30.12.2026')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Antworten' })).not.toBeInTheDocument()
  })

  it('führt bei einer Störung zum Service-Fall und warnt, wenn die Zusage überfällig ist', async () => {
    zeige([
      {
        ...frage,
        id: 'm2',
        art: 'stoerung',
        nummer: 'S-0042',
        service_fall_id: 'f1',
        aufgabe_id: null,
        ueberfaellig: true,
      },
    ])
    expect(await screen.findByRole('link', { name: 'Störung S-0042' })).toHaveAttribute('href', '#/aftersales?fall=f1')
    expect(screen.getByText('überfällig')).toBeInTheDocument()
  })
})
