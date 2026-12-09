/*
 * Artikelliste aus dem «K2 Base Bericht» (Planungsprogramm von K2 Systems). Eturnity fasst die Unterkonstruktion oft
 * zu einer Zeile «K2 Systems» zusammen; erst der K2-Bericht nennt jedes Teil mit Art-Nr. und Anzahl. Der Bericht hat je
 * Dachfläche eine Liste und am Ende die Gesamtliste: gezählt wird nur die letzte. Inhalt ist Daten (CLAUDE.md Regel 7).
 */

/** Ein Teil aus der K2-Artikelliste. */
export interface K2Position {
  artikelnummer: string
  name: string
  menge: number
}

/** Gelesene K2-Liste mit der Offertnummer aus dem Projektnamen («200018 - Rindlisbacher …»), falls vorhanden. */
export interface K2Liste {
  nummer?: string
  positionen: K2Position[]
}

const KOPF = /^Position\s+Art-?Nr\.?\s+Artikel\s+Anzahl/i
// «7  2004393  SingleRail 36; 4.80 m  16  59,1 kg»: Gewicht am Ende macht die Anzahl davor eindeutig.
const ZEILE = /^\d+\s+([0-9A-Za-z.-]{3,30})\s+(.+?)\s+(\d+(?:[.,]\d+)?)\s+\d+(?:[.,]\d+)?\s*kg$/

/** Erkennt den K2-Bericht an seiner ersten Seite. */
export function istK2Bericht(zeilen: readonly string[]): boolean {
  return zeilen.slice(0, 40).some((z) => /K2 Base (Bericht|Report)/i.test(z))
}

/** Liest die Gesamt-Artikelliste (die letzte Liste im Bericht). Leer, wenn keine gefunden. */
export function leseK2Liste(zeilen: readonly string[]): K2Liste {
  const z = zeilen.map((x) => x.replace(/\s+/g, ' ').trim())
  const listen: K2Position[][] = []
  let aktuell: K2Position[] | null = null
  for (const zeile of z) {
    if (KOPF.test(zeile)) {
      aktuell = []
      listen.push(aktuell)
      continue
    }
    if (!aktuell) continue
    if (/^Summe\b/i.test(zeile)) {
      aktuell = null
      continue
    }
    const m = ZEILE.exec(zeile)
    if (m?.[1] && m[2] && m[3]) {
      aktuell.push({ artikelnummer: m[1], name: m[2], menge: Number(m[3].replace(',', '.')) })
    }
  }
  const nummer = z
    .slice(0, 40)
    .join(' ')
    .match(/K2 Base (?:Bericht|Report)\S*\s+(\d{6})\b/i)?.[1]
  const positionen = listen.filter((l) => l.length > 0).at(-1) ?? []
  return nummer ? { nummer, positionen } : { positionen }
}
