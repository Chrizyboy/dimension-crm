import i18n from 'i18next'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import de from '@/i18n/de.json'
import fr from '@/i18n/fr.json'
import { rechneRichtofferte, type RoEingabe } from '../lib/richtofferte'
import { RICHTOFFERTE_PREISE, RICHTOFFERTE_REGELN } from '../lib/richtoffertePreise'
import type { RichtofferteAbsender, RichtofferteGrundlage } from './richtofferte'
import { richtoffertePdf } from './richtoffertePdf'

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
          },
          t,
        )
        const doc = await PDFDocument.load(bytes)
        expect(doc.getPageCount()).toBe(2)
      }
  })
})
