import { useTranslation } from 'react-i18next'
import { Kennzahlleiste } from '@/components/shared/Kennzahlleiste'
import { formatChf } from '@/lib/format'
import type { Filter } from '../types'

/**
 * Kopfzahlen über der Liste; ein Klick setzt den passenden Filter. Gleiche Kacheln wie überall
 * (`Kennzahlleiste`, Zahlen mit 0 ausgeblendet).
 */
export function KopfZahlen({
  zahlen,
  filter,
  onFilter,
}: {
  zahlen: { aktiv: number; wiederkehrend: number; faellig: number; rechnung: number; gekuendigt: number }
  /** Gesetzter Filter: die passende Kachel ist hervorgehoben, damit man sieht, was der Klick bewirkt hat. */
  filter: Filter
  onFilter: (f: Filter) => void
}) {
  const { t } = useTranslation()
  const klick = (f: Filter) => ({
    aktiv: filter === f,
    onKlick: () => {
      onFilter(f)
    },
  })
  return (
    <Kennzahlleiste
      beschriftung={t('wartung.titel')}
      zahlen={[
        { id: 'aktiv', wert: zahlen.aktiv, text: t('wartung.kz.aktiv'), ...klick('aktiv') },
        {
          id: 'wiederkehrend',
          wert: `CHF ${formatChf(zahlen.wiederkehrend)}`,
          text: t('wartung.kz.wiederkehrend'),
          ton: 'ok',
          leer: zahlen.wiederkehrend === 0,
        },
        { id: 'faellig', wert: zahlen.faellig, text: t('wartung.kz.faellig'), ton: 'warnung', ...klick('faellig') },
        { id: 'rechnung', wert: zahlen.rechnung, text: t('wartung.kz.rechnung'), ...klick('rechnung') },
        {
          id: 'gekuendigt',
          wert: zahlen.gekuendigt,
          text: t('wartung.kz.gekuendigt'),
          ton: 'kritisch',
          ...klick('gekuendigt'),
        },
      ]}
    />
  )
}
