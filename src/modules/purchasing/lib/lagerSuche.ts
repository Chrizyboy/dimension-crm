/**
 * Suche im Lager (Chris 07.12.2026: «baue eine intelligente Suche ein»). Findet Artikel auch mit Tippfehlern,
 * Mehrzahl, Abkürzungen und Massen in anderer Schreibweise: «schraub 6x80», «tellerkopf 6,0 × 80 mm», «wr fronius»,
 * «K5E» (Platz). Jedes Suchwort muss passen (Artikel, Nummer, Platz, Bereich, Notiz); die Treffer kommen nach Güte.
 */

/** Gängige Kürzel im Lager → ausgeschriebenes Wort (beide Richtungen werden gesucht). */
const KUERZEL: Record<string, string[]> = {
  wr: ['wechselrichter'],
  uk: ['unterkonstruktion'],
  sk: ['senkkopf'],
  tk: ['tellerkopf'],
  lk: ['linsenkopf'],
  vz: ['verzinkt'],
  edelstahl: ['a2', 'a4', 'inox'],
  inox: ['edelstahl', 'a2', 'a4'],
  schraube: ['schr'],
  kabel: ['leitung'],
  modul: ['panel', 'module'],
  stecker: ['mc4'],
  akku: ['batterie', 'speicher'],
  batterie: ['akku', 'speicher'],
}

/** Kleinbuchstaben, Umlaute ausgeschrieben, Masse vereinheitlicht («6,0 × 80 mm» → «6x80mm»). */
export function normalisiere(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[×*]/g, 'x')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d)\.0(?!\d)/g, '$1')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1x')
    .replace(/(\d)\s+(mm|cm|m|kg|w|kw|kwp|v|a|mm2|ah)\b/g, '$1$2')
    .replace(/[^a-z0-9.x/-]+/g, ' ')
    .trim()
}

/** Wortstamm ohne deutsche/französische Mehrzahl-Endung, damit «schrauben» «Schraube» findet. */
function stamm(w: string): string {
  if (w.length < 5 || /\d/.test(w)) return w
  return w.replace(/(en|er|e|n|s)$/, '')
}

/** Tippfehler-Abstand (vertauschte Buchstaben zählen als ein Fehler), Abbruch sobald mehr als `max`. */
function abstand(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let vorvorher: number[] = []
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [i]
    let kleinste = i
    for (let j = 1; j <= b.length; j++) {
      let wert = Math.min(
        (vorher[j] ?? 0) + 1,
        (jetzt[j - 1] ?? 0) + 1,
        (vorher[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        wert = Math.min(wert, (vorvorher[j - 2] ?? 0) + 1)
      jetzt.push(wert)
      kleinste = Math.min(kleinste, wert)
    }
    if (kleinste > max) return max + 1
    vorvorher = vorher
    vorher = jetzt
  }
  return vorher[b.length] ?? max + 1
}

/** Wie gut ein Suchwort in den Text passt: 0 = gar nicht, 4 = ganzes Wort. */
function wortGuete(wort: string, text: string, woerter: readonly string[]): number {
  if (woerter.includes(wort)) return 4
  if (woerter.some((w) => w.startsWith(wort))) return 3
  if (text.includes(wort)) return 2
  // Zahlen und Masse nur genau, sonst findet «6x80» auch «6x60».
  if (/\d/.test(wort)) return 0
  const s = stamm(wort)
  if (s.length >= 3 && woerter.some((w) => stamm(w) === s || w.startsWith(s))) return 2.5
  if (wort.length < 4) return 0
  const max = wort.length >= 8 ? 2 : 1
  return woerter.some((w) => abstand(wort, w.slice(0, wort.length + 1), max) <= max || abstand(wort, w, max) <= max)
    ? 1
    : 0
}

/** Eine Suchanfrage, vorbereitet für viele Zeilen. */
export interface Anfrage {
  woerter: string[]
  leer: boolean
}

/** Bereitet die Suche einmal vor (Wörter normalisiert). */
export function anfrage(suche: string): Anfrage {
  const woerter = normalisiere(suche).split(/\s+/).filter(Boolean)
  return { woerter, leer: woerter.length === 0 }
}

/** Felder einer Zeile, in denen gesucht wird; Artikelnummer und Platz zählen etwas mehr. */
export interface SuchFelder {
  artikel: string
  nummer?: string | null
  platz?: string | null
  weiteres?: string
}

/**
 * Güte einer Zeile für die Anfrage: 0 = kein Treffer (ein Wort passt nirgends), sonst je höher desto besser.
 * Ein Platz-Code wie «K5E1» oder eine Artikelnummer genau getroffen gewinnt immer.
 */
export function guete(a: Anfrage, f: SuchFelder): number {
  if (a.leer) return 1
  const text = normalisiere(`${f.artikel} ${f.weiteres ?? ''}`)
  const nummer = normalisiere(f.nummer ?? '').replace(/[\s-]+/g, '')
  const platz = normalisiere(f.platz ?? '').replace(/[\s-]+/g, '')
  const woerter = text.split(/\s+/)
  let summe = 0
  for (const w of a.woerter) {
    const kompakt = w.replace(/[\s-]+/g, '')
    let g = 0
    if (nummer && (nummer === kompakt || (kompakt.length >= 3 && nummer.includes(kompakt))))
      g = nummer === kompakt ? 8 : 5
    if (platz && platz.startsWith(kompakt) && /^[a-z]{1,2}\d/.test(kompakt)) g = Math.max(g, platz === kompakt ? 8 : 6)
    g = Math.max(g, wortGuete(w, text, woerter))
    if (g === 0)
      for (const [k, liste] of Object.entries(KUERZEL)) {
        const passt = k === w ? liste : liste.includes(w) ? [k] : []
        for (const ersatz of passt) g = Math.max(g, wortGuete(ersatz, text, woerter) * 0.8)
      }
    if (g === 0) return 0
    summe += g
  }
  return summe
}
