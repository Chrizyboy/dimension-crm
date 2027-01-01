// Wo die Unterschriftsfelder eines Halora-Dokuments liegen, steht als Stichwort im PDF selbst. So kann später eine
// Unterschrift genau ins Feld gesetzt werden (Kundenportal), ohne das Dokument neu zu erzeugen: Was der Kunde gelesen
// hat, bleibt Zeichen für Zeichen dasselbe. Diese Datei hat keine Abhängigkeiten, damit auch der Portal-Server sie
// benutzen kann.

const MARKE = 'halora-unterschrift'

/** Ein Feld: 0 = Unternehmerin (links), 1 = Bauherrschaft (rechts). Masse in PDF-Punkten, `linie` = Höhe der Linie. */
export interface UnterschriftFeld {
  feld: number
  seite: number
  x: number
  linie: number
  breite: number
}

/** Das Stichwort zu einem Feld, z. B. «halora-unterschrift:1:2:31180:21350:24000» (Hundertstel-Punkte). */
export function feldMarke(f: UnterschriftFeld): string {
  return [MARKE, f.feld, f.seite, ...[f.x, f.linie, f.breite].map((n) => Math.round(n * 100))].join(':')
}

/** Liest die Felder aus den Stichworten eines PDF. Leer, wenn das Dokument keine nennt (z. B. ein älteres). */
export function leseFelder(stichworte: string | undefined): UnterschriftFeld[] {
  return (stichworte ?? '').split(/\s+/).flatMap((wort): UnterschriftFeld[] => {
    const [marke, ...zahlen] = wort.split(':')
    const n = zahlen.map(Number)
    if (marke !== MARKE || n.length !== 5 || n.some((z) => !Number.isInteger(z) || z < 0)) return []
    const [feld = 0, seite = 0, x = 0, linie = 0, breite = 0] = n
    return [{ feld, seite, x: x / 100, linie: linie / 100, breite: breite / 100 }]
  })
}
