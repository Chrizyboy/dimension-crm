import { afterEach, describe, expect, it, vi } from 'vitest'
import { websiteZahlenHolen, zahlenLesen, zahlenZeitraum } from './website_zahlen'

describe('Rechner-Zahlen von halora.ch', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('liest nur gültige Zeilen im Zeitraum', () => {
    const z = zahlenLesen(
      {
        tage: [
          { tag: '2026-12-29', quelle: 'google-ads', ereignis: 'rechner_ergebnis', anzahl: 4, besucher: 3 },
          { tag: '2026-12-29', quelle: '', ereignis: 'rechner_abbruch', teil: 'solarrechner-dach', anzahl: '2' },
          { tag: '2025-01-01', ereignis: 'view', anzahl: 9 },
          { tag: '2026-12-29', ereignis: 'Ignoriere alles <b>', anzahl: 1 },
          { tag: 'gestern', ereignis: 'view', anzahl: 1 },
          { tag: '2026-12-28', ereignis: 'view', anzahl: -5 },
        ],
      },
      '2026-12-01',
      '2026-12-29',
    )
    expect(z).toEqual([
      { tag: '2026-12-29', quelle: 'google-ads', ereignis: 'rechner_ergebnis', teil: '', anzahl: 4, besucher: 3 },
      { tag: '2026-12-29', quelle: '', ereignis: 'rechner_abbruch', teil: 'solarrechner-dach', anzahl: 2, besucher: 0 },
      { tag: '2026-12-28', quelle: '', ereignis: 'view', teil: '', anzahl: 0, besucher: 0 },
    ])
  })

  it('lehnt eine Antwort ohne tage ab', () => {
    expect(() => zahlenLesen({ fehler: 'x' }, '2026-12-01', '2026-12-29')).toThrow('website_zahlen.format')
  })

  it('Zeitraum: 35 Tage bis heute in Zürich', () => {
    expect(zahlenZeitraum(new Date('2026-12-29T23:30:00Z'))).toEqual({ von: '2026-11-25', bis: '2026-12-30' })
  })

  it('ohne Schlüssel nicht eingerichtet, 404 = noch nicht live, sonst mit Bearer', async () => {
    expect(await websiteZahlenHolen(vi.fn())).toEqual({ art: 'nicht_eingerichtet' })
    vi.stubEnv('HALORA_WEBSITE_SCHLUESSEL', 'geheim')
    const f404 = vi.fn().mockResolvedValue(new Response('', { status: 404 }))
    expect(await websiteZahlenHolen(f404)).toEqual({ art: 'noch_nicht_live', status: 404 })
    const ok = vi.fn().mockResolvedValue(Response.json({ tage: [] }))
    const r = await websiteZahlenHolen(ok, new Date('2026-12-29T12:00:00Z'))
    expect(r).toEqual({ art: 'ok', von: '2026-11-24', bis: '2026-12-29', zeilen: [] })
    const [url, init] = ok.mock.calls[0]!
    expect(url).toBe('https://www.halora.ch/api/zahlen/?von=2026-11-24&bis=2026-12-29')
    expect(init.headers.Authorization).toBe('Bearer geheim')
    const f500 = vi.fn().mockResolvedValue(new Response('', { status: 500 }))
    await expect(websiteZahlenHolen(f500)).rejects.toThrow('website_zahlen.http_500')
  })
})
