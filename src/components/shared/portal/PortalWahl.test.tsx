import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import type { PortalWahl as Wahl } from '@/services/portalWahl'
import { PortalWahl } from './PortalWahl'

const dienst = vi.hoisted(() => ({
  ladePortalWahl: vi.fn(),
  portalWahlFreischalten: vi.fn(),
  portalWahlAus: vi.fn(),
}))
vi.mock('@/services/portalWahl', async (original) => ({
  ...(await original<typeof import('@/services/portalWahl')>()),
  ...dienst,
}))
const meldungen = vi.hoisted(() => ({ melde: vi.fn() }))
vi.mock('@/services/meldungen', () => meldungen)

const option = (k: string, name: string, preis: number) => ({
  k,
  name,
  gruppe: 'Speicher',
  preis_rappen: preis,
  preis_inkl_rappen: Math.round(preis * 1.081),
})
const STAND: Wahl = {
  optionen: [option('k10', 'Batteriespeicher 10 kWh', 690000), option('kn', 'Notstrom-Umschaltung', 135000)],
  braucht: {},
  nicht_mit: [],
  empfohlen: [],
  fassung_id: 'f1',
  aktiv: false,
}

function zeige() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <PortalWahl offerteId="o1" />
    </QueryClientProvider>,
  )
}

describe('PortalWahl', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('zeigt die optionalen Komponenten mit Kundenpreis und schaltet mit den angekreuzten Regeln frei', async () => {
    dienst.ladePortalWahl.mockResolvedValue(STAND)
    dienst.portalWahlFreischalten.mockResolvedValue({
      ...STAND,
      aktiv: true,
      braucht: { kn: ['k10'] },
      empfohlen: ['k10'],
    })
    zeige()
    expect(await screen.findByText('Auswahl im Portal')).toBeInTheDocument()
    expect(screen.getByText('Aus')).toBeInTheDocument()
    expect(screen.getByText(/^\+ CHF 7.458\.90 inkl\. MWST$/)).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Notstrom-Umschaltung geht nur mit Batteriespeicher 10 kWh' }),
    )
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Dem Kunden empfehlen' })[0] as HTMLElement)
    // Was gilt, steht auch bei zugeklappten Regeln als Satz unter der Komponente.
    expect(screen.getByText('Regel: nur zusammen mit Batteriespeicher 10 kWh')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Auswahl freischalten' }))
    await waitFor(() => {
      expect(dienst.portalWahlFreischalten).toHaveBeenCalledWith('o1', {
        braucht: { kn: ['k10'] },
        nicht_mit: [],
        empfohlen: ['k10'],
        zusammen: [],
      })
    })
    expect(await screen.findByText('Kunde kann wählen')).toBeInTheDocument()
    // Ohne neue Änderung gibt es nichts zu speichern, aber die Auswahl lässt sich ausschalten.
    expect(screen.getByRole('button', { name: 'Regeln speichern' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Auswahl ausschalten' })).toBeEnabled()
  })

  it('«geht nicht zusammen mit» gilt in beide Richtungen', async () => {
    dienst.ladePortalWahl.mockResolvedValue(STAND)
    zeige()
    await userEvent.click(
      await screen.findByRole('checkbox', {
        name: 'Batteriespeicher 10 kWh geht nicht zusammen mit Notstrom-Umschaltung',
      }),
    )
    expect(
      screen.getByRole('checkbox', { name: 'Notstrom-Umschaltung geht nicht zusammen mit Batteriespeicher 10 kWh' }),
    ).toBeChecked()
  })

  it('zwei Speicher schliessen sich von selbst aus; zusammen gehen sie nur, wenn der Berater es ausdrücklich erlaubt', async () => {
    dienst.ladePortalWahl.mockResolvedValue({
      ...STAND,
      optionen: [option('k10', 'Batteriespeicher 10 kWh', 690000), option('k15', 'Batteriespeicher 15 kWh', 960000)],
      gleiche_art: [['k10', 'k15']],
      zusammen: [],
    })
    dienst.portalWahlFreischalten.mockResolvedValue(STAND)
    zeige()
    // Niemand hat etwas angekreuzt, und doch gilt die Regel schon.
    expect(await screen.findByText('Regel: nie zusammen mit Batteriespeicher 15 kWh')).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Batteriespeicher 15 kWh geht nicht zusammen mit Batteriespeicher 10 kWh' }),
    ).toBeChecked()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Batteriespeicher 10 kWh geht nicht zusammen mit Batteriespeicher 15 kWh' }),
    )
    expect(
      screen.getByText('Von dir erlaubt: zusammen mit Batteriespeicher 15 kWh, obwohl es dieselbe Art ist'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Auswahl freischalten' }))
    await waitFor(() => {
      expect(dienst.portalWahlFreischalten).toHaveBeenCalledWith('o1', {
        braucht: {},
        nicht_mit: [],
        empfohlen: [],
        zusammen: [['k10', 'k15']],
      })
    })
  })

  it('ohne freigegebene Offerte lässt sich nichts freischalten, und die Datenbank sagt, was an Regeln nicht geht', async () => {
    dienst.ladePortalWahl.mockResolvedValue({ ...STAND, fassung_id: null })
    const { unmount } = zeige()
    expect(await screen.findByText(/Gib zuerst die Offerte fürs Portal frei/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Auswahl freischalten' })).toBeDisabled()
    unmount()

    dienst.ladePortalWahl.mockResolvedValue(STAND)
    dienst.portalWahlFreischalten.mockRejectedValue({ message: 'wahl.nie_waehlbar' })
    zeige()
    await userEvent.click(await screen.findByRole('button', { name: 'Auswahl freischalten' }))
    await waitFor(() => {
      expect(meldungen.melde).toHaveBeenCalledWith(
        'kritisch',
        expect.objectContaining({ de: expect.stringContaining('gar nie wählen') as string }),
      )
    })
  })

  it('zeigt nichts, wenn die Offerte keine optionalen Komponenten hat', async () => {
    dienst.ladePortalWahl.mockResolvedValue({ ...STAND, optionen: [] })
    const { container } = zeige()
    await waitFor(() => {
      expect(dienst.ladePortalWahl).toHaveBeenCalled()
    })
    expect(container).toBeEmptyDOMElement()
  })
})
