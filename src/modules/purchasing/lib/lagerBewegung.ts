import type { LagerBewegung } from '../types'

/** Art einer Bewegung, wie die Historie sie nennt. */
export type BewegungsArt = 'eingang' | 'entnahme' | 'inventur' | 'reservierung' | 'rueckgabe' | 'korrektur'

/** Inventur wird als Korrektur mit Vermerk «Inventur …» gebucht; für die Historie heisst sie Inventur. */
export function artVon(b: LagerBewegung): BewegungsArt {
  if (b.art === 'korrektur') return /^inventur/i.test(b.notiz ?? '') ? 'inventur' : 'korrektur'
  if (b.art === 'freigabe') return 'reservierung'
  return b.art
}
/** Farbe des Abzeichens je Art. */
export const TON = {
  eingang: 'ok',
  rueckgabe: 'ok',
  entnahme: 'warnung',
  inventur: 'info',
  korrektur: 'info',
  reservierung: 'neutral',
} as const
