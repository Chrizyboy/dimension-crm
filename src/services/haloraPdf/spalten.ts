import { type Blatt, PX } from './blatt'

/**
 * Zweispaltiger Kleintext (AGB) auf dem Halora-Briefblatt: links von oben nach unten, dann rechts, dann die
 * nächste Seite. Ein Titel bleibt bei seinem ersten Absatz.
 */
export function spalten(b: Blatt, abschnitte: readonly (readonly [string, readonly string[]])[], schluss?: string) {
  const luecke = 18 * PX
  const w = (b.breite - luecke) / 2
  const g = 7.4
  const zeile = g * 1.35
  let spalte = 0
  let oben = b.y
  let y = oben
  // Am Anfang einer Spalte kein Abstand über dem Titel, damit beide Spalten auf gleicher Höhe beginnen.
  const lage = { frisch: true }
  const weiter = () => {
    lage.frisch = true
    if (spalte === 0) {
      spalte = 1
      y = oben
    } else {
      b.neueSeite()
      spalte = 0
      oben = b.y
      y = oben
    }
  }
  const x = () => b.links + spalte * (w + luecke)
  const absatz = (s: string, fett: boolean, groesse: number) => {
    for (const z of b.umbrechen([{ text: s, fett }], w, groesse)) {
      if (y - zeile < b.unten) weiter()
      lage.frisch = false
      b.zeile(z, x(), y, groesse)
      y -= fett ? groesse * 1.35 : zeile
    }
  }
  for (const [kopf, absaetze] of abschnitte) {
    if (y - 4 * zeile - 6 * PX < b.unten) weiter()
    if (!lage.frisch) y -= 6 * PX
    absatz(kopf, true, 8)
    y -= 2 * PX
    for (const a of absaetze) {
      absatz(a, false, g)
      y -= 3 * PX
    }
  }
  if (schluss) {
    y -= 8
    absatz(schluss, true, g)
  }
  b.y = spalte === 0 ? y : b.unten
}
