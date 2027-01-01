// Kundenportal «Mein Halora»: die Unterschrift von Hand, wie die Seite sie zeichnet. Nur Striche aus ganzen Zahlen
// kommen durch, nie ein Bild oder Text: so kann über dieses Feld nichts anderes in die Datenbank gelangen.

/** Unterschrift als Striche im Feld 1000 × 400: je Strich x, y, x, y … */
export interface Zeichnung {
  striche: number[][]
}

/** Breite und Höhe des Felds, in dem die Seite zeichnet. */
export const ZEICHNUNG_FELD = { breite: 1000, hoehe: 400 }
/** Grenzen, gleich wie in der Datenbank (`intern.portal_zeichnung_ok`). */
export const ZEICHNUNG_GRENZEN = { striche: 120, punkte: 1200, mindestens: 8 }

/**
 * Liest eine Unterschrift. `null`, wenn es keine ist: kein Objekt, kein Strich, zu viele Punkte, eine Zahl ausserhalb
 * des Felds oder etwas anderes als ganze Zahlen.
 */
export function leseZeichnung(wert: unknown): Zeichnung | null {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) return null
  const roh = (wert as { striche?: unknown }).striche
  if (!Array.isArray(roh) || roh.length < 1 || roh.length > ZEICHNUNG_GRENZEN.striche) return null
  let punkte = 0
  const striche: number[][] = []
  for (const s of roh) {
    if (!Array.isArray(s) || s.length < 4 || s.length % 2 !== 0) return null
    punkte += s.length / 2
    if (punkte > ZEICHNUNG_GRENZEN.punkte) return null
    const strich: number[] = []
    for (let i = 0; i < s.length; i++) {
      const n: unknown = s[i]
      const grenze = i % 2 === 0 ? ZEICHNUNG_FELD.breite : ZEICHNUNG_FELD.hoehe
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > grenze) return null
      strich.push(n)
    }
    striche.push(strich)
  }
  return punkte >= ZEICHNUNG_GRENZEN.mindestens ? { striche } : null
}
