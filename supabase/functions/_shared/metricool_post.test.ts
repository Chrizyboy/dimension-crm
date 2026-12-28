import { describe, expect, it } from 'vitest'
import { lokaleZeit, metricoolFehlt, metricoolKoerper } from './metricool_post.ts'

describe('Metricool', () => {
  const post = {
    sprache: 'de',
    texte: { facebook: { de: 'Hallo Muri' } },
    geplant_am: '2027-01-05T17:00:00Z',
  }

  it('baut je Netzwerk einen Beitrag mit Zürcher Ortszeit', () => {
    const k = metricoolKoerper(
      post,
      'facebook',
      'Europe/Zurich',
      { url: 'https://bild', video: false },
      new Date('2027-01-01T00:00:00Z'),
    )
    expect(k).toMatchObject({
      text: 'Hallo Muri',
      providers: [{ network: 'facebook' }],
      publicationDate: { dateTime: '2027-01-05T18:00:00', timezone: 'Europe/Zurich' },
      media: ['https://bild'],
      autoPublish: true,
      draft: false,
      facebookData: { type: 'POST' },
    })
  })

  it('schickt ein Video auf Instagram als Reel', () => {
    const video = { url: 'https://video', video: true }
    const ig = metricoolKoerper(post, 'instagram', 'Europe/Zurich', video, new Date('2027-01-01T00:00:00Z'))
    expect(ig).toMatchObject({ media: ['https://video'], instagramData: { type: 'REEL' } })
    const fb = metricoolKoerper(post, 'facebook', 'Europe/Zurich', video, new Date('2027-01-01T00:00:00Z'))
    expect(fb).toMatchObject({ media: ['https://video'], facebookData: { type: 'POST' } })
  })

  it('verschiebt vergangene Zeiten auf in 5 Minuten', () => {
    const k = metricoolKoerper(post, 'facebook', 'Europe/Zurich', null, new Date('2027-01-06T10:00:00Z'))
    expect(k.publicationDate).toEqual({
      dateTime: '2027-01-06T11:05:00',
      timezone: 'Europe/Zurich',
    })
    expect(k.media).toEqual([])
  })

  it('sagt, was zum Senden fehlt', () => {
    expect(metricoolFehlt(undefined, 'halora')).toBe('nicht_aktiv')
    expect(metricoolFehlt({ aktiv: true, user_id: '', marken: {} }, 'halora')).toBe('user_id')
    expect(metricoolFehlt({ aktiv: true, user_id: '1', marken: { halora: '' } }, 'halora')).toBe('blog_id')
    expect(metricoolFehlt({ aktiv: true, user_id: '1', marken: { halora: '7' } }, 'halora')).toBeNull()
  })

  it('rechnet Sommerzeit richtig', () => {
    expect(lokaleZeit(new Date('2027-07-01T06:00:00Z'), 'Europe/Zurich')).toBe('2027-07-01T08:00:00')
  })
})
