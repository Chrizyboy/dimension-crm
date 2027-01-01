import { describe, expect, it } from 'vitest'
import {
  baueCodeMail,
  baueEmpfangMail,
  baueMeldungMail,
  portalAnfrage,
  baueUnterschriftMail,
  baueUnterschriftSms,
} from './portal'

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
  it('gibt die Angaben der Firma ohne Sitzung, Sprache nur Deutsch oder Französisch', () => {
    expect(portalAnfrage({ aktion: 'kontakt', sprache: 'fr' })).toEqual({ art: 'kontakt', sprache: 'fr' })
    expect(portalAnfrage({ aktion: 'kontakt' })).toEqual({ art: 'kontakt', sprache: 'de' })
    expect(portalAnfrage({ aktion: 'kontakt', sprache: "de'; drop" })).toEqual({ art: 'kontakt', sprache: 'de' })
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
    // Rechnung öffnen: gleiche Strenge wie beim Dokument.
    expect(portalAnfrage({ aktion: 'rechnung', token, rechnung: fassung })).toEqual({
      art: 'rechnung',
      token,
      rechnung: fassung.toLowerCase(),
    })
    expect(portalAnfrage({ aktion: 'rechnung', token, rechnung: 'R-1' })).toEqual({ art: 'fehler', fehler: 'dokument' })
    expect(portalAnfrage({ aktion: 'rechnung', token: 'kurz', rechnung: fassung })).toEqual({
      art: 'fehler',
      fehler: 'sitzung',
    })
    // Der Beleg zur Bestätigung braucht dasselbe: Sitzung und eine echte Kennung der Fassung.
    expect(portalAnfrage({ aktion: 'beleg', token, fassung })).toEqual({
      art: 'beleg',
      token,
      fassung: fassung.toLowerCase(),
    })
    expect(portalAnfrage({ aktion: 'beleg', token, fassung: 'x' })).toEqual({ art: 'fehler', fehler: 'dokument' })
  })

  it('zählt für die Unterschrift nur echte Häkchen und sechs Ziffern', () => {
    const token = 'A'.repeat(43)
    const fassung = '00000000-0000-4000-8000-0000000000ab'
    expect(
      portalAnfrage({ aktion: 'unterschrift_code', token, fassung, zustimmung: true, berechtigung: 'ja' }),
    ).toEqual({
      art: 'unterschrift_code',
      token,
      fassung,
      zustimmung: true,
      berechtigung: false,
      zeichnung: null,
    })
    expect(portalAnfrage({ aktion: 'unterschreiben', token, fassung, code: '123 456' })).toEqual({
      art: 'unterschreiben',
      token,
      fassung,
      code: '123456',
    })
    expect(portalAnfrage({ aktion: 'unterschreiben', token, fassung, code: '12345' })).toEqual({
      art: 'fehler',
      fehler: 'code',
    })
  })

  it('lässt als Unterschrift von Hand nur Striche aus ganzen Zahlen im Feld durch', () => {
    const token = 'A'.repeat(43)
    const fassung = '00000000-0000-4000-8000-0000000000ab'
    const striche = [
      [40, 200, 120, 80, 200, 220, 300, 60, 380, 210],
      [500, 150, 620, 150, 700, 90],
    ]
    const mit = (zeichnung: unknown) =>
      portalAnfrage({ aktion: 'unterschrift_code', token, fassung, zustimmung: true, berechtigung: true, zeichnung })
    expect(mit({ striche, bild: 'data:image/png;base64,AAAA' })).toMatchObject({ zeichnung: { striche } })
    // Ein Punkt, eine Zahl ausserhalb des Felds, Kommazahlen, Text oder ein Bild sind keine Unterschrift.
    expect(mit({ striche: [[10, 10, 20, 20]] })).toMatchObject({ zeichnung: null })
    expect(mit({ striche: [[...(striche[0] ?? []), 1001, 10]] })).toMatchObject({ zeichnung: null })
    expect(mit({ striche: [[...(striche[0] ?? []), 10, 401]] })).toMatchObject({ zeichnung: null })
    expect(mit({ striche: [(striche[0] ?? []).map((n) => n + 0.5)] })).toMatchObject({ zeichnung: null })
    expect(mit({ striche: [(striche[0] ?? []).map(String)] })).toMatchObject({ zeichnung: null })
    expect(mit('data:image/png;base64,AAAA')).toMatchObject({ zeichnung: null })
    expect(mit({ striche: Array.from({ length: 121 }, () => [0, 0, 1, 1]) })).toMatchObject({ zeichnung: null })
  })

  it('baut die SMS nur für eine Schweizer Handynummer und nur mit dem Code im Text', () => {
    const auftrag = {
      senden: true,
      kanal: 'sms' as const,
      an: '+41795550123',
      code: '482915',
      text: 'Halora Energie: Ihr Code für den Werkvertrag 200004 lautet 482915.',
      sms_absender: 'Halora',
    }
    expect(baueUnterschriftSms(auftrag)).toEqual({ an: '+41795550123', text: auftrag.text, absender: 'Halora' })
    expect(baueUnterschriftSms({ ...auftrag, an: '+41565550120' })).toBeNull()
    expect(baueUnterschriftSms({ ...auftrag, text: 'ohne Code' })).toBeNull()
    expect(baueUnterschriftMail(auftrag)).toBeNull()
  })

  it('baut die Mail mit dem Bestätigungscode ohne Link', () => {
    const mail = baueUnterschriftMail({
      senden: true,
      kanal: 'mail',
      an: 'anna@beispiel.test',
      code: '482915',
      sprache: 'de',
      name: 'Anna <b>Probe</b>',
      absender: 'Halora Energie',
      gueltig_min: 10,
    })
    expect(mail?.betreff).toBe('Ihr Bestätigungscode für den Werkvertrag bei Halora')
    expect(mail?.html).toContain('482 915')
    expect(mail?.html).toContain('verbindlich')
    expect(mail?.html).not.toContain('<b>Probe</b>')
    expect(mail?.html).not.toMatch(/href=|https?:/)
  })

  it('nimmt eine Meldung nur mit Kennung vom Gerät, bekannter Art und Text in vernünftiger Länge', () => {
    const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
    const gut = {
      aktion: 'anliegen',
      token: TOKEN,
      id: id.toUpperCase(),
      was: 'stoerung',
      text: '  Der Wechselrichter blinkt rot. ',
    }
    expect(portalAnfrage(gut)).toEqual({
      art: 'anliegen',
      token: TOKEN,
      id,
      was: 'stoerung',
      text: 'Der Wechselrichter blinkt rot.',
      objekt: null,
      fassung: null,
    })
    expect(portalAnfrage({ ...gut, objekt: id, fassung: id })).toMatchObject({ objekt: id, fassung: id })
    expect(portalAnfrage({ ...gut, token: 'kurz' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
    expect(portalAnfrage({ ...gut, id: 'x' })).toEqual({ art: 'fehler', fehler: 'anliegen' })
    expect(portalAnfrage({ ...gut, was: 'bestellung' })).toEqual({ art: 'fehler', fehler: 'art' })
    expect(portalAnfrage({ ...gut, text: ' x ' })).toEqual({ art: 'fehler', fehler: 'text' })
    expect(portalAnfrage({ ...gut, text: 'a'.repeat(2001) })).toEqual({ art: 'fehler', fehler: 'text' })
    expect(portalAnfrage({ ...gut, objekt: 'irgendwas' })).toEqual({ art: 'fehler', fehler: 'objekt' })
    expect(portalAnfrage({ ...gut, fassung: 'irgendwas' })).toEqual({ art: 'fehler', fehler: 'dokument' })
  })

  it('stellt die Sprache nur auf Deutsch oder Französisch und meldet überall nur mit Sitzung ab', () => {
    expect(portalAnfrage({ aktion: 'sprache', token: TOKEN, sprache: 'fr' })).toEqual({
      art: 'sprache',
      token: TOKEN,
      sprache: 'fr',
    })
    expect(portalAnfrage({ aktion: 'sprache', token: TOKEN, sprache: 'en' })).toEqual({
      art: 'fehler',
      fehler: 'sprache',
    })
    expect(portalAnfrage({ aktion: 'abmelden_alle', token: TOKEN })).toEqual({ art: 'abmelden_alle', token: TOKEN })
    expect(portalAnfrage({ aktion: 'abmelden_alle', token: 'x' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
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

describe('portalAnfrage: Hochladen', () => {
  const TOKEN_U = 'a'.repeat(43)
  const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
  const gut = {
    aktion: 'upload_beginnen',
    token: TOKEN_U,
    id: id.toUpperCase(),
    was: 'stromrechnung',
    name: '  Strom 2026.pdf ',
    typ: 'application/pdf',
    bytes: 240_000,
  }

  it('nimmt eine Datei nur mit Kennung vom Gerät, bekannter Art, erlaubtem Typ und vernünftiger Grösse', () => {
    expect(portalAnfrage(gut)).toEqual({
      art: 'upload_beginnen',
      token: TOKEN_U,
      id,
      was: 'stromrechnung',
      name: 'Strom 2026.pdf',
      typ: 'application/pdf',
      bytes: 240_000,
      objekt: null,
    })
    expect(portalAnfrage({ ...gut, objekt: id })).toMatchObject({ objekt: id })
    expect(portalAnfrage({ ...gut, token: 'kurz' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
    expect(portalAnfrage({ ...gut, id: 'x' })).toEqual({ art: 'fehler', fehler: 'upload' })
    expect(portalAnfrage({ ...gut, was: 'vertrag' })).toEqual({ art: 'fehler', fehler: 'art' })
    expect(portalAnfrage({ ...gut, typ: 'text/html' })).toEqual({ art: 'fehler', fehler: 'typ' })
    expect(portalAnfrage({ ...gut, typ: 'image/svg+xml' })).toEqual({ art: 'fehler', fehler: 'typ' })
    expect(portalAnfrage({ ...gut, bytes: 0 })).toEqual({ art: 'fehler', fehler: 'leer' })
    expect(portalAnfrage({ ...gut, bytes: '240000' })).toEqual({ art: 'fehler', fehler: 'leer' })
    expect(portalAnfrage({ ...gut, bytes: 15 * 1024 * 1024 + 1 })).toEqual({ art: 'fehler', fehler: 'zu_gross' })
    expect(portalAnfrage({ ...gut, objekt: 'irgendwo' })).toEqual({ art: 'fehler', fehler: 'objekt' })
    expect(portalAnfrage({ ...gut, name: 'x'.repeat(500) })).toMatchObject({ name: 'x'.repeat(300) })
  })

  it('schliesst nur mit Sitzung und Kennung ab', () => {
    expect(portalAnfrage({ aktion: 'upload_abschliessen', token: TOKEN_U, id })).toEqual({
      art: 'upload_abschliessen',
      token: TOKEN_U,
      id,
    })
    expect(portalAnfrage({ aktion: 'upload_abschliessen', token: TOKEN_U, id: '' })).toEqual({
      art: 'fehler',
      fehler: 'upload',
    })
  })
})

describe('portalAnfrage: Termin', () => {
  const TOKEN_T = 'b'.repeat(43)
  const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
  const am = '2027-01-12T13:00:00+00:00'

  it('bestätigt nur mit Sitzung, Kennung und dem Zeitpunkt, den die Kundin gesehen hat', () => {
    expect(portalAnfrage({ aktion: 'termin_bestaetigen', token: TOKEN_T, termin: id.toUpperCase(), am })).toEqual({
      art: 'termin_bestaetigen',
      token: TOKEN_T,
      termin: id,
      am,
    })
    expect(portalAnfrage({ aktion: 'termin_bestaetigen', token: 'x', termin: id, am })).toEqual({
      art: 'fehler',
      fehler: 'sitzung',
    })
    expect(portalAnfrage({ aktion: 'termin_bestaetigen', token: TOKEN_T, termin: 'x', am })).toEqual({
      art: 'fehler',
      fehler: 'termin',
    })
    for (const falsch of ['', 'morgen', '2027-01-12', '2027-13-45T99:00:00Z', 12])
      expect(portalAnfrage({ aktion: 'termin_bestaetigen', token: TOKEN_T, termin: id, am: falsch })).toEqual({
        art: 'fehler',
        fehler: 'zeit',
      })
  })

  it('nimmt «passt nicht» nur mit Kennung vom Gerät und einem kurzen Wunsch', () => {
    const gut = { aktion: 'termin_verschieben', token: TOKEN_T, id, termin: id, am, text: '  lieber am Freitag ' }
    expect(portalAnfrage(gut)).toEqual({
      art: 'termin_verschieben',
      token: TOKEN_T,
      id,
      termin: id,
      am,
      text: 'lieber am Freitag',
    })
    expect(portalAnfrage({ ...gut, id: '' })).toEqual({ art: 'fehler', fehler: 'anliegen' })
    expect(portalAnfrage({ ...gut, text: ' ' })).toEqual({ art: 'fehler', fehler: 'text' })
    expect(portalAnfrage({ ...gut, text: 'a'.repeat(501) })).toEqual({ art: 'fehler', fehler: 'text' })
  })
})

describe('portalAnfrage: Wunsch zur Offerte', () => {
  const TOKEN_W = 'c'.repeat(43)
  const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
  const gut = {
    aktion: 'offerte_wunsch',
    token: TOKEN_W,
    id,
    fassung: id.toUpperCase(),
    auswahl: ['0123456789', 'abcdef0123-2'],
  }

  it('nimmt eine Auswahl aus Schlüsseln der Offerte, mit oder ohne Bemerkung', () => {
    expect(portalAnfrage(gut)).toEqual({
      art: 'offerte_wunsch',
      token: TOKEN_W,
      id,
      fassung: id,
      auswahl: ['0123456789', 'abcdef0123-2'],
      bemerkung: null,
    })
    expect(portalAnfrage({ ...gut, auswahl: [], bemerkung: ' doch ohne ' })).toMatchObject({
      auswahl: [],
      bemerkung: 'doch ohne',
    })
  })

  it('nimmt dieselbe Auswahl auch für «Werkvertrag erstellen»', () => {
    expect(portalAnfrage({ ...gut, aktion: 'vertrag_vorbereiten' })).toMatchObject({
      art: 'vertrag_vorbereiten',
      fassung: id,
      auswahl: ['0123456789', 'abcdef0123-2'],
    })
    expect(portalAnfrage({ ...gut, aktion: 'vertrag_vorbereiten', auswahl: ['Speicher'] })).toEqual({
      art: 'fehler',
      fehler: 'auswahl',
    })
  })

  it('prüft «Fassung freigeben» und «unterschriebener Vertrag» der Form nach', () => {
    const frei = {
      aktion: 'vertrag_freigeben',
      token: TOKEN_W,
      werkvertrag: id.toUpperCase(),
      sha256: 'A'.repeat(64),
      bytes: 77_091,
    }
    expect(portalAnfrage(frei)).toEqual({
      art: 'vertrag_freigeben',
      token: TOKEN_W,
      werkvertrag: id,
      sha256: 'a'.repeat(64),
      bytes: 77_091,
    })
    expect(portalAnfrage({ ...frei, token: 'x' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
    expect(portalAnfrage({ ...frei, werkvertrag: 'x' })).toEqual({ art: 'fehler', fehler: 'dokument' })
    for (const falsch of [
      { sha256: 'abc' },
      { bytes: 0 },
      { bytes: 1.5 },
      { bytes: '77091' },
      { bytes: 20 * 1024 * 1024 + 1 },
    ])
      expect(portalAnfrage({ ...frei, ...falsch })).toEqual({ art: 'fehler', fehler: 'datei' })

    expect(portalAnfrage({ aktion: 'vertrag_unterschrieben', token: TOKEN_W, fassung: id.toUpperCase() })).toEqual({
      art: 'vertrag_unterschrieben',
      token: TOKEN_W,
      fassung: id,
    })
    expect(portalAnfrage({ aktion: 'vertrag_unterschrieben', token: TOKEN_W, fassung: '1' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
  })

  it('weist alles ab, was keine Auswahl ist', () => {
    expect(portalAnfrage({ ...gut, token: 'x' })).toEqual({ art: 'fehler', fehler: 'sitzung' })
    expect(portalAnfrage({ ...gut, id: '' })).toEqual({ art: 'fehler', fehler: 'anliegen' })
    expect(portalAnfrage({ ...gut, fassung: 'x' })).toEqual({ art: 'fehler', fehler: 'dokument' })
    for (const falsch of [
      undefined,
      'abc',
      ['Speicher'],
      ['0123456789', '0123456789'],
      [12],
      Array(41).fill('0123456789'),
    ])
      expect(portalAnfrage({ ...gut, auswahl: falsch })).toEqual({ art: 'fehler', fehler: 'auswahl' })
    expect(portalAnfrage({ ...gut, bemerkung: 'a'.repeat(501) })).toEqual({ art: 'fehler', fehler: 'text' })
  })
})

describe('Empfangsbeleg nach der Unterschrift', () => {
  const auftrag = {
    senden: true,
    an: 'anna@beispiel.test',
    sprache: 'de',
    name: 'Anna <b>Probe</b>',
    absender: 'Halora Energie AG',
    nummer: '200031',
    // 23:41 Weltzeit ist in der Schweiz schon der nächste Tag.
    am: '2027-01-16T23:41:00Z',
    stand: 'unterzeichnet',
    fuer_halora: 'Berta Beispiel',
    telefon: '+41 56 555 01 23',
  }

  it('nennt Vertrag, Tag und Uhrzeit in Schweizer Zeit, ohne Link und ohne Preis', () => {
    const mail = baueEmpfangMail(auftrag)
    expect(mail?.an).toBe('anna@beispiel.test')
    expect(mail?.betreff).toBe('Ihre Unterschrift ist eingegangen: Werkvertrag 200031')
    expect(mail?.html).toContain('am 17.01.2027 um 0.41 Uhr im Kundenportal unterschrieben')
    expect(mail?.html).toContain(
      'Für Halora Energie AG hat Berta Beispiel unterschrieben. Der Vertrag ist damit abgeschlossen.',
    )
    expect(mail?.html).toContain('unter «Unterlagen»')
    expect(mail?.html).toContain('+41 56 555 01 23')
    expect(mail?.html).toContain('Anna &lt;b&gt;Probe&lt;/b&gt;')
    expect(mail?.html).not.toMatch(/href=|https?:|CHF/)
  })

  it('behauptet keinen Abschluss, solange jemand fehlt oder unsere Unterschrift nicht feststeht', () => {
    expect(baueEmpfangMail({ ...auftrag, stand: 'teil' })?.html).toContain(
      'sobald alle eingetragenen Personen unterschrieben haben',
    )
    const ohne = baueEmpfangMail({ ...auftrag, fuer_halora: null })
    expect(ohne?.html).toContain('Auf Ihrer Seite haben damit alle unterschrieben.')
    expect(ohne?.html).not.toContain('abgeschlossen')
  })

  it('französisch, und ohne Auftrag oder ohne Zeitpunkt gibt es keine Mail', () => {
    const fr = baueEmpfangMail({ ...auftrag, sprache: 'fr' })
    expect(fr?.betreff).toBe('Votre signature nous est parvenue : contrat 200031')
    expect(fr?.html).toContain('Berta Beispiel a signé pour Halora Energie AG.')
    expect(baueEmpfangMail({ senden: false })).toBeNull()
    expect(baueEmpfangMail({ ...auftrag, am: null })).toBeNull()
    expect(baueEmpfangMail({ ...auftrag, telefon: 'javascript:alert(1)' })?.html).not.toContain('javascript')
  })
})

describe('Empfangsbeleg für eine Meldung aus dem Portal', () => {
  const auftrag = {
    senden: true,
    an: 'anna@beispiel.test',
    sprache: 'de',
    name: 'Anna <b>Probe</b>',
    absender: 'Halora Energie AG',
    art: 'stoerung',
    am: '2027-01-16T23:41:00Z',
    bis: '2027-01-20',
    nummer: 'S004',
    telefon: '+41 56 555 01 23',
  }

  it('nennt Art, Nummer, Frist und Telefon, ohne Link und ohne den Text des Kunden', () => {
    const mail = baueMeldungMail(auftrag)
    expect(mail?.betreff).toBe('Ihre Störungsmeldung ist bei uns eingegangen (S004)')
    expect(mail?.html).toContain('Ihre Störungsmeldung vom 17.01.2027, 0.41 Uhr, ist bei uns eingegangen.')
    expect(mail?.html).toContain('unter der Nummer S004')
    expect(mail?.html).toContain('bis spätestens 20.01.2027')
    expect(mail?.html).toContain('Ist es dringend? Dann rufen Sie uns bitte an: +41 56 555 01 23.')
    expect(mail?.html).toContain('Anna &lt;b&gt;Probe&lt;/b&gt;')
    expect(mail?.html).not.toMatch(/href=|https?:/)
  })

  it('ohne Nummer und Frist bleiben die Sätze weg; Französisch richtet sich nach dem Wort', () => {
    const frage = baueMeldungMail({ ...auftrag, art: 'frage', nummer: null, bis: null })
    expect(frage?.betreff).toBe('Ihre Frage ist bei uns eingegangen')
    expect(frage?.html).not.toMatch(/Nummer|spätestens/)
    const fr = baueMeldungMail({ ...auftrag, sprache: 'fr', art: 'nachricht', nummer: null })
    expect(fr?.betreff).toBe('Votre message nous est bien parvenu')
    expect(fr?.html).toContain('Votre message du 17.01.2027 à 0 h 41 nous est bien parvenu. Merci.')
    expect(baueMeldungMail({ ...auftrag, sprache: 'fr' })?.betreff).toBe(
      'Votre annonce de panne nous est bien parvenue (S004)',
    )
  })

  it('ohne Auftrag keine Mail', () => {
    expect(baueMeldungMail({ senden: false })).toBeNull()
    expect(baueMeldungMail({ ...auftrag, am: null })).toBeNull()
  })
})

describe('portalAnfrage: Anfrage mit Zweck (Termin zur Richtofferte, weitere Leistung)', () => {
  const token = 'd'.repeat(43)
  const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e12'
  const fassung = '7c1d2e3f-5a0c-4a57-9a53-3f1f0c2d9e13'

  it('Termin: braucht die Fassung, die Bemerkung ist freiwillig', () => {
    expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'termin', fassung: fassung.toUpperCase() })).toEqual({
      art: 'anfrage',
      token,
      id,
      zweck: 'termin',
      text: null,
      fassung,
      objekt: null,
      leistungen: null,
    })
    expect(
      portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'termin', fassung, text: ' ab 17 Uhr ' }),
    ).toMatchObject({
      text: 'ab 17 Uhr',
    })
    expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'termin' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
    expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'termin', fassung: 'x' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
  })

  it('Leistung: mindestens eine, keine doppelt, nur Schlüssel; das Gebäude ist freiwillig', () => {
    expect(
      portalAnfrage({
        aktion: 'anfrage',
        token,
        id,
        zweck: 'leistung',
        leistungen: ['batterie', 'wartung'],
        objekt: fassung,
      }),
    ).toEqual({
      art: 'anfrage',
      token,
      id,
      zweck: 'leistung',
      text: null,
      fassung: null,
      objekt: fassung,
      leistungen: ['batterie', 'wartung'],
    })
    for (const leistungen of [undefined, [], ['batterie', 'batterie'], ['Batterie!'], 'batterie']) {
      expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'leistung', leistungen })).toEqual({
        art: 'fehler',
        fehler: 'leistung',
      })
    }
  })

  it('weist Unbekanntes ab: Zweck, Kennung, zu lange Bemerkung', () => {
    expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'bestellen', fassung })).toEqual({
      art: 'fehler',
      fehler: 'art',
    })
    expect(portalAnfrage({ aktion: 'anfrage', token, id: 'x', zweck: 'termin', fassung })).toEqual({
      art: 'fehler',
      fehler: 'anliegen',
    })
    expect(portalAnfrage({ aktion: 'anfrage', token, id, zweck: 'termin', fassung, text: 'x'.repeat(501) })).toEqual({
      art: 'fehler',
      fehler: 'text',
    })
  })
})

describe('portalAnfrage: eigene Uploads, Foto zur Meldung, Rückfrage', () => {
  const token = 'e'.repeat(43)
  const id = '11111111-2222-4333-8444-555555555555'
  const zu = '66666666-7777-4888-8999-aaaaaaaaaaaa'

  it('öffnet und zieht zurück nur mit gültiger Kennung und Sitzung', () => {
    expect(portalAnfrage({ aktion: 'upload_datei', token, id: id.toUpperCase() })).toEqual({
      art: 'upload_datei',
      token,
      id,
    })
    expect(portalAnfrage({ aktion: 'upload_zurueck', token, id })).toEqual({ art: 'upload_zurueck', token, id })
    expect(portalAnfrage({ aktion: 'upload_zurueck', token, id: '../x' })).toEqual({ art: 'fehler', fehler: 'upload' })
    expect(portalAnfrage({ aktion: 'upload_datei', token: 'kurz', id })).toEqual({ art: 'fehler', fehler: 'sitzung' })
  })

  it('öffnet das Inbetriebnahme-Protokoll nur mit gültiger Kennung', () => {
    expect(portalAnfrage({ aktion: 'protokoll_datei', token, id })).toEqual({ art: 'protokoll_datei', token, id })
    expect(portalAnfrage({ aktion: 'protokoll_datei', token, id: 'rapporte/x.pdf' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
  })

  it('wählt eine Variante oder öffnet ihr PDF nur mit gültiger Fassung und gültigem Buchstaben', () => {
    expect(portalAnfrage({ aktion: 'variante_waehlen', token, fassung: id, variante: ' B ' })).toEqual({
      art: 'variante_waehlen',
      token,
      fassung: id,
      variante: 'B',
    })
    expect(portalAnfrage({ aktion: 'variante_datei', token, fassung: id, variante: 'C' })).toEqual({
      art: 'variante_datei',
      token,
      fassung: id,
      variante: 'C',
    })
    expect(portalAnfrage({ aktion: 'variante_waehlen', token, fassung: 'x', variante: 'B' })).toEqual({
      art: 'fehler',
      fehler: 'dokument',
    })
    expect(portalAnfrage({ aktion: 'variante_datei', token, fassung: id, variante: '../b.pdf' })).toEqual({
      art: 'fehler',
      fehler: 'variante',
    })
    expect(portalAnfrage({ aktion: 'variante_waehlen', token: 'kurz', fassung: id, variante: 'B' })).toEqual({
      art: 'fehler',
      fehler: 'sitzung',
    })
  })

  it('hängt ein Foto nur an eine Meldung, wenn beide Kennungen stimmen', () => {
    expect(portalAnfrage({ aktion: 'anliegen_anhang', token, anliegen: zu, upload: id })).toEqual({
      art: 'anliegen_anhang',
      token,
      anliegen: zu,
      upload: id,
    })
    expect(portalAnfrage({ aktion: 'anliegen_anhang', token, anliegen: '', upload: id })).toEqual({
      art: 'fehler',
      fehler: 'anliegen',
    })
    expect(portalAnfrage({ aktion: 'anliegen_anhang', token, anliegen: zu, upload: 'x' })).toEqual({
      art: 'fehler',
      fehler: 'upload',
    })
  })

  it('nimmt eine Rückfrage mit Text, eigener Kennung und der Meldung, auf die sie sich bezieht', () => {
    expect(portalAnfrage({ aktion: 'rueckfrage', token, id, zu, text: '  Auch der Notstrom?  ' })).toEqual({
      art: 'rueckfrage',
      token,
      id,
      zu,
      text: 'Auch der Notstrom?',
    })
    // Dieselbe Kennung für beides wäre eine Rückfrage auf sich selbst.
    expect(portalAnfrage({ aktion: 'rueckfrage', token, id, zu: id, text: 'Hallo' })).toEqual({
      art: 'fehler',
      fehler: 'anliegen',
    })
    for (const text of ['', ' a ', 'x'.repeat(2001)]) {
      expect(portalAnfrage({ aktion: 'rueckfrage', token, id, zu, text })).toEqual({ art: 'fehler', fehler: 'text' })
    }
  })
})
