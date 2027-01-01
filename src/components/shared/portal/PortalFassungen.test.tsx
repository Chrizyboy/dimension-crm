import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import type { PortalFassung } from '@/services/portalFassungen'
import { PortalFassungen } from './PortalFassungen'

const dienst = vi.hoisted(() => ({
  ladeFassungen: vi.fn(),
  fassungFreigeben: vi.fn(),
  fassungHinweis: vi.fn(),
  fassungZurueckziehen: vi.fn(),
  fassungAdresse: vi.fn(),
  ladeFassungZeichner: vi.fn(),
  ladeUnterzeichnerKandidaten: vi.fn(),
  unterzeichnerSetzen: vi.fn(),
  unterzeichnerEntfernen: vi.fn(),
}))
vi.mock('@/services/portalFassungen', async (original) => ({
  ...(await original<typeof import('@/services/portalFassungen')>()),
  ...dienst,
}))
vi.mock('@/services/meldungen', () => ({ melde: vi.fn() }))

const GUELTIG: PortalFassung = {
  id: 'f2',
  fassung: 2,
  titel: 'Offerte 200123',
  bytes: 1000,
  speicher_pfad: 'halora/offerte/o1/f2.pdf',
  freigegeben_am: '2026-12-30T08:00:00Z',
  annahme_bis: '2027-01-29T22:59:59Z',
  zurueckgezogen_am: null,
  zurueckgezogen_grund: null,
}
const ALT: PortalFassung = {
  ...GUELTIG,
  id: 'f1',
  fassung: 1,
  zurueckgezogen_am: '2026-12-30T08:00:00Z',
  zurueckgezogen_grund: 'Ersetzt durch Fassung 2',
}

function zeige(erzeuge?: () => Promise<Blob>, kontaktId?: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <PortalFassungen
        art={kontaktId ? 'werkvertrag' : 'offerte'}
        bezugId="o1"
        {...(erzeuge ? { erzeuge } : {})}
        {...(kontaktId ? { kontaktId } : {})}
      />
    </QueryClientProvider>,
  )
}

describe('PortalFassungen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    dienst.fassungFreigeben.mockResolvedValue({ id: 'f-neu', fassung: 1 })
    dienst.fassungHinweis.mockResolvedValue({ gesendet: 1, schon: 0 })
    dienst.fassungZurueckziehen.mockResolvedValue(undefined)
    dienst.ladeFassungZeichner.mockResolvedValue({ noetig: false, personen: [] })
    dienst.ladeUnterzeichnerKandidaten.mockResolvedValue([{ zugang_id: 'z1', name: 'Hans Meier', sms_fehlt: false }])
  })

  it('zeigt ohne Fassung den Hinweis und den Knopf zum Freigeben', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    zeige()
    expect(await screen.findByText('Noch nichts fürs Portal freigegeben.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fürs Portal freigeben' })).toBeInTheDocument()
  })

  it('zeigt die gültige Fassung als sichtbar und die alte mit Grund', async () => {
    dienst.ladeFassungen.mockResolvedValue([GUELTIG, ALT])
    zeige()
    expect(await screen.findByText('Im Portal sichtbar')).toBeInTheDocument()
    expect(screen.getByText('Frühere Fassungen (1)')).toBeInTheDocument()
    expect(screen.getByText('Zurückgezogen')).toBeInTheDocument()
    expect(screen.getByText(/Grund: Ersetzt durch Fassung 2/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Neue Fassung freigeben' })).toBeInTheDocument()
    // Zurückziehen gibt es nur bei der gültigen Fassung.
    expect(screen.getAllByRole('button', { name: 'Zurückziehen' })).toHaveLength(1)
  })

  it('zeigt, wer unterzeichnet hat, und lässt eine abgeschlossene Fassung stehen', async () => {
    dienst.ladeFassungen.mockResolvedValue([
      {
        ...GUELTIG,
        portal_unterschriften: [
          {
            id: 'u1',
            zugang_id: 'z1',
            name: 'Peter Probe',
            status: 'unterzeichnet',
            weg: 'portal',
            unterzeichnet_am: '2026-12-30T09:00:00Z',
          },
          { id: 'u0', zugang_id: 'z0', name: 'Alt Eintrag', status: 'entfallen', weg: null, unterzeichnet_am: null },
        ],
      },
    ])
    zeige()
    expect(await screen.findByText('Unterzeichnet')).toBeInTheDocument()
    expect(screen.getByText('Peter Probe: unterzeichnet am 30.12.2026 (im Portal)')).toBeInTheDocument()
    expect(screen.queryByText(/Alt Eintrag/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Zurückziehen' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Neue Fassung freigeben' })).not.toBeInTheDocument()
  })

  it('Werkvertrag im Portal unterschrieben: der unterschriebene Vertrag lässt sich als PDF öffnen', async () => {
    const offen = vi.spyOn(window, 'open').mockReturnValue(null)
    dienst.fassungAdresse.mockResolvedValue('https://beispiel.test/unterschrieben.pdf')
    dienst.ladeFassungen.mockResolvedValue([
      {
        ...GUELTIG,
        portal_unterschriften: [
          {
            id: 'u1',
            zugang_id: 'z1',
            name: 'Peter Probe',
            status: 'unterzeichnet',
            weg: 'portal',
            unterzeichnet_am: '2026-12-30T09:00:00Z',
          },
        ],
      },
    ])
    zeige(undefined, 'k1')
    await userEvent.click(await screen.findByRole('button', { name: 'Unterschriebener Vertrag (PDF)' }))
    await waitFor(() => {
      expect(dienst.fassungAdresse).toHaveBeenCalledWith(expect.stringMatching(/^[a-z]+\/unterschrieben\/f2\.pdf$/))
    })
    expect(offen).toHaveBeenCalledWith('https://beispiel.test/unterschrieben.pdf', '_blank', 'noopener')
    offen.mockRestore()
  })

  it('zeigt eine offene Unterschrift', async () => {
    dienst.ladeFassungen.mockResolvedValue([
      {
        ...GUELTIG,
        portal_unterschriften: [
          { id: 'u2', zugang_id: 'z2', name: 'Anna Probe', status: 'offen', weg: null, unterzeichnet_am: null },
        ],
      },
    ])
    zeige()
    expect(await screen.findByText('Anna Probe: Unterschrift offen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zurückziehen' })).toBeInTheDocument()
  })

  it('gibt eine gewählte Datei erst nach der Rückfrage frei', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    const user = userEvent.setup()
    zeige()
    await user.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    const los = screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1)
    expect(los).toBeDisabled()
    const datei = new File(['%PDF-1.7'], 'Offerte.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText(/PDF/), datei)
    expect(dienst.fassungFreigeben).not.toHaveBeenCalled()
    await user.click(los as HTMLElement)
    await waitFor(() => {
      expect(dienst.fassungFreigeben).toHaveBeenCalledWith('offerte', 'o1', datei, expect.any(String))
    })
  })

  it('Freigeben schickt die Hinweis-Mail gleich mit; ohne Häkchen geht keine raus', async () => {
    const { melde } = await import('@/services/meldungen')
    dienst.ladeFassungen.mockResolvedValue([])
    const nutzer = userEvent.setup()
    zeige()
    await nutzer.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    const haken = screen.getByRole('checkbox', { name: /Kunde per E-Mail informieren/ })
    expect(haken).toBeChecked()
    await nutzer.upload(
      screen.getByLabelText(/PDF/),
      new File(['%PDF-1.4'], 'offerte.pdf', { type: 'application/pdf' }),
    )
    await nutzer.click(screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1) as HTMLElement)
    await waitFor(() => {
      expect(dienst.fassungHinweis).toHaveBeenCalledWith('f-neu')
    })
    expect(melde).toHaveBeenCalledWith(
      'ok',
      expect.objectContaining({ de: 'Fassung 1 ist freigegeben, die Hinweis-Mail ist unterwegs.' }),
    )

    vi.clearAllMocks()
    dienst.fassungFreigeben.mockResolvedValue({ id: 'f-neu', fassung: 1 })
    dienst.ladeFassungen.mockResolvedValue([])
    await nutzer.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    await nutzer.click(screen.getByRole('checkbox', { name: /Kunde per E-Mail informieren/ }))
    await nutzer.upload(
      screen.getByLabelText(/PDF/),
      new File(['%PDF-1.4'], 'offerte.pdf', { type: 'application/pdf' }),
    )
    await nutzer.click(screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1) as HTMLElement)
    await waitFor(() => {
      expect(dienst.fassungFreigeben).toHaveBeenCalled()
    })
    expect(dienst.fassungHinweis).not.toHaveBeenCalled()
    expect(melde).toHaveBeenCalledWith('ok', expect.objectContaining({ de: 'Fassung 1 ist fürs Portal freigegeben.' }))
  })

  it('Ohne Zugang des Kunden sagt die Meldung, dass keine E-Mail rausging; «Kunde informieren» holt es nach', async () => {
    const { melde } = await import('@/services/meldungen')
    dienst.ladeFassungen.mockResolvedValue([GUELTIG])
    dienst.fassungHinweis.mockResolvedValue({ gesendet: 0, schon: 0 })
    const nutzer = userEvent.setup()
    zeige()
    await nutzer.click(await screen.findByRole('button', { name: 'Kunde informieren' }))
    await waitFor(() => {
      expect(dienst.fassungHinweis).toHaveBeenCalledWith('f2')
    })
    expect(melde).toHaveBeenCalledWith(
      'info',
      expect.objectContaining({
        de: 'Keine E-Mail verschickt: Der Kunde hat noch keinen Zugang zum Portal. Lade ihn zuerst in der Kundenakte ein.',
      }),
    )
  })

  it('Hat der Kunde noch keinen Zugang, sagt es der Dialog vorher und schickt keine Hinweis-Mail', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    dienst.ladeUnterzeichnerKandidaten.mockResolvedValue([])
    const erzeuge = vi.fn().mockResolvedValue(new Blob(['%PDF-1.7'], { type: 'application/pdf' }))
    const user = userEvent.setup()
    zeige(erzeuge, 'k1')
    await user.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    expect(await screen.findByText(/Der Kunde hat noch keinen Zugang zum Portal/)).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Kunde per E-Mail informieren/ })).toBeDisabled()
    await user.click(screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1) as HTMLElement)
    await waitFor(() => {
      expect(dienst.fassungFreigeben).toHaveBeenCalled()
    })
    expect(dienst.fassungHinweis).not.toHaveBeenCalled()
  })

  it('hält den Werkvertrag ohne Dateiwahl als PDF fest', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    const pdf = new Blob(['%PDF-1.7'], { type: 'application/pdf' })
    const erzeuge = vi.fn().mockResolvedValue(pdf)
    const user = userEvent.setup()
    zeige(erzeuge)
    await user.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    expect(screen.queryByLabelText(/PDF/)).not.toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1) as HTMLElement)
    await waitFor(() => {
      expect(dienst.fassungFreigeben).toHaveBeenCalledWith('offerte', 'o1', pdf, expect.any(String))
    })
  })

  it('Wer Werkverträge nicht freigeben darf, liest es gleich beim Öffnen und erfährt, wer es kann', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    dienst.ladeFassungZeichner.mockResolvedValue({
      noetig: true,
      darf: false,
      freigeber: ['Anna Beispiel', 'Bruno Beispiel'],
      personen: [{ id: 'p2', name: 'Bruno Beispiel', ich: false, hinterlegt: true, bereit: true }],
    })
    const user = userEvent.setup()
    zeige(vi.fn().mockResolvedValue(new Blob(['%PDF-1.7'], { type: 'application/pdf' })), 'k1')
    await user.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    expect(
      await screen.findByText(
        'Du kannst Werkverträge nicht fürs Portal freigeben. Freigeben können: Anna Beispiel, Bruno Beispiel.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1)).toBeDisabled()
  })

  it('Werkvertrag zum Unterschreiben: ohne Person mit bereitliegender Unterschrift keine Freigabe', async () => {
    dienst.ladeFassungen.mockResolvedValue([])
    dienst.ladeFassungZeichner.mockResolvedValue({
      noetig: true,
      personen: [
        { id: 'p1', name: 'Anna Beispiel', ich: true, hinterlegt: false, bereit: false },
        { id: 'p2', name: 'Bruno Beispiel', ich: false, hinterlegt: true, bereit: true },
        { id: 'p3', name: 'Carla Beispiel', ich: false, hinterlegt: true, bereit: true },
      ],
    })
    const pdf = new Blob(['%PDF-1.7'], { type: 'application/pdf' })
    const erzeuge = vi.fn().mockResolvedValue(pdf)
    const user = userEvent.setup()
    zeige(erzeuge, 'k1')
    await user.click(await screen.findByRole('button', { name: 'Fürs Portal freigeben' }))
    expect(await screen.findByText('Wähle, wer für uns unterschreibt.')).toBeInTheDocument()
    const los = screen.getAllByRole('button', { name: 'Fürs Portal freigeben' }).at(-1) as HTMLElement
    expect(los).toBeDisabled()
    // Wer nichts hinterlegt hat, kann nicht gewählt werden, ohne dass der Grund dasteht.
    await user.click(screen.getByText('Anna Beispiel'))
    expect(screen.getByText(/Du hast noch keine Unterschrift hinterlegt/)).toBeInTheDocument()
    expect(los).toBeDisabled()
    await user.click(screen.getByText('Bruno Beispiel'))
    expect(screen.getByText(/Die Unterschrift von Bruno Beispiel liegt bereit/)).toBeInTheDocument()
    await user.click(los)
    await waitFor(() => {
      expect(dienst.fassungFreigeben).toHaveBeenCalledWith('werkvertrag', 'o1', pdf, expect.any(String), 'p2')
    })
    // Unter der Linie der Unternehmerin steht der Name der gewählten Person.
    expect(erzeuge).toHaveBeenCalledWith('Bruno Beispiel')
  })

  it('zieht nur mit Grund zurück', async () => {
    dienst.ladeFassungen.mockResolvedValue([GUELTIG])
    const user = userEvent.setup()
    zeige()
    await user.click(await screen.findByRole('button', { name: 'Zurückziehen' }))
    const los = screen.getAllByRole('button', { name: 'Zurückziehen' }).at(-1) as HTMLElement
    expect(los).toBeDisabled()
    await user.type(screen.getByLabelText(/Grund/), 'Falscher Preis')
    await user.click(los)
    await waitFor(() => {
      expect(dienst.fassungZurueckziehen).toHaveBeenCalledWith('f2', 'Falscher Preis')
    })
  })
  it('Werkvertrag: weitere Person eintragen und eine offene wieder herausnehmen', async () => {
    const offen = (id: string, name: string) => ({
      id,
      zugang_id: `z-${id}`,
      name,
      status: 'offen',
      weg: null,
      unterzeichnet_am: null,
    })
    dienst.ladeFassungen.mockResolvedValue([{ ...GUELTIG, portal_unterschriften: [offen('a', 'Anna Probe')] }])
    dienst.ladeUnterzeichnerKandidaten.mockResolvedValue([
      { zugang_id: 'z-a', name: 'Anna Probe', sms_fehlt: false },
      { zugang_id: 'z-b', name: 'Bruno Probe', sms_fehlt: true },
    ])
    dienst.unterzeichnerSetzen.mockResolvedValue(undefined)
    dienst.unterzeichnerEntfernen.mockResolvedValue(undefined)
    const nutzer = userEvent.setup()
    zeige(undefined, 'k1')
    // Eine einzige Person bleibt immer stehen: kein Knopf zum Herausnehmen.
    expect(await screen.findByText('Anna Probe: Unterschrift offen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /muss nicht unterschreiben/ })).not.toBeInTheDocument()

    await nutzer.click(screen.getByRole('button', { name: 'Weitere Person unterschreibt' }))
    // Wer schon eingetragen ist, steht nicht mehr zur Wahl.
    expect(await screen.findByRole('radio', { name: 'Bruno Probe' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Anna Probe' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eintragen' })).toBeDisabled()
    dienst.ladeFassungen.mockResolvedValue([
      { ...GUELTIG, portal_unterschriften: [offen('a', 'Anna Probe'), offen('b', 'Bruno Probe')] },
    ])
    await nutzer.click(screen.getByRole('radio', { name: 'Bruno Probe' }))
    // Ohne Handynummer käme der Code nicht an: Das steht da, bevor jemand einträgt.
    expect(screen.getByText(/Bei dieser Person ist keine Handynummer erfasst/)).toBeInTheDocument()
    await nutzer.click(screen.getByRole('button', { name: 'Eintragen' }))
    await waitFor(() => {
      expect(dienst.unterzeichnerSetzen).toHaveBeenCalledWith('f2', 'z-b')
    })

    // Erst die Rückfrage, dann wirklich entfernen.
    await nutzer.click(await screen.findByRole('button', { name: 'Bruno Probe muss nicht unterschreiben' }))
    expect(screen.getByText(/Bruno Probe wirklich entfernen\?/)).toBeInTheDocument()
    expect(dienst.unterzeichnerEntfernen).not.toHaveBeenCalled()
    await nutzer.click(screen.getByRole('button', { name: 'Ja, entfernen' }))
    await waitFor(() => {
      expect(dienst.unterzeichnerEntfernen).toHaveBeenCalledWith('b')
    })
  })

  it('Offerte: niemand lässt sich eintragen', async () => {
    dienst.ladeFassungen.mockResolvedValue([
      {
        ...GUELTIG,
        portal_unterschriften: [
          { id: 'u2', zugang_id: 'z2', name: 'Anna Probe', status: 'offen', weg: null, unterzeichnet_am: null },
        ],
      },
    ])
    zeige()
    expect(await screen.findByText('Anna Probe: Unterschrift offen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Weitere Person unterschreibt' })).not.toBeInTheDocument()
  })
})
