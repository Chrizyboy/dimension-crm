import type { TFunction } from 'i18next'
import type { GrossprojektRegeln } from '../types'

/** «Kühlhaus 25, Industrie 25, Gewerbe 20 …»: Punkte je Wert, die höchsten zuerst, ohne Nullen. */
function liste(werte: Record<string, number> | undefined, text: (k: string) => string): string {
  return Object.entries(werte ?? {})
    .filter(([, p]) => p > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([k, p]) => `${text(k)} ${p}`)
    .join(', ')
}

/**
 * Die Regeln des PV-Magnets in Worten für den Reiter «Annahmen», gerechnet aus `einstellungen.grossprojekte.magnet`
 * (Entscheid 0082): ändert die Administration einen Wert, stimmt der Text weiter.
 */
export function magnetTexte(r: GrossprojektRegeln | undefined, t: TFunction): string[] {
  const m = r?.magnet ?? {}
  const min = m.min_kwp ?? 75
  const gross = m.groesse_max ?? 35
  const naehe = (m.naehe ?? [])
    .map((s) => t('grossprojekte.annahmen.teil.naeheStufe', { bis: s.bis, punkte: s.punkte }))
    .join(', ')
  return [
    t('grossprojekte.annahmen.teil.groesse', {
      min,
      voll: m.voll_kwp ?? 750,
      max: gross,
      ab: Math.round(gross * 0.4),
    }),
    t('grossprojekte.annahmen.teil.eigenverbrauch', {
      liste: liste(m.eigenverbrauch, (k) => t(`grossprojekte.nutzung.${k}`)),
    }),
    t('grossprojekte.annahmen.teil.entscheid', {
      liste: liste(m.entscheid, (k) => t(`grossprojekte.bauherrArt.${k}`)),
    }),
    t('grossprojekte.annahmen.teil.anlass', { liste: liste(m.anlass, (k) => t(`grossprojekte.anlass.${k}`)) }),
    t('grossprojekte.annahmen.teil.naehe', {
      liste: naehe,
      weit: m.weit_ab_kwp ?? 500,
      max: m.fahrzeit_max_weit ?? 90,
    }),
    t('grossprojekte.annahmen.teil.verbrauch', { kwh: (m.min_verbrauch_kwh ?? 100000).toLocaleString('de-CH') }),
    t('grossprojekte.annahmen.teil.aus'),
    t('grossprojekte.annahmen.teil.youdera'),
  ]
}
