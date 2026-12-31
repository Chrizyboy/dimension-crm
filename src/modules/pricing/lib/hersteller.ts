/**
 * Hersteller, mit denen Halora arbeitet (Chris 31.12.2026, ausgefüllte Liste
 * /mnt/project-files/kundenportal/Halora-Hersteller-Auswahl-ausgefuellt-2026-12-31.pdf): «Standard» bieten wir in der
 * Regel an (beim Eturnity-Import vorgewählt), «auch möglich» kann verbaut werden (wählbar, nicht vorgewählt). Alle
 * anderen stehen am Schluss.
 */
const STANDARD = [
  'aiko',
  'longi',
  'ja solar',
  '3s',
  'huawei',
  'sigenergy',
  'fronius',
  'byd',
  'k2',
  'tigo',
  'solar manager',
  'zaptec',
  'stiebel',
  'viessmann',
  'alpha innotec',
  // Nachtrag Chris 31.12.2026: Kibernetik bei den Wärmepumpen ebenfalls Standard (3S war schon dabei).
  'kibernetik',
  // Klimaanlagen (Chris 31.12.2026): Mitsubishi Electric, Daikin, Kibernetik.
  'mitsubishi',
  'daikin',
]
const MOEGLICH = [
  'solitek',
  'das solar',
  'trina',
  'jinko',
  'axitec',
  'sma',
  'enphase',
  'kostal',
  'sungrow',
  'novotegra',
  'ernst schweizer',
]

export type HerstellerStufe = 'standard' | 'moeglich' | 'andere'

function passt(text: string, namen: readonly string[]): boolean {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `
  return namen.some((n) => t.includes(` ${n} `))
}

/** Stufe eines Herstellers (oder einer Zeile «Hersteller · Gruppe»), nach ganzen Wörtern verglichen. */
export function herstellerStufe(text: string): HerstellerStufe {
  if (passt(text, STANDARD)) return 'standard'
  if (passt(text, MOEGLICH)) return 'moeglich'
  return 'andere'
}

/** Reihenfolge der Stufen in der Auswahl. */
export const STUFEN: readonly HerstellerStufe[] = ['standard', 'moeglich', 'andere']
