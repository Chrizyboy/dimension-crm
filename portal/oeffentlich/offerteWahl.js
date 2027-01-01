// Regeln der Offerte zum Zusammenstellen, ohne Oberfläche: Was ist gerade wählbar, was fällt weg, was wird ersetzt.
// Die Regeln selbst («geht nur mit …», «geht nicht zusammen mit …») kommen aus der Datenbank und werden dort beim
// Senden nochmals geprüft. Hier werden sie nur angewendet, damit die Seite sofort zeigt, was geht.

/**
 * @typedef {{ k: string, name: string, preis_inkl_rappen: number, braucht: string[], nicht_mit: string[] }} Option
 */

/**
 * Wovon die Komponente mindestens eines braucht, das noch nicht gewählt ist. Leer heisst: wählbar.
 * Was sie selbst ersetzen würde, zählt nicht als Stütze.
 * @param {Option} o
 * @param {Set<string>} gewaehlt
 * @returns {string[]} Schlüssel, von denen eines zuerst gewählt sein muss
 */
export function fehlt(o, gewaehlt) {
  const moeglich = (o.braucht ?? []).filter((k) => !(o.nicht_mit ?? []).includes(k))
  if (!(o.braucht ?? []).length) return []
  return moeglich.some((k) => gewaehlt.has(k)) ? [] : moeglich
}

/** Entfernt, was ohne seine Stütze nicht mehr geht, bis nichts mehr wegfällt. */
function raeumeAuf(optionen, gewaehlt) {
  const weg = []
  for (let nochmal = true; nochmal;) {
    nochmal = false
    for (const o of optionen) {
      if (gewaehlt.has(o.k) && (o.braucht ?? []).length && !o.braucht.some((k) => gewaehlt.has(k))) {
        gewaehlt.delete(o.k)
        weg.push(o.k)
        nochmal = true
      }
    }
  }
  return weg
}

/**
 * Wählt eine Komponente an oder ab und sagt, was das auslöst.
 * @param {Option[]} optionen
 * @param {Set<string>} gewaehlt bisherige Auswahl (wird nicht verändert)
 * @param {string} k
 * @returns {{ gewaehlt: Set<string>, ersetzt: string[], entfaellt: string[], gesperrt: boolean }}
 */
export function schalte(optionen, gewaehlt, k) {
  const neu = new Set(gewaehlt)
  const o = optionen.find((x) => x.k === k)
  if (!o) return { gewaehlt: neu, ersetzt: [], entfaellt: [], gesperrt: true }
  if (neu.has(k)) {
    neu.delete(k)
    return { gewaehlt: neu, ersetzt: [], entfaellt: raeumeAuf(optionen, neu), gesperrt: false }
  }
  if (fehlt(o, neu).length) return { gewaehlt: neu, ersetzt: [], entfaellt: [], gesperrt: true }
  const ersetzt = (o.nicht_mit ?? []).filter((x) => neu.has(x))
  for (const x of ersetzt) neu.delete(x)
  neu.add(k)
  return { gewaehlt: neu, ersetzt, entfaellt: raeumeAuf(optionen, neu), gesperrt: false }
}

/**
 * Preis der Offerte mit der Auswahl. Zählt nur zusammen, was die Datenbank an Preisen liefert; gültig ist die Summe,
 * die die Datenbank beim Senden rechnet.
 * @param {number} grund
 * @param {Option[]} optionen
 * @param {Set<string>} gewaehlt
 * @returns {number} Rappen
 */
export function summe(grund, optionen, gewaehlt) {
  return optionen.reduce((s, o) => (gewaehlt.has(o.k) ? s + Number(o.preis_inkl_rappen) : s), Number(grund))
}

/** Dieselbe Auswahl? (Reihenfolge egal) */
export function gleich(a, b) {
  const [x, y] = [new Set(a), new Set(b)]
  return x.size === y.size && [...x].every((k) => y.has(k))
}
