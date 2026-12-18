// Zugriff auf Secrets und Einstellungen der Edge Functions. Nur hier wird Deno.env gelesen, damit die
// übrigen Bausteine auch in Node-Tests laufen. Geheimnisse nie protokollieren oder zurückgeben.

declare const Deno: { env: { get(name: string): string | undefined } } | undefined

/** Wert aus der Umgebung (Deno oder Node), leer = nicht gesetzt. */
export function env(name: string): string | undefined {
  const wert =
    typeof Deno !== 'undefined'
      ? Deno.env.get(name)
      : (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[name]
  return wert && wert.trim() ? wert.trim() : undefined
}

/**
 * Schlüssel für Aufrufe der Website (Anfrage → Lead, Termin-Link). Fehlt ANFRAGE_SCHLUESSEL, gilt der Schlüssel der
 * Störungsmeldungen: Beide kommen vom selben Website-Server, und STOERUNG_SCHLUESSEL ist dort schon eingetragen. So
 * braucht das Einrichten kein neues Secret (Chris 2.12.2026). Ein eigener ANFRAGE_SCHLUESSEL hat Vorrang.
 */
export function websiteSchluessel(): string | undefined {
  return env('ANFRAGE_SCHLUESSEL') ?? env('STOERUNG_SCHLUESSEL')
}

/** Vergleicht zwei Texte in gleichbleibender Zeit (Schutz gegen Raten über die Antwortzeit). */
export function gleich(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export type Mandant = 'dimension' | 'halora'

/**
 * Welche Website ruft auf? Jede Website hat ihren eigenen Schlüssel, und der Schlüssel bestimmt das Mandat
 * (Entscheid 0068): HALORA_WEBSITE_SCHLUESSEL → Halora, der bisherige Schlüssel → Dimension Solaire. Ein Mandat im
 * Inhalt der Anfrage zählt nie, damit eine Website nicht ins andere Mandat schreiben kann.
 * «null» = kein passender Schlüssel; «nicht_eingerichtet» = gar kein Schlüssel gesetzt.
 */
export function websiteMandant(gesendet: string, dimension: string | undefined): Mandant | null | 'nicht_eingerichtet' {
  const halora = env('HALORA_WEBSITE_SCHLUESSEL')
  if (!dimension && !halora) return 'nicht_eingerichtet'
  if (halora && gleich(gesendet, halora)) return 'halora'
  if (dimension && gleich(gesendet, dimension)) return 'dimension'
  return null
}

/** Wert, der für die Funktion zwingend ist; sonst Fehler «konfiguration» (ohne den Wert zu nennen). */
export function brauche(name: string): string {
  const wert = env(name)
  if (!wert) throw new Error(`konfiguration:${name}`)
  return wert
}

/** Welche Dienste eingerichtet sind (alle Secrets vorhanden), ohne Werte. */
export function eingerichtet(): Record<'microsoft' | 'abaninja' | 'sms', boolean> {
  return {
    microsoft: Boolean(
      env('MS_CLIENT_ID') && env('MS_CLIENT_SECRET') && env('MS_TENANT_ID') && env('VERBINDUNG_SCHLUESSEL'),
    ),
    abaninja: Boolean(env('ABANINJA_TOKEN') && env('ABANINJA_KONTO')),
    sms: Boolean(env('ASPSMS_USERKEY') && env('ASPSMS_PASSWORT')),
  }
}
