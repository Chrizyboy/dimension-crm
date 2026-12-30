import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as portal from '../services/portal'
import type { PortalPerson } from '../services/portal'
import { PortalPersonenDialog } from './PortalPersonen'

vi.mock('@/hooks/useAuswahl', () => ({
  useAuswahl: () => ({
    werte: [
      { schluessel: 'eigentuemer', text_de: 'Eigentümer', text_fr: 'Propriétaire' },
      { schluessel: 'mitbewohner', text_de: 'Mitbewohner', text_fr: 'Cohabitant' },
    ],
    text: (s: string) => (s === 'eigentuemer' ? 'Eigentümer' : 'Mitbewohner'),
  }),
}))
vi.mock('../services/portal', () => ({
  ladePortalPersonen: vi.fn(),
  portalPersonEinladen: vi.fn(() => Promise.resolve({ mail: true })),
}))

const peter: PortalPerson = {
  zugang_id: 'z1',
  kontakt_id: 'k1',
  name: 'Peter Muster',
  email: 'peter.muster@example.ch',
  status: 'aktiv',
  rolle: 'eigentuemer',
  objekt_id: 'o1',
  adresse: 'Musterweg 1, 5630 Muri',
  letzte_anmeldung_am: null,
  eigen: true,
}

function zeige(personen: PortalPerson[], gebaeude = [{ id: 'o1', adresse: 'Musterweg 1, 5630 Muri' }]) {
  vi.mocked(portal.ladePortalPersonen).mockResolvedValue(personen)
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PortalPersonenDialog kontaktId="k1" gebaeude={gebaeude} onSchliessen={vi.fn()} />
    </QueryClientProvider>,
  )
}

describe('PortalPersonenDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('zeigt, wer Zugang hat, mit Rolle und Stand; weitere Personen führen zu ihrer Akte', async () => {
    zeige([
      peter,
      {
        ...peter,
        zugang_id: 'z2',
        kontakt_id: 'k2',
        name: 'Sandra Muster',
        status: 'eingeladen',
        rolle: 'mitbewohner',
        eigen: false,
      },
    ])
    expect(await screen.findByText('Peter Muster')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sandra Muster' })).toHaveAttribute('href', '#/customers?kunde=k2')
    expect(screen.getByText('Eingeladen')).toBeInTheDocument()
  })

  it('lädt erst mit Nachname und gültiger Mail-Adresse ein, als Mitbewohner am einzigen Gebäude', async () => {
    zeige([peter])
    const knopf = await screen.findByRole('button', { name: 'Einladen' })
    expect(knopf).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Vorname'), 'Sandra')
    await userEvent.type(screen.getByLabelText(/Nachname/), 'Muster')
    await userEvent.type(screen.getByLabelText(/Mail-Adresse/), 'sandra')
    expect(knopf).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/Mail-Adresse/), '@example.ch')
    await userEvent.click(knopf)
    expect(portal.portalPersonEinladen).toHaveBeenCalledWith({
      objektId: 'o1',
      vorname: 'Sandra',
      nachname: 'Muster',
      email: 'sandra@example.ch',
      rolle: 'mitbewohner',
    })
  })

  it('sagt ohne Gebäude, was zuerst zu tun ist', async () => {
    zeige([], [])
    expect(await screen.findByText('Zuerst ein Gebäude beim Kunden erfassen.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Einladen' })).not.toBeInTheDocument()
  })
})
