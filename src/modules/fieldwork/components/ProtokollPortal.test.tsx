import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import * as dienst from '../services/protokollPortal'
import type { Rapport } from '../types'
import { ProtokollPortal } from './ProtokollPortal'

const portal = vi.hoisted(() => ({ an: true }))
vi.mock('@/hooks/usePortalAktiv', () => ({ usePortalAktiv: () => portal.an }))
vi.mock('@/services/meldungen', () => ({ melde: vi.fn() }))
vi.mock('../services/protokollPortal', () => ({
  ladeProtokollStand: vi.fn(),
  protokollFreigeben: vi.fn(() => Promise.resolve()),
  protokollZurueckziehen: vi.fn(() => Promise.resolve()),
}))

const RAPPORT = { id: 'r1', art: 'ibn', nummer: 'R0042', projekt_id: 'p1' } as Rapport

function zeige(rapport = RAPPORT) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProtokollPortal rapport={rapport} />
    </QueryClientProvider>,
  )
}

describe('ProtokollPortal', () => {
  beforeEach(() => {
    portal.an = true
    vi.clearAllMocks()
  })

  it('gibt das Protokoll per Klick frei und sagt vorher, was der Kunde dann sieht', async () => {
    vi.mocked(dienst.ladeProtokollStand).mockResolvedValue({ moeglich: true, freigegeben_am: null })
    zeige()
    expect(await screen.findByText(/sobald du es freigibst/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fürs Kundenportal freigeben' }))
    expect(dienst.protokollFreigeben).toHaveBeenCalledWith(RAPPORT, expect.any(Function))
    expect(dienst.protokollZurueckziehen).not.toHaveBeenCalled()
  })

  it('zeigt, seit wann und von wem es freigegeben ist, und zieht es zurück', async () => {
    vi.mocked(dienst.ladeProtokollStand).mockResolvedValue({
      moeglich: true,
      freigegeben_am: '2027-03-25T08:10:00Z',
      freigegeben_von: 'Andreas Meyer',
    })
    zeige()
    expect(
      await screen.findByText('Im Kundenportal seit 25.03.2027, freigegeben von Andreas Meyer.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Fürs Kundenportal freigeben' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Aus dem Portal zurückziehen' }))
    expect(dienst.protokollZurueckziehen).toHaveBeenCalledWith('r1')
  })

  it('zeigt nichts, wenn es für diesen Rapport nicht geht oder das Portal aus ist', async () => {
    vi.mocked(dienst.ladeProtokollStand).mockResolvedValue({ moeglich: false })
    zeige()
    await Promise.resolve()
    expect(screen.queryByText('Kundenportal')).not.toBeInTheDocument()
    portal.an = false
    zeige()
    expect(dienst.ladeProtokollStand).toHaveBeenCalledTimes(1)
  })
})
