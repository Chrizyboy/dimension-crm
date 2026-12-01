import { Clock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Aufklapper, AufklapperAusloeser, AufklapperInhalt } from '@/components/ui/aufklapper'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useZeiterfassung } from '../hooks/useZeit'
import { heute, minuten, stundenText, wochenStart } from '../lib/zeit'
import { StempelKarte } from './StempelKarte'

/**
 * Zeiterfassung oben in der Leiste zwischen Glocke und Kurzzeichen, für alle (Chris 1.12.2026). Läuft eine Zeit,
 * steht sie im Knopf; ein Klick öffnet die Stempeluhr (Start/Stopp) und den Weg in die Zeiterfassung.
 */
export default function ZeitKnopf() {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  const montag = wochenStart(heute())
  const daten = useZeiterfassung(Number(montag.slice(0, 4)), montag).data
  const ich = daten?.personen.find((p) => p.id === daten.ich)
  const laeuft = ich?.laeuft ?? null
  const dauer = laeuft ? stundenText(minuten(laeuft.start, null, 0) / 60) : null

  return (
    <Aufklapper open={offen} onOpenChange={setOffen}>
      <AufklapperAusloeser
        className={cn(
          buttonVariants({ variant: 'glas', size: laeuft ? 'lg' : 'rund' }),
          laeuft && 'gap-1.5 rounded-full px-3',
        )}
        aria-label={laeuft ? t('zeit.knopf.laeuft', { dauer }) : t('zeit.knopf.titel')}
        title={t('zeit.knopf.titel')}
        data-testid="zeit-knopf"
      >
        <Clock className={cn(laeuft && 'text-ok')} />
        {dauer && <span className="zahlen text-sm font-semibold">{dauer}</span>}
      </AufklapperAusloeser>
      <AufklapperInhalt align="end" className="w-80 p-0">
        {daten && ich ? (
          <div className="flex flex-col">
            <StempelKarte laeuft={laeuft} posten={daten.posten} />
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
