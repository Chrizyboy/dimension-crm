/**
 * Auswahl für die Zuteilung: nur Personen mit Zugriff auf Aftersales; die bisher zuständige Person bleibt sichtbar,
 * auch wenn sie keinen Zugriff mehr hat, damit die Anzeige nicht leer wird.
 */
export function mitBisheriger(
  zuteilbare: readonly { id: string; name: string }[] | undefined,
  alle: readonly { id: string; name: string }[] | undefined,
  bisher: string | null | undefined,
): { wert: string; text: string }[] {
  const liste = [...(zuteilbare ?? [])]
  const alt = bisher && !liste.some((p) => p.id === bisher) ? alle?.find((p) => p.id === bisher) : undefined
  if (alt) liste.push(alt)
  return liste.map((p) => ({ wert: p.id, text: p.name }))
}
