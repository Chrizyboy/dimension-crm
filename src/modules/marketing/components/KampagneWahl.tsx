import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { useWerbekampagnen } from '../hooks/useKampagnen'

const KEINE = 'keine'

/** Kampagne wählen (Posts, Newsletter, Serien-Mail, Lead): laufende und geplante, die gewählte immer dabei. */
export function KampagneWahl({
  id,
  wert,
  onWert,
  beschriftung,
}: {
  id: string
  wert: string | null | undefined
  onWert: (id: string | null) => void
  /** Nur wo kein sichtbares Feld-Label daneben steht (z. B. in einer Liste). */
  beschriftung?: string
}) {
  const { t } = useTranslation()
  const liste = useWerbekampagnen().data ?? []
  const optionen = [
    { wert: KEINE, text: t('werbung.kampagne.keine') },
    ...liste.filter((k) => k.status !== 'abgeschlossen' || k.id === wert).map((k) => ({ wert: k.id, text: k.name })),
  ]
  return (
    <Auswahl
      id={id}
      {...(beschriftung ? { 'aria-label': beschriftung } : {})}
      optionen={optionen}
      value={wert ?? KEINE}
      onValueChange={(w) => {
        onWert(w === KEINE ? null : w)
      }}
    />
  )
}
