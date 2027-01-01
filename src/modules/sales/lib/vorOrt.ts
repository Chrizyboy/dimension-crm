import type { Besichtigung } from './besichtigung'

/** Text in beiden Sprachen; Checklisten sind Daten (einstellungen.vor_ort) und tragen ihre Texte selbst. */
export interface Zweisprachig {
  de: string
  fr: string
}

/**
 * Wann ein Feld, Foto oder Teil erscheint (Checkliste denkt mit): alle angegebenen Teile müssen zutreffen.
 * `feld` + `ist`: Wert ist einer davon; `feld` + `vor`: Zahl ist kleiner (Baujahr vor 1990); `bereich`: angetippt.
 */
export interface Bedingung {
  feld?: string
  ist?: string[]
  vor?: number
  bereich?: string
}

/** Eine Bedingung oder eine Liste davon (dann reicht eine). */
export type Wenn = Bedingung | Bedingung[]

/** Auswahl-Wert; `abklaeren` macht daraus einen offenen Punkt für den Innendienst (z. B. «Unbekannt»). */
export type VorOrtOption = Zweisprachig & { wert: string; abklaeren?: boolean }

/** Ein Feld der Checkliste: Zahl (mit Einheit), kurzer Text, längere Notiz, Auswahl oder Datum. */
export interface VorOrtFeld {
  schluessel: string
  text: Zweisprachig
  art: 'zahl' | 'text' | 'notiz' | 'wahl' | 'datum'
  einheit?: string
  optionen?: VorOrtOption[]
  /** Ohne Wert kein vollständiger Termin. Standard: ja. */
  pflicht?: boolean
  /** Kleiner Hinweis unter dem Feld (was genau, wie messen). */
  hinweis?: Zweisprachig
  wenn?: Wenn
}

/** Ein Pflichtfoto; abgelegt im Lead unter dem Ordner `besichtigung_<schluessel>`. */
export interface VorOrtFoto {
  schluessel: string
  text: Zweisprachig
  pflicht?: boolean
  hinweis?: Zweisprachig
  wenn?: Wenn
  /** Im Haus aufgenommen: ohne Fotofreigabe des Kunden nur freiwillig. */
  innen?: boolean
  /** Wohnräume: nur mit voller Fotofreigabe Pflicht. */
  privat?: boolean
}

/** Ein Teil der Checkliste: «Allgemein» gilt immer, die Bereiche nur, wenn sie angetippt sind. */
export interface VorOrtTeil {
  schluessel: string
  text: Zweisprachig
  felder: VorOrtFeld[]
  fotos: VorOrtFoto[]
  /** Hinweis oben im Teil (Sicherheit, Datenschutz). */
  hinweis?: Zweisprachig
  /** Nur bei Zusatz-Teilen: wann der Teil von selbst erscheint. */
  wenn?: Wenn
}

/** Checklisten des Vor-Ort-Termins. */
export interface VorOrtEinstellung {
  allgemein: VorOrtTeil
  /** Teile, die von selbst erscheinen (Sicherheit bei Asbestverdacht, Mehrfamilienhaus, Gewerbe). */
  zusatz?: VorOrtTeil[]
  bereiche: VorOrtTeil[]
}

/** Ergebnis des Termins: «abgeschlossen» heisst nicht automatisch «Andy kann offerieren». */
export type VorOrtErgebnis =
  'offertbereit' | 'unterlagen' | 'abklaerung' | 'entscheid' | 'zweite' | 'spaeter' | 'kein_interesse'

/** Was der Termin speichert: die bisherigen Besichtigungs-Felder plus Bereiche, weitere Werte und Abschluss. */
export type VorOrtDaten = Besichtigung & {
  bereiche?: string[]
  werte?: Record<string, string>
  /** Grund, wenn ohne vollständige Checkliste abgeschlossen wurde (bis 1.3.55). */
  grund?: string
  /** Fotos, die nicht gemacht werden konnten, mit Grund (nicht zugänglich, Kunde will nicht …). */
  fotoOhne?: Record<string, string>
  ergebnis?: VorOrtErgebnis
  /** Was fehlt oder zu tun ist (Pflicht ausser bei «offertbereit»). */
  offen?: string
  abgeschlossenAm?: string
  /** Person, die vor Ort war (für Rückfragen des Innendienstes). */
  von?: string
  /** Zeitpunkt der letzten Eingabe; entscheidet, ob die Kopie im Gerät neuer ist als die in der Datenbank. */
  geaendert?: string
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

/** Trifft die Bedingung zu? Ohne Bedingung immer. */
export function gilt(wenn: Wenn | undefined, d: VorOrtDaten | null | undefined, bereiche: readonly string[]): boolean {
  if (!wenn) return true
  if (Array.isArray(wenn)) return wenn.some((w) => gilt(w, d, bereiche))
  if (wenn.bereich && !bereiche.includes(wenn.bereich)) return false
  if (wenn.feld) {
    const w = feldWert(d, wenn.feld)
    if (wenn.ist && !wenn.ist.includes(w)) return false
    if (wenn.vor !== undefined && !(Number(w) > 0 && Number(w) < wenn.vor)) return false
  }
  return true
}

/** Anker eines Teils auf der Seite, damit die Foto-Übersicht dorthin springen kann. */
export function vorOrtTeilAnker(teil: string): string {
  return `vor-ort-teil-${teil}`
}

/** Sichtbare Teile in der Reihenfolge der Seite: Allgemein, Zusatz-Teile, die zutreffen, gewählte Bereiche. */
export function sichtbareTeile(d: VorOrtDaten | null | undefined, bereiche: readonly string[], e: VorOrtEinstellung) {
  return [
    e.allgemein,
    ...(e.zusatz ?? []).filter((z) => gilt(z.wenn, d, bereiche)),
    ...e.bereiche.filter((b) => bereiche.includes(b.schluessel)),
  ]
}

/** Ist ein Foto Pflicht? Freiwillige nie; Fotos im Haus nur mit Fotofreigabe des Kunden (Datenschutz). */
export function fotoPflicht(f: VorOrtFoto, d: VorOrtDaten | null | undefined): boolean {
  if (f.pflicht === false) return false
  const freigabe = feldWert(d, 'fotofreigabe')
  if (f.innen && freigabe === 'nein') return false
  if (f.privat && freigabe !== 'ja') return false
  return true
}

/** Ein offener oder erledigter Punkt. `ohne`: Foto bewusst nicht gemacht, mit Grund. */
export interface VorOrtPunkt {
  teil: string
  schluessel: string
  art: 'feld' | 'foto'
  erledigt: boolean
  ohne?: string
}

/**
 * Alle Pflichtpunkte der sichtbaren Teile; was in zwei Teilen vorkommt, zählt einmal. `ordner` sind die Ordner
 * der Fotos im Lead und im Gerät (noch nicht übertragen zählt auch).
 */
export function vorOrtPunkte(
  d: VorOrtDaten | null | undefined,
  bereiche: readonly string[],
  ordner: readonly (string | null)[],
  e: VorOrtEinstellung,
): VorOrtPunkt[] {
  const gesehen = new Set<string>()
  const punkte: VorOrtPunkt[] = []
  for (const teil of sichtbareTeile(d, bereiche, e)) {
    for (const f of teil.felder) {
      if (f.pflicht === false || gesehen.has(`f:${f.schluessel}`) || !gilt(f.wenn, d, bereiche)) continue
      gesehen.add(`f:${f.schluessel}`)
      punkte.push({
        teil: teil.schluessel,
        schluessel: f.schluessel,
        art: 'feld',
        erledigt: feldWert(d, f.schluessel).trim() !== '',
      })
    }
    for (const f of teil.fotos) {
      if (!fotoPflicht(f, d) || gesehen.has(`b:${f.schluessel}`) || !gilt(f.wenn, d, bereiche)) continue
      gesehen.add(`b:${f.schluessel}`)
      const ohne = d?.fotoOhne?.[f.schluessel]
      punkte.push({
        teil: teil.schluessel,
        schluessel: f.schluessel,
        art: 'foto',
        erledigt: ordner.includes(vorOrtOrdner(f.schluessel)) || !!ohne,
        ...(ohne ? { ohne } : {}),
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
    zusatz: Array.isArray(g.zusatz) && g.zusatz.every(gueltig) ? g.zusatz : (standard.zusatz ?? []),
    bereiche:
      Array.isArray(g.bereiche) && g.bereiche.every(gueltig) && g.bereiche.length ? g.bereiche : standard.bereiche,
  }
}
