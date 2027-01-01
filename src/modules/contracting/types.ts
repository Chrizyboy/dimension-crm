/** Fachliche Typen des Moduls «Grossprojekte» (Phase 8c, Contracting-Monitor). */

/** Reiter der Seite. */
export const ANSICHTEN = ['pruefen', 'pipeline', 'beobachten', 'alle', 'annahmen'] as const
export type Ansicht = (typeof ANSICHTEN)[number]

export type Stand = 'pruefen' | 'beobachten' | 'bewilligt' | 'verworfen'

/** Contracting-Stufen nach dem Bewilligen, in dieser Reihenfolge; «verloren» steht ausserhalb. */
export const STUFEN = ['qualifizieren', 'erstkontakt', 'besichtigung', 'daten', 'angebot', 'vertrag'] as const
export type Stufe = (typeof STUFEN)[number] | 'verloren'

/** Rolle einer Person beim Kunden. */
export const KONTAKT_ROLLEN = ['entscheider', 'technik', 'einfluss', 'andere'] as const
export type KontaktRolle = (typeof KONTAKT_ROLLEN)[number]

/** Wer beim Kunden entscheidet oder mitredet. */
export interface Kontakt {
  name: string
  funktion?: string | null
  rolle: KontaktRolle
  telefon?: string | null
  email?: string | null
}

/** Eigene Werte für den Rechner; was fehlt, kommt aus Schätzung und Annahmen. */
export interface RechnungWerte {
  kwp?: number
  kwh_pro_kwp?: number
  verbrauch_kwh?: number
  eigenverbrauch_prozent?: number
  strompreis_rp?: number
  preis_rp?: number
  chf_pro_kwp?: number
}

/** Stand bei Youdera. Datum als JJJJ-MM-TT. */
export interface YouderaStand {
  dossier_am?: string | undefined
  angebot_am?: string | undefined
  preis_rp?: number | undefined
  laufzeit_jahre?: number | undefined
  notiz?: string | undefined
  /** Bis wann wir die Antwort erwarten; die Datenbank setzt es beim Senden des Dossiers. */
  antwort_bis?: string | undefined
}

/** Ein Punkt der Besichtigung: in Ordnung oder Problem, mit Notiz. */
export interface BesichtigungPunkt {
  stand: 'ok' | 'problem'
  notiz?: string | undefined
}

/** Besichtigung vor Ort. `am` gesetzt heisst abgeschlossen. */
export interface Besichtigung {
  am?: string | undefined
  von?: string | undefined
  punkte?: Record<string, BesichtigungPunkt> | undefined
  notiz?: string | undefined
}

/** Ein Eintrag einer Liste aus der Einstellung, in beiden Sprachen. */
export interface ListenPunkt {
  id: string
  de: string
  fr: string
}

/** Einstellung «grossprojekte.pipeline»: Stufen mit Wahrscheinlichkeit, Unterlagen, Ziel, Besichtigung, Youdera. */
export interface PipelineRegeln {
  stufen?: { id: Stufe; prozent: number }[]
  unterlagen?: ListenPunkt[]
  ziel?: { jahr: number; kwp: number }
  besichtigung?: ListenPunkt[]
  /** Mail-Adresse von Youdera für das Dossier (leer = beim Senden eintragen). */
  youdera_mail?: string
  /** Mandate, in denen Schritt 1 gilt (Entscheid 0073): nächster Schritt je Stufe, Frist beim Partner, Sperren. */
  automatik?: { mandate?: string[] }
}
export type ContractingArt = 'pv' | 'waerme' | 'beides'

export const BAUHERR_ARTEN = [
  'gemeinde',
  'kanton',
  'genossenschaft',
  'pensionskasse',
  'immobilien',
  'gewerbe',
  'landwirtschaft',
  'kirche',
  'privat',
  'unbekannt',
] as const
export type BauherrArt = (typeof BAUHERR_ARTEN)[number]

export const NUTZUNGEN = [
  'industrie',
  'gewerbe',
  'kuehlung',
  'spital',
  'heim',
  'schule',
  'sport',
  'verwaltung',
  'ueberbauung',
  'mfh',
  'landwirtschaft',
  'efh',
  'andere',
] as const
export type Nutzung = (typeof NUTZUNGEN)[number]

export const HEIZUNGEN = ['oel', 'gas', 'elektro', 'holz', 'waermepumpe', 'fernwaerme', 'unbekannt'] as const
export type Heizung = (typeof HEIZUNGEN)[number]

/** Ein Baustein der Punkte («Warum passt es?»). */
export interface PunkteTeil {
  /** PV-Magnet (Entscheid 0082): groesse, eigenverbrauch, entscheid, anlass, naehe; die übrigen aus der Zeit davor. */
  was:
    | 'groesse'
    | 'eigenverbrauch'
    | 'entscheid'
    | 'anlass'
    | 'naehe'
    | 'dach'
    | 'nutzung'
    | 'heizung'
    | 'heizungsersatz'
    | 'bauherr'
    | 'fahrzeit'
    | 'wohnungen'
    | 'youdera'
  punkte: number
  wert: string | number | null
  jahr?: number | null
  kw?: number | null
}

/** Grobe Schätzung der Datenbank (Beträge in Rappen). */
export interface Schaetzung {
  kwp?: number
  ertrag_kwh?: number
  investition_rappen?: number
  preis_rp_kwh?: number
  waerme_kw?: number
  waerme_investition_rappen?: number
  waerme_rate_rappen?: number
}

/** Ampel der Youdera-Prüfung: grün = passt, gelb = noch klären, rot = passt so nicht. */
export type Ampel = 'gruen' | 'gelb' | 'rot'
/** Weg zum Vertrag: Strom an den Eigentümer (ppa), an Mieter (zev), Dach vermieten (dachmiete) oder keiner. */
export type EignungWeg = 'ppa' | 'zev' | 'dachmiete' | 'keiner'
/** Ein Prüfpunkt der Ampel. */
export interface Pruefpunkt {
  code:
    | 'ersparnis'
    | 'dach'
    | 'groesse'
    | 'eigenverbrauch'
    | 'eigentuemer'
    | 'bonitaet'
    | 'pv_bestand'
    | 'distanz'
    | 'auftrag'
  stand: 'ok' | 'offen' | 'nein'
  wert?: string | number | null
}

/** Youdera-Prüfung der Datenbank (intern.gp_eignung): passt es für Kunde, Youdera und uns? Beträge in CHF. */
export interface Eignung {
  weg?: EignungWeg
  ampel?: Ampel
  ausschluss?: string | null
  kwp_empfohlen?: number
  kwp_dach?: number
  ertrag_kwh?: number
  verbrauch_kwh?: number
  verbrauch_quelle?: 'rechnung' | 'schaetzung'
  eigenverbrauch_prozent?: number
  strompreis_rp?: number
  preis_rp?: number | null
  ersparnis_chf?: number
  investition_chf?: number
  marge_chf?: number
  wartung_chf?: number
  pruefungen?: { kunde: Pruefpunkt[]; youdera: Pruefpunkt[]; wir: Pruefpunkt[] }
}

/** Ein Grossprojekt, wie die Liste und die Akte es zeigen. */
export interface Grossprojekt {
  id: string
  nummer: string
  titel: string
  beschreibung: string | null
  quelle: string
  quell_url: string
  ausschreibung_id: string | null
  strasse: string | null
  plz: string | null
  gemeinde: string | null
  kanton: string | null
  parzelle: string | null
  sprache: 'de' | 'fr'
  fahrzeit_min: number | null
  lage_e: number | null
  lage_n: number | null
  bauherr: string | null
  bauherr_art: BauherrArt | null
  nutzung: Nutzung | null
  geschuetzt: boolean
  heizungsersatz: boolean
  dachflaeche_m2: number | null
  dach_klasse: number | null
  stromertrag_kwh: number | null
  heizung: Heizung | null
  heizung_jahr: number | null
  waermeleistung_kw: number | null
  wohnungen: number | null
  baujahr: number | null
  egid: string | null
  angereichert_am: string | null
  anreicherung: string | null
  punkte: number
  punkte_details: PunkteTeil[]
  art: ContractingArt | null
  ausschluss:
    'geschuetzt' | 'efh' | 'fahrzeit' | 'zu_klein' | 'pv_vorhanden' | 'kein_weg' | 'oeffentlich' | 'nur_waerme' | null
  schaetzung: Schaetzung
  stand: Stand
  wiedervorlage_am: string | null
  grund: string | null
  entschieden_am: string | null
  verkaufschance_id: string | null
  notiz: string | null
  erstellt_am: string
  standort: string | null
  entschieden_von: string | null
  recherche: Recherche | null
  recherche_stand: 'wartet' | 'laeuft' | 'fertig' | 'fehler' | null
  recherche_am: string | null
  ansprechperson: Ansprechperson | null
  /** Wer bei uns das Grossprojekt betreut (Standard Chris, änderbar). */
  verantwortlich_id: string | null
  stufe: Stufe | null
  stufe_seit: string | null
  naechster_schritt: string | null
  naechster_schritt_am: string | null
  kontakte: Kontakt[]
  /** Unterlage → vorhanden seit (JJJJ-MM-TT). */
  unterlagen: Record<string, string>
  rechnung: RechnungWerte
  youdera: YouderaStand
  besichtigung: Besichtigung
  vertrag_am: string | null
  vertrag_kwp: number | null
  /** Schon gebaute PV laut Bundesregister (kW, 0 = keine; leer = noch nicht geprüft). */
  pv_bestand_kw: number | null
  grundflaeche_m2: number | null
  geschosse: number | null
  /** Grundstück-ID fürs Grundbuch. */
  egrid: string | null
  eignung: Eignung
}

/** Eine Ansprechperson (aus der Recherche vorgeschlagen oder übernommen). */
export interface Ansprechperson {
  name: string
  funktion?: string | null
  firma?: string | null
  telefon?: string | null
  email?: string | null
  quelle?: string | null
}

/** Vorschlag der KI-Recherche: Eigentümer, Ansprechpersonen, nächste Schritte, Quellen. Nie ungeprüft übernommen. */
export interface Recherche {
  zusammenfassung?: string
  eigentuemer?: {
    name: string | null
    art: BauherrArt
    sicherheit: 'hoch' | 'mittel' | 'tief'
    begruendung: string
    quelle: string | null
  }
  nutzer?: string | null
  ansprechpersonen?: Ansprechperson[]
  naechste_schritte?: { titel: string; text: string; in_tagen: number }[]
  quellen?: { titel: string; url: string }[]
  /** Nutzt der Eigentümer das Gebäude selbst? (Bedingung von Youdera; null = unklar) */
  eigentuemer_nutzt_selbst?: boolean | null
  bonitaet?: 'unauffaellig' | 'auffaellig' | 'unbekannt'
  bonitaet_hinweis?: string | null
  /** Verkaufsblatt: warum dieses Gebäude, wen anrufen, erster Satz, Argumente, Einwände. */
  verkauf?: Verkauf | null
}

/** Verkaufsblatt der Recherche (Vorschlag der KI). */
export interface Verkauf {
  warum: string
  wer: string
  kanal?: 'telefon' | 'besuch' | 'mail' | 'brief'
  einstieg: string
  /** Kann fehlen, wenn die KI das Blatt nur teilweise gefüllt hat. */
  argumente?: string[]
  einwaende?: { einwand: string; antwort: string }[]
}

/** Einstellbare Zahlen der Youdera-Prüfung (Reiter Annahmen). */
export const EIGNUNG_WERTE = [
  'strompreis_rp_kwh',
  'eigenverbrauch_min_prozent',
  'kwp_min',
  'kwp_max',
  'dachmiete_ab_kwp',
  'pv_bestand_max_anteil',
] as const
export type EignungWert = (typeof EIGNUNG_WERTE)[number]

/** Grundbuch-Abfrage eines Kantons (einstellungen.grossprojekte.grundbuch). */
export interface GrundbuchLink {
  url: string
  de: string
  fr: string
}

/** Eintrag im Verlauf. */
export interface Vermerk {
  id: string
  zeitpunkt: string
  text: string | null
  person: string | null
  /** notiz, anruf, mail, termin (von Hand), stufe, schritt, youdera; leer = System. */
  art: string | null
}

/** Arten, die man im Verlauf von Hand festhält. */
export const VERMERK_ARTEN = ['notiz', 'anruf', 'mail', 'termin'] as const

/** Die Annahmen und Schwellen aus «einstellungen.grossprojekte» (Ausschnitt für die Anzeige). */
export interface GrossprojektRegeln {
  bewilligen?: string[]
  bewilligen_vertretung?: string[]
  melden_ab?: number
  fahrzeit_max?: number
  /** PV-Magnet (Entscheid 0082): Höchstpunkte je Baustein und Schwellen. */
  magnet?: {
    aktiv?: boolean
    min_kwp?: number
    /** Viel Verbrauch ist Pflicht (Chris 1.1.2027): darunter kein Grossprojekt. */
    min_verbrauch_kwh?: number
    voll_kwp?: number
    groesse_max?: number
    eigenverbrauch?: Record<string, number>
    entscheid?: Record<string, number>
    anlass?: Record<string, number>
    naehe?: { bis: number | null; punkte: number }[]
    weit_ab_kwp?: number
    fahrzeit_max_weit?: number
  }
  punkte?: { dach?: { ab_m2?: number; voll_m2?: number }; heizung_ab_kw?: number; zu_klein_m2?: number }
  annahmen?: {
    kwp_pro_m2?: number
    kwh_pro_kwp?: number
    chf_pro_kwp?: { bis: number | null; chf: number }[]
    zins_prozent?: number
    laufzeit_jahre?: number
    betrieb_prozent?: number
    marge_prozent?: number
    kw_pro_wohnung?: number
    chf_pro_kw_waerme?: number
    laufzeit_waerme_jahre?: number
  }
  /** Kürzel der Person, die neue Grossprojekte betreut. */
  verantwortlich?: string[]
  /** Online-Abfrage des Grundbuchs je Kanton (Kürzel wie «FR»). */
  grundbuch?: Record<string, GrundbuchLink>
  /** Schwellen der Youdera-Prüfung (intern.gp_eignung); Tabellen je Nutzung bleiben in der Datenbank. */
  eignung?: Partial<Record<EignungWert, number>>
  suche?: SucheRegeln
  pipeline?: PipelineRegeln
}

/** Ein Suchgebiet: PLZ als Mitte und Radius (oder alte Form mit Koordinaten e/n in LV95). */
export interface Suchgebiet {
  name: string
  plz?: string
  e?: number
  n?: number
  radius_km: number
  standort?: 'muri' | 'bulle'
  aktiv?: boolean
}

/** Regeln der Dachsuche (einstellungen.grossprojekte.suche). */
export interface SucheRegeln {
  aktiv?: boolean
  zentren?: Suchgebiet[]
  min_dach_m2?: number
  min_grundflaeche_m2?: number
  ab_punkte?: number
  pro_woche?: number
}

/** Eine Person für «verantwortlich». */
export interface PersonKurz {
  id: string
  kuerzel: string
  name: string
}

/** Stand der Dachsuche (grossprojekt_suche_stand). */
export interface SucheStand {
  aktiv: boolean
  gebiete: number
  durchsucht: number
  gebaeude: number
  treffer: number
  /** Gefunden und bewertet, aber noch nicht in der Liste (pro Woche nur die besten). */
  vorrat: number
  pro_woche: number
  diese_woche: number
  zuletzt: string | null
}
