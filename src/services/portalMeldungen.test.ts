import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ladePortalThemaZu, type PortalMeldung } from './portalMeldungen'

const rpc = vi.fn()
vi.mock('@/services/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) as unknown } }))

const zeile = (id: string, am: string, mehr: Partial<PortalMeldung> = {}): PortalMeldung => ({
  id,
  art: 'frage',
  text: id,
  am,
  von: 'Erika Beispiel',
  stand: 'offen',
  nummer: null,
  rueckmeldung_bis: null,
  ueberfaellig: false,
  antwort: null,
  beantwortet_am: null,
  beantwortet_von: null,
  service_fall_id: null,
  aufgabe_id: null,
  zu_id: null,
  ...mehr,
})

describe('ladePortalThemaZu', () => {
  beforeEach(() => {
    // Die Datenbank liefert neueste zuerst.
    rpc.mockResolvedValue({
      data: [
        zeile('r2', '2027-01-08T08:00:00Z', { zu_id: 'w', aufgabe_id: 'a3', service_fall_id: 's1' }),
        zeile('fremd', '2027-01-07T08:00:00Z', { aufgabe_id: 'a9' }),
        zeile('r1', '2027-01-06T08:00:00Z', { zu_id: 'w', aufgabe_id: 'a2', service_fall_id: 's1' }),
        zeile('w', '2027-01-04T08:00:00Z', { art: 'stoerung', service_fall_id: 's1' }),
      ],
      error: null,
    })
  })

  it('gibt zum Service-Fall die erste Meldung und alle Rückfragen, älteste zuerst', async () => {
    expect((await ladePortalThemaZu('k1', { serviceFallId: 's1' })).map((m) => m.id)).toEqual(['w', 'r1', 'r2'])
    expect(rpc).toHaveBeenCalledWith('portal_anliegen_liste', { p_kontakt: 'k1' })
  })

  it('gibt zur Aufgabe einer Rückfrage dasselbe Thema, nichts Fremdes', async () => {
    expect((await ladePortalThemaZu('k1', { aufgabeId: 'a2' })).map((m) => m.id)).toEqual(['w', 'r1', 'r2'])
    expect((await ladePortalThemaZu('k1', { aufgabeId: 'a9' })).map((m) => m.id)).toEqual(['fremd'])
  })

  it('ist leer, wenn nichts aus dem Portal dazugehört', async () => {
    expect(await ladePortalThemaZu('k1', { aufgabeId: 'x' })).toEqual([])
  })
})
