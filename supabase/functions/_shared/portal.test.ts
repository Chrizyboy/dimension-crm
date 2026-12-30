import { describe, expect, it } from 'vitest'
import { baueCodeMail, portalAnfrage } from './portal'

const TOKEN = 'a'.repeat(43)

describe('portalAnfrage', () => {
  it('nimmt eine Mail-Adresse für den Code und schreibt sie klein', () => {
    expect(portalAnfrage({ aktion: 'code', email: ' Peter.Meier@Beispiel.ch ' })).toEqual({
      art: 'code',
      email: 'peter.meier@beispiel.ch',
    })
  })
  it('lehnt kaputte Adressen ab', () => {
    for (const email of ['', 'peter', 'peter@', 'a b@c.ch', `${'x'.repeat(260)}@c.ch`, 12]) {
      expect(portalAnfrage({ aktion: 'code', email })).toEqual({ art: 'fehler', fehler: 'email' })
    }
  })
  it('nimmt beim Anmelden sechs Ziffern, auch mit Leerschlag getippt', () => {
    expect(portalAnfrage({ aktion: 'anmelden', email: 'a@b.ch', code: '123 456' })).toEqual({
      art: 'anmelden',
      email: 'a@b.ch',
      code: '123456',
    })
    expect(portalAnfrage({ aktion: 'anmelden', email: 'a@b.ch', code: '12345' }).art).toBe('fehler')
    expect(portalAnfrage({ aktion: 'anmelden', email: 'a@b.ch', code: '12345a' }).art).toBe('fehler')
  })
  it('prüft den Sitzungswert, bevor er die Datenbank erreicht', () => {
    expect(portalAnfrage({ aktion: 'sicht', token: TOKEN })).toEqual({ art: 'sicht', token: TOKEN })
    expect(portalAnfrage({ aktion: 'abmelden', token: TOKEN })).toEqual({ art: 'abmelden', token: TOKEN })
    expect(portalAnfrage({ aktion: 'sicht', token: 'kurz' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
    expect(portalAnfrage({ aktion: 'sicht', token: `${TOKEN}' or 1=1` }).art).toBe('fehler')
  })
  it('nimmt für ein Dokument nur Sitzung und die Kennung der Fassung', () => {
    const token = 'A'.repeat(43)
    const fassung = '00000000-0000-4000-8000-0000000000AB'
    expect(portalAnfrage({ aktion: 'dokument', token, fassung })).toEqual({
      art: 'dokument',
      token,
      fassung: fassung.toLowerCase(),
    })
    expect(portalAnfrage({ aktion: 'dokument', token, fassung: '../halora/offerte.pdf' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
    expect(portalAnfrage({ aktion: 'dokument', token: 'kurz', fassung })).toEqual({ art: 'fehler', fehler: 'sitzung' })
  })

  it('kennt nur die festen Aktionen', () => {
    expect(portalAnfrage({ aktion: 'loeschen' })).toEqual({ art: 'fehler', fehler: 'aktion' })
    expect(portalAnfrage(null)).toEqual({ art: 'fehler', fehler: 'aktion' })
  })
})

describe('baueCodeMail', () => {
  const auftrag = {
    senden: true,
    an: 'a@b.ch',
    code: '042917',
    sprache: 'de',
    name: 'Peter Meier',
    absender: 'Halora Energie',
    gueltig_min: 10,
  }
  it('baut die Mail mit Code, Name und Absender, ohne Link', () => {
    const m = baueCodeMail(auftrag)
    expect(m?.an).toBe('a@b.ch')
    expect(m?.betreff).toBe('Ihr Code für «Mein Halora»')
    expect(m?.html).toContain('042 917')
    expect(m?.html).toContain('Guten Tag Peter Meier')
    expect(m?.html).toContain('gilt 10 Minuten')
    expect(m?.html).not.toMatch(/href=|https?:\/\//)
    expect(m?.html).not.toContain('Dimension')
  })
  it('schreibt Französisch für französische Kundschaft', () => {
    expect(baueCodeMail({ ...auftrag, sprache: 'fr' })?.html).toContain('Bonjour Peter Meier')
  })
  it('entschärft Namen aus dem CRM', () => {
    expect(baueCodeMail({ ...auftrag, name: '<b>Meier</b> & Co' })?.html).toContain('&lt;b&gt;Meier&lt;/b&gt; &amp; Co')
  })
  it('baut nichts, wenn die Datenbank keinen Versand will', () => {
    expect(baueCodeMail({ senden: false })).toBeNull()
    expect(baueCodeMail({ ...auftrag, code: '12' })).toBeNull()
  })
})
