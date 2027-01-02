import { describe, expect, it } from 'vitest'
import { kundenRahmen, portraitBild, textZuInhalt } from './kundenmail'

const person = {
  name: 'Karla Mail',
  position: 'Energieberaterin',
  email: 'karla@test.local',
  telefon: '+41 79 000 00 01',
}

describe('Kundenmail-Rahmen', () => {
  it('setzt Text in Absätze, schützt HTML und macht https-Links anklickbar', () => {
    const html = textZuInhalt('Guten Tag <b>Kurt</b>\n\nMehr unter https://halora.ch.\nGruss')
    expect(html).toContain('&lt;b&gt;Kurt&lt;/b&gt;')
    expect(html).toContain('<a href="https://halora.ch"')
    expect(html).toContain('halora.ch</a>.<br>Gruss')
    expect(html.match(/<p /g)).toHaveLength(2)
  })

  it('zeigt die zuständige Person mit Nummer und Mail, ohne Foto mit Anfangsbuchstaben', () => {
    const r = kundenRahmen('<p>Hallo</p>', { mandant: 'halora', sprache: 'de', person })
    expect(r.html).toContain('Karla Mail')
    expect(r.html).toContain('href="tel:+41790000001"')
    expect(r.html).toContain('mailto:karla@test.local')
    expect(r.html).not.toContain('cid:portrait')
    expect(r.inline.map((b) => b.cid)).toEqual(['logo'])
  })

  it('hängt das Foto als Inline-Bild an, wenn es eines gibt', () => {
    const r = kundenRahmen('<p>Hallo</p>', {
      mandant: 'halora',
      sprache: 'de',
      person: { ...person, portrait: 'data:image/jpeg;base64,AAAA' },
    })
    expect(r.html).toContain('cid:portrait')
    expect(r.inline.map((b) => b.cid)).toEqual(['logo', 'portrait'])
  })

  it('verweist aufs Kundenportal nur mit Adresse und nur auf https', () => {
    const ohne = kundenRahmen('<p>x</p>', { mandant: 'halora', sprache: 'de', person: null })
    expect(ohne.html).not.toContain('Kundenportal')
    const mit = kundenRahmen('<p>x</p>', {
      mandant: 'halora',
      sprache: 'fr',
      person: null,
      portal: { url: 'https://portal.test.local/#unterlagen' },
    })
    expect(mit.html).toContain('href="https://portal.test.local/#unterlagen"')
    expect(mit.html).toContain('portail client')
    const falsch = kundenRahmen('<p>x</p>', {
      mandant: 'halora',
      sprache: 'de',
      person: null,
      portal: { url: 'javascript:alert(1)' },
    })
    expect(falsch.html).not.toContain('javascript:')
  })

  it('nimmt nur echte Bild-Data-URLs als Foto', () => {
    expect(portraitBild('data:image/png;base64,AAAA')?.contentType).toBe('image/png')
    expect(portraitBild('data:text/html;base64,AAAA')).toBeNull()
    expect(portraitBild('https://example.test/bild.jpg')).toBeNull()
    expect(portraitBild(null)).toBeNull()
  })

  it('nennt bei der Ansprechperson die ganze Firma (Prüfrunde 6, Portal N12)', () => {
    const r = kundenRahmen('<p>x</p>', { mandant: 'halora', sprache: 'de', person })
    expect(r.html).toContain('Energieberaterin, Halora Energie AG')
    const mit = kundenRahmen('<p>x</p>', {
      mandant: 'halora',
      sprache: 'de',
      person,
      firma: { firma: 'Halora Energie AG' },
    })
    expect(mit.html).toContain('Energieberaterin, Halora Energie AG')
  })
})
