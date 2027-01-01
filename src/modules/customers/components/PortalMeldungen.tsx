import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { PortalMeldungZeile } from '@/components/shared/portal/PortalMeldungZeile'
import { Badge } from '@/components/ui/badge'
import { KONTAKT_SCHLUESSEL } from '@/hooks/useKontakte'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { ladePortalMeldungen } from '../services/portal'
import { Box } from './Box'

/**
 * Fragen und Meldungen aus dem Kundenportal in der Kundenakte (Entscheid 0074): lesen und im Portal beantworten.
 * Erscheint nur, wenn das Portal eingeschaltet ist und es etwas gibt. Störungen und Mängel führen zum Service-Fall.
 */
export function PortalMeldungen({ kontaktId }: { kontaktId: string }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const an = usePortalAktiv()
  const liste = useQuery({
    queryKey: ['kunden', 'portal', kontaktId, 'meldungen'],
    queryFn: () => ladePortalMeldungen(kontaktId),
    enabled: an,
    staleTime: 30_000,
  })
  const alle = liste.data ?? []
  if (!an || !alle.length) return null
  const offen = alle.filter((m) => m.stand === 'offen').length

  // Auch Aufgaben, Ausgangskorb und Verlauf: Die Antwort erledigt die Aufgabe und legt die Mail bereit.
  const neuLaden = () => {
    void qc.invalidateQueries({ queryKey: ['kunden', 'portal', kontaktId] })
    void qc.invalidateQueries({ queryKey: ['ausgang'] })
    void qc.invalidateQueries({ queryKey: ['aufgaben'] })
    void qc.invalidateQueries({ queryKey: KONTAKT_SCHLUESSEL })
  }

  return (
    <Box
      titel={t('kundenseite.portal.meldungen.titel')}
      rechts={offen ? <Badge ton="warnung">{t('kundenseite.portal.meldungen.offen', { count: offen })}</Badge> : null}
    >
      <ul className="flex flex-col gap-2">
        {alle.map((m) => (
          <PortalMeldungZeile key={m.id} m={m} onFertig={neuLaden} />
        ))}
      </ul>
    </Box>
  )
}
