/** Fachliche Typen des Moduls «Offerten». */

/**
 * Die Reiter des Bereichs: Arbeitsvorrat (Board vom Termin bis zum Auftrag, Entscheid 0046) und die Listen aus V233
 * (Neue Offerten · Offerten Muri · Offerten Bulle · Nachfassen · PDF-Import).
 */
export type OffertAnsicht = 'vorrat' | 'eingang' | 'muri' | 'bulle' | 'nachfassen' | 'auswertung' | 'import'

export const OFFERT_ANSICHTEN: readonly OffertAnsicht[] = [
  'vorrat',
  'eingang',
  'muri',
  'bulle',
  'nachfassen',
  'auswertung',
  'import',
]

/**
 * Reiter wie im alten CRM V234 (Chris 03.12.2026): Neue Offerten · Offerten Bulle · Offerten Muri · Nachfassen.
 * Arbeitsvorrat und Auswertung sind ausgeblendet (über Links erreichbar), den PDF-Import öffnet ein Knopf in den
 * Listen Muri/Bulle wie in V234.
 */
export const OFFERT_REITER_V234: readonly OffertAnsicht[] = ['eingang', 'bulle', 'muri', 'nachfassen']

/** Spalten des Arbeitsvorrats, in der Reihenfolge des Ablaufs. */
export type OffertPhase = 'zu_offerieren' | 'planung' | 'pruefen' | 'offeriert' | 'verhandlung' | 'gewonnen'

export const OFFERT_PHASEN: readonly OffertPhase[] = [
  'zu_offerieren',
  'planung',
  'pruefen',
  'offeriert',
  'verhandlung',
  'gewonnen',
]

/** Ergebnis beim Nachfassen (Datenbank `offerte_nachfassen`). */
export type NachfassErgebnis =
  'nicht_erreicht' | 'vergleicht' | 'interessiert' | 'neue_version' | 'spaeter' | 'ruht' | 'ja' | 'nein'

/** Eine Variante der Offerte (A/B/C), der Kunde wählt eine. */
export interface OffertVariante {
  k: string
  titel: string | null
  betragRappen: number | null
  kwp: number | null
  batterie: string | null
  text: string | null
  /** Woher die Variante kommt (Chris 1.1.2027): Richtofferte gerechnet, Eturnity-PDF oder von Hand. */
  quelle?: 'richtofferte' | 'eturnity' | 'hand' | null
  /** Richtofferte: «Ihre Investition» (inkl. MWST, nach Förderung) und Bandbreite wie im PDF, in Rappen. */
  investitionRappen?: number | null
  vonRappen?: number | null
  bisRappen?: number | null
  /** PDF dieser Variante (Tabelle `dokumente`), bei Eturnity-Varianten. */
  dokumentId?: string | null
  /** Stückliste dieser Variante in der Form der Datenbank; wird bei der Wahl zur Stückliste der Offerte. */
  stueckliste?: unknown
}

/** Einstellungen der Offerten (einstellungen.offerten, nur Administration ändert). */
export interface OffertEinstellungen {
  gueltigTage: number
  zielArbeitstage: number
  nachfassPlan: number[]
  freigabe: { aktiv: boolean; rabattAb: number; margeUnter: number; durch: string[] }
  unterlagen: { id: string; de: string; fr: string }[]
}

/** Status in «Neue Offerten» (Innendienst, V72/V76/V84). */
export type EingangStatus = 'neu' | 'bearbeitung' | 'rueckfrage' | 'pruefung' | 'offeriert'

export const EINGANG_STATUS: readonly EingangStatus[] = ['neu', 'bearbeitung', 'rueckfrage', 'pruefung', 'offeriert']

/** Ein Lead in «Neue Offerten» (Ansicht `offerten_eingang`). */
export interface Eingang {
  id: string
  leadNummer: string | null
  kontaktId: string
  name: string
  plz: string | null
  ort: string | null
  strasse: string | null
  telefon: string | null
  /** Schlüssel aus der Auswahlliste «interesse» (pv, batterie …). */
  interesse: string[]
  standort: 'muri' | 'bulle' | null
  sprache: 'de' | 'fr'
  terminAm: string | null
  terminPersonId: string | null
  terminPersonName: string | null
  richtofferte: boolean
  zurOfferteAm: string | null
  status: EingangStatus
  /** Vorname der Person, die gerade daran arbeitet («In Bearbeitung von Loris»). */
  von: string | null
  seit: string | null
  hinweis: string | null
  hinweisVon: string | null
  rueckfrage: string | null
  kommentarKunde: string | null
  notizIntern: string | null
  offerteId: string | null
  offerteNummer: string | null
  betragRappen: number | null
  kwp: number | null
  suchtext: string
}

/** Eine Version der Offerte (V67). Ältere Einträge aus V233 haben «wert» statt «betrag_rappen». */
export interface OffertVersion {
  v: number
  am: string | null
  by: string | null
  text: string | null
  betragRappen: number | null
  kwp: number | null
  batterie: string | null
  dokument: { pfad?: string; name?: string; url?: string } | null
}

/** Werte der Wirtschaftlichkeit aus dem Eturnity-PDF. */
export interface Wirtschaftlichkeit {
  jahresertragKwh?: number | undefined
  verbrauchKwh?: number | undefined
  eigenverbrauchProzent?: number | undefined
  autarkieProzent?: number | undefined
  batterieKwh?: number | undefined
  eivRappen?: number | undefined
  steuerersparnisRappen?: number | undefined
  effektiveKostenRappen?: number | undefined
  ertrag25JahreRappen?: number | undefined
  renditeProzent?: number | undefined
  solarstrompreisRappen?: number | undefined
}

/** Eine Offerte in den Listen Muri/Bulle und Nachfassen (Ansicht `offerten_liste`). */
export interface Offerte {
  id: string
  nummer: string
  titel: string | null
  status: string
  stand: string
  sprache: 'de' | 'fr'
  standort: 'muri' | 'bulle' | null
  standortId: string | null
  angebotAm: string | null
  angebotAmFrueher: string[]
  faelligAm: string | null
  betragRappen: number | null
  kwp: number | null
  anzahlModule: number | null
  wechselrichter: string | null
  batterie: string | null
  entscheid: string | null
  entscheidAm: string | null
  vertagtGrund: string | null
  verlustgrund: string | null
  nachfassenAm: string | null
  verantwortlichId: string | null
  verantwortlichName: string | null
  eturnityId: string | null
  versionen: OffertVersion[]
  wirtschaftlichkeit: Wirtschaftlichkeit | null
  verkaufschanceId: string | null
  kontaktId: string
  kundennummer: number
  name: string
  telefon: string | null
  email: string | null
  plz: string | null
  ort: string | null
  strasse: string | null
  imEingang: boolean
  projektId: string | null
  werkvertragId: string | null
  werkvertragStatus: string | null
  geaendertAm: string | null
  suchtext: string
  /** Neu (Entscheid 0046) */
  gueltigBis: string | null
  /** Unverbindliche Richtofferte: nie annehmbar, kein Werkvertrag daraus (Chris 1.1.2027). */
  richtofferte: boolean
  abgelaufen: boolean
  varianten: OffertVariante[]
  variante: string | null
  chance: number
  chanceProzent: number | null
  entscheidErwartet: string | null
  konkurrenz: string | null
  rabattProzent: number | null
  unterlagen: Record<string, boolean>
  nachfassSchritt: number
  nachfassErgebnis: string | null
  freigabe: { name: string | null; am: string | null; notiz: string | null } | null
  freigabeGrund: 'rabatt' | 'marge' | null
  phase: OffertPhase | 'verloren'
  terminAm: string | null
  zurOfferteAm: string | null
  verkaufPersonName: string | null
  eingangStatus: string | null
  rueckfrage: string | null
}

/** Werte, die aus einem Eturnity-PDF gelesen wurden (V91, V183). */
export interface PdfWerte {
  nummer?: string
  datum?: string
  kunde?: string
  sprache?: 'de' | 'fr'
  /** Total exkl. MWST nach Rabatt. */
  betragRappen?: number | undefined
  totalInklRappen?: number | undefined
  kwp?: number | undefined
  anzahlModule?: number | undefined
  modul?: string
  wechselrichter?: string
  batterie?: string
  batterieKwh?: number | undefined
  rabattProzent?: number | undefined
  /** Projekt-Nummer in Eturnity («hyd-89»), steht in der Fusszeile jeder Seite. */
  eturnityId?: string
  /** Positionen aus den Detailkosten; leer, wenn das PDF keine hat. */
  stueckliste?: StuecklistenPosition[]
  wirtschaftlichkeit: Wirtschaftlichkeit
}

/** Bekannte Bauteile der Stückliste, für Module, Wechselrichter, Batterie und die Materialliste. */
export type StuecklistenTyp = 'modul' | 'wechselrichter' | 'batterie' | 'optimierer' | 'unterkonstruktion'

/** Eine Position aus den Detailkosten der Eturnity-Offerte (Verkaufspreise exkl. MWST, in Rappen). */
export interface StuecklistenPosition {
  gruppe: string
  typ: StuecklistenTyp | null
  bezeichnung: string
  menge: number
  einheit: string
  epRappen: number
  preisRappen: number
  /** Leistungen (Montage, Planung …) kommen nicht in die Materialliste des Projekts. */
  art: 'material' | 'leistung'
  optional: boolean
}

/** Meldung aus Eturnity (Webhook), wartet auf Zuordnung. */
export interface EturnityMeldung {
  id: string
  ereignis: string | null
  eturnityId: string | null
  offertnummer: string | null
  empfangenAm: string
  daten: unknown
}
