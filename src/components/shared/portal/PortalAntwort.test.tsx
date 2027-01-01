import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import '@/i18n'
import * as dienst from '@/services/portalMeldungen'
import type { PortalMeldung } from '@/services/portalMeldungen'
import { PortalAntwort } from './PortalAntwort'

vi.mock('@/hooks/usePortalAktiv', () => ({ usePortalAktiv: () => true }))
vi.mock('@/services/meldungen', () => ({ melde: vi.fn() }))
vi.mock('@/services/portalMeldungen', () => ({
  ladePortalThemaZu: vi.fn(),
  portalMeldungBeantworten: vi.fn(() => Promise.resolve()),
}))

const FRAGE: PortalMeldung = {
  id: 'm1',
  art: 'frage',
  text: 'Wann kommt das Gerüst?',
  am: '2027-01-04T08:00:00Z',
  von: 'Erika Beispiel',
  stand: 'offen',
  nummer: null,
  rueckmeldung_bis: '2027-01-06',
  ueberfaellig: false,
  antwort: null,
  beantwortet_am: null,
  beantwortet_von: null,
  service_fall_id: null,
  aufgabe_id: 'a1',
}

function zeige(onFertig = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PortalAntwort kontaktId="k1" aufgabeId="a1" onFertig={onFertig} />
    </QueryClientProvider>,
  )
  return onFertig
}

describe('PortalAntwort', () => {
  it('zeigt in der Aufgabe die Nachricht der Kundin und schickt die Antwort ins Portal', async () => {
    vi.mocked(dienst.ladePortalThemaZu).mockResolvedValue([FRAGE])
    const fertig = zeige()
    expect(await screen.findByText('Wann kommt das Gerüst?')).toBeInTheDocument()
    expect(dienst.ladePortalThemaZu).toHaveBeenCalledWith('k1', { aufgabeId: 'a1' })
    expect(screen.getByText(/Antworte hier/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Antworten' }))
    await userEvent.type(screen.getByLabelText('Antwort an den Kunden'), 'Am Montag, 11. Januar.')
    await userEvent.click(screen.getByRole('button', { name: 'Antwort senden' }))
    expect(dienst.portalMeldungBeantworten).toHaveBeenCalledWith('m1', 'Am Montag, 11. Januar.')
    expect(fertig).toHaveBeenCalled()
  })

  it('zeigt bei einer Rückfrage das ganze Thema: die erste Antwort steht da, geantwortet wird auf die Rückfrage', async () => {
    const erste: PortalMeldung = {
      ...FRAGE,
      art: 'stoerung',
      nummer: 'S-2027-004',
      stand: 'beantwortet',
      antwort: 'Bitte einmal aus- und einschalten.',
      beantwortet_am: '2027-01-05T09:00:00Z',
      beantwortet_von: 'Andreas Meyer',
      aufgabe_id: null,
      anhaenge: [{ id: 'u1', name: 'Anzeige.jpg' }],
    }
    const rueckfrage: PortalMeldung = {
      ...FRAGE,
      id: 'm2',
      text: 'Das hat nichts geändert.',
      am: '2027-01-06T08:00:00Z',
      zu_id: 'm1',
    }
    vi.mocked(dienst.ladePortalThemaZu).mockResolvedValue([erste, rueckfrage])
    zeige()
    expect(await screen.findByText('Bitte einmal aus- und einschalten.')).toBeInTheDocument()
    expect(screen.getByText('Rückfrage')).toBeInTheDocument()
    expect(screen.getByText(/Fotos der Kundin: Anzeige\.jpg/)).toBeInTheDocument()
    // Nur die Rückfrage ist offen: ein Knopf, und die Antwort geht an sie.
    await userEvent.click(screen.getByRole('button', { name: 'Antworten' }))
    await userEvent.type(screen.getByLabelText('Antwort an den Kunden'), 'Wir kommen am Freitag vorbei.')
    await userEvent.click(screen.getByRole('button', { name: 'Antwort senden' }))
    expect(dienst.portalMeldungBeantworten).toHaveBeenLastCalledWith('m2', 'Wir kommen am Freitag vorbei.')
  })

  it('zeigt nichts, wenn zur Aufgabe keine Nachricht aus dem Portal gehört', async () => {
    vi.mocked(dienst.ladePortalThemaZu).mockResolvedValue([])
    zeige()
    await Promise.resolve()
    expect(screen.queryByText('Nachricht aus dem Kundenportal')).not.toBeInTheDocument()
  })
})
