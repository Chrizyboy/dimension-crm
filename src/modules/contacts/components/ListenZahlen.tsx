import { useTranslation } from 'react-i18next'
import { Kennzahlleiste } from '@/components/shared/Kennzahlleiste'
import type { listenZahlen } from '../lib/rollen'

/**
 * Zahlen über der Liste. Ein Klick filtert auf die Rolle, die dazu gehört (Gesuche → Netzbetreiber,
 * Nachweise und Aufträge → Subunternehmer), damit man von der Zahl direkt zu den Partnern kommt.
 * Gleiche Kacheln wie überall (`Kennzahlleiste`, Zahlen mit 0 ausgeblendet).
 */
export function ListenZahlen({
  z,
  onFilter,
}: {
  z: ReturnType<typeof listenZahlen>
  onFilter: (rolle: string) => void
}) {
  const { t } = useTranslation()
  return (
    <Kennzahlleiste
      beschriftung={t('adressbuch.titel')}
      zahlen={[
        { id: 'partner', text: t('adressbuch.zahlen.partner'), wert: z.partner },
        {
          id: 'gesuche',
          text: t('adressbuch.zahlen.gesuche'),
          wert: z.gesucheOffen,
          ...(z.gesucheAlt > 0
            ? { zusatz: t('adressbuch.zahlen.gesucheAlt', { count: z.gesucheAlt }), ton: 'warnung' as const }
            : {}),
          onKlick: () => {
            onFilter('netzbetreiber')
          },
        },
        {
          id: 'nachweise',
          text: t('adressbuch.zahlen.nachweise'),
          wert: z.nachweiseFaellig,
          ton: 'warnung',
          onKlick: () => {
            onFilter('subunternehmer')
          },
        },
        {
          id: 'auftraege',
          text: t('adressbuch.zahlen.auftraege'),
          wert: z.auftraegeLaufend,
          onKlick: () => {
            onFilter('subunternehmer')
          },
        },
      ]}
    />
  )
}
