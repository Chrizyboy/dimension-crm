import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { PortalFassungen } from '@/components/shared/portal/PortalFassungen'
import { PortalVarianten } from '@/components/shared/portal/PortalVarianten'
import { PortalWahl } from '@/components/shared/portal/PortalWahl'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { istRichtofferte } from '../services/offerten'
import type { Offerte } from '../types'
import { Box } from './Box'

/**
 * Offerte fürs Kundenportal freigeben: Das PDF (aus Eturnity) wird als feste Fassung abgelegt, der Kunde sieht
 * immer nur die gültige. Hat die Offerte optionale Komponenten, schaltet der Berater darunter die Auswahl im Portal
 * frei. Erscheint erst, wenn das Kundenportal im Mandat eingeschaltet ist.
 */
export function OffertPortalBox({ o }: { o: Offerte }) {
  const { t } = useTranslation()
  const an = usePortalAktiv()
  const richt = useQuery({
    queryKey: ['offerten', 'richtofferte', o.id],
    queryFn: () => istRichtofferte(o.id),
    enabled: an,
  })
  if (!an) return null
  return (
    <Box titel={t('portalFassung.titel')}>
      <p className="text-muted-foreground">{t('portalFassung.text')}</p>
      {/* Eine Richtofferte ist im Portal ein Richtpreis: ohne Frist, nicht bestellbar, der Kunde fragt den Termin an. */}
      {richt.data && <p className="text-muted-foreground">{t('portalFassung.richtpreis')}</p>}
      {/* Mehrere Varianten: Der Kunde sieht alle; bei der Offerte wählt er eine, bei der Richtofferte vergleicht er nur. */}
      {richt.data !== undefined && <PortalVarianten offerteId={o.id} richtpreis={richt.data} />}
      <PortalFassungen art="offerte" bezugId={o.id} kundeId={o.kontaktId} />
      {richt.data === false && <PortalWahl offerteId={o.id} />}
    </Box>
  )
}
