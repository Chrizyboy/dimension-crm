import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

/** Farbe der Feiertage im Kalender: grün, damit sie sich klar von Ferien (blau) und Wochenende (grau) abheben. */
export const FEIERTAG_FARBE = 'bg-ok-soft text-ok'
/** Farbe des Wochenendes im Kalender. */
export const WOCHENENDE_FARBE = 'bg-muted/60'

/** Legende unter dem Kalender: Feiertag, Ferien, beantragt, Wochenende, halber Tag. */
export function KalenderLegende({ ferien, ferienText }: { ferien: string; ferienText: string }) {
  const { t } = useTranslation()
  const eintrag = (klasse: string, zeichen: string, text: string) => (
    <span className="flex items-center gap-1.5">
      <span className={cn('flex h-5 w-5 items-center justify-center rounded text-[0.7rem] font-semibold', klasse)}>
        {zeichen}
      </span>
      {text}
    </span>
  )
  return (
    <div className="text-muted-foreground flex flex-col gap-1.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {eintrag(FEIERTAG_FARBE, t('zeit.kalender.feiertagKurz'), t('zeit.kalender.feiertag'))}
        {eintrag(ferien, ferienText.slice(0, 1), ferienText)}
        {eintrag('border-warn border border-dashed', '', t('zeit.kalender.beantragt'))}
        {eintrag(WOCHENENDE_FARBE, '', t('zeit.kalender.wochenende'))}
        <span>{t('zeit.kalender.halbtag')}</span>
      </div>
      <p>{t('zeit.kalender.legende')}</p>
    </div>
  )
}
