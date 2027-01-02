import i18n from 'i18next'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import de from '@/i18n/de.json'
import fr from '@/i18n/fr.json'
import { rechneRichtofferte, type RoEingabe } from '../lib/richtofferte'
import { RICHTOFFERTE_PREISE, RICHTOFFERTE_REGELN } from '../lib/richtoffertePreise'
import type { RichtofferteAbsender, RichtofferteGrundlage } from './richtofferte'
import { richtoffertePdf, strassenKey } from './richtoffertePdf'
import { titelbild } from './richtoffertePdfBausteine'

// Bilder in public/richtofferte, damit jede Auswahl ein Titelbild findet.
const BILDER = Object.keys(import.meta.glob('/public/richtofferte/*.jpg'))

// Referenzfall Fässler (Übergabe «Richtofferten Halora»), Absender erfunden.
const KUNDE: RichtofferteGrundlage = {
  name: 'Beat Muster',
  email: null,
  strasse: 'Beispielweg 3',
  plz: '4500',
  ort: 'Solothurn',
  sprache: 'de',
  verbrauchKwh: 29_000,
  gebaeudeart: 'mehrfamilienhaus',
  interesse: ['pv', 'batterie', 'wallbox'],
  flaecheM2: 137,
  ertragKwh: 25_115,
  heizung: null,
}
const ABSENDER: RichtofferteAbsender = {
  mandant: 'halora',
  firma: 'Halora Energie',
  strasse: 'Beispielweg 1',
  plz: '5630',
  ort: 'Muri AG',
  telefon: '+41 56 000 00 00',
  email: 'info@example.test',
  person: 'Test Person',
  personTelefon: '+41 79 000 00 00',
}
const EINGABE: RoEingabe = {
  system: 'aufdach',
  flaecheM2: 137,
  ertragKwh: 25_115,
  verbrauchKwh: 29_000,
  gebaeude: 'mfh',
  ziegeldach: true,
  waermepumpe: true,
  module: null,
  solar: true,
  speicher: true,
  speicherModule: null,
  ladestation: true,
  ladestationMeter: 15,
  klima: true,
  wp: 'keine',
  dach: 'keine',
  dachM2: null,
  varianten: true,
  weitere: [],
  mwstProzent: 8.1,
}

beforeAll(async () => {
  await i18n.init({ lng: 'de', resources: { de: { translation: de }, fr: { translation: fr } } })
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })))
})

describe('richtoffertePdf', () => {
  it('baut zwei Seiten auf Deutsch und Französisch, für beide Mandate', async () => {
    const { PDFDocument } = await import('pdf-lib')
    const ergebnis = rechneRichtofferte(EINGABE, RICHTOFFERTE_PREISE, RICHTOFFERTE_REGELN)
    for (const sprache of ['de', 'fr'] as const)
      for (const mandant of ['halora', 'dimension'] as const) {
        const t = i18n.getFixedT(sprache)
        const bytes = await richtoffertePdf(
          {
            nummer: '200099',
            datum: new Date(2026, 11, 27),
            kunde: { ...KUNDE, sprache },
            absender: { ...ABSENDER, mandant },
            ergebnis,
            mwstProzent: 8.1,
            unabhaengigkeit: '~30–35 %',
            annahmen: ergebnis.annahmen.map((a) => t(a.k, a.w ?? {})),
            kicker: ['Photovoltaik', 'Batteriespeicher'],
            terminAb: '11.01.2027',
            auswahl: { solar: true, waermepumpe: false, ladestation: true },
          },
          t,
        )
        const doc = await PDFDocument.load(bytes)
        expect(doc.getPageCount()).toBe(2)
      }
  })
})

describe('titelbild', () => {
  it('nimmt das Bild der Auswahl wie der Rechner auf halora.ch', () => {
    expect(titelbild({ solar: true, waermepumpe: false, ladestation: false })).toBe(
      './richtofferte/titel-solaranlage.jpg',
    )
    expect(titelbild({ solar: true, waermepumpe: true, ladestation: true })).toBe(
      './richtofferte/titel-solaranlage-waermepumpe-ladestation.jpg',
    )
    expect(titelbild({ solar: false, waermepumpe: true, ladestation: true })).toBe(
      './richtofferte/titel-waermepumpe-ladestation.jpg',
    )
    expect(titelbild({ solar: false, waermepumpe: false, ladestation: false })).toBe('./richtofferte/dach.jpg')
  })
  it('hat für jede Auswahl ein Bild', () => {
    for (const s of [false, true])
      for (const w of [false, true])
        for (const l of [false, true]) {
          const pfad = titelbild({ solar: s, waermepumpe: w, ladestation: l }).replace('./', '/public/')
          expect(BILDER, pfad).toContain(pfad)
        }
  })
})

describe('strassenKey (Prüfrunde 6, Kundin N6)', () => {
  it('wählt an der / am / ohne Vorwort', () => {
    expect(strassenKey('Bahnhofstrasse 5', 'de')).toBe('headline')
    expect(strassenKey('Kirchweg 5', 'de')).toBe('headlineAm')
    expect(strassenKey('Dorfplatz 1', 'de')).toBe('headlineAm')
    expect(strassenKey('Im Moos 3', 'de')).toBe('headlineOhne')
    expect(strassenKey('Chemin des Vignes 2', 'fr')).toBe('headlineAm')
    expect(strassenKey('Rue de Vevey 10', 'fr')).toBe('headline')
  })
})

describe('Foto des Beraters (Chris 2.1.2027)', () => {
  it('baut das PDF mit Foto, und ohne gültiges Foto ohne', async () => {
    const { PDFDocument } = await import('pdf-lib')
    const ergebnis = rechneRichtofferte(EINGABE, RICHTOFFERTE_PREISE, RICHTOFFERTE_REGELN)
    const t = i18n.getFixedT('de')
    for (const personFoto of ['data:image/jpeg;base64,kaputt', null]) {
      const bytes = await richtoffertePdf(
        {
          nummer: '200098',
          datum: new Date(2027, 0, 2),
          kunde: KUNDE,
          absender: { ...ABSENDER, personFoto },
          ergebnis,
          mwstProzent: 8.1,
          unabhaengigkeit: '',
          annahmen: [],
          kicker: ['Photovoltaik'],
          terminAb: null,
          auswahl: { solar: true, waermepumpe: false, ladestation: false },
        },
        t,
      )
      expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2)
    }
  })
})
