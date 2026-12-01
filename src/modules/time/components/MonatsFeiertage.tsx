import { useTranslation } from 'react-i18next'
import { formatDatum } from '@/lib/format'
import { useUi } from '@/stores/ui'
import type { StandortFeiertag } from '../types'
import { FEIERTAG_FARBE } from './KalenderLegende'

const ORT: Record<string, string> = { muri: 'Muri', bulle: 'Bulle' }

/**
 * Feiertage des Monats mit Namen. Gilt ein Feiertag nicht an allen Standorten, steht dazu «nur Muri» bzw.
 * «nur Bulle», damit die Leitung sieht, warum ein Tag nur bei einem Teil des Teams grün ist.
 */
export function MonatsFeiertage({ feiertage }: { feiertage: StandortFeiertag[] }) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const standorte = [...new Set(feiertage.map((f) => f.standort))]
  const alle = new Set(Object.keys(ORT).concat(standorte))
  const tage = [...new Set(feiertage.map((f) => f.tag))]
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-sm font-medium">{t('zeit.kalender.feiertageMonat')}</h3>
      {tage.length === 0 ? (
        <p className="text-muted-foreground text-xs">{t('zeit.kalender.keineFeiertage')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2 text-xs">
          {tage.map((tag) => {
            const hier = feiertage.filter((f) => f.tag === tag)
            const erster = hier[0]
            if (!erster) return null
            const nur = hier.length < alle.size ? hier.map((f) => ORT[f.standort] ?? f.standort).join(', ') : null
            return (
              <li key={tag} className={`rounded px-2 py-1 ${FEIERTAG_FARBE}`}>
                <span className="zahlen font-medium">{formatDatum(tag)}</span> {erster[sprache]}
                {nur && <span> ({t('zeit.kalender.nurStandort', { standort: nur })})</span>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
