import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { formatDatum } from '@/lib/format'
import { useVerbindungsStatus } from '@/services/integrationen'
import { ladeHaloraStand } from '../services/rechnungen'
import type { RechnungVoll } from '../types'

/**
 * Halora (Chris 1.1.2027): wer die Rechnung freigegeben hat und ob sie schon im eigenen AbaNinja-Konto liegt.
 * Fehlt das Konto oder scheiterte die Übergabe, steht hier warum; der Zeitplan versucht es jede Stunde wieder.
 */
export function HaloraAbaninja({ r }: { r: RechnungVoll }) {
  const { t } = useTranslation()
  const gestellt = r.status !== 'entwurf' && r.status !== 'storniert'
  const stand = useQuery({
    queryKey: ['rechnungen', 'halora-stand', r.id, r.status, r.abaninja_uuid],
    queryFn: () => ladeHaloraStand(r.id),
    enabled: gestellt,
    retry: false,
  })
  const verbindungen = useVerbindungsStatus()
  if (!gestellt || !stand.data) return null
  const s = stand.data
  const text = r.abaninja_uuid
    ? null
    : verbindungen.data && !verbindungen.data.eingerichtet.abaninja_halora
      ? t('rechnungen.halora.ohneKonto')
      : s.fehler
        ? t('rechnungen.halora.fehler', { code: s.fehler })
        : t('rechnungen.halora.wartet')
  return (
    <div className="bg-muted mb-3 rounded-md p-3 text-sm" id="halora-abaninja">
      {s.freigegeben_am && (
        <p>
          {t('rechnungen.halora.freigegeben', {
            name: s.freigegeben_name ?? '–',
            datum: formatDatum(s.freigegeben_am),
          })}
        </p>
      )}
      {text && <p className="text-muted-foreground">{text}</p>}
    </div>
  )
}
