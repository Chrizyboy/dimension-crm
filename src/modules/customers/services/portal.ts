import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Stand des Zugangs im Kundenportal. */
export type PortalStatus = 'eingeladen' | 'aktiv' | 'gesperrt'

/** Zugang einer Kundin oder eines Kunden zum Kundenportal, wie ihn die Kundenakte zeigt. */
export interface PortalZugang {
  id: string
  status: PortalStatus
  email: string
  eingeladen_am: string | null
  erste_anmeldung_am: string | null
  letzte_anmeldung_am: string | null
  gesperrt_am: string | null
  gesperrt_grund: string | null
  /** Stand der Einladungs-Mail im Ausgangskorb («wartet», «gesendet» …), null ohne Einladung. */
  einladung: string | null
}

/** Ist das Portal im Mandat eingeschaltet, und gibt es schon einen Zugang? */
export interface PortalStand {
  an: boolean
  zugang: PortalZugang | null
}

/** Was die Kundin oder der Kunde im Portal sieht (dieselbe Rechnung wie im Portal selbst). */
export interface PortalSicht {
  person: {
    anrede: string | null
    vorname: string | null
    nachname: string | null
    firma: string | null
    sprache: string
  }
  absender: string
  ansprechperson: { name: string; email: string | null } | null
  gebaeude: {
    id: string
    strasse: string | null
    plz: string | null
    ort: string | null
    rolle: string
    unterschreiben: boolean
    preise: boolean
  }[]
  erledigt: { art: string; am: string; text: string | null }[]
  /** Freigegebene Offerten und Werkverträge, nur die gültige Fassung; `offen` = die Frist zur Annahme läuft noch. */
  dokumente?: {
    id: string
    art: string
    titel: string | null
    fassung: number
    annahme_bis: string | null
    offen: boolean
  }[]
  /**
   * Die Vorhaben mit ihrem Stand für die Startseite: `station` 0 bis 5 ist die laufende Station, 6 heisst alles
   * erledigt. `rueckmeldung` sagt, wann wir uns sehen oder melden; `ueberfaellig`, wenn der zugesagte Tag vorbei ist.
   */
  vorgaenge?: {
    id: string
    titel: string | null
    station: number
    phase: string
    satz: string | null
    rueckmeldung: {
      art: 'treffen' | 'melden' | 'montage'
      am: string
      spaetestens?: boolean
      ueberfaellig?: boolean
    } | null
    zustaendig: { name: string } | null
  }[]
}

/** Eine Zeile des Protokolls: wer hat wann was mit dem Zugang gemacht. */
export interface PortalProtokollZeile {
  am: string
  von: string
  person: string | null
  was: string
}

/** Lädt den Stand des Portals für einen Kunden. Ohne Datenbank oder Kunde: Portal aus. */
export async function ladePortalStand(kontaktId: string): Promise<PortalStand> {
  const { data, error } = await db().rpc('portal_stand', { p_kontakt: kontaktId })
  if (error) throw error
  return (data as unknown as PortalStand | null) ?? { an: false, zugang: null }
}

/**
 * Bereitet die Einladung ins Portal vor: Zugang und Rollen für alle Gebäude des Kunden, die Mail liegt danach im
 * Ausgangskorb und geht erst mit der Freigabe hinaus.
 */
export async function portalEinladen(kontaktId: string): Promise<void> {
  const { error } = await db().rpc('portal_einladen', { p_kontakt: kontaktId })
  if (error) throw error
}

/** Sperrt den Zugang sofort; der Grund ist Pflicht und steht im Protokoll. */
export async function portalSperren(zugangId: string, grund: string): Promise<void> {
  const { error } = await db().rpc('portal_sperren', { p_zugang: zugangId, p_grund: grund })
  if (error) throw error
}

/** Gibt einen gesperrten Zugang wieder frei. */
export async function portalEntsperren(zugangId: string): Promise<void> {
  const { error } = await db().rpc('portal_entsperren', { p_zugang: zugangId })
  if (error) throw error
}

/** Lädt, was der Kunde im Portal sieht. */
export async function ladePortalVorschau(zugangId: string): Promise<PortalSicht> {
  const { data, error } = await db().rpc('portal_vorschau', { p_zugang: zugangId })
  if (error) throw error
  return data as unknown as PortalSicht
}

/** Lädt das Protokoll des Zugangs, das Neueste zuerst. */
export async function ladePortalProtokoll(zugangId: string): Promise<PortalProtokollZeile[]> {
  const { data, error } = await db().rpc('portal_protokoll', { p_zugang: zugangId })
  if (error) throw error
  return data
}

/** Eine Frage oder Meldung aus dem Kundenportal, wie sie die Kundenakte zeigt. */
export interface PortalMeldung {
  id: string
  art: 'frage' | 'nachricht' | 'stoerung' | 'mangel'
  text: string
  am: string
  /** Wer im Portal geschrieben hat (kann eine weitere Person am Gebäude sein). */
  von: string | null
  /** Bei Störung und Mangel der Stand des Service-Falls, sonst offen oder beantwortet. */
  stand: 'offen' | 'in_arbeit' | 'beantwortet' | 'erledigt'
  /** Nummer des Service-Falls, nur bei Störung und Mangel. */
  nummer: string | null
  /** Bis zu diesem Tag haben wir der Kundin eine Rückmeldung zugesagt. */
  rueckmeldung_bis: string | null
  ueberfaellig: boolean
  antwort: string | null
  beantwortet_am: string | null
  beantwortet_von: string | null
  service_fall_id: string | null
  aufgabe_id: string | null
}

/** Lädt die Fragen und Meldungen aus dem Portal zu einem Kunden und seinen Gebäuden, neueste zuerst. */
export async function ladePortalMeldungen(kontaktId: string): Promise<PortalMeldung[]> {
  const { data, error } = await db().rpc('portal_anliegen_liste', { p_kontakt: kontaktId })
  if (error) throw error
  return (data as unknown as PortalMeldung[] | null) ?? []
}

/**
 * Beantwortet eine Meldung. Die Antwort steht danach im Portal; die Kundin bekommt eine kurze Mail ohne den Inhalt.
 * Der Klick ist die Freigabe dieser Mail. Jede Meldung hat genau eine Antwort.
 */
export async function portalMeldungBeantworten(id: string, antwort: string): Promise<void> {
  const { error } = await db().rpc('portal_anliegen_beantworten', { p_id: id, p_antwort: antwort })
  if (error) throw error
}

/** Eine Person mit Zugang zu einem Gebäude des Kunden. */
export interface PortalPerson {
  zugang_id: string
  kontakt_id: string
  name: string
  email: string
  status: PortalStatus
  rolle: string
  objekt_id: string
  adresse: string
  letzte_anmeldung_am: string | null
  /** Der Kunde selbst (nicht eine weitere Person am Gebäude). */
  eigen: boolean
}

/** Lädt, wer Zugang zu den Gebäuden dieses Kunden hat, der Kunde selbst zuerst. */
export async function ladePortalPersonen(kontaktId: string): Promise<PortalPerson[]> {
  const { data, error } = await db().rpc('portal_personen', { p_kontakt: kontaktId })
  if (error) throw error
  return (data as unknown as PortalPerson[] | null) ?? []
}

/** Angaben für die Einladung einer weiteren Person zu einem Gebäude. */
export interface PortalPersonEingabe {
  objektId: string
  vorname: string
  nachname: string
  email: string
  rolle: string
}

/**
 * Lädt eine weitere Person zu einem Gebäude ein (Partnerin, Mitbewohner, Verwaltung). Die Mail liegt danach im
 * Ausgangskorb. Hat die Person schon einen Zugang, bekommt sie nur die Rolle dazu: dann ist `mail` falsch.
 */
export async function portalPersonEinladen(e: PortalPersonEingabe): Promise<{ mail: boolean }> {
  const { data, error } = await db().rpc('portal_person_einladen', {
    p_objekt: e.objektId,
    p_vorname: e.vorname,
    p_nachname: e.nachname,
    p_email: e.email,
    p_rolle: e.rolle,
  })
  if (error) throw error
  return { mail: !!(data as { ausgang_id?: string | null } | null)?.ausgang_id }
}
