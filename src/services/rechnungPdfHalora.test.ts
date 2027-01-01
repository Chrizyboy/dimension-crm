import i18n from 'i18next'
import { beforeAll, describe, expect, it } from 'vitest'
import de from '@/i18n/de.json'
import fr from '@/i18n/fr.json'
import type { RechnungVoll } from '@/types/rechnung'
import { schriftenIm, stubOhneDateien, stubSchrift } from '@/test/haloraSchrift'
import { rechnungPdf } from './rechnungPdf'

/** Erfundene Akontorechnung der Halora Energie AG (keine echten Kundendaten, Test-IBAN). */
const HALORA_RECHNUNG = {
  id: 'r1',
  nummer: 'AK-200999-1',
  art: 'anzahlung',
  status: 'gestellt',
  titel: 'Akonto Werkvertrag 200999',
  datum: '2026-12-30',
  faellig_am: '2027-01-09',
  sprache: 'de',
  inkl_mwst: false,
  netto_rappen: 1424607,
  mwst_rappen: 115393,
  total_rappen: 1540000,
  bezahlt_rappen: 0,
  offen_rappen: 1540000,
  mahnstufe: 0,
  gemahnt_am: null,
  mahnfrist: null,
  kunde: 'Hans Muster',
  kundennummer: 9999,
  projekt_nummer: '200999',
  projekt_titel: 'Photovoltaikanlage Musterweg 3, 5630 Muri',
  kunden_referenz: null,
  mwst_satz: 8.1,
  positionen: [
    {
      text: '1. Rate 40 % bei Vertragsabschluss gemäss Werkvertrag Nr. 200999 (Werklohn CHF 38’500.00 inkl. MWST)',
      menge: 1,
      einheit: 'pauschal',
      preis_rappen: 1424607,
    },
  ],
  firma_daten: {
    id: 'f1',
    kuerzel: 'halora',
    name: 'Halora Energie AG',
    strasse: 'Aarauerstrasse 7',
    plz: '5630',
    ort: 'Muri AG',
    sprache: 'de',
    mwst_nr: null,
    uid_nr: null,
    iban: 'CH9300762011623852957',
    bank: 'Beispielbank',
    telefon: '+41 56 675 87 45',
    email: 'info@halora.ch',
    zahlungsfrist_tage: 10,
    mandant: 'halora',
  },
  empfaenger: {
    name: 'Hans Muster',
    zusatz: null,
    anrede: 'Herr',
    strasse: 'Musterweg 3',
    plz: '5630',
    ort: 'Muri',
    email: 'hans.muster@example.ch',
  },
  zahlungen: [],
} as unknown as RechnungVoll

beforeAll(async () => {
  await i18n.init({ lng: 'de', resources: { de: { translation: de }, fr: { translation: fr } } })
})

describe('Rechnung auf dem Halora-Briefblatt', () => {
  it('Halora: eine Seite mit eingebetteter Schrift Outfit und QR-Zahlteil', async () => {
    stubSchrift()
    const { PDFDocument } = await import('pdf-lib')
    for (const sprache of ['de', 'fr'] as const) {
      const bytes = await rechnungPdf({ ...HALORA_RECHNUNG, sprache }, i18n.getFixedT(sprache))
      const doc = await PDFDocument.load(bytes)
      expect(doc.getPageCount()).toBe(1)
      expect(doc.getAuthor()).toBe('Halora Energie AG')
      expect(await schriftenIm(bytes)).toContain('Outfit')
    }
  })

  it('ohne Schrift-Dateien bleibt das PDF gültig (Helvetica)', async () => {
    stubOhneDateien()
    const bytes = await rechnungPdf(HALORA_RECHNUNG, i18n.getFixedT('de'), 2)
    expect(await schriftenIm(bytes)).not.toContain('Outfit')
  })

  it('viele Positionen mit Menge: der Zahlteil kommt auf eine eigene Seite', async () => {
    stubSchrift()
    const { PDFDocument } = await import('pdf-lib')
    const positionen = Array.from({ length: 30 }, (_, i) => ({
      text: `Position ${String(i + 1)}`,
      menge: 2,
      einheit: 'Stk',
      preis_rappen: 1000,
    }))
    const bytes = await rechnungPdf({ ...HALORA_RECHNUNG, positionen }, i18n.getFixedT('de'))
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2)
  })

  it('Firma eines anderen Mandats behält das bisherige Blatt', async () => {
    stubOhneDateien()
    const dimension = { ...HALORA_RECHNUNG.firma_daten, name: 'Dimension Solaire GmbH', mandant: 'dimension' }
    const bytes = await rechnungPdf({ ...HALORA_RECHNUNG, firma_daten: dimension }, i18n.getFixedT('de'))
    expect(await schriftenIm(bytes)).not.toContain('Outfit')
  })
})
