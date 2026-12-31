import type { Besichtigung } from './besichtigung'

/** Text in beiden Sprachen; Checklisten sind Daten (einstellungen.vor_ort) und tragen ihre Texte selbst. */
export interface Zweisprachig {
  de: string
  fr: string
}

/** Ein Feld der Checkliste: Zahl (mit Einheit), kurzer Text, längere Notiz, Auswahl oder Datum. */
export interface VorOrtFeld {
  schluessel: string
  text: Zweisprachig
  art: 'zahl' | 'text' | 'notiz' | 'wahl' | 'datum'
  einheit?: string
  optionen?: (Zweisprachig & { wert: string })[]
  /** Ohne Wert kein vollständiger Termin. Standard: ja. */
  pflicht?: boolean
}

/** Ein Pflichtfoto; abgelegt im Lead unter dem Ordner `besichtigung_<schluessel>`. */
export interface VorOrtFoto {
  schluessel: string
  text: Zweisprachig
  pflicht?: boolean
}

/** Ein Teil der Checkliste: «Allgemein» gilt immer, die Bereiche nur, wenn sie angetippt sind. */
export interface VorOrtTeil {
  schluessel: string
  text: Zweisprachig
  felder: VorOrtFeld[]
  fotos: VorOrtFoto[]
}

/** Checklisten des Vor-Ort-Termins. */
export interface VorOrtEinstellung {
  allgemein: VorOrtTeil
  bereiche: VorOrtTeil[]
}

/** Was der Termin speichert: die bisherigen Besichtigungs-Felder plus Bereiche, weitere Werte und Grund. */
export type VorOrtDaten = Besichtigung & {
  bereiche?: string[]
  werte?: Record<string, string>
  /** Grund, wenn ohne vollständige Checkliste abgeschlossen wurde. */
  grund?: string
}

/** Felder, die schon vor dem Vor-Ort-Modus oben in `besichtigung` standen (Terminblatt, altes CRM). */
const OBEN = new Set<string>([
  'datum',
  'flaeche',
  'ausrichtung',
  'neigung',
  'material',
  'anschluss',
  'verbrauch',
  'notiz',
])

/** Wert eines Feldes lesen, egal ob er oben oder unter `werte` steht. */
export function feldWert(d: VorOrtDaten | null | undefined, schluessel: string): string {
  if (!d) return ''
  const v = OBEN.has(schluessel) ? d[schluessel as keyof Besichtigung] : d.werte?.[schluessel]
  return typeof v === 'string' ? v : ''
}

/** Wert setzen; gibt ein neues Objekt zurück. */
export function mitFeld(d: VorOrtDaten, schluessel: string, wert: string): VorOrtDaten {
  if (OBEN.has(schluessel)) return { ...d, [schluessel]: wert }
  return { ...d, werte: { ...(d.werte ?? {}), [schluessel]: wert } }
}

/** Bereiche, die der Termin zeigt: gewählte, sonst aus dem Interesse des Leads vorgeschlagen. */
export function startBereiche(d: VorOrtDaten | null | undefined, interesse: readonly string[], e: VorOrtEinstellung) {
  const bekannt = new Set(e.bereiche.map((b) => b.schluessel))
  if (d?.bereiche) return d.bereiche.filter((b) => bekannt.has(b))
  const aus = interesse.filter((i) => bekannt.has(i))
  return aus.length ? aus : [e.bereiche[0]?.schluessel ?? 'pv']
}

/** Ordnername eines Vor-Ort-Fotos in den Lead-Dateien (gleich wie bei der bisherigen Besichtigung). */
export function vorOrtOrdner(foto: string): string {
  return `besichtigung_${foto}`
}

/** Ein offener oder erledigter Punkt. */
export interface VorOrtPunkt {
  teil: string
  schluessel: string
  art: 'feld' | 'foto'
  erledigt: boolean
}

/** Alle Pflichtpunkte von «Allgemein» und den gewählten Bereichen; Fotos zählen, die einmal vorkommen. */
export function vorOrtPunkte(
  d: VorOrtDaten | null | undefined,
  bereiche: readonly string[],
  ordner: readonly (string | null)[],
  e: VorOrtEinstellung,
): VorOrtPunkt[] {
  const teile = [e.allgemein, ...e.bereiche.filter((b) => bereiche.includes(b.schluessel))]
  const gesehen = new Set<string>()
  const punkte: VorOrtPunkt[] = []
  for (const teil of teile) {
    for (const f of teil.felder) {
      if (f.pflicht === false || gesehen.has(`f:${f.schluessel}`)) continue
      gesehen.add(`f:${f.schluessel}`)
      punkte.push({
        teil: teil.schluessel,
        schluessel: f.schluessel,
        art: 'feld',
        erledigt: feldWert(d, f.schluessel).trim() !== '',
      })
    }
    for (const f of teil.fotos) {
      if (f.pflicht === false || gesehen.has(`b:${f.schluessel}`)) continue
      gesehen.add(`b:${f.schluessel}`)
      punkte.push({
        teil: teil.schluessel,
        schluessel: f.schluessel,
        art: 'foto',
        erledigt: ordner.includes(vorOrtOrdner(f.schluessel)),
      })
    }
  }
  return punkte
}

/** «12/18» für Kopf und Abschnitt. */
export function vorOrtStand(punkte: readonly VorOrtPunkt[]): { erledigt: number; total: number; text: string } {
  const erledigt = punkte.filter((p) => p.erledigt).length
  return { erledigt, total: punkte.length, text: `${erledigt}/${punkte.length}` }
}

/**
 * Einstellung aus der Datenbank über den Standard legen: eigene Teile ersetzen den Standard ganz, damit
 * Andy oder Chris eine Liste ändern können, ohne dass programmiert werden muss.
 */
export function vorOrtEinstellung(gespeichert: unknown, standard: VorOrtEinstellung): VorOrtEinstellung {
  if (!gespeichert || typeof gespeichert !== 'object') return standard
  const g = gespeichert as Partial<VorOrtEinstellung>
  const gueltig = (t: unknown): t is VorOrtTeil =>
    !!t && typeof t === 'object' && Array.isArray((t as VorOrtTeil).felder) && Array.isArray((t as VorOrtTeil).fotos)
  return {
    allgemein: gueltig(g.allgemein) ? g.allgemein : standard.allgemein,
    bereiche:
      Array.isArray(g.bereiche) && g.bereiche.every(gueltig) && g.bereiche.length ? g.bereiche : standard.bereiche,
  }
}
