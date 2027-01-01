import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAnmeldung } from '@/stores/anmeldung'
import { useSprachen } from '@/stores/sprachen'
import { useUi } from '@/stores/ui'
import type { MeineAnmeldung } from '@/types/anmeldung'
import { AnmeldeTor } from './AnmeldeTor'

const speichereMeineSprache = vi.hoisted(() => vi.fn(() => Promise.resolve()))
vi.mock('@/services/anmeldung', () => ({
  abmelden: vi.fn(),
  speichereMeineDarstellung: vi.fn(() => Promise.resolve()),
  speichereMeineSprache,
}))

/** Erfundene Person, im Profil französisch. */
const ICH: MeineAnmeldung = {
  id: 'p1',
  kuerzel: 'test_fr',
  name: 'Fabienne Français',
  email: 'fabienne@test.local',
  rolle: 'verkauf',
  rolle_name: { de: 'Verkauf', fr: 'Vente' },
  rechte: [],
  bereiche: [],
  sprache: 'fr',
  darstellung: 'hell',
  standort_id: null,
  profil: {},
}

describe('AnmeldeTor: Sprachen je Mandat', () => {
  beforeEach(() => {
    speichereMeineSprache.mockClear()
    act(() => {
      useUi.getState().setSprache('de')
      useAnmeldung.setState({ status: 'angemeldet', ich: ICH, loginEmail: ICH.email })
    })
  })

  it('Halora bietet nur Deutsch an: Die App ist deutsch, im Profil bleibt Französisch stehen', () => {
    act(() => {
      useSprachen.setState({ oberflaeche: ['de'], kunden: ['de'] })
    })
    render(
      <AnmeldeTor>
        <p>drin</p>
      </AnmeldeTor>,
    )
    expect(screen.getByText('drin')).toBeInTheDocument()
    expect(useUi.getState().sprache).toBe('de')
    expect(speichereMeineSprache).not.toHaveBeenCalled()
  })

  it('Monteure und Dimension Solaire: Die Sprache der Person gilt wie bisher', () => {
    act(() => {
      useSprachen.setState({ oberflaeche: ['de', 'fr'], kunden: ['de'] })
    })
    render(
      <AnmeldeTor>
        <p>drin</p>
      </AnmeldeTor>,
    )
    expect(useUi.getState().sprache).toBe('fr')
    expect(speichereMeineSprache).not.toHaveBeenCalled()
  })

  it('Kommt die Antwort der Datenbank erst nach dem Start, wechselt die Anzeige dann auf Deutsch', () => {
    act(() => {
      useSprachen.setState({ oberflaeche: ['de', 'fr'], kunden: ['de', 'fr'] })
    })
    render(
      <AnmeldeTor>
        <p>drin</p>
      </AnmeldeTor>,
    )
    expect(useUi.getState().sprache).toBe('fr')
    act(() => {
      useSprachen.setState({ oberflaeche: ['de'], kunden: ['de'] })
    })
    expect(useUi.getState().sprache).toBe('de')
    expect(speichereMeineSprache).not.toHaveBeenCalled()
  })
})
