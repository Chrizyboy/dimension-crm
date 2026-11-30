/**
 * Lagertabelle lesen (Excel mit den Blättern Artikel, Lagerplätze, Bewegungen, Reservierungen oder je Blatt eine
 * CSV-Datei) und in die Form von `lager_import` bringen. Berechnete Spalten (Bestand, Verfügbar, Reserviert,
 * Lagerwert, Status) werden nicht gelesen, die rechnet das CRM selbst.
 */

type Zelle = string | number | boolean | Date | null | undefined
export type Blatt = readonly (readonly Zelle[])[]

export interface ArtikelZeile {
  artikelnummer: string
  name: string
  lagerplatz: string
  einheit: string
  ekp_rappen: number | null
  mindestmenge: number | null
  kategorie: string
  inventur: number | null
  lieferant: string
  bemerkung: string
}
export interface PlatzZeile {
  code: string
  bereich: string
  beschreibung: string
  hubwagen: string
}
export interface BewegungZeile {
  datum: string | null
  artikelnummer: string
  lagerplatz: string
  auftrag: string
  menge: number | null
  wer: string
  bemerkung: string
}
export interface ReservierungZeile {
  auftrag: string
  artikelnummer: string
  menge: number | null
  datum: string | null
  status: string
}
export interface LagerDaten {
  artikel: ArtikelZeile[]
  plaetze: PlatzZeile[]
  bewegungen: BewegungZeile[]
  reservierungen: ReservierungZeile[]
}
export type BlattArt = keyof LagerDaten

/** Spaltennamen je Blatt (DE/FR), klein, ohne Sonderzeichen. */
const SPALTEN = {
  artikel: {
    artikelnummer: /^(artikel\s*nr|artikelnummer|art\s*nr|no\s*article|ref)/,
    name: /^(bezeichnung|designation|désignation|name|artikel$)/,
    lagerplatz: /^(lagerplatz|platz|emplacement)/,
    einheit: /^(einheit|unite|unité)/,
    ekp: /^(ekp|einkauf|prix\s*d\s*achat|pa\b)/,
    mindestmenge: /^(mindest|stock\s*min|minimum)/,
    kategorie: /^(kategorie|categorie|catégorie)/,
    inventur: /^(inventur|inventaire|menge|quantite|quantité)/,
    lieferant: /^(lieferant|fournisseur)/,
    bemerkung: /^(bemerkung|remarque|notiz|note)/,
  },
  plaetze: {
    code: /^(code|platz|lagerplatz|emplacement)/,
    bereich: /^(bereich|zone|secteur)/,
    beschreibung: /^(beschreibung|description)/,
    hubwagen: /^(hubwagen|transpalette)/,
  },
  bewegungen: {
    datum: /^(datum|date)/,
    artikelnummer: /^(artikel\s*nr|artikelnummer|art\s*nr|no\s*article|ref)/,
    lagerplatz: /^(lagerplatz|platz|emplacement)/,
    auftrag: /^(auftrag|projekt|commande|chantier|projet)/,
    menge: /^(menge|quantit)/,
    wer: /^(wer|qui|person)/,
    bemerkung: /^(bemerkung|remarque|notiz|note)/,
  },
  reservierungen: {
    auftrag: /^(auftrag|projekt|commande|chantier|projet)/,
    artikelnummer: /^(artikel\s*nr|artikelnummer|art\s*nr|no\s*article|ref)/,
    menge: /^(menge|quantit)/,
    datum: /^(datum|date)/,
    status: /^(status|statut|etat|état)/,
  },
} as const

/** Blattnamen (DE/FR); sonst entscheidet die Kopfzeile. */
const BLATTNAMEN: Record<BlattArt, RegExp> = {
  artikel: /^(artikel|articles?)/,
  plaetze: /^(lagerpl|emplacements?|platz)/,
  bewegungen: /^(beweg|mouvements?)/,
  reservierungen: /^(reserv|réserv)/,
}

function sauber(z: Zelle): string {
  return String(z ?? '')
    .toLowerCase()
    .replace(/[._\-/()[\]:+−]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function text(z: Zelle): string {
  if (z instanceof Date) return datum(z) ?? ''
  return String(z ?? '').trim()
}

/** Zahl aus «12'500.50», «12,5», «-3» oder einer Excel-Zahl; leer = null. */
export function zahl(z: Zelle): number | null {
  if (typeof z === 'number') return Number.isFinite(z) ? z : null
  const s = String(z ?? '')
    .replace(/CHF|Fr\.?/gi, '')
    .replace(/[’'\s]/g, '')
    .replace('−', '-')
    .replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Datum als «JJJJ-MM-TT» aus Excel-Datum, «21.10.2026» oder «2026-10-21». */
export function datum(z: Zelle): string | null {
  if (z instanceof Date) return Number.isNaN(z.getTime()) ? null : z.toISOString().slice(0, 10)
  const s = String(z ?? '').trim()
  const ch = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/.exec(s)
  if (ch) {
    const j = (ch[3] ?? '').length === 2 ? `20${ch[3] ?? ''}` : (ch[3] ?? '')
    return `${j}-${(ch[2] ?? '').padStart(2, '0')}-${(ch[1] ?? '').padStart(2, '0')}`
  }
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null
}

/** Spalten eines Blatts nach den Überschriften zuordnen; jede Spalte höchstens einmal. */
function zuordnen(kopf: readonly Zelle[], muster: Record<string, RegExp>): Record<string, number> {
  const z: Record<string, number> = {}
  const vergeben = new Set<number>()
  for (const [feld, re] of Object.entries(muster)) {
    const i = kopf.findIndex((k, j) => !vergeben.has(j) && re.test(sauber(k)))
    if (i >= 0) {
      z[feld] = i
      vergeben.add(i)
    }
  }
  return z
}

/** Welche Art Blatt? Zuerst der Name, sonst die Kopfzeile (Pflichtspalten erkannt). */
export function blattArt(name: string, kopf: readonly Zelle[]): BlattArt | null {
  const n = sauber(name)
  for (const art of Object.keys(BLATTNAMEN) as BlattArt[]) if (BLATTNAMEN[art].test(n)) return art
  const hat = (art: BlattArt, felder: string[]) => felder.every((f) => f in zuordnen(kopf, SPALTEN[art]))
  if (hat('reservierungen', ['auftrag', 'artikelnummer', 'menge', 'status'])) return 'reservierungen'
  if (hat('bewegungen', ['datum', 'artikelnummer', 'menge'])) return 'bewegungen'
  if (hat('artikel', ['artikelnummer', 'name'])) return 'artikel'
  if (hat('plaetze', ['code', 'bereich'])) return 'plaetze'
  return null
}

/** Kopfzeile: die erste der ersten 10 Zeilen, in der mindestens zwei Spalten erkannt werden. */
function kopfzeile(blatt: Blatt, art: BlattArt): number {
  for (let i = 0; i < Math.min(10, blatt.length); i++) {
    if (Object.keys(zuordnen(blatt[i] ?? [], SPALTEN[art])).length >= 2) return i
  }
  return 0
}

/** Ein Blatt lesen; leere Zeilen fallen weg. */
export function leseBlatt(art: BlattArt, blatt: Blatt): LagerDaten[BlattArt] {
  const k = kopfzeile(blatt, art)
  const z = zuordnen(blatt[k] ?? [], SPALTEN[art])
  const zellen = blatt.slice(k + 1).filter((r) => r.some((c) => text(c) !== ''))
  const w = (r: readonly Zelle[], f: string): Zelle => (z[f] === undefined ? undefined : r[z[f]])
  switch (art) {
    case 'artikel':
      return zellen
        .map((r) => {
          const ekp = zahl(w(r, 'ekp'))
          return {
            artikelnummer: text(w(r, 'artikelnummer')),
            name: text(w(r, 'name')),
            lagerplatz: text(w(r, 'lagerplatz')).toUpperCase(),
            einheit: text(w(r, 'einheit')),
            ekp_rappen: ekp === null ? null : Math.round(ekp * 100),
            mindestmenge: zahl(w(r, 'mindestmenge')),
            kategorie: text(w(r, 'kategorie')),
            inventur: zahl(w(r, 'inventur')),
            lieferant: text(w(r, 'lieferant')),
            bemerkung: text(w(r, 'bemerkung')),
          }
        })
        .filter((a) => a.artikelnummer || a.name)
    case 'plaetze':
      return zellen
        .map((r) => ({
          code: text(w(r, 'code')).toUpperCase(),
          bereich: text(w(r, 'bereich')),
          beschreibung: text(w(r, 'beschreibung')),
          hubwagen: text(w(r, 'hubwagen')),
        }))
        .filter((p) => p.code)
    case 'bewegungen':
      return zellen
        .map((r) => ({
          datum: datum(w(r, 'datum')),
          artikelnummer: text(w(r, 'artikelnummer')),
          lagerplatz: text(w(r, 'lagerplatz')).toUpperCase(),
          auftrag: text(w(r, 'auftrag')),
          menge: zahl(w(r, 'menge')),
          wer: text(w(r, 'wer')),
          bemerkung: text(w(r, 'bemerkung')),
        }))
        .filter((b) => b.artikelnummer && b.menge)
    case 'reservierungen':
      return zellen
        .map((r) => ({
          auftrag: text(w(r, 'auftrag')),
          artikelnummer: text(w(r, 'artikelnummer')),
          menge: zahl(w(r, 'menge')),
          datum: datum(w(r, 'datum')),
          status: text(w(r, 'status')).toLowerCase() || 'geplant',
        }))
        .filter((x) => x.artikelnummer && x.menge)
  }
}

/** Alle Blätter (Excel) oder Dateien (CSV) zusammenführen. Unbekannte Blätter werden übersprungen. */
export function leseLagerdaten(blaetter: { name: string; daten: Blatt }[]): LagerDaten {
  const aus: LagerDaten = { artikel: [], plaetze: [], bewegungen: [], reservierungen: [] }
  for (const b of blaetter) {
    const kopf = b.daten.slice(0, 10).find((r) => r.some((c) => text(c) !== '')) ?? []
    const art = blattArt(b.name, kopf)
    if (!art) continue
    ;(aus[art] as unknown[]).push(...leseBlatt(art, b.daten))
  }
  return aus
}
