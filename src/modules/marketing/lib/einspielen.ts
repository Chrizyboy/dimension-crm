/** Ein Beitrag oder eine Idee aus der Datei (Format social-media-daten.json). */
export interface DateiBeitrag {
  id: string
  datum?: string
  marke?: string
  kanaele?: string[]
  bild?: string | null
  thema?: string
  texte?: Record<string, string>
  hinweis?: string | null
}

/** Beiträge und Ideen aus dem Text der Datei lesen; Fehler, wenn es keine Startdaten sind. */
export function dateiLesen(text: string): DateiBeitrag[] {
  const d: unknown = JSON.parse(text)
  const teil = (k: 'beitraege' | 'ideen'): unknown[] => {
    const w = (d as Record<string, unknown> | null)?.[k]
    return Array.isArray(w) ? (w as unknown[]) : []
  }
  const liste = [...teil('beitraege'), ...teil('ideen')]
  const gueltig = liste.filter(
    (b): b is DateiBeitrag => typeof b === 'object' && b !== null && typeof (b as DateiBeitrag).id === 'string',
  )
  if (!gueltig.length) throw new Error('social.datei')
  return gueltig
}

/** Bilddatei zu einem Beitrag: verglichen wird nur der Dateiname (der Ordner «bilder/» zählt nicht). */
export function bildFuer<D extends { name: string }>(
  b: Pick<DateiBeitrag, 'bild'>,
  dateien: readonly D[],
): D | undefined {
  const name = b.bild?.split('/').pop()?.toLowerCase()
  return name ? dateien.find((f) => f.name.toLowerCase() === name) : undefined
}

/** Platzhalter in eckigen Klammern: solange einer im Text steht, ist Freigeben gesperrt (wie in der Datenbank). */
export function hatPlatzhalter(texte: Partial<Record<string, Partial<Record<string, string>>>>): boolean {
  return Object.values(texte).some((t) => Object.values(t ?? {}).some((x) => /\[[^\]]*\]/.test(x ?? '')))
}
