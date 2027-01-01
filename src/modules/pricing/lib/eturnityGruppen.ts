/** Gemerkte Auswahl (Hersteller · Gruppe) des letzten Eturnity-Imports in diesem Browser. */
const SPEICHER = 'dw.eturnity.gruppen'

/** Zuletzt gewählte Gruppen lesen; `null` = noch nie gewählt (dann ist alles an). */
export function gemerkteGruppen(): string[] | null {
  try {
    const roh = localStorage.getItem(SPEICHER)
    return roh ? (JSON.parse(roh) as string[]) : null
  } catch {
    return null
  }
}

/** Auswahl merken, damit der nächste Import dieselben Produktgruppen vorschlägt. */
export function merkeGruppen(gruppen: readonly string[]) {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify(gruppen))
  } catch {
    // Ohne Speicher (privates Fenster) gilt die Auswahl nur jetzt.
  }
}
