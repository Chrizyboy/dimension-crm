import { describe, expect, it } from 'vitest'
import { MEDIEN_MAX_BYTES, istVideo, medienPruefen } from './medien'

describe('medien', () => {
  it('erkennt Videos am MIME-Typ', () => {
    expect(istVideo('video/mp4')).toBe(true)
    expect(istVideo('image/jpeg')).toBe(false)
    expect(istVideo(null)).toBe(false)
  })

  it('nimmt Bilder jeder Grösse und Videos bis 50 MB', () => {
    expect(medienPruefen({ type: 'image/png', size: MEDIEN_MAX_BYTES * 3 })).toBeNull()
    expect(medienPruefen({ type: 'video/mp4', size: 10_000 })).toBeNull()
    expect(medienPruefen({ type: 'video/quicktime', size: MEDIEN_MAX_BYTES + 1 })).toBe('social.video_gross')
    expect(medienPruefen({ type: 'video/x-msvideo', size: 10 })).toBe('social.medium_art')
    expect(medienPruefen({ type: 'application/pdf', size: 10 })).toBe('social.medium_art')
  })
})
