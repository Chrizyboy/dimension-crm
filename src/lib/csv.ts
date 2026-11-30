/** CSV-Dateien lesen (Excel-Export aus der Schweiz: meist «;»). */

/** CSV (Trennzeichen ; , oder Tab, Anführungszeichen) in Zeilen und Zellen. */
export function leseCsv(inhalt: string): string[][] {
  const erste = inhalt.split(/\r?\n/, 1)[0] ?? ''
  const trenner = [';', '\t', ','].sort((a, b) => erste.split(b).length - erste.split(a).length)[0] ?? ';'
  const zeilen: string[][] = []
  let zeile: string[] = []
  let feld = ''
  let inAnf = false
  for (let i = 0; i < inhalt.length; i++) {
    const c = inhalt.charAt(i)
    if (inAnf) {
      if (c === '"' && inhalt[i + 1] === '"') {
        feld += '"'
        i++
      } else if (c === '"') inAnf = false
      else feld += c
    } else if (c === '"') inAnf = true
    else if (c === trenner) {
      zeile.push(feld)
      feld = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && inhalt[i + 1] === '\n') i++
      zeile.push(feld)
      zeilen.push(zeile)
      zeile = []
      feld = ''
    } else feld += c
  }
  if (feld || zeile.length) {
    zeile.push(feld)
    zeilen.push(zeile)
  }
  return zeilen.filter((r) => r.some((x) => x.trim()))
}
