/** Tabellen, die in der Rückfrage einzeln genannt werden, in der Reihenfolge der Auftrags-Kette. */
export const GENANNT = [
  'kontakte',
  'objekte',
  'verkaufschancen',
  'offerten',
  'werkvertraege',
  'projekte',
  'rechnungen',
  'service_faelle',
  'anlagen',
] as const

export interface VerschiebenZeile {
  /** Tabellenname oder `weitere` für alles andere (Aufgaben, Dokumente, Verlauf, Termine …). */
  schluessel: (typeof GENANNT)[number] | 'weitere'
  anzahl: number
}

/**
 * Macht aus den Zählern der Datenbank ({tabelle: anzahl}) die Zeilen der Rückfrage: die Kette einzeln,
 * alles andere zusammen als «weitere Einträge».
 */
export function verschiebenZeilen(zaehler: Record<string, number>): VerschiebenZeile[] {
  const zeilen: VerschiebenZeile[] = GENANNT.filter((t) => (zaehler[t] ?? 0) > 0).map((t) => ({
    schluessel: t,
    anzahl: zaehler[t] ?? 0,
  }))
  const weitere = Object.entries(zaehler)
    .filter(([t]) => !(GENANNT as readonly string[]).includes(t))
    .reduce((s, [, n]) => s + n, 0)
  if (weitere > 0) zeilen.push({ schluessel: 'weitere', anzahl: weitere })
  return zeilen
}
