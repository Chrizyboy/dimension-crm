import { useTranslation } from 'react-i18next'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { PortalFassungen } from '@/components/shared/portal/PortalFassungen'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { vertragInhalt } from '../lib/vertragInhalt'
import { ladePositionen } from '../services/auftragsdaten'
import { werkvertragPdf } from '../services/vertragPdf'
import { ladeEinstellung } from '../services/werkvertraege'
import type { Werkvertrag } from '../types'

/**
 * Werkvertrag fürs Kundenportal freigeben: Die App hält den jetzigen Stand als PDF fest (gleiches PDF wie «Drucken»),
 * danach ist diese Fassung unveränderlich. Erscheint erst, wenn das Kundenportal eingeschaltet ist; stornierte
 * Verträge gehen nicht ins Portal.
 */
export function VertragPortal({ w }: { w: Werkvertrag }) {
  const { t } = useTranslation()
  const an = usePortalAktiv()
  if (!an || w.status === 'storniert') return null

  /** Unter der Linie der Unternehmerin steht, wer für uns unterschreibt; die Unterschrift selbst kommt erst danach. */
  async function erzeuge(fuerUns?: string): Promise<Blob> {
    const inhalt = vertragInhalt(w, await ladeEinstellung(), await ladePositionen(w.offerteId))
    const bytes = await werkvertragPdf(fuerUns ? { ...inhalt, unterzeichner: fuerUns } : inhalt)
    return new Blob([bytes as BlobPart], { type: 'application/pdf' })
  }

  return (
    <AkteAbschnitt titel={t('portalFassung.titel')}>
      <p className="text-muted-foreground pb-2 text-sm">{t('portalFassung.text')}</p>
      <PortalFassungen art="werkvertrag" bezugId={w.id} erzeuge={erzeuge} kontaktId={w.kontaktId} />
    </AkteAbschnitt>
  )
}
