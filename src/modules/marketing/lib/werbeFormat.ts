import { formatChf } from '@/lib/format'

/** Betrag kurz mit «CHF», leer als «–». */
export const chf = (r: number | null) => (r === null ? '–' : formatChf(r, { mitWaehrung: true }))
/** Anteil in Prozent mit einer Stelle. */
export const prozent = (x: number | null) => (x === null ? '–' : `${(x * 100).toFixed(1)} %`)
/** Deckungsbeitrag je Werbefranken, z. B. «4.20». */
export const jeFranken = (x: number | null) => (x === null ? '–' : x.toFixed(2))

/** Betrag auf ganze Franken für die Kacheln («CHF 1'479»), damit er am Handy auf eine Zeile passt. */
export const chfGanz = (r: number) => formatChf(Math.round(r / 100) * 100, { mitWaehrung: true }).replace(/\.\d\d$/, '')
