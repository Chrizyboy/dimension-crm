/**
 * Pausen der Stempeluhr und der Hinweis nach Arbeitsgesetz (Art. 15 ArG): ab 5½ Std. Arbeit 15 Min., ab 7 Std.
 * 30 Min., ab 9 Std. 60 Min. Pause. Nur ein Hinweis (Chris 2.12.2026), abgezogen wird nichts.
 */

/** Eine gestempelte Pause (von/bis als Zeitpunkt). */
export interface Pause {
  von: string
  bis: string
}

/** Mindestpause in Minuten für so viele Minuten Arbeit an einem Tag. */
export function mindestPause(arbeitMin: number): number {
  if (arbeitMin > 9 * 60) return 60
  if (arbeitMin > 7 * 60) return 30
  if (arbeitMin > 5.5 * 60) return 15
  return 0
}

/** Fehlende Pause eines Tages: Mindestpause, wenn die gestempelte kürzer ist, sonst 0. */
export function pauseFehlt(arbeitMin: number, pauseMin: number): number {
  const noetig = mindestPause(arbeitMin)
  return pauseMin < noetig ? noetig : 0
}

/** Minuten einer laufenden Pause bis jetzt. */
export function pauseLaeuft(pauseSeit: string | null, jetzt: Date = new Date()): number {
  if (!pauseSeit) return 0
  return Math.max(0, Math.round((jetzt.getTime() - new Date(pauseSeit).getTime()) / 60_000))
}

/**
 * Gearbeitete Minuten und Pausen-Minuten je Schweizer Tag aus gestempelten Zeiten. Die Lücke zwischen «Gehen» und
 * dem nächsten «Kommen» am selben Tag zählt auch als Pause (Mittag ausgestempelt).
 */
export function proTag<
  T extends { start: string; stopp: string | null; pause_min: number; pause_seit?: string | null },
>(
  zeiten: readonly T[],
  tagVon: (z: T) => string,
  jetzt: Date = new Date(),
): Map<string, { arbeit: number; pause: number }> {
  const tage = new Map<string, { arbeit: number; pause: number }>()
  const letztesEnde = new Map<string, number>()
  for (const z of [...zeiten].sort((a, b) => a.start.localeCompare(b.start))) {
    const pause = z.pause_min + (z.stopp ? 0 : pauseLaeuft(z.pause_seit ?? null, jetzt))
    const brutto = Math.round(((z.stopp ? new Date(z.stopp) : jetzt).getTime() - new Date(z.start).getTime()) / 60_000)
    const tag = tagVon(z)
    const d = tage.get(tag) ?? { arbeit: 0, pause: 0 }
    const ende = letztesEnde.get(tag)
    const luecke = ende === undefined ? 0 : Math.max(0, Math.round((new Date(z.start).getTime() - ende) / 60_000))
    letztesEnde.set(tag, (z.stopp ? new Date(z.stopp) : jetzt).getTime())
    tage.set(tag, { arbeit: d.arbeit + Math.max(0, brutto - pause), pause: d.pause + pause + luecke })
  }
  return tage
}
