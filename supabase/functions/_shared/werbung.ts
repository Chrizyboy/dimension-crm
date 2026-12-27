// Bausteine der Werbe-Kontrolle (Entscheid 0069) für die Edge Function «werbung»: welcher Schlüssel gehört zu welchem
// Mandat, Kostenzeilen des Google-Ads-Skripts prüfen und die CSV für Googles Upload «Conversions aus Klicks» bauen.
// Ohne Importe, damit Deno und die Tests (Vitest) dieselbe Datei nutzen. Geheimnisse nie zurückgeben oder protokollieren.

import { gleich, type Mandant } from './umgebung.ts'

/** Mindestlänge der Schlüssel; kürzere gelten als nicht eingerichtet (Schutz gegen schwache Werte). */
export const MIN_LAENGE = 24
/** Höchstens so viele Zeilen pro Aufruf (das Skript schickt in Paketen). */
export const MAX_ZEILEN = 5000

/** Schlüssel je Mandat aus der Umgebung: Halora ohne Zusatz, Dimension Solaire mit «_DIMENSION». */
export interface WerbeSchluessel {
  halora?: string | undefined
  dimension?: string | undefined
}

const stark = (s: string | undefined) => (s && s.length >= MIN_LAENGE ? s : undefined)

/**
 * Mandat zum gesendeten Bearer-Schlüssel. «nicht_eingerichtet» = kein gültiger Schlüssel gesetzt, null = falsch.
 * Das Mandat folgt immer aus dem Schlüssel, nie aus dem Inhalt (wie website-eingang).
 */
export function mandatAusSchluessel(gesendet: string, s: WerbeSchluessel): Mandant | null | 'nicht_eingerichtet' {
  const halora = stark(s.halora)
  const dimension = stark(s.dimension)
  if (!halora && !dimension) return 'nicht_eingerichtet'
  if (!gesendet) return null
  if (halora && gleich(gesendet, halora)) return 'halora'
  if (dimension && gleich(gesendet, dimension)) return 'dimension'
  return null
}

/**
 * HTTP-Basic für den CSV-Abruf von Google: Benutzername = Mandat («halora» oder «dimension»), Passwort aus der
 * Umgebung. Gibt das Mandat zurück, null bei falschen Angaben, «nicht_eingerichtet» ohne Passwort.
 */
export function mandatAusBasic(
  kopf: string | null,
  passwoerter: WerbeSchluessel,
): Mandant | null | 'nicht_eingerichtet' {
  if (!stark(passwoerter.halora) && !stark(passwoerter.dimension)) return 'nicht_eingerichtet'
  const m = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(kopf ?? '')
  if (!m) return null
  let klar: string
  try {
    klar = atob(m[1]!)
  } catch {
    return null
  }
  const i = klar.indexOf(':')
  if (i < 0) return null
  const benutzer = klar.slice(0, i).trim().toLowerCase()
  const passwort = klar.slice(i + 1)
  if (benutzer !== 'halora' && benutzer !== 'dimension') return null
  const soll = stark(passwoerter[benutzer])
  return soll && gleich(passwort, soll) ? benutzer : null
}

/** Grobe Prüfung des Körpers: Liste von Zeilen, höchstens MAX_ZEILEN. Die Datenbank prüft jede Zeile genau. */
export function zeilenLesen(
  k: unknown,
): { ok: true; zeilen: Record<string, unknown>[] } | { ok: false; fehler: string } {
  const zeilen = Array.isArray(k) ? k : (k as { zeilen?: unknown } | null)?.zeilen
  if (!Array.isArray(zeilen)) return { ok: false, fehler: 'zeilen_fehlen' }
  if (zeilen.length > MAX_ZEILEN) return { ok: false, fehler: 'zu_viele' }
  return { ok: true, zeilen: zeilen.filter((z): z is Record<string, unknown> => !!z && typeof z === 'object') }
}

export interface Rueckmeldung {
  gclid: string
  conversion_name: string
  conversion_time: string
  wert: number | string
  waehrung: string
}

/** Feld für CSV: Anführungszeichen nur wenn nötig, Formeln (= + - @) entschärft. */
function feld(v: string | number): string {
  let s = String(v)
  if (/^[=+@]/.test(s) || (/^-/.test(s) && !/^-?\d/.test(s))) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV im Format von Googles Vorlage «Conversions aus Klicks» (Zeitzone Zürich, Wert = Deckungsbeitrag in CHF). */
export function rueckmeldungCsv(zeilen: Rueckmeldung[]): string {
  const kopf = [
    'Parameters:TimeZone=Europe/Zurich',
    'Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency',
  ]
  const daten = zeilen
    .filter((z) => z.gclid && z.conversion_time)
    .map((z) =>
      [z.gclid, z.conversion_name, z.conversion_time, Number(z.wert).toFixed(2), z.waehrung].map(feld).join(','),
    )
  return [...kopf, ...daten].join('\r\n') + '\r\n'
}
