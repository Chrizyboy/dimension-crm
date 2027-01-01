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
// Zahlungsbedingungen sind Daten (Auswahlliste); hier drei davon, «Eigene Raten» darf nie zur Wahl stehen.
const KONDITIONEN = [
  { schluessel: '40_30_30', text_de: '40 % / 30 % / 30 %' },
  { schluessel: 'anzahlung', text_de: 'Eigene Anzahlung' },
  { schluessel: 'eigene', text_de: 'Eigene Raten' },
]
vi.mock('@/hooks/useAuswahl', () => ({
  useAuswahl: () => ({
    werte: KONDITIONEN,
    text: (k: string) => KONDITIONEN.find((w) => w.schluessel === k)?.text_de ?? k,
    finde: () => undefined,
    laedt: false,
  }),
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

  describe('Werkvertrag gleich unterschreiben', () => {
    // Erfundene Personen: Max hat seine Unterschrift hinterlegt und freigegeben, Erika hat keine.
    const VERTRAG: NonNullable<Wahl['vertrag']> = {
      aktiv: false,
      kondition: null,
      vorschlag: '40_30_30',
      anzahlung_rappen: null,
      unterzeichner_id: null,
      darf: true,
      unterschrift_an: true,
      unterzeichner: [
        { id: 'p-erika', name: 'Erika Beispiel', ich: false, hinterlegt: false, bereit: false },
        { id: 'p-max', name: 'Max Muster', ich: true, hinterlegt: true, bereit: true },
      ],
      werkvertrag: null,
    }

    it('schaltet mit Zahlungsbedingung und der Person frei, deren Unterschrift bereitliegt', async () => {
      dienst.ladePortalWahl.mockResolvedValue({ ...STAND, vertrag: VERTRAG })
      dienst.portalWahlFreischalten.mockResolvedValue({
        ...STAND,
        aktiv: true,
        vertrag: { ...VERTRAG, aktiv: true, kondition: '40_30_30', unterzeichner_id: 'p-max' },
      })
      zeige()
      await userEvent.click(
        await screen.findByRole('checkbox', { name: 'Kunde kann den Werkvertrag gleich unterschreiben' }),
      )
      // Üblich für diese Offerte ist 40/30/30, die eigene Unterschrift liegt bereit: beides ist vorgewählt.
      expect(screen.getByText(/Die Unterschrift von Max Muster liegt bereit/)).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Auswahl freischalten' }))
      await waitFor(() => {
        expect(dienst.portalWahlFreischalten).toHaveBeenCalledWith(
          'o1',
          { braucht: {}, nicht_mit: [], empfohlen: [], zusammen: [] },
          { aktiv: true, kondition: '40_30_30', unterzeichner_id: 'p-max' },
        )
      })
      expect(meldungen.melde).toHaveBeenCalledWith(
        'ok',
        expect.objectContaining({ de: expect.stringContaining('gleich unterschreiben') as string }),
      )
    })

    it('zeigt nur die Zahlungsbedingungen aus den Einstellungen und nimmt eigene Raten bis zur Höchstzahl', async () => {
      dienst.ladePortalWahl.mockResolvedValue({
        ...STAND,
        vertrag: { ...VERTRAG, konditionen: ['40_30_30', 'eigene'], max_raten: 3 },
      })
      dienst.portalWahlFreischalten.mockResolvedValue(STAND)
      zeige()
      await userEvent.click(
        await screen.findByRole('checkbox', { name: 'Kunde kann den Werkvertrag gleich unterschreiben' }),
      )
      expect(screen.queryByRole('button', { name: 'Eigene Anzahlung' })).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Eigene Raten' }))
      // Start mit zwei Raten zu je 50 %; die Bezeichnung steht so im Vertrag.
      expect(screen.getByLabelText('Bezeichnung Rate 1')).toHaveValue('50 % bei Vertragsunterzeichnung')
      await userEvent.click(screen.getByRole('button', { name: 'Rate hinzufügen' }))
      expect(screen.getByRole('button', { name: 'Rate hinzufügen' })).toBeDisabled()
      // Die dritte Rate hat noch keinen Text und 0 %: so lässt sich nicht freischalten.
      expect(screen.getByText(/Jede Rate braucht eine Bezeichnung/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Auswahl freischalten' })).toBeDisabled()
      await userEvent.clear(screen.getByLabelText('Prozent Rate 2'))
      await userEvent.type(screen.getByLabelText('Prozent Rate 2'), '30')
      expect(screen.getByText('Zusammen 80 %. Es müssen genau 100 % sein.')).toBeInTheDocument()
      await userEvent.type(screen.getByLabelText('Bezeichnung Rate 3'), '20 % nach Abnahme')
      await userEvent.clear(screen.getByLabelText('Prozent Rate 3'))
      await userEvent.type(screen.getByLabelText('Prozent Rate 3'), '20')
      await userEvent.click(screen.getByRole('button', { name: 'Auswahl freischalten' }))
      await waitFor(() => {
        expect(dienst.portalWahlFreischalten).toHaveBeenCalledWith(
          'o1',
          { braucht: {}, nicht_mit: [], empfohlen: [], zusammen: [] },
          {
            aktiv: true,
            kondition: 'eigene',
            raten: [
              { text: '50 % bei Vertragsunterzeichnung', prozent: 50 },
              { text: '50 % nach Inbetriebnahme', prozent: 30 },
              { text: '20 % nach Abnahme', prozent: 20 },
            ],
            unterzeichner_id: 'p-max',
          },
        )
      })
    })

    it('ohne hinterlegte Unterschrift lässt sich nicht freischalten, und der Grund steht da', async () => {
      dienst.ladePortalWahl.mockResolvedValue({ ...STAND, vertrag: VERTRAG })
      zeige()
      await userEvent.click(
        await screen.findByRole('checkbox', { name: 'Kunde kann den Werkvertrag gleich unterschreiben' }),
      )
      await userEvent.click(screen.getByRole('button', { name: 'Erika Beispiel' }))
      expect(screen.getByText(/Erika Beispiel hat noch keine Unterschrift hinterlegt/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Auswahl freischalten' })).toBeDisabled()
      // Eigene Anzahlung braucht einen Betrag.
      await userEvent.click(screen.getByRole('button', { name: 'Max Muster' }))
      await userEvent.click(screen.getByRole('button', { name: 'Eigene Anzahlung' }))
      expect(screen.getByText('Trag den Betrag der Anzahlung ein.')).toBeInTheDocument()
      await userEvent.type(screen.getByLabelText(/Anzahlung in CHF/), "5'000")
      expect(screen.getByRole('button', { name: 'Auswahl freischalten' })).toBeEnabled()
    })

    it('wer es nicht einstellen darf, sieht nur, was gilt, und schickt dazu nichts mit', async () => {
      dienst.ladePortalWahl.mockResolvedValue({
        ...STAND,
        aktiv: true,
        vertrag: { ...VERTRAG, darf: false, aktiv: true, kondition: '40_30_30', unterzeichner_id: 'p-max' },
      })
      dienst.portalWahlFreischalten.mockResolvedValue(STAND)
      zeige()
      expect(
        await screen.findByText(
          'Der Kunde kann den Werkvertrag gleich unterschreiben. Zahlungsbedingung: 40 % / 30 % / 30 %. Für uns unterschreibt Max Muster.',
        ),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('checkbox', { name: 'Kunde kann den Werkvertrag gleich unterschreiben' }),
      ).not.toBeInTheDocument()
      await userEvent.click(screen.getAllByRole('checkbox', { name: 'Dem Kunden empfehlen' })[0] as HTMLElement)
      await userEvent.click(screen.getByRole('button', { name: 'Regeln speichern' }))
      await waitFor(() => {
        expect(dienst.portalWahlFreischalten).toHaveBeenCalledWith(
          'o1',
          expect.objectContaining({ empfohlen: ['k10'] }),
        )
      })
    })

    it('ein Werkvertrag von Hand bleibt: der Hinweis sagt, dass das Portal keinen neuen erstellt', async () => {
      dienst.ladePortalWahl.mockResolvedValue({
        ...STAND,
        vertrag: {
          ...VERTRAG,
          werkvertrag: { id: 'w1', nummer: 'H-2027-0007', status: 'erstellt', aus_portal: false, betrag_rappen: 100 },
        },
      })
      zeige()
      expect(await screen.findByText(/gibt es schon den Werkvertrag H-2027-0007/)).toBeInTheDocument()
    })
  })

  it('zeigt den Wunsch des Kunden aus dem Portal bei der Offerte, mit dem Weg zur Aufgabe', async () => {
    dienst.ladePortalWahl.mockResolvedValue({
      ...STAND,
      wunsch: {
        am: '2027-01-14T09:30:00Z',
        text: 'Wunsch zur Offerte 200001: bitte mit Batteriespeicher 10 kWh.',
        auswahl: ['k10'],
        aufgabe_id: 'a1',
        offen: true,
      },
    })
    zeige()
    expect(await screen.findByText('Wunsch des Kunden aus dem Portal vom 14.01.2027')).toBeInTheDocument()
    expect(screen.getByText('noch nicht beantwortet')).toBeInTheDocument()
    expect(screen.getByText('Wunsch zur Offerte 200001: bitte mit Batteriespeicher 10 kWh.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zur Aufgabe mit der Antwort' })).toHaveAttribute(
      'href',
      '#/tasks?aufgabe=a1',
    )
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
