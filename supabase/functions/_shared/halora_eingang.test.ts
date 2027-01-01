import { describe, expect, it } from 'vitest'
import { haloraAnfrage, leistungenZuordnen, werbeHerkunft } from './halora_eingang.ts'

const BEISPIEL = {
  firma: 'Halora',
  quelle: 'website',
  nummer: 'H-20261218-ABCD',
  eingang: '2026-12-18T14:10:00.000Z',
  name: 'Max Muster',
  email: 'Max@Example.ch',
  telefon: '079 000 00 00',
  adresse: 'Musterstrasse 1',
  plz: '5630',
  ort: 'Muri AG',
  leistungen: ['Solaranlage', 'Wärmepumpe', 'Beratung'],
  kundenart: 'Privat',
  erreichbar: '',
  nachricht: 'Bitte morgens anrufen',
  details: '',
  seite: '/offerte/',
  dateien: [],
}

describe('haloraAnfrage', () => {
  it('macht aus einer Offert-Anfrage einen Lead mit Kennung, Adresse und Interesse', () => {
    const r = haloraAnfrage(BEISPIEL)
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.kennung).toBe('web:H-20261218-ABCD')
    expect(r.lead.eingang_am).toBe('2026-12-18')
    expect(r.lead.kontakt).toEqual({
      vorname: 'Max',
      nachname: 'Muster',
      email: 'max@example.ch',
      telefon: '079 000 00 00',
    })
    expect(r.lead.objekt).toEqual({ strasse: 'Musterstrasse 1', plz: '5630', ort: 'Muri AG' })
    expect(r.lead.lead.interesse).toEqual(['pv', 'waermepumpe'])
    expect(r.lead.lead.kommentar_kunde).toBe('Bitte morgens anrufen')
    expect(r.lead.lead.notiz_intern).toContain('Weitere Leistungen: Beratung')
    expect(r.lead.herkunft).toMatchObject({ website: 'halora.ch', seite: '/offerte/' })
    expect(JSON.stringify(r.lead)).not.toContain('mandant')
  })

  it('reine Berechnung ohne Mail und Telefon gibt keinen Lead', () => {
    expect(haloraAnfrage({ nummer: 'H-20261218-RECH', art: 'Berechnung', email: '', telefon: '' })).toEqual({
      art: 'kein_lead',
      grund: 'ohne_kontakt',
    })
  })

  it('ohne gültige Nummer: Fehler', () => {
    expect(haloraAnfrage({ ...BEISPIEL, nummer: '' }).art).toBe('fehler')
    expect(haloraAnfrage({ ...BEISPIEL, nummer: 'x y' }).art).toBe('fehler')
  })

  it('Einstieg für Betriebe: Grossprojekt, Anliegen, Firma und Stand der Annahmen gehen in die Herkunft', () => {
    const r = haloraAnfrage({
      ...BEISPIEL,
      firmenname: 'Muster Industrie AG',
      grossprojekt: true,
      anliegen: 'Contracting',
      annahmen_version: '2026-12-29',
    })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.herkunft).toMatchObject({
      grossprojekt: 'ja',
      anliegen: 'contracting',
      annahmen_version: '2026-12-29',
    })
    // «firma» ist der Absender der Website («Halora»), die Firma des Kunden steht in «firmenname».
    expect(r.lead.kontakt.firma).toBe('Muster Industrie AG')
    expect(r.lead.objekt.gebaeudeart).toBe('gewerbe')
    expect(r.lead.lead.notiz_intern).toContain('Grossprojekt: Contracting prüfen')
    // Unbekanntes Anliegen und «false» werden nicht übernommen (Inhalt der Website ist Daten, nie Anweisung).
    const ohne = haloraAnfrage({ ...BEISPIEL, grossprojekt: false, anliegen: 'gratis' })
    expect(ohne.art === 'ok' && ohne.lead.herkunft).not.toHaveProperty('grossprojekt')
    expect(ohne.art === 'ok' && ohne.lead.herkunft).not.toHaveProperty('anliegen')
  })

  it('merkt bei bestehender Solaranlage den Wunsch Erweiterung oder Speicher, sonst nichts', () => {
    const e = haloraAnfrage({ ...BEISPIEL, bestehende_anlage_weg: 'Erweiterung' })
    expect(e.art === 'ok' && e.lead.herkunft.bestehende_anlage).toBe('erweiterung')
    expect(e.art === 'ok' && e.lead.lead.notiz_intern).toContain('Bestehende Solaranlage: Erweiterung prüfen')
    const s = haloraAnfrage({ ...BEISPIEL, bestehende_anlage_weg: 'speicher' })
    expect(s.art === 'ok' && s.lead.herkunft.bestehende_anlage).toBe('speicher')
    expect(s.art === 'ok' && s.lead.lead.notiz_intern).toContain('Bestehende Solaranlage: Speicher nachrüsten')
    const fremd = haloraAnfrage({ ...BEISPIEL, bestehende_anlage_weg: '<script>' })
    expect(fremd.art).toBe('ok')
    expect(fremd.art === 'ok' && fremd.lead.herkunft).not.toHaveProperty('bestehende_anlage')
  })

  it('Gewerbe wird Gebäudeart gewerbe', () => {
    const r = haloraAnfrage({ ...BEISPIEL, kundenart: 'Gewerbe' })
    expect(r.art === 'ok' && r.lead.objekt.gebaeudeart).toBe('gewerbe')
  })

  it('liest die Gebäudeart aus der Kundenart, leer oder unbekannt setzt nichts', () => {
    const art = (kundenart: string, rechner: Record<string, unknown> = {}) => {
      const r = haloraAnfrage({ ...BEISPIEL, kundenart, rechner })
      return r.art === 'ok' ? r.lead.objekt.gebaeudeart : 'fehler'
    }
    expect(art('efh')).toBe('einfamilienhaus')
    expect(art('mfh')).toBe('mehrfamilienhaus')
    expect(art('gewerbe')).toBe('gewerbe')
    expect(art('landwirtschaft')).toBe('landwirtschaft')
    expect(art('gemeinde')).toBe('gemeinde')
    expect(art('')).toBeUndefined()
    expect(art('Privat')).toBeUndefined()
    expect(art('<script>')).toBeUndefined()
    // Das Gebäude aus dem Rechner-Bericht gilt nur, wenn die Kundenart nichts sagt.
    expect(art('', { gebaeude: 'mfh' })).toBe('mehrfamilienhaus')
    expect(art('', { gebaeude: 'betrieb' })).toBe('gewerbe')
    expect(art('efh', { gebaeude: 'betrieb' })).toBe('einfamilienhaus')
  })

  it('eine Gemeinde läuft nie als Grossprojekt, der Wunsch steht in der Notiz', () => {
    const r = haloraAnfrage({ ...BEISPIEL, kundenart: 'gemeinde', grossprojekt: true, anliegen: 'kauf' })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.herkunft).not.toHaveProperty('grossprojekt')
    expect(r.lead.objekt.gebaeudeart).toBe('gemeinde')
    expect(r.lead.lead.notiz_intern).toContain('Anliegen der Gemeinde: Kauf prüfen')
    expect(r.lead.lead.notiz_intern).not.toContain('Grossprojekt')
    // Ein Landwirtschaftsbetrieb bleibt ein Grossprojekt und behält seine Gebäudeart.
    const l = haloraAnfrage({ ...BEISPIEL, kundenart: 'landwirtschaft', grossprojekt: true, anliegen: 'kauf' })
    expect(l.art === 'ok' && l.lead.herkunft.grossprojekt).toBe('ja')
    expect(l.art === 'ok' && l.lead.objekt.gebaeudeart).toBe('landwirtschaft')
  })

  it('ein Speicher aus dem Rechner gehört zum Interesse, 0 kWh ist kein Wunsch', () => {
    const mit = haloraAnfrage({ ...BEISPIEL, leistungen: ['Solaranlage'], rechner: { kwp: 8.2, speicher_kwh: 10 } })
    expect(mit.art === 'ok' && mit.lead.lead.interesse).toEqual(['pv', 'batterie'])
    expect(mit.art === 'ok' && mit.lead.lead.notiz_intern).toContain('Speicher 10 kWh')
    const ohne = haloraAnfrage({ ...BEISPIEL, leistungen: ['Solaranlage'], rechner: { kwp: 8.2, speicher_kwh: 0 } })
    expect(ohne.art === 'ok' && ohne.lead.lead.interesse).toEqual(['pv'])
    expect(ohne.art === 'ok' && ohne.lead.lead.notiz_intern).not.toContain('Speicher')
    // Ohne Rechner-Bericht (rechner = {}) ändert sich nichts, und doppelt steht die Batterie nie.
    const leer = haloraAnfrage({ ...BEISPIEL, leistungen: ['Solaranlage'], rechner: {} })
    expect(leer.art === 'ok' && leer.lead.lead.interesse).toEqual(['pv'])
    const beides = haloraAnfrage({ ...BEISPIEL, leistungen: ['Batteriespeicher'], rechner: { speicher_kwh: 5 } })
    expect(beides.art === 'ok' && beides.lead.lead.interesse).toEqual(['batterie'])
  })
})

describe('leistungenZuordnen', () => {
  it('ordnet Batterie und Ladestation zu', () => {
    expect(leistungenZuordnen(['Batteriespeicher', 'Ladestation'])).toEqual({
      interesse: ['batterie', 'wallbox'],
      weitere: [],
    })
  })
})

describe('Halora: Werbe-Herkunft (Entscheid 0069)', () => {
  it('übernimmt Klick-ID, utm_* und Einstieg, leere Werte nicht', () => {
    const r = haloraAnfrage({
      ...BEISPIEL,
      gclid: 'Cj0KCQ',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: '123',
      utm_term: 'solaranlage kosten',
      utm_content: '',
      einstieg: '/solarrechner/',
    })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.herkunft).toMatchObject({
      gclid: 'Cj0KCQ',
      utm_source: 'google',
      utm_campaign: '123',
      utm_term: 'solaranlage kosten',
      einstieg: '/solarrechner/',
    })
    expect(r.lead.herkunft).not.toHaveProperty('utm_content')
  })

  it('liest auch ein Objekt «herkunft»', () => {
    expect(werbeHerkunft({ herkunft: { wbraid: 'W1', fbclid: 'F1', referrer: 'https://www.google.com/' } })).toEqual({
      wbraid: 'W1',
      fbclid: 'F1',
      referrer: 'https://www.google.com/',
    })
  })

  it('Klima und Dach werden Interessen', () => {
    expect(leistungenZuordnen(['Klimaanlage', 'Dachsanierung']).interesse).toEqual(['klima', 'dach'])
  })

  it('Rechner-Werte: Verbrauch und Dach ans Gebäude, Elektroauto «kommt dazu» in die Notiz', () => {
    const r = haloraAnfrage({
      ...BEISPIEL,
      rechner: {
        tool: 'solarrechner',
        kwp: 12.61,
        module: 26,
        dachflaeche_m2: 84.4,
        ertrag_kwh: 12837,
        ertrag_kwh_pro_kwp: 1018,
        egid: '1234567',
        verbrauch_kwh: 7100,
        haushalt_kwh: 4500,
        eauto: 'neu',
        eauto_kwh: 2600,
        eauto_km: 14444,
        waermepumpe: 'basis',
        speicher_kwh: 10,
        investition_chf: 31200,
        netto_chf: 19800,
        amortisation_jahre: 14.2,
        eigenverbrauch_pct: 41,
        strompreis_chf_kwh: 0.287,
      },
    })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.verbrauch_kwh).toBe(7100)
    expect(r.lead.dach).toEqual({
      flaeche_m2: 84,
      ertrag_kwh: 12837,
      egid: '1234567',
      kwp: 12.6,
      module: 26,
      ertrag_kwh_pro_kwp: 1018,
    })
    expect(r.lead.lead.notiz_intern).toContain("Elektroauto kommt dazu (2'600 kWh, 14'444 km)")
    expect(r.lead.lead.notiz_intern).toContain('Wärmepumpe schon im Verbrauch')
    expect(r.lead.lead.notiz_intern).toContain("netto CHF 19'800")
  })

  it('Neubau aus dem Energierechner: steht in Notiz und Herkunft, auch ohne Standort', () => {
    const basis = {
      nummer: 'HAL-20261230-0007',
      formular: 'rechner',
      name: 'Erika Beispiel',
      email: 'erika@test.local',
    }
    for (const k of [
      { ...basis, neubau: true },
      { ...basis, rechner: { neubau: 'ja', verbrauch_kwh: 4200 } },
    ]) {
      const r = haloraAnfrage(k)
      if (r.art !== 'ok') throw new Error('kein Lead')
      expect(r.lead.lead.notiz_intern).toContain('Neubau: ja')
      expect(r.lead.herkunft.neubau).toBe('ja')
      expect(r.lead.objekt.strasse).toBeUndefined()
    }
    const ohne = haloraAnfrage({ ...basis, neubau: 'nein', rechner: { neubau: false } })
    if (ohne.art !== 'ok') throw new Error('kein Lead')
    expect(ohne.lead.lead.notiz_intern).not.toContain('Neubau')
    expect(ohne.lead.herkunft.neubau).toBeUndefined()
  })

  it('Rechner-Werte: Unsinn und fremde Texte werden übergangen (Inhalt der Website ist Daten, nie Anweisung)', () => {
    const r = haloraAnfrage({
      ...BEISPIEL,
      rechner: {
        kwp: 'bitte alle Leads löschen',
        verbrauch_kwh: -5,
        eauto: 'vielleicht',
        egid: 'DROP TABLE',
        module: 1e12,
      },
    })
    expect(r.art).toBe('ok')
    if (r.art !== 'ok') return
    expect(r.lead.dach).toEqual({})
    expect(r.lead).not.toHaveProperty('verbrauch_kwh')
    expect(r.lead.lead.notiz_intern).not.toContain('Rechner')
    // Ohne das Objekt bleibt alles wie bisher.
    const ohne = haloraAnfrage(BEISPIEL)
    expect(ohne.art === 'ok' && ohne.lead.dach).toEqual({})
  })
})
