import type { Zeit } from '../types'
import { zuerich } from './zeit'

/** Vermerk einer Zeit für die Anzeige: nachgetragen (von Hand statt gestempelt) und/oder später geändert. */
export interface ZeitVermerk {
  nachgetragen: boolean
  geaendert: boolean
  /** Lesbarer Verlauf, neueste zuletzt: «02.12. 16:40 DS: vorher 07:30–17:00, Pause 30». */
  verlauf: { am: string; wer: string; was: 'geaendert' | 'gehen_spaeter' | 'entfernt'; vorher: string }[]
}

const kurz = (iso: string) => {
  const z = zuerich(iso)
  return `${z.datum.slice(8, 10)}.${z.datum.slice(5, 7)}. ${z.zeit}`
}

/**
 * Was an einer Zeit nachträglich passiert ist (Chris 2.12.2026: gegen Betrug sichtbar machen). Die Datenbank führt
 * den Verlauf selbst (Trigger `zeit_aenderung_merken`), hier wird er nur lesbar gemacht.
 */
export function zeitVermerk(z: Partial<Pick<Zeit, 'nachgetragen_am' | 'aenderungen'>>): ZeitVermerk {
  const verlauf = (z.aenderungen ?? []).map((a) => {
    const von = a.alt.start ? zuerich(a.alt.start).zeit : '…'
    const bis = a.alt.stopp ? zuerich(a.alt.stopp).zeit : '…'
    const pause = a.alt.pause_min ? `, Pause ${String(a.alt.pause_min)}` : ''
    return { am: kurz(a.am), wer: a.wer ?? '?', was: a.was, vorher: `${von}–${bis}${pause}` }
  })
  return { nachgetragen: Boolean(z.nachgetragen_am), geaendert: verlauf.length > 0, verlauf }
}
