import { describe, expect, it } from 'vitest'
import { appsFuer } from './apps'

describe('appsFuer', () => {
  it('Dimension behält Website, Leads, Akquise und Messe', () => {
    expect(appsFuer('dimension').map((a) => a.id)).toEqual([
      'website',
      'eturnity',
      'abaninja',
      'landingpage',
      'akquise',
      'messe',
    ])
    expect(appsFuer('dimension')[0]?.url).toContain('dimension-solaire.ch')
  })
  it('Halora zeigt die eigene Website und keine Dimension-Apps', () => {
    const apps = appsFuer('halora')
    expect(apps[0]?.url).toContain('halora')
    expect(apps.some((a) => a.url.includes('dimension-solaire') || a.url.includes('claude.ai'))).toBe(false)
  })
  it('Halora hat die Kachel «Vor Ort», die im Programm bleibt', () => {
    const vorOrt = appsFuer('halora').find((a) => a.id === 'vorort')
    expect(vorOrt).toMatchObject({ intern: true, url: '#/sales?vorort=1' })
  })
})
