import { Clock, Coffee } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Aufklapper, AufklapperAusloeser, AufklapperInhalt } from '@/components/ui/aufklapper'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useLaufend, useZeiterfassung } from '../hooks/useZeit'
import { pauseLaeuft } from '../lib/pause'
import { heute, jahrDerWoche, minuten, stundenText, wochenStart } from '../lib/zeit'
import { StempelKarte } from './StempelKarte'

/**
 * Zeiterfassung oben in der Leiste zwischen Glocke und Kurzzeichen, für alle (Chris 1.12.2026). Läuft eine Zeit,
 * steht sie im Knopf; in der Pause die Pausendauer in Orange; ein Klick öffnet die Stempeluhr (Kommen, Pause, Gehen) und den Weg in die Zeiterfassung.
 */
export default function ZeitKnopf() {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  const montag = wochenStart(heute())
  const daten = useZeiterfassung(jahrDerWoche(montag), montag).data
  const ich = daten?.personen.find((p) => p.id === daten.ich)
  const laeuft = ich?.laeuft ?? null
  const zeit = useLaufend(daten?.ich ?? null, laeuft?.id ?? null)
  // In der Pause steht die Pausendauer im Knopf (orange), sonst die Arbeitszeit ohne Pausen (grün).
  const pause = zeit?.pause_seit ? pauseLaeuft(zeit.pause_seit) : null
  const dauer =
    pause !== null
      ? stundenText(pause / 60)
      : laeuft
        ? stundenText(minuten(laeuft.start, null, zeit?.pause_min ?? 0) / 60)
        : null

  return (
    <Aufklapper open={offen} onOpenChange={setOffen}>
      <AufklapperAusloeser
        className={cn(
          buttonVariants({ variant: 'glas', size: laeuft ? 'lg' : 'rund' }),
          laeuft && 'gap-1.5 rounded-full px-3',
        )}
        aria-label={
          pause !== null
            ? t('zeit.knopf.pause', { dauer })
            : laeuft
              ? t('zeit.knopf.laeuft', { dauer })
              : t('zeit.knopf.titel')
        }
        title={t('zeit.knopf.titel')}
        data-testid="zeit-knopf"
      >
        {pause !== null ? <Coffee className="text-warn" /> : <Clock className={cn(laeuft && 'text-ok')} />}
        {dauer && (
          <span className={cn('zahlen text-sm font-semibold', pause !== null && 'text-warn')}>
            {pause !== null ? t('zeit.knopf.pauseKurz', { dauer }) : dauer}
          </span>
        )}
      </AufklapperAusloeser>
      <AufklapperInhalt align="end" className="w-80 p-0">
        {daten && ich ? (
          <div className="flex flex-col">
            <StempelKarte personId={daten.ich} laeuft={laeuft} posten={daten.posten} />
            <a
              href="#/time"
              className="text-accent px-4 pb-3 text-sm font-medium hover:underline"
              onClick={() => {
                setOffen(false)
              }}
            >
              {t('zeit.knopf.oeffnen')}
            </a>
          </div>
        ) : (
          <p className="text-muted-foreground p-4 text-sm">{t('zeit.knopf.laedt')}</p>
        )}
      </AufklapperInhalt>
    </Aufklapper>
  )
}
