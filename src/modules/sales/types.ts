/** Fachliche Typen des Moduls «Anfragen & Leads». */

/** Die Ansichten des Bereichs (V233: Leads · Tagesroute · Tour planen · Kalender · Regionen · Monatsbericht). */
export type VerkaufAnsicht =
  'zutun' | 'pipeline' | 'liste' | 'tagesroute' | 'tour' | 'kalender' | 'regionen' | 'bericht' | 'steuerung'

/** Alle Ansichten, die es im Code gibt; sichtbar sind nur `SICHTBARE_ANSICHTEN`. */
export const VERKAUF_ANSICHTEN: readonly VerkaufAnsicht[] = [
  'zutun',
  'pipeline',
  'liste',
  'kalender',
  'tagesroute',
  'tour',
  'regionen',
  'bericht',
  'steuerung',
]

/**
 * Reiter wie im alten CRM V234 (Chris 03.12.2026: «die Register im alten CRM waren geprüft und haben Sinn
 * gemacht»): Leads · Route · Kalender · Monatsbericht, Tasten 1–4. «Route» ist «Tour planen».
 * Zu tun, Pipeline, Tagesroute, Regionen und Steuerung sind ausgeblendet, nicht gelöscht (`VERKAUF_ZUSAETZE`).
 */
export const VERKAUF_REITER: readonly VerkaufAnsicht[] = ['liste', 'tour', 'kalender', 'bericht']

/** Ausgeblendete Ansichten aus dem Neuentwurf vom 02.11.2026; mit `true` sind sie als Reiter wieder da. */
export const VERKAUF_ZUSAETZE: boolean = false

/** Ansichten, die man über Reiter und Adresse erreicht. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Schalter, bewusst fest auf false
export const SICHTBARE_ANSICHTEN: readonly VerkaufAnsicht[] = VERKAUF_ZUSAETZE ? VERKAUF_ANSICHTEN : VERKAUF_REITER

/**
 * Ein Geschäft der Pipeline: ein Lead mit seiner jüngsten Offerte und seinem Projekt,
 * oder eine Offerte/ein Projekt ohne Lead aus V233 (Ansicht `verkauf_geschaefte`).
 */
export interface Geschaeft {
  id: string
  art: 'verkaufschancen' | 'offerten' | 'projekte'
  verkaufschanceId: string | null
  offerteId: string | null
  projektId: string | null
  /** L001 …, sonst Offert- oder Projektnummer. */
  nummer: string
  offerteNummer: string | null
  kontaktId: string
  kundennummer: number
  name: string
  telefon: string | null
  email: string | null
  sprache: 'de' | 'fr'
  werbesperre: boolean
  objektId: string | null
  strasse: string | null
  plz: string | null
  ort: string | null
  /** Lage für Karte und Route: genau, falls erfasst, sonst Mitte der PLZ. */
  breite: number | null
  laenge: number | null
  lageGenau: boolean
  hoehe: number | null
  standort: 'muri' | 'bulle' | null
  regionId: string | null
  personId: string | null
  /** «Termin bei» (Aussendienst). */
  terminPersonId: string | null
  stufe: string | null
  offerteStatus: string | null
  quelle: string | null
  eingangAm: string | null
  terminAm: string | null
  terminDauerMin: number | null
  wiedervorlageAm: string | null
  wiedervorlageGrund: string | null
  verlustgrund: string | null
  erreichbarkeit: string | null
  interesse: string[]
  kommentarKunde: string | null
  angebotAm: string | null
  nachfassenAm: string | null
  vertagtGrund: string | null
  /** Offert- oder Vertragswert in Rappen. */
  wertRappen: number | null
  kwp: number | null
  /** Schlüssel aus «kundenstand» (16 Stände) und seine Gruppe (6). */
  stand: string
  standRang: number
  gruppe: string
  standDatum: string | null
  letzterKontakt: string | null
  geaendertAm: string | null
  suchtext: string
  telefonZiffern: string
  /** Eingang mit Uhrzeit (Lead angelegt), für die 15-Minuten-Uhr. */
  eingangZeit: string | null
  /** Erster Anruf, Mail, SMS oder Besuch beim Kunden. */
  erstkontaktAm: string | null
  /** Woher: Formular, Seite, Kampagne (utm_*), Kontaktwunsch. */
  herkunft: Record<string, string>
  /** Dach aus Website-Formular (`website`) und sonnendach.ch (`sonnendach`). */
  dach: LeadDach
  verbrauchKwh: number | null
  gebaeudeart: string | null
  entscheidAm: string | null
  /** Aus V233 übernommen (zählt nicht für Tempo und Quoten). */
  uebernommen: boolean
}

/** Dachdaten am Gebäude (objekte.dach). */
export interface LeadDach {
  website?: { flaeche_m2?: number; ertrag_kwh?: number; egid?: string }
  /** Format von _shared/gebaeude.ts (sonnendach.ch und Gebäuderegister). */
  sonnendach?: {
    dachflaeche_m2?: number
    stromertrag_kwh?: number
    /** 3 gut, 4 sehr gut, 5 hervorragend. */
    dach_klasse?: number
    heizung?: string
    heizung_jahr?: number
    baujahr?: number
    wohnungen?: number
    egid?: string
  }
  gesucht_am?: string
  meldung?: string
}

/** Angaben, die ein Wechsel des Stands braucht (Grund, Datum, Termin). */
export interface StandAngaben {
  datum?: string
  grund?: string
  notiz?: string
  termin_am?: string
  dauer_min?: number
  person_id?: string
  richtofferte?: boolean
  /** Nach «nicht erreicht»: SMS-Entwurf in den Ausgangskorb. */
  sms?: boolean
  /** Nach «kein Interesse»/«ungültig»: wann der Lead wieder vorgelegt wird. */
  wiedervorlage_am?: string
}

/** Was ein Stand beim Wechsel abfragt (V170). */
export type StandBedarf = 'nichts' | 'grund' | 'datumGrund' | 'termin' | 'gesendet' | 'richtofferte'

/** Filter über Pipeline und Liste, auch Teil einer gespeicherten Ansicht. */
export interface VerkaufFilter {
  suche: string
  standorte: string[]
  personen: string[]
  quellen: string[]
  regionen: string[]
  /** «gekauft» (Quelle ist ein Lead-Anbieter wie solar-guide.ch) oder «gefunden» (alles Eigene); leer = beide. */
  herkunft?: Herkunft[]
}

/** Gekaufte Leads (Anbieter) oder selbst gefundene (Messe, Website, Empfehlung, Monitor …). Chris 03.12.2026. */
export type Herkunft = 'gekauft' | 'gefunden'

export const LEERER_FILTER: VerkaufFilter = {
  suche: '',
  standorte: [],
  personen: [],
  quellen: [],
  regionen: [],
  herkunft: [],
}

/** Eine Person mit Kundenterminen (Aussendienst). */
export interface Aussendienst {
  id: string
  kuerzel: string
  /** Anzeige-Kürzel («LP»); `kuerzel` ist nur der technische Schlüssel. */
  kurzzeichen: string | null
  name: string
  vorname: string
  standort: 'muri' | 'bulle' | null
  /** Heimadresse aus «Mein Konto» als Start der Route. */
  heim: { strasse: string; plz: string; ort: string } | null
}

/** Ein Ort mit Lage, z. B. Standort, Zuhause oder ein Lead. */
export interface Punkt {
  breite: number
  laenge: number
}
