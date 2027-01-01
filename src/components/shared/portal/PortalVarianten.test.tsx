import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import type { PortalWahl as Wahl } from '@/services/portalWahl'
import { PortalVarianten } from './PortalVarianten'
import { PortalWahl } from './PortalWahl'

const dienst = vi.hoisted(() => ({ ladePortalWahl: vi.fn() }))
vi.mock('@/services/portalWahl', async (original) => ({
  ...(await original<typeof import('@/services/portalWahl')>()),
  ...dienst,
}))
vi.mock('@/hooks/useAuswahl', () => ({
  useAuswahl: () => ({ werte: [], text: (k: string) => k, finde: () => undefined, laedt: false }),
}))

const option = (k: string, name: string, varianten: string[]) => ({
  k,
  name,
  gruppe: 'Speicher',
  preis_rappen: 100000,
  preis_inkl_rappen: 108100,
  varianten,
})
const STAND: Wahl = {
  optionen: [option('k10', 'Batteriespeicher 10 kWh', ['B', 'C']), option('kn', 'Notstrom-Umschaltung', ['A', 'B'])],
  braucht: {},
  nicht_mit: [],
  empfohlen: [],
  fassung_id: 'f1',
  aktiv: true,
  varianten: [
    { k: 'A', titel: 'Basis' },
    { k: 'B', titel: 'Mit Speicher' },
    { k: 'C', titel: null },
  ],
  variante: null,
  je_variante: { A: ['kn'], B: ['k10', 'kn'], C: [] },
}

function zeige(kind: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{kind}</QueryClientProvider>)
}

describe('PortalVarianten', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sagt vor dem Freigeben, dass der Kunde alle Varianten sieht und eine wählt', async () => {
    dienst.ladePortalWahl.mockResolvedValue(STAND)
    zeige(<PortalVarianten offerteId="o1" richtpreis={false} />)
    expect(await screen.findByText('3 Varianten im Portal')).toBeInTheDocument()
    expect(screen.getByText('A Basis, B Mit Speicher, C')).toBeInTheDocument()
    expect(screen.getByText('Noch keine gewählt')).toBeInTheDocument()
    expect(screen.getByText(/sieht der Kunde alle Varianten mit Preis und PDF/)).toBeInTheDocument()
  })

  it('zeigt die gewählte Variante, auch wenn der Kunde sie im Portal gewählt hat', async () => {
    dienst.ladePortalWahl.mockResolvedValue({ ...STAND, variante: 'B' })
    zeige(<PortalVarianten offerteId="o1" richtpreis={false} />)
    expect(await screen.findByText('Gewählt: Variante B')).toBeInTheDocument()
  })

  it('sagt bei der Richtofferte, dass es Richtpreise zum Vergleichen sind, ohne Stand der Wahl', async () => {
    dienst.ladePortalWahl.mockResolvedValue({ ...STAND, variante: 'C' })
    zeige(<PortalVarianten offerteId="o1" richtpreis />)
    expect(await screen.findByText(/als Richtpreise zum Vergleichen/)).toBeInTheDocument()
    expect(screen.queryByText(/Gewählt/)).not.toBeInTheDocument()
  })

  it('zeigt nichts ohne Varianten', async () => {
    dienst.ladePortalWahl.mockResolvedValue({ ...STAND, varianten: [] })
    const { container } = zeige(<PortalVarianten offerteId="o1" richtpreis={false} />)
    await waitFor(() => {
      expect(dienst.ladePortalWahl).toHaveBeenCalled()
    })
    expect(container).toBeEmptyDOMElement()
  })

  it('zeigt bei jeder Komponente die Varianten und warnt, wo der Kunde sie nicht wählen kann', async () => {
    dienst.ladePortalWahl.mockResolvedValue(STAND)
    zeige(<PortalWahl offerteId="o1" />)
    expect(await screen.findByText('In Variante B, C')).toBeInTheDocument()
    expect(screen.getByText('In Variante A, B')).toBeInTheDocument()
    // Der Speicher kommt in C vor, ist dort nach den Regeln aber nicht wählbar.
    expect(screen.getByText(/^In Variante C kann der Kunde das nicht wählen/)).toBeInTheDocument()
    expect(screen.queryByText(/^In Variante A kann der Kunde/)).not.toBeInTheDocument()
  })

  it('lässt eine Offerte ohne Varianten, wie sie war', async () => {
    dienst.ladePortalWahl.mockResolvedValue({
      ...STAND,
      varianten: [],
      je_variante: {},
      optionen: STAND.optionen.map((o) => ({ ...o, varianten: undefined })),
    })
    zeige(<PortalWahl offerteId="o1" />)
    expect(await screen.findByText('Auswahl im Portal')).toBeInTheDocument()
    expect(screen.queryByText(/^In Variante/)).not.toBeInTheDocument()
  })
})
