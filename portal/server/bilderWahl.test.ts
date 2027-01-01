import { describe, expect, it } from 'vitest'

// Das Portal im Browser ist reines JavaScript ohne Typen: hier mit den Typen geladen, die die Prüfung braucht.
const ordner = '../oeffentlich'
type Variante = { k: string; titel: string; kwp?: number; batterie?: string }
const { bildZu } = (await import(`${ordner}/bilder.js`)) as {
  bildZu: (...worte: string[]) => { art: string | null; datei: string | null; gross: string | null; wuensche: string[] }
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
    expect(adressen(['Warmwasserspeicher 300 l', 'Pufferspeicher', 'Ballon d’eau chaude'])).toEqual([
      '/bild/thema/warmwasser-k.webp',
      '/bild/thema/puffer-k.webp',
      // Dasselbe noch einmal: kein Bild zweimal, also das Bild des Gewerks.
      '/bild/thema/waermepumpe-k.webp',
    ])
    expect(bildZu('Wärmepumpe mit Pufferspeicher').art).toBe('waermepumpe')
    expect(bildZu('Batteriespeicher 10 kWh').art).toBe('speicher')
  })

  it('zeigt Varianten einer Wärmepumpe je mit ihrer Bauart', () => {
    expect(
      variantenBilder([
        { k: 'A', titel: 'Luft-Wasser-Wärmepumpe, aussen aufgestellt' },
        { k: 'B', titel: 'Luft-Wasser-Wärmepumpe, innen aufgestellt' },
        { k: 'C', titel: 'Sole-Wasser-Wärmepumpe mit Erdsonde' },
      ]),
    ).toEqual(['/bild/thema/wp-aussen.webp', '/bild/thema/wp-innen.webp', '/bild/thema/wp-erdsonde.webp'])
  })

  it('gibt gleich benannten Varianten von Wärmepumpe, Klima und Dach verschiedene Bilder', () => {
    expect(
      variantenBilder([
        { k: 'A', titel: 'Wärmepumpe 8 kW' },
        { k: 'B', titel: 'Wärmepumpe 8 kW mit Warmwasserspeicher' },
        { k: 'C', titel: 'Wärmepumpe 10 kW mit Pufferspeicher' },
      ]),
    ).toEqual(['/bild/thema/waermepumpe.webp', '/bild/thema/warmwasser.webp', '/bild/thema/puffer.webp'])
    for (const titel of ['Klimaanlage', 'Dachsanierung', 'Pompe à chaleur'])
      expect(new Set(variantenBilder(['A', 'B', 'C'].map((k) => ({ k, titel: `${titel} ${k}` })))).size).toBe(3)
  })

  it('kennt die Bauarten der Klimaanlage und des Dachs, deutsch und französisch', () => {
    const gross = (name: string) => bildZu(name).gross
    expect(gross('Klimaanlage Wandgerät')).toBe('/bild/thema/klima-wand.webp')
    expect(gross('Klima Truhengerät')).toBe('/bild/thema/klima-truhe.webp')
    expect(gross('Klimaanlage Deckenkassette')).toBe('/bild/thema/klima-kassette.webp')
    expect(gross('Multi-Split für 3 Räume')).toBe('/bild/thema/klima-multi.webp')
    expect(gross('Climatisation, unité extérieure')).toBe('/bild/thema/klima-aussen.webp')
    expect(gross('Flachdach sanieren')).toBe('/bild/thema/dach-flach.webp')
    expect(gross('Toiture : nouvelles tuiles')).toBe('/bild/thema/dach-ziegel.webp')
    expect(gross('Pompe à chaleur géothermique')).toBe('/bild/thema/wp-erdsonde.webp')
  })

  it('zeigt Zubehör nur, wenn es die Hauptsache ist', () => {
    expect(
      adressen(['Dachfenster', 'Dachdämmung', 'Spenglerarbeiten', 'Gerüst', 'Rückbau Ölheizung', 'Heizungsregelung']),
    ).toEqual([
      '/bild/thema/dach-fenster-k.webp',
      '/bild/thema/dach-daemmung-k.webp',
      '/bild/thema/dach-spengler-k.webp',
      '/bild/thema/dach-geruest-k.webp',
      '/bild/thema/rueckbau-k.webp',
      '/bild/thema/regelung-k.webp',
    ])
    expect(bildZu('Dachsanierung mit Dachfenster').gross).toBe('/bild/thema/dach-ziegel.webp')
    expect(bildZu('Wärmepumpe mit Pufferspeicher').gross).toBe('/bild/thema/waermepumpe.webp')
    // «ohne Warmwasserspeicher» rückt das Bild des Speichers nicht nach vorn.
    expect(bildZu('Wärmepumpe ohne Warmwasserspeicher').wuensche.slice(0, 2)).toEqual([
      '/bild/thema/waermepumpe.webp',
      '/bild/thema/wp-aussen.webp',
    ])
  })

  it('lässt Solar, Speicher und Ladestation, wie sie waren', () => {
    expect(bildZu('Solaranlage inkl. Gerüst').art).toBe('solar')
    expect(bildZu('Kabelrinne').datei).toBeNull()
    expect(bildZu('Wandkonsole').datei).toBeNull()
    expect(bildZu('Sigenergy SigenStor 10 kWh').datei).toBe('/bild/produkt/sigenergy-speicher.webp')
  })
})
