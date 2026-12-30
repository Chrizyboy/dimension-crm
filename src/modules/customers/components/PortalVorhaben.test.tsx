import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@/i18n'
import { PortalVorhaben } from './PortalVorhaben'

const GRUND = {
  id: 'v1',
  titel: 'Photovoltaik 12 kWp',
  station: 1,
  phase: 'offerte_in_arbeit',
  satz: 'Vielen Dank für das Gespräch. Wir erstellen Ihre persönliche Offerte.',
  rueckmeldung: { art: 'melden' as const, am: '2027-01-08', spaetestens: true, ueberfaellig: false },
  zustaendig: { name: 'Loris Pisciotta' },
}

describe('PortalVorhaben', () => {
  it('zeigt Station, Satz, Rückmeldetag und zuständige Person', () => {
    render(<PortalVorhaben vorgaenge={[GRUND]} />)
    expect(screen.getByText('Photovoltaik 12 kWp')).toBeInTheDocument()
    expect(screen.getByText('Station 2 von 6: Offerte')).toBeInTheDocument()
    expect(screen.getByText(/Wir erstellen Ihre persönliche Offerte/)).toBeInTheDocument()
    expect(screen.getByText('Wir melden uns spätestens am 08.01.2027')).toBeInTheDocument()
    expect(screen.getByText('Zuständig: Loris Pisciotta')).toBeInTheDocument()
  })

  it('sagt ehrlich, wenn die zugesagte Rückmeldung überfällig ist', () => {
    render(<PortalVorhaben vorgaenge={[{ ...GRUND, rueckmeldung: { ...GRUND.rueckmeldung, ueberfaellig: true } }]} />)
    expect(screen.getByText('Rückmeldung überfällig seit 08.01.2027')).toBeInTheDocument()
  })

  it('zeigt den Abschluss und fehlende Angaben in einfachen Worten', () => {
    render(
      <PortalVorhaben
        vorgaenge={[{ ...GRUND, titel: null, station: 6, phase: 'in_betrieb', rueckmeldung: null, zustaendig: null }]}
      />,
    )
    expect(screen.getByText('Alle sechs Stationen erledigt')).toBeInTheDocument()
    expect(screen.getByText('Ihr Vorhaben')).toBeInTheDocument()
    expect(screen.getByText('Niemand zuständig eingetragen')).toBeInTheDocument()
  })

  it('ohne Vorhaben steht ein Hinweis', () => {
    render(<PortalVorhaben vorgaenge={[]} />)
    expect(screen.getByText('Noch kein Vorhaben sichtbar.')).toBeInTheDocument()
  })
})
