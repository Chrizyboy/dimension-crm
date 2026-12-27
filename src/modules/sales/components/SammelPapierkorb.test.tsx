import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Geschaeft } from '../types'
import { SammelPapierkorb } from './SammelPapierkorb'

const dienste = vi.hoisted(() => ({
  legeInPapierkorb: vi.fn(() => Promise.resolve()),
  holeAusPapierkorb: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/services/papierkorb', () => dienste)

describe('Gewählte Leads in den Papierkorb', () => {
  it('fragt nach und legt dann jeden gewählten Lead weg', async () => {
    const fertig = vi.fn()
    const gewaehlt = [{ verkaufschanceId: 'v1' }, { verkaufschanceId: 'v2' }] as Geschaeft[]
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SammelPapierkorb gewaehlt={gewaehlt} onFertig={fertig} />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /In den Papierkorb/ }))
    expect(screen.getByText(/Die 2 gewählten Leads verschwinden/)).toBeInTheDocument()
    expect(dienste.legeInPapierkorb).not.toHaveBeenCalled()
    const knoepfe = screen.getAllByRole('button', { name: /In den Papierkorb/ })
    fireEvent.click(knoepfe[knoepfe.length - 1] as HTMLElement)
    await waitFor(() => {
      expect(fertig).toHaveBeenCalled()
    })
    expect(dienste.legeInPapierkorb).toHaveBeenCalledWith('verkaufschancen', 'v1')
    expect(dienste.legeInPapierkorb).toHaveBeenCalledWith('verkaufschancen', 'v2')
  })
})
