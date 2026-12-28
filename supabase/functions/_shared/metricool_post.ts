// Reine Regeln für Metricool (ohne Netz, darum auch in Node getestet): Einstellung eines Mandats lesen und den
// Körper eines geplanten Beitrags bauen. Ein Metricool-Beitrag je Netzwerk, weil jedes Netzwerk seinen Text hat.

import { postText, type Netzwerk, type PostDaten } from './social_text.ts'

/** Metricool-Einstellung eines Mandats (einstellungen.metricool.mandate.<mandant>). */
export interface MetricoolEinstellung {
  aktiv?: boolean
  user_id?: string
  zeitzone?: string
  marken?: Record<string, string>
}

/** Was zum Senden an Metricool fehlt (leer = bereit). */
export function metricoolFehlt(e: MetricoolEinstellung | undefined, marke: string): string | null {
  if (!e?.aktiv) return 'nicht_aktiv'
  if (!e.user_id?.trim()) return 'user_id'
  if (!e.marken?.[marke]?.trim()) return 'blog_id'
  return null
}

/** Lokale Zeit «YYYY-MM-DDTHH:mm:ss» in einer Zeitzone, wie Metricool sie mit separater Zeitzone erwartet. */
export function lokaleZeit(zeit: Date, zone: string): string {
  const teile = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(zeit)
      .map((t) => [t.type, t.value]),
  )
  return `${teile.year}-${teile.month}-${teile.day}T${teile.hour}:${teile.minute}:${teile.second}`
}

/** Foto oder Video, das Metricool selbst abholt. */
export interface MetricoolMedium {
  url: string
  video: boolean
}

/**
 * Körper für POST /api/v2/scheduler/posts. Liegt die geplante Zeit schon zurück (oder in den nächsten 5 Minuten),
 * plant Metricool in 5 Minuten, weil vergangene Zeiten abgelehnt werden. Ein Video geht auf Instagram als Reel,
 * weil Instagram Videos nur so im Feed zeigt.
 */
export function metricoolKoerper(
  p: Pick<PostDaten, 'sprache' | 'texte'> & { geplant_am: string | null },
  n: Netzwerk,
  zone: string,
  medium: MetricoolMedium | null,
  jetzt = new Date(),
): Record<string, unknown> {
  const frueh = jetzt.getTime() + 5 * 60_000
  const geplant = p.geplant_am ? Date.parse(p.geplant_am) : frueh
  const zeit = new Date(Math.max(geplant, frueh))
  const daten: Record<Netzwerk, Record<string, unknown>> = {
    facebook: { facebookData: { type: 'POST' } },
    instagram: { instagramData: { type: medium?.video ? 'REEL' : 'POST' } },
    linkedin: { linkedinData: { type: 'post', previewIncluded: true } },
  }
  return {
    text: postText(p, n),
    providers: [{ network: n }],
    publicationDate: { dateTime: lokaleZeit(zeit, zone), timezone: zone },
    autoPublish: true,
    draft: false,
    media: medium ? [medium.url] : [],
    ...daten[n],
  }
}
