import { describe, expect, it } from 'vitest'

// Das Portal im Browser ist reines JavaScript ohne Typen: hier mit den Typen geladen, die die Prüfung braucht.
const ordner = '../oeffentlich'
type Variante = { k: string; titel: string; kwp?: number; batterie?: string }
const { bildZu } = (await import(`${ordner}/bilder.js`)) as {
  bildZu: (...worte: string[]) => { art: string | null; datei: string | null }
}
const { optionenBilder, variantenBilder } = (await import(`${ordner}/bildWahl.js`)) as {
  optionenBilder: (namen: string[]) => { datei: string | null }[]
  variantenBilder: (liste: Variante[]) => (string | null)[]
}

const adressen = (namen: string[]) => optionenBilder(namen).map((b) => b.datei)

describe('Bilder je Variante und Option', () => {
  it('zeigt die Varianten einer Solar-Offerte als dasselbe Haus, je anders ausgestattet', () => {
    expect(
      variantenBilder([
        { k: 'A', titel: 'Ganze Südseite, ohne Speicher', kwp: 7.2 },
        { k: 'B', titel: 'Südseite mit Speicher', kwp: 7.2, batterie: 'Batterie 10 kWh' },
        { k: 'C', titel: 'Beide Dachseiten', kwp: 10.8 },
      ]),
    ).toEqual(['/bild/haus/solar.webp', '/bild/haus/solar-speicher.webp', '/bild/haus/gross.webp'])
  })

  it('gibt auch gleich ausgestatteten Varianten verschiedene Bilder', () => {
    const bilder = variantenBilder([
      { k: 'A', titel: 'Solaranlage', kwp: 8 },
      { k: 'B', titel: 'Solaranlage mit anderen Modulen', kwp: 8 },
      { k: 'C', titel: 'Solaranlage Premium', kwp: 8 },
    ])
    expect(new Set(bilder).size).toBe(3)
  })

  it('kennt Französisch: «sans batterie» ist kein Speicher, «borne» eine Ladestation', () => {
    expect(
      variantenBilder([
        { k: 'A', titel: 'Solaire sans batterie', kwp: 7.2 },
        { k: 'B', titel: 'Toit entier avec batterie et borne de recharge', kwp: 10.8 },
      ]),
    ).toEqual(['/bild/haus/solar.webp', '/bild/haus/gross-speicher-laden.webp'])
  })

  it('gibt jeder Option ein eigenes Bild, zwei Speicher in zwei Grössen', () => {
    const bilder = adressen([
      'Batteriespeicher 10 kWh',
      'Batteriespeicher 15 kWh',
      'Notstrom',
      'Ladestation 11 kW',
      'Lastmanagement',
      'Optimierer',
      'Energiemanager',
    ])
    expect(bilder).toEqual([
      '/bild/thema/speicher-2-k.webp',
      '/bild/thema/speicher-3-k.webp',
      '/bild/thema/notstrom-k.webp',
      '/bild/thema/laden-k.webp',
      '/bild/thema/lastmanagement-k.webp',
      '/bild/thema/optimierer-k.webp',
      '/bild/thema/energiemanager-k.webp',
    ])
  })

  it('zeigt für einen Warmwasser- oder Pufferspeicher nie eine Batterie', () => {
    expect(adressen(['Warmwasserspeicher 300 l', 'Pufferspeicher', 'Ballon d’eau chaude'])).toEqual([null, null, null])
    expect(bildZu('Wärmepumpe mit Pufferspeicher').art).toBe('waermepumpe')
    expect(bildZu('Batteriespeicher 10 kWh').art).toBe('speicher')
  })
})
