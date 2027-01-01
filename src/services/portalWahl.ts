import { parseChf } from '@/lib/format'
import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Eine optionale Komponente der Offerte, wie Eturnity sie liefert. Der Preis ist der Kundenpreis. */
export interface WahlOption {
  /** Schlüssel aus Gruppe und Bezeichnung: bleibt gleich, wenn dieselbe Offerte nochmals eingelesen wird. */
  k: string
  name: string
  gruppe: string
  preis_rappen: number
  preis_inkl_rappen: number
  /** Nur bei mehreren Varianten: Buchstaben der Varianten, in denen die Komponente optional vorkommt. */
  varianten?: string[]
}

/** Eine Variante der Offerte, kurz: Buchstabe und Titel. Gepflegt wird sie im Bereich Offerten. */
export interface WahlVariante {
  k: string
  titel: string | null
}

/** Was der Berater zur Auswahl im Kundenportal sieht und einstellt (Entscheid 0077). */
export interface PortalWahl {
  optionen: WahlOption[]
  /** «Geht nur mit»: Komponente → mindestens eine davon muss auch gewählt sein. */
  braucht: Record<string, string[]>
  /** «Geht nicht zusammen mit»: Paare. */
  nicht_mit: [string, string][]
  empfohlen: string[]
  /** Varianten derselben Art (zwei Speicher, zwei Wechselrichter …): gehen nie zusammen, ausser ausdrücklich erlaubt. */
  gleiche_art?: [string, string][]
  /** Paare derselben Art, die der Berater ausdrücklich zusammen erlaubt hat. */
  zusammen?: [string, string][]
  /** Die Fassung der Offerte, die der Kunde gerade sieht (ohne sie gibt es nichts freizuschalten). */
  fassung_id: string | null
  /** Sieht der Kunde die Auswahl jetzt? Gilt nur für genau die Fassung, für die freigeschaltet wurde. */
  aktiv: boolean
  /** «Werkvertrag gleich unterschreiben» (Entscheid 0079). Fehlt bei einem älteren Stand der Datenbank. */
  vertrag?: WahlVertrag
  /** Der jüngste Wunsch des Kunden aus dem Portal zu dieser Offerte, wenn es einen gibt. */
  wunsch?: WahlWunsch | null
  /** Die Varianten der Offerte (leer oder eine = keine Wahl zwischen Varianten). */
  varianten?: WahlVariante[]
  /** Die gewählte Variante (im CRM oder vom Kunden im Portal), sonst leer. */
  variante?: string | null
  /** Je Variante die Schlüssel der Komponenten, die der Kunde dort nach den gespeicherten Regeln wählen kann. */
  je_variante?: Record<string, string[]>
}

/** Was der Kunde im Portal gewählt und dazu geschrieben hat. */
export interface WahlWunsch {
  am: string
  /** Der Text, wie er auch in der Aufgabe «Wunsch zur Offerte» steht. */
  text: string
  /** Schlüssel der gewählten Komponenten. */
  auswahl: string[] | null
  aufgabe_id: string | null
  /** Noch nicht beantwortet. */
  offen: boolean
}

/** Wer für uns unterschreiben kann, und ob die Unterschrift dafür bereitliegt. */
export interface WahlUnterzeichner {
  id: string
  name: string
  ich: boolean
  /** Die Person hat ihre Unterschrift in «Mein Konto» hinterlegt. */
  hinterlegt: boolean
  /** Hinterlegt UND von der Person selbst fürs Kundenportal erlaubt. */
  bereit: boolean
}

/** Stand von «Werkvertrag gleich unterschreiben» zu einer Offerte, wie die Datenbank ihn nennt. */
export interface WahlVertrag {
  aktiv: boolean
  kondition: string | null
  /** Die übliche Zahlungsbedingung für diese Offerte (wie beim Auftrag im CRM), solange nichts gespeichert ist. */
  vorschlag?: string
  anzahlung_rappen: number | null
  /** Eigene Raten (nur bei Zahlungsbedingung «eigene»): Bezeichnung, wie sie im Vertrag steht, und Prozent. */
  raten?: WahlRate[] | null
  /** Welche Zahlungsbedingungen zur Auswahl stehen (`einstellungen.werkvertrag.konditionen`); fehlt = alle. */
  konditionen?: string[] | null
  /** Höchstzahl eigener Raten (`einstellungen.werkvertrag.max_raten`); fehlt = 6 wie in der Datenbank. */
  max_raten?: number | null
  unterzeichner_id: string | null
  /** Darf die angemeldete Person das einstellen? (Administration oder wer Verträge fürs Portal freigibt.) */
  darf: boolean
  /** Namen derer, die es einstellen dürfen (für den Hinweis an alle anderen). */
  freigeber?: string[]
  /** Ist das Unterschreiben im Portal für dieses Mandat eingeschaltet? */
  unterschrift_an: boolean
  unterzeichner: WahlUnterzeichner[]
  /** Der Werkvertrag, den es zur Offerte schon gibt (aus dem Portal oder von Hand erstellt). */
  werkvertrag: { id: string; nummer: string; status: string; aus_portal: boolean; betrag_rappen: number } | null
}

/** Eine eigene Rate: Bezeichnung und Anteil in Prozent. (Als `type`, damit sie als JSON an die Datenbank geht.) */
export type WahlRate = {
  text: string
  prozent: number
}

/** Was die App zu «Werkvertrag gleich unterschreiben» speichert. */
export interface VertragRegel {
  aktiv: boolean
  kondition: string
  anzahlung_rappen?: number
  raten?: WahlRate[]
  unterzeichner_id: string | null
}

/** Die Regeln, wie die App sie der Datenbank übergibt. */
export type WahlRegeln = Pick<PortalWahl, 'braucht' | 'nicht_mit' | 'empfohlen'> & { zusammen: [string, string][] }

/** Optionale Komponenten, Regeln und Stand der Auswahl einer Offerte. */
export async function ladePortalWahl(offerteId: string): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl', { p_offerte: offerteId })
  if (error) throw error
  return data as unknown as PortalWahl
}

/**
 * Schaltet die Auswahl für die freigegebene Fassung frei. Die Datenbank lehnt Regeln ab, die sich widersprechen.
 * Ohne `vertrag` bleibt, was zu «Werkvertrag gleich unterschreiben» schon gespeichert ist.
 */
export async function portalWahlFreischalten(
  offerteId: string,
  regeln: WahlRegeln,
  vertrag?: VertragRegel,
): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl_setzen', {
    p_offerte: offerteId,
    p_regeln: vertrag ? { ...regeln, vertrag: { ...vertrag } } : regeln,
  })
  if (error) throw error
  return data as unknown as PortalWahl
}

/** Schaltet die Auswahl im Portal aus. Die Regeln bleiben als Vorschlag stehen. */
export async function portalWahlAus(offerteId: string): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl_setzen', {
    p_offerte: offerteId,
    p_regeln: { aus: true },
  })
  if (error) throw error
  return data as unknown as PortalWahl
}

/** Stehen zwei Komponenten als Paar in «geht nicht zusammen mit»? */
export function schliesstAus(paare: [string, string][], a: string, b: string): boolean {
  return paare.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** Setzt oder löst ein Paar in «geht nicht zusammen mit». */
export function setzePaar(paare: [string, string][], a: string, b: string, an: boolean): [string, string][] {
  const ohne = paare.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)))
  return an ? [...ohne, [a, b]] : ohne
}

/**
 * Die Regeln, wie sie gelten: Varianten derselben Art schliessen sich aus, auch wenn noch niemand etwas angekreuzt
 * hat. Die Datenbank setzt dasselbe beim Freischalten durch; hier nur, damit der Berater es vorher schon sieht.
 */
export function geltendeRegeln(w: PortalWahl): WahlRegeln {
  const zusammen = w.zusammen ?? []
  const fehlt = (w.gleiche_art ?? []).filter(
    ([a, b]) => !schliesstAus(zusammen, a, b) && !schliesstAus(w.nicht_mit, a, b),
  )
  return { braucht: w.braucht, nicht_mit: [...w.nicht_mit, ...fehlt], empfohlen: w.empfohlen, zusammen }
}

/** Was im Abschnitt «Werkvertrag gleich unterschreiben» gerade eingestellt ist (Anzahlung als getippter Text). */
export interface VertragEntwurf {
  aktiv: boolean
  kondition: string
  anzahlung: string
  raten: WahlRate[]
  unterzeichner_id: string | null
}

/** Höchstzahl eigener Raten: aus den Einstellungen, sonst die Grenze der Datenbank. */
export const maxRaten = (v: Pick<WahlVertrag, 'max_raten'>) => (v.max_raten && v.max_raten > 0 ? v.max_raten : 6)

/** Summe der eigenen Raten in Prozent (auf Hundertstel, gegen Rundungsreste beim Addieren). */
export const ratenSumme = (raten: readonly WahlRate[]) =>
  Math.round(raten.reduce((s, r) => s + (Number.isFinite(r.prozent) ? r.prozent : 0), 0) * 100) / 100

/** Gültig wie in der Datenbank: jede Rate mit Bezeichnung und mehr als 0 %, zusammen genau 100 %, nicht zu viele. */
export const ratenGueltig = (raten: readonly WahlRate[], max: number) =>
  raten.length > 0 &&
  raten.length <= max &&
  raten.every((r) => r.text.trim() !== '' && r.prozent > 0) &&
  ratenSumme(raten) === 100

/**
 * Startwerte: was gespeichert ist; sonst die übliche Bedingung und die eigene Unterschrift, wenn sie bereitliegt
 * (sonst die erste Person, deren Unterschrift bereitliegt).
 */
export function vertragStart(v: WahlVertrag): VertragEntwurf {
  const vorschlag = v.unterzeichner.find((u) => u.ich && u.bereit) ?? v.unterzeichner.find((u) => u.bereit)
  return {
    aktiv: v.aktiv,
    kondition: v.kondition ?? v.vorschlag ?? '40_30_30',
    anzahlung: v.anzahlung_rappen ? (v.anzahlung_rappen / 100).toFixed(2) : '',
    raten: v.raten ?? [],
    unterzeichner_id: v.unterzeichner_id ?? vorschlag?.id ?? null,
  }
}

/** Der Entwurf, wie ihn die Datenbank bekommt. */
export function vertragRegel(e: VertragEntwurf): VertragRegel {
  const anzahlung = e.kondition === 'anzahlung' ? parseChf(e.anzahlung) : null
  return {
    aktiv: e.aktiv,
    kondition: e.kondition,
    ...(anzahlung ? { anzahlung_rappen: anzahlung } : {}),
    ...(e.kondition === 'eigene' ? { raten: e.raten.map((r) => ({ text: r.text.trim(), prozent: r.prozent })) } : {}),
    unterzeichner_id: e.unterzeichner_id,
  }
}

/**
 * Warum sich «Werkvertrag gleich unterschreiben» so noch nicht speichern lässt, oder null. Die Datenbank prüft
 * dasselbe; hier, damit der Grund schon vor dem Klick dasteht.
 */
export function vertragGrund(
  v: WahlVertrag,
  e: VertragEntwurf,
): {
  art: 'waehlen' | 'fehlt' | 'fehltIch' | 'nichtErlaubt' | 'nichtErlaubtIch' | 'anzahlung' | 'raten'
  name: string
} | null {
  if (!e.aktiv) return null
  const u = v.unterzeichner.find((x) => x.id === e.unterzeichner_id)
  if (!u) return { art: 'waehlen', name: '' }
  if (!u.hinterlegt) return { art: u.ich ? 'fehltIch' : 'fehlt', name: u.name }
  if (!u.bereit) return { art: u.ich ? 'nichtErlaubtIch' : 'nichtErlaubt', name: u.name }
  if (e.kondition === 'anzahlung' && !((parseChf(e.anzahlung) ?? 0) > 0)) return { art: 'anzahlung', name: '' }
  if (e.kondition === 'eigene' && !ratenGueltig(e.raten, maxRaten(v))) return { art: 'raten', name: '' }
  return null
}

/** Hat sich am Entwurf gegenüber dem gespeicherten Stand etwas geändert? */
export function vertragGeaendert(v: WahlVertrag, e: VertragEntwurf): boolean {
  const s = vertragStart(v)
  if (e.aktiv !== v.aktiv) return true
  if (!e.aktiv) return false
  return (
    e.kondition !== s.kondition ||
    e.unterzeichner_id !== v.unterzeichner_id ||
    e.anzahlung !== s.anzahlung ||
    (e.kondition === 'eigene' && JSON.stringify(e.raten) !== JSON.stringify(s.raten))
  )
}
