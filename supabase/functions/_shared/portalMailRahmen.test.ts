import { describe, expect, it } from 'vitest'
import { baueCodeMail, baueEmpfangMail, baueMeldungMail, baueUnterschriftMail, imRahmen } from './portal'

// Erfundene Angaben, wie die Datenbank sie liefert (portal_mail_rahmen, portal_code_rahmen).
const RAHMEN = {
  mandant: 'halora',
  sprache: 'de',
  person: {
    name: 'Berta Beispiel',
    position: 'Beratung',
    email: 'berta@halora.test',
    telefon: '+41 79 555 01 01',
    portrait: 'data:image/jpeg;base64,AAAA',
  },
  firma: {
    firma: 'Halora Energie AG',
    adresse: 'Beispielweg 1, 5000 Probe',
    telefon: '+41 56 555 01 23',
    email: 'info@halora.test',
    impressum: 'https://www.halora.test/impressum/',
    datenschutz: 'https://www.halora.test/datenschutz/',
  },
  // Käme je eine Adresse des Portals mit, darf sie trotzdem nicht in diese Mails.
  portal: { url: 'https://mein.halora.test/' },
}

const code = baueCodeMail({
  senden: true,
  an: 'a@b.ch',
  code: '042917',
  sprache: 'de',
  name: 'Peter <b>Meier</b>',
  absender: 'Halora Energie',
  gueltig_min: 10,
})

describe('Mails des Portals im Kundenmail-Rahmen', () => {
  it('setzt den Anmeldecode in den Rahmen: Logo, Code, zuständige Person, Firma', () => {
    if (!code) throw new Error('keine Mail')
    const r = imRahmen(code, RAHMEN)
    expect(r.mail.an).toBe('a@b.ch')
    expect(r.mail.betreff).toBe('Ihr Code für «Mein Halora»')
    expect(r.mail.html).toContain('cid:logo')
    expect(r.mail.html).toContain('042 917')
    expect(r.mail.html).toContain('Guten Tag Peter &lt;b&gt;Meier&lt;/b&gt;')
    expect(r.mail.html).toContain('gilt 10 Minuten')
    expect(r.mail.html).toContain('Ihre Ansprechperson')
    expect(r.mail.html).toContain('Berta Beispiel')
    expect(r.mail.html).toContain('cid:portrait')
    expect(r.mail.html).toContain('Halora Energie AG')
    expect(r.inline.map((b) => b.cid)).toEqual(['logo', 'portrait'])
  })

  it('hat keinen Link ins Web: kein Knopf zum Portal, kein Impressum, nur Telefon und Mail', () => {
    if (!code) throw new Error('keine Mail')
    const html = imRahmen(code, RAHMEN).mail.html
    expect(html).not.toMatch(/https?:\/\//)
    expect(html).not.toContain('Zum Kundenportal')
    expect([...html.matchAll(/href="([a-z]+):/g)].map((m) => m[1]).sort()).toEqual(['mailto', 'mailto', 'tel', 'tel'])
    expect(html).not.toContain('Dimension')
  })

  it('bleibt ohne Angaben aus der Datenbank bei der schlichten Mail, ohne Anhang', () => {
    if (!code) throw new Error('keine Mail')
    for (const daten of [null, undefined, {} as never]) {
      const r = imRahmen(code, daten)
      expect(r.mail).toEqual({ an: code.an, betreff: code.betreff, html: code.html })
      expect(r.inline).toEqual([])
    }
  })

  it('zeigt ohne Foto den Anfangsbuchstaben und ohne Person keine Karte', () => {
    if (!code) throw new Error('keine Mail')
    const ohneFoto = imRahmen(code, { ...RAHMEN, person: { ...RAHMEN.person, portrait: null } })
    expect(ohneFoto.inline.map((b) => b.cid)).toEqual(['logo'])
    expect(ohneFoto.mail.html).not.toContain('cid:portrait')
    expect(ohneFoto.mail.html).toContain('Berta Beispiel')
    const ohnePerson = imRahmen(code, { ...RAHMEN, person: null })
    expect(ohnePerson.mail.html).not.toContain('Ihre Ansprechperson')
    expect(ohnePerson.mail.html).toContain('042 917')
  })

  it('setzt auch Bestätigungscode und beide Empfangsbelege in den Rahmen, mit demselben Text wie bisher', () => {
    const bestaetigung = baueUnterschriftMail({
      senden: true,
      kanal: 'mail',
      an: 'a@b.ch',
      code: '118204',
      sprache: 'de',
      name: 'Anna Probe',
      gueltig_min: 10,
    })
    const unterschrift = baueEmpfangMail({
      senden: true,
      an: 'a@b.ch',
      sprache: 'de',
      name: 'Anna Probe',
      absender: 'Halora Energie AG',
      nummer: '200031',
      am: '2027-01-16T13:32:00Z',
      stand: 'unterzeichnet',
      fuer_halora: 'Berta Beispiel',
      telefon: '+41 56 555 01 23',
    })
    const meldung = baueMeldungMail({
      senden: true,
      an: 'a@b.ch',
      sprache: 'de',
      name: 'Anna Probe',
      art: 'stoerung',
      am: '2027-01-16T13:32:00Z',
      bis: '2027-01-19',
      nummer: 'S004',
      telefon: '+41 56 555 01 23',
    })
    if (!bestaetigung || !unterschrift || !meldung) throw new Error('keine Mail')
    expect(imRahmen(bestaetigung, RAHMEN).mail.html).toContain('118 204')
    const u = imRahmen(unterschrift, RAHMEN).mail.html
    expect(u).toContain('am 16.01.2027 um 14.32 Uhr im Kundenportal unterschrieben')
    expect(u).toContain('Für Halora Energie AG hat Berta Beispiel unterschrieben.')
    expect(u).toContain('unter «Unterlagen»')
    expect(u).not.toMatch(/https?:|CHF/)
    const m = imRahmen(meldung, RAHMEN).mail.html
    expect(m).toContain('Ihre Störungsmeldung vom 16.01.2027, 14.32 Uhr, ist bei uns eingegangen.')
    expect(m).toContain('unter der Nummer S004')
    expect(m).toContain('bis spätestens 19.01.2027')
    expect(m).toContain('rufen Sie uns bitte an: <span style="white-space:nowrap">+41 56 555 01 23</span>.')
    // Jeder Satz der schlichten Mail steht auch im Rahmen.
    for (const mail of [bestaetigung, unterschrift, meldung]) {
      const saetze = [...mail.inhalt.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map((x) => x[1] ?? '')
      expect(saetze.length).toBeGreaterThan(3)
      for (const satz of saetze) expect(mail.html).toContain(satz.replace(/<\/?span[^>]*>/g, ''))
    }
  })
})
