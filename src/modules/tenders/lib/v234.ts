import type { Dossier, DossierStatus } from '../types'

/**
 * Ausschreibungen wie im alten CRM V234 (Chris 03.12.2026, Entscheid 0067): eine Tagesliste mit Filtern
 * «Offen · Ja · Entschieden · Alle» und Empfehlung «Machen · Beobachten · Nicht machen». Hier steht, wie die
 * Stände des neuen Monitors auf diese Begriffe abgebildet werden.
 */
export const V234_STATUS = ['offen', 'ja', 'entschieden', 'alle'] as const
export type V234Status = (typeof V234_STATUS)[number]
export const V234_EMPFEHLUNG = ['machen', 'beobachten', 'nicht'] as const
export type V234Empfehlung = (typeof V234_EMPFEHLUNG)[number]

const OFFEN: readonly DossierStatus[] = ['pruefen', 'kontakt_fehlt', 'entwurf']
const JA: readonly DossierStatus[] = ['bewilligt', 'teilnahme', 'kalkulation']
const UMGESETZT: readonly DossierStatus[] = ['versendet', 'nachfassen', 'antwort', 'lead', 'eingereicht', 'zuschlag']
const NICHT: readonly DossierStatus[] = ['verworfen', 'nicht_teilnehmen', 'kein_interesse', 'absage']

/** Wartet das Dossier noch auf den Entscheid (V234 «Offen»)? */
export const istOffen = (d: Pick<Dossier, 'status'>): boolean => OFFEN.includes(d.status)

/** Mit Ja entschieden und noch nicht umgesetzt (V234 «Ja – morgen bei Chris»). */
export const istJa = (d: Pick<Dossier, 'status'>): boolean => JA.includes(d.status)

/** Umgesetzt: Anschreiben gesendet, Lead angelegt oder Angebot eingereicht (V234 «Umgesetzt»). */
export const istUmgesetzt = (d: Pick<Dossier, 'status'>): boolean => UMGESETZT.includes(d.status)

/** Empfehlung wie in V234 aus Spur, Stand und Go/No-Go. */
export function empfehlung(d: Pick<Dossier, 'status' | 'spur' | 'gng_entscheid'>): V234Empfehlung {
  if (NICHT.includes(d.status) || d.gng_entscheid === 'nogo') return 'nicht'
  if (d.spur === 'beobachten' || d.status === 'beobachten' || d.status === 'spaeter') return 'beobachten'
  return 'machen'
}

/** Trifft der Stand-Filter zu? */
export function trifftStatus(d: Pick<Dossier, 'status'>, f: V234Status): boolean {
  if (f === 'offen') return istOffen(d)
  if (f === 'ja') return istJa(d)
  if (f === 'entschieden') return !istOffen(d)
  return true
}

/** Tag, an dem der Monitor die Meldung brachte (Gruppe «Monitor vom …»). */
export const monitorTag = (d: Pick<Dossier, 'publiziert_am' | 'erstellt_am'>): string =>
  (d.publiziert_am ?? d.erstellt_am).slice(0, 10)

/** Neueste Tage zuerst, innerhalb eines Tages Machen vor Beobachten, dann nach Priorität. */
export function sortiere<T extends Dossier>(liste: readonly T[]): T[] {
  const e = { machen: 0, beobachten: 1, nicht: 2 }
  const p = { A: 0, B: 1, C: 2 }
  return [...liste].sort(
    (a, b) =>
      monitorTag(b).localeCompare(monitorTag(a)) ||
      e[empfehlung(a)] - e[empfehlung(b)] ||
      (a.prioritaet ? p[a.prioritaet] : 3) - (b.prioritaet ? p[b.prioritaet] : 3) ||
      a.nummer.localeCompare(b.nummer),
  )
}

/** Heutiges Datum in Zürich als JJJJ-MM-TT (für «Heute neu»). */
export const heuteZuerich = (jetzt: Date = new Date()): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(jetzt)
