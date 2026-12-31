import { CloudCheck, CloudOff, RefreshCw, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { VorOrtNetz } from '../lib/vorOrtAbgleich'

interface Props {
  netz: VorOrtNetz
  wartend: number
  fehler: number
  sendet: boolean
  onNochmals: () => void
}

/**
 * Zeigt ehrlich, wo die Eingaben sind: «Alles übertragen» nur, wenn Andy sie schon sieht; sonst «im Gerät
 * gespeichert» (geht auch ohne Netz nicht verloren) und wie viele Fotos noch warten.
 */
export function VorOrtNetzLeiste({ netz, wartend, fehler, sendet, onNochmals }: Props) {
  const { t } = useTranslation()
  const Symbol =
    netz === 'uebertragen' ? CloudCheck : netz === 'fehler' ? TriangleAlert : netz === 'offline' ? CloudOff : RefreshCw
  return (
    <p
      className={cn(
        'flex flex-wrap items-center gap-1.5 text-xs',
        netz === 'fehler' ? 'text-bad' : 'text-muted-foreground',
      )}
      aria-live="polite"
    >
      <Symbol
        className={cn('size-3.5', netz === 'uebertragen' && 'text-ok', sendet && 'animate-spin')}
        aria-hidden="true"
      />
      {t(`verkauf.vorOrt.netz_${netz}`, { anzahl: fehler })}
      {wartend > 0 && netz !== 'fehler' && <span>· {t('verkauf.vorOrt.fotosWarten', { anzahl: wartend })}</span>}
      {netz === 'fehler' && (
        <button type="button" className="underline underline-offset-2" onClick={onNochmals}>
          {t('verkauf.vorOrt.nochmals')}
        </button>
      )}
    </p>
  )
}
