import type { Sprache } from '@/types/modul'

/**
 * Sprachen je Mandat (Chris 01.01.2027: «Halora nur noch Deutsch»). Welche Sprachen ein Mandat anbietet, steht in
 * der Datenbank (`einstellungen.sprachen`, Funktion `meine_sprachen`); hier nur, wie die Oberfläche damit umgeht.
 * Französisch wird nie gelöscht, nur ausgeblendet: Mit dem Eintrag ["de", "fr"] ist alles wieder da.
 */
export const ALLE_SPRACHEN: readonly Sprache[] = ['de', 'fr']

/** Name einer Sprache in der Sprache selbst (so steht er in jeder Auswahl). */
export const SPRACHNAME: Record<Sprache, string> = { de: 'Deutsch', fr: 'Français' }

const MERKER = 'dimension-work.sprachen'

/** Was die Datenbank für die angemeldete Person meldet. */
export interface SprachAngebot {
  /** Sprachen der App selbst. Monteure behalten beide, auch im Mandat Halora. */
  oberflaeche: Sprache[]
  /** Sprachen für Kundinnen und Kunden des aktiven Mandats (Auswahl «Sprache» an Kunde, Lead, Vertrag). */
  kunden: Sprache[]
}

/** Liest eine Liste aus der Datenbank oder dem Gerät; Unbekanntes fällt weg, Leeres heisst «beide». */
export function alsSprachen(wert: unknown): Sprache[] {
  const liste = Array.isArray(wert) ? ALLE_SPRACHEN.filter((s) => wert.includes(s)) : []
  return liste.length > 0 ? liste : [...ALLE_SPRACHEN]
}

/** Die gewünschte Sprache, wenn sie angeboten wird, sonst die erste angebotene. */
export function wirksameSprache(wunsch: Sprache, angebot: readonly Sprache[]): Sprache {
  return angebot.includes(wunsch) ? wunsch : (angebot[0] ?? 'de')
}

/** Einträge für eine Auswahl «Sprache». */
export function sprachOptionen(angebot: readonly Sprache[]): { wert: Sprache; text: string }[] {
  return angebot.map((s) => ({ wert: s, text: SPRACHNAME[s] }))
}

/** Zuletzt auf diesem Gerät gültiges Angebot, damit Anmeldeseite und Start sofort richtig dastehen. */
export function gemerktesAngebot(): SprachAngebot {
  try {
    const roh = JSON.parse(localStorage.getItem(MERKER) ?? 'null') as Partial<SprachAngebot> | null
    return { oberflaeche: alsSprachen(roh?.oberflaeche), kunden: alsSprachen(roh?.kunden) }
  } catch {
    return { oberflaeche: [...ALLE_SPRACHEN], kunden: [...ALLE_SPRACHEN] }
  }
}

/** Merkt das Angebot im Gerät. */
export function merkeAngebot(angebot: SprachAngebot): void {
  try {
    localStorage.setItem(MERKER, JSON.stringify(angebot))
  } catch {
    // Ohne Speicher (privates Fenster) gilt bis zur Antwort der Datenbank: beide Sprachen.
  }
}
