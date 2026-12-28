import type { Netzwerk, SocialPost } from '../types'

/** Ordnet Beiträge nach ihrem Zeitpunkt: veröffentlicht, geplant, vorgesehener Tag; ohne Tag ans Ende. */
export function sortierZeit(
  p: Pick<SocialPost, 'veroeffentlicht_am' | 'geplant_am' | 'datum' | 'zeit' | 'erstellt_am'>,
) {
  const iso = p.veroeffentlicht_am ?? p.geplant_am
  if (iso) return new Date(iso).toISOString()
  if (p.datum) return new Date(`${p.datum}T${(p.zeit ?? '09:00').slice(0, 5)}:00`).toISOString()
  return `9${p.erstellt_am}`
}

/** Für den Hinweis «Nächste 14 Tage: x von y freigegeben»: Beiträge mit Tag in den nächsten n Tagen. */
export function naechsteTage(
  posts: readonly Pick<SocialPost, 'status' | 'veroeffentlicht_am' | 'geplant_am' | 'datum' | 'zeit' | 'erstellt_am'>[],
  tage: number,
  jetzt = new Date(),
): { frei: number; alle: number } {
  const bis = new Date(jetzt.getTime() + tage * 86_400_000).toISOString()
  const von = jetzt.toISOString()
  const drin = posts.filter((p) => {
    if (['erledigt', 'veroeffentlicht', 'idee'].includes(p.status)) return false
    const z = sortierZeit(p)
    return z >= von && z <= bis
  })
  const frei = drin.filter((p) => ['geplant', 'wird_veroeffentlicht', 'bei_metricool'].includes(p.status)).length
  return { frei, alle: drin.length }
}

/**
 * Netzwerke, die nach der Freigabe noch von Hand zu posten sind (z. B. LinkedIn bei Halora, solange das CRM nicht
 * selbst postet). Leer, wenn der Beitrag nicht freigegeben ist oder schon alles gepostet wurde.
 */
export function handOffen(p: Pick<SocialPost, 'status' | 'details' | 'ergebnis'>): Netzwerk[] {
  if (p.status !== 'geplant' && p.status !== 'bei_metricool') return []
  return (p.details.hand ?? []).filter((n) => !p.ergebnis[n]?.ok)
}
