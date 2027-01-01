/** Fachliche Typen des Moduls «Zeiterfassung» (Entscheid 0059). */

/** Reiter des Bereichs; «plan» sehen alle (Chris 2.12.2026), «team» nur die Zeit-Leitung. */
export const REITER = ['meine', 'plan', 'abwesenheiten', 'team'] as const
export type ZeitReiter = (typeof REITER)[number]

/** Stand einer Abwesenheit: Antrag, bewilligt (gilt), abgelehnt (zählt nirgends). */
export type AbwesenheitStatus = 'beantragt' | 'bewilligt' | 'abgelehnt'

/** Ferienkonto eines Jahres in Tagen. */
export interface Ferienkonto {
  anspruch: number
  uebertrag: number
  bezogen: number
  geplant: number
  beantragt: number
  rest: number
}

/** Zeitkonto einer Person: Jahr bis heute und gewählte Woche, in Stunden. */
export interface Zeitkonto {
  soll_h: number | null
  ist_h: number | null
  gutschrift_h: number | null
  saldo_h: number
  saldo_uebertrag_h: number
  woche: { soll_h: number; ist_h: number; gutschrift_h: number }
  ferien: Ferienkonto
}

/** Laufende Zeit einer Person (Stempeluhr). */
export interface LaufendeZeit {
  id: string
  start: string
  art: 'arbeit' | 'reise'
  intern: string | null
  projekt_id: string | null
  service_fall_id: string | null
}

/** Person in der Zeiterfassung (nur sichtbare: sich selbst, mit Leitung alle). */
export interface ZeitPerson {
  id: string
  name: string
  kurzzeichen: string | null
  rolle: string
  standort: string | null
  konto: Zeitkonto
  laeuft: LaufendeZeit | null
  heute_weg: string | null
}

/** Abwesenheit mit Antrag und Entscheid. */
export interface Abwesenheit {
  id: string
  person_id: string
  art: string
  von: string
  bis: string
  halbtag: boolean
  status: AbwesenheitStatus
  bemerkung: string | null
  entscheid_grund: string | null
  entscheid_am: string | null
  entscheid_von: string | null
  kurs: boolean
  erstellt_am: string
}

/** Interner Posten zum Stempeln ohne Kunde (Büro, Lager …), aus einstellungen.baustelle. */
export interface Posten {
  schluessel: string
  de: string
  fr: string
}

/** Alles, was der Bereich in einer Abfrage lädt (`zeiterfassung()`). */
export interface Zeiterfassung {
  ich: string
  /** Sieht alle (Zeit-Leitung oder Recht «personal»). */
  leitung: boolean
  /** Darf für andere erfassen, ändern und bewilligen (nur Zeit-Leitung; «personal» sieht nur, Chris 1.1.2027). */
  aendern: boolean
  jahr: number
  montag: string
  personen: ZeitPerson[]
  abwesenheiten: Abwesenheit[]
  /** Offene Anträge aller Jahre (nur für die Zeit-Leitung). */
  offen: Abwesenheit[]
  feiertage: { tag: string; de: string; fr: string }[]
  posten: Posten[]
}

/** Feiertag eines Standorts (Kürzel muri/bulle). */
export interface StandortFeiertag {
  tag: string
  standort: string
  de: string
  fr: string
}

/** Kalender eines Monats (`zeit_kalender()`): Feiertage je Standort und sichtbare Abwesenheiten. */
export interface ZeitKalender {
  feiertage: StandortFeiertag[]
  abwesenheiten: Abwesenheit[]
}

/** Ein Tag einer Person: Soll, Ist, Feiertag, bewilligte Abwesenheit. */
export interface ZeitTag {
  tag: string
  soll_h: number
  ist_h: number
  feiertag: string | null
  art: string | null
  gutschrift_h: number
  ferientag: number
}

/** Eine gestempelte Zeit (Tabelle zeiten), wie sie die Wochenliste zeigt. */
export interface Zeit {
  id: string
  person_id: string
  start: string
  stopp: string | null
  pause_min: number
  /** Laufende Pause seit (nur bei laufender Zeit). */
  pause_seit: string | null
  /** Gestempelte Pausen mit von/bis; die Summe steht in pause_min. */
  pausen: { von: string; bis: string }[]
  art: 'arbeit' | 'reise'
  intern: string | null
  projekt_id: string | null
  service_fall_id: string | null
  notiz: string | null
  freigegeben_am: string | null
  exportiert_am: string | null
  projekte: { nummer: string | null } | null
  /** Von Hand nachgetragen statt gestempelt (setzt die Datenbank). */
  nachgetragen_am: string | null
  /** Spätere Änderungen mit alten Werten (setzt die Datenbank). */
  aenderungen: ZeitAenderung[]
}

/** Eine spätere Änderung an einer Zeit: wann, wer, was und die Werte davor. */
export interface ZeitAenderung {
  am: string
  von: string | null
  wer: string | null
  was: 'geaendert' | 'gehen_spaeter' | 'entfernt'
  alt: { start: string | null; stopp: string | null; pause_min: number | null; intern: string | null }
}

/** Eingabe für Abwesenheit erfassen oder ändern. */
export interface AbwesenheitEingabe {
  id?: string
  person_id: string
  art: string
  von: string
  bis: string
  halbtag: boolean
  bemerkung: string
}

/** Art eines Eintrags im Plan. */
export type PlanArt = 'projekt' | 'service' | 'posten'

/** Ein Eintrag im Plan: Person an einem Tag auf Projekt, Service-Fall oder internem Posten (`zeit_plan()`). */
export interface PlanEintrag {
  art: PlanArt
  person_id: string
  tag: string
  /** Projekt-ID, Service-Fall-ID oder Posten-Schlüssel. */
  ziel: string
  nummer?: string | null
  kunde?: string | null
  ort?: string | null
  zeit?: string | null
  notiz?: string | null
  /** Einsatz der Bauplanung, der erst vorläufig geplant ist. */
  vorlaeufig?: boolean
}

/** Abwesenheit im Plan; fremde ohne Grund («abwesend») und ohne ID. */
export interface PlanAbwesenheit {
  id: string | null
  person_id: string
  art: string
  von: string
  bis: string
  halbtag: boolean
  status: AbwesenheitStatus
}

/** Person im Plan mit Soll und Feiertag je Tag. */
export interface PlanPerson {
  id: string
  name: string
  kurzzeichen: string | null
  standort: string | null
  tage: { tag: string; soll_h: number; feiertag: string | null; frei_h: number }[]
}

/** Alles, was der Reiter «Plan» für einen Zeitraum lädt. */
export interface PlanDaten {
  ich: string
  /** Darf andere einteilen (Zeit-Leitung oder Recht «planung»). */
  darf: boolean
  leitung: boolean
  personen: PlanPerson[]
  abwesenheiten: PlanAbwesenheit[]
  eintraege: PlanEintrag[]
  posten: Posten[]
}

/** Auswahl zum Einteilen: laufende Projekte und offene Service-Fälle. */
export interface PlanAuswahl {
  projekte: { id: string; nummer: string | null; kunde: string | null; ort: string | null }[]
  service: { id: string; nummer: string | null; titel: string | null; termin_am: string | null; kunde: string | null }[]
}
