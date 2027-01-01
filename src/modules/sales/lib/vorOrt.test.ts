import { describe, expect, it } from 'vitest'
import {
  feldWert,
  mitFeld,
  startBereiche,
  vorOrtEinstellung,
  vorOrtPunkte,
  vorOrtStand,
  type VorOrtDaten,
} from './vorOrt'
import { netzStand, startDaten, tagIn } from './vorOrtAbgleich'
import { VOR_ORT_STANDARD as E } from './vorOrtStandard'
import { offenePunkte, uebergabeText, uebergabeZeilen } from './vorOrtUebergabe'
import { vorOrtTermine } from './vorOrtTermine'
import type { Geschaeft } from '../types'

describe('Vor-Ort-Checkliste', () => {
  it('liest und schreibt die alten Felder oben, neue unter «werte»', () => {
    let d: VorOrtDaten = { flaeche: '40' }
    d = mitFeld(d, 'neigung', '30')
    d = mitFeld(d, 'baujahr', '1975')
    expect(d).toEqual({ flaeche: '40', neigung: '30', werte: { baujahr: '1975' } })
    expect(feldWert(d, 'baujahr')).toBe('1975')
    expect(feldWert(null, 'flaeche')).toBe('')
  })

  it('schlägt die Bereiche aus dem Interesse vor, gewählte gewinnen', () => {
    expect(startBereiche(null, ['waermepumpe', 'wallbox'], E)).toEqual(['waermepumpe'])
    expect(startBereiche(null, [], E)).toEqual(['pv'])
    expect(startBereiche({ bereiche: ['dach', 'erfunden'] }, ['pv'], E)).toEqual(['dach'])
  })

  it('zählt gemeinsame Punkte nur einmal und freiwillige gar nicht', () => {
    const solar = vorOrtPunkte({}, ['pv'], [], E)
    const beide = vorOrtPunkte({}, ['pv', 'dach'], [], E)
    // Dach bringt Dachform, Unterdach, Dämmung, Gerüst, «PV später», bei Solar «Dach vorher sanieren?» und zwei
    // Fotos dazu; Fläche, Dachflächen, Material, Zustand und Dachfoto hat Solar schon.
    expect(beide.length - solar.length).toBe(8)
    expect(solar.some((p) => p.schluessel === 'notiz')).toBe(false)
    expect(vorOrtPunkte({}, ['waermepumpe'], [], E).some((p) => p.schluessel === 'tank')).toBe(false)
  })

  it('ein Foto im passenden Ordner erledigt den Punkt', () => {
    const p = vorOrtPunkte({ flaeche: '40' }, ['pv'], ['besichtigung_zaehler', 'anderes'], E)
    expect(p.find((x) => x.schluessel === 'zaehler')?.erledigt).toBe(true)
    expect(p.find((x) => x.schluessel === 'flaeche')?.erledigt).toBe(true)
    expect(p.find((x) => x.schluessel === 'verteilung')?.erledigt).toBe(false)
    expect(vorOrtStand(p).text).toBe(`2/${String(p.length)}`)
  })

  it('eine Einstellung aus der Datenbank ersetzt nur gültige Teile', () => {
    expect(vorOrtEinstellung(null, E)).toBe(E)
    const eigen = { schluessel: 'pv', text: { de: 'PV', fr: 'PV' }, felder: [], fotos: [] }
    expect(vorOrtEinstellung({ bereiche: [eigen] }, E).bereiche).toEqual([eigen])
    expect(vorOrtEinstellung({ bereiche: [{ falsch: 1 }] }, E).bereiche).toBe(E.bereiche)
  })
})

describe('Checkliste denkt mit', () => {
  const schluessel = (d: VorOrtDaten, b: string[]) => vorOrtPunkte(d, b, [], E).map((p) => p.schluessel)

  it('Sicherheits-Teil (Asbest) nur bei Baujahr vor 1990 oder Eternit', () => {
    expect(schluessel({}, ['pv'])).not.toContain('asbest')
    expect(schluessel({ werte: { baujahr: '1975' } }, ['pv'])).toContain('asbest')
    expect(schluessel({ werte: { baujahr: '2005' } }, ['pv'])).not.toContain('asbest')
    expect(schluessel({ material: 'eternit' }, ['pv'])).toContain('asbest')
  })

  it('Tank nur bei Öl, Sicherung in Ampere nur, wenn ablesbar', () => {
    expect(schluessel({}, ['waermepumpe'])).not.toContain('tank')
    expect(schluessel({ werte: { heizung_heute: 'oel' } }, ['waermepumpe'])).toContain('tank')
    expect(schluessel({}, ['pv'])).not.toContain('anschluss')
    expect(schluessel({ werte: { sicherung: 'ersichtlich' } }, ['pv'])).toContain('anschluss')
    expect(schluessel({ werte: { sicherung: 'unbekannt' } }, ['pv'])).not.toContain('anschluss')
  })

  it('Kombinationen: WP-Verbrauch nur mit Wärmepumpe, Mehrfamilienhaus-Teil nur beim MFH', () => {
    expect(schluessel({}, ['pv'])).not.toContain('verbrauch_wp')
    expect(schluessel({}, ['pv', 'waermepumpe'])).toContain('verbrauch_wp')
    expect(schluessel({ werte: { objektart: 'stwe' } }, ['pv'])).toContain('verwaltung')
  })

  it('Fotos im Haus: ohne Freigabe freiwillig, Wohnräume nur mit voller Freigabe', () => {
    const fotos = (d: VorOrtDaten, b: string[]) =>
      vorOrtPunkte(d, b, [], E)
        .filter((p) => p.art === 'foto')
        .map((p) => p.schluessel)
    expect(fotos({ werte: { fotofreigabe: 'nein' } }, ['pv'])).not.toContain('zaehler')
    expect(fotos({ werte: { fotofreigabe: 'technik' } }, ['klima'])).not.toContain('raeume')
    expect(fotos({ werte: { fotofreigabe: 'ja' } }, ['klima'])).toContain('raeume')
  })

  it('«Foto geht nicht» mit Grund erledigt den Punkt, bleibt aber für Andy offen', () => {
    const d: VorOrtDaten = { fotoOhne: { verteilung: 'Verschlossen' }, werte: { sicherung: 'unbekannt' } }
    expect(vorOrtPunkte(d, ['pv'], [], E).find((p) => p.schluessel === 'verteilung')?.erledigt).toBe(true)
    const offen = offenePunkte(d, ['pv'], [], E, 'de')
    expect(offen.find((p) => p.schluessel === 'verteilung')).toEqual({
      schluessel: 'verteilung',
      art: 'ohne_foto',
      text: 'Elektroverteilung (Sicherungskasten): Verschlossen',
    })
    expect(offen.some((p) => p.art === 'abklaeren' && p.schluessel === 'sicherung')).toBe(true)
  })
})

describe('Fotos je Bereich', () => {
  const fotosVon = (bereiche: string[]) =>
    vorOrtPunkte({ werte: { fotofreigabe: 'ja' } }, bereiche, [], E)
      .filter((p) => p.art === 'foto')
      .map((p) => `${p.teil}:${p.schluessel}`)

  it('Elektroverteilung bei Solar, Wärmepumpe und Klima, aber nur einmal', () => {
    expect(fotosVon(['klima'])).toContain('klima:verteilung')
    expect(fotosVon(['waermepumpe'])).toContain('waermepumpe:verteilung')
    expect(fotosVon(['pv', 'waermepumpe', 'klima']).filter((f) => f.endsWith(':verteilung'))).toEqual(['pv:verteilung'])
  })

  it('Dachstuhl bei Solar, Warmwasserspeicher und Zähler bei der Wärmepumpe', () => {
    expect(fotosVon(['pv'])).toContain('pv:dachstuhl')
    expect(fotosVon(['waermepumpe'])).toEqual(expect.arrayContaining(['waermepumpe:boiler', 'waermepumpe:zaehler']))
  })
})

describe('Übergabe an den Innendienst', () => {
  const d: VorOrtDaten = {
    verbrauch: '6800',
    werte: {
      varianten: 'A ohne, B mit Batterie',
      heizung_verbrauch: '1950',
      heizung_einheit: 'liter',
      finanzierung: 'eigen',
    },
  }
  it('zeigt Auswahl als Text und Zahlen mit Einheit', () => {
    const z = uebergabeZeilen(d, ['pv', 'waermepumpe'], E, 'de')
    expect(z.find((x) => x.schluessel === 'verbrauch')?.wert).toBe('6800 kWh/Jahr')
    expect(z.find((x) => x.schluessel === 'heizung_verbrauch')?.wert).toBe('1950 Liter')
    expect(z.find((x) => x.schluessel === 'finanzierung')?.wert).toBe('Eigenmittel')
    expect(z.some((x) => x.schluessel === 'heizung_einheit')).toBe(false)
  })
  it('Text für Eturnity mit Kopf, Angaben und offenen Punkten', () => {
    const text = uebergabeText(
      {
        name: 'Familie Muster',
        adresse: 'Musterweg 1, 5630 Muri',
        bereiche: 'Solar',
        ergebnis: 'Offertbereit',
        offenTitel: 'Noch offen',
      },
      d,
      ['pv'],
      [],
      E,
      'de',
    )
    expect(text.startsWith('Familie Muster, Musterweg 1, 5630 Muri\nSolar · Offertbereit')).toBe(true)
    expect(text).toContain('Was sollen wir offerieren?: A ohne, B mit Batterie')
    expect(text).toContain('Noch offen:')
  })
})

describe('Ohne Netz', () => {
  it('die Kopie im Gerät gilt nur, wenn sie neuer ist', () => {
    const alt = { daten: { notiz: 'Gerät', geaendert: '2027-01-05T10:00:00Z' }, uebertragen: false }
    expect(startDaten(alt, { notiz: 'DB', geaendert: '2027-01-05T09:00:00Z' })).toEqual({
      daten: alt.daten,
      offen: true,
    })
    expect(startDaten(alt, { notiz: 'DB', geaendert: '2027-01-05T11:00:00Z' }).daten.notiz).toBe('DB')
    expect(startDaten(undefined, null)).toEqual({ daten: {}, offen: false })
  })
  it('Leiste: Fehler zuerst, «übertragen» nur ohne Wartendes', () => {
    expect(netzStand({ online: true, datenOffen: false, fotos: 0, fehler: 0 })).toBe('uebertragen')
    expect(netzStand({ online: false, datenOffen: true, fotos: 0, fehler: 0 })).toBe('offline')
    expect(netzStand({ online: true, datenOffen: false, fotos: 2, fehler: 0 })).toBe('geraet')
    expect(netzStand({ online: true, datenOffen: false, fotos: 2, fehler: 1 })).toBe('fehler')
  })
  it('Fälligkeit in Tagen', () => {
    expect(tagIn(2, new Date('2027-01-05T12:00:00Z'))).toBe('2027-01-07')
  })
})

describe('Termine für die Kachel «Vor Ort»', () => {
  const g = (id: string, terminAm: string, terminPersonId = 'andere', stand = 'termin') =>
    ({ id, verkaufschanceId: id, stand, terminAm, terminPersonId }) as unknown as Geschaeft
  const jetzt = new Date(2027, 0, 5, 8, 0)
  it('heute eigene zuerst, dann nach Zeit; ohne Termin heute die nächsten 7 Tage', () => {
    const liste = [
      g('a', new Date(2027, 0, 5, 14, 0).toISOString()),
      g('b', new Date(2027, 0, 5, 16, 0).toISOString(), 'ich'),
      g('c', new Date(2027, 0, 5, 9, 0).toISOString(), 'andere', 'offerte'),
      g('d', new Date(2027, 0, 9, 9, 0).toISOString()),
      g('e', new Date(2027, 0, 20, 9, 0).toISOString()),
    ]
    const r = vorOrtTermine(liste, 'ich', jetzt)
    expect(r.heute.map((x) => x.id)).toEqual(['b', 'a'])
    expect(r.spaeter.map((x) => x.id)).toEqual(['d'])
  })
})
