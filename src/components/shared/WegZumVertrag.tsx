import { CheckCircle2, Circle, CircleDot } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Skelett } from '@/components/ui/diverses'
import { cn } from '@/lib/utils'
import { type WegSchrittArt, wegZumVertrag } from '@/lib/wegZumVertrag'
import { type WegAnker, useWegZumVertrag } from '@/services/wegZumVertrag'
import { AkteAbschnitt } from './AkteAbschnitt'

/**
 * Eine gemeinsame Liste vom Termin bis zum Vertrag, gleich in Lead, Offerte und Vertrag (Chris 1.1.2027).
 * Alle drei Schritte stehen je auf einer Zeile; aufgeklappt ist nur der Schritt, in dem man gerade ist (`hier`), und
 * er zeigt nur, was dort noch fehlt. Abgehakt wird nichts von Hand: die Punkte kommen aus den erfassten Angaben.
 */
export function WegZumVertrag({ hier, anker }: { hier: WegSchrittArt; anker: WegAnker }) {
  const { t } = useTranslation()
  const abfrage = useWegZumVertrag(anker)
  if (abfrage.isError) return null
  if (!abfrage.data) return <Skelett className="h-16" />
  const weg = wegZumVertrag(abfrage.data)
  if (weg.beendet) return null
  const hierSchritt = weg.schritte.find((s) => s.art === hier)
  const offen = hierSchritt?.punkte.filter((p) => !p.erledigt).length ?? 0

  return (
    <AkteAbschnitt titel={t('weg.titel')} zusatz={offen ? t('weg.offen', { count: offen }) : t('weg.hierFertig')}>
      <ol className="flex flex-col gap-2" aria-label={t('weg.titel')}>
        {weg.schritte.map((s) => {
          const erledigt = s.punkte.filter((p) => p.erledigt).length
          const aktuell = weg.aktuell === s.art
          const Zeichen = s.fertig ? CheckCircle2 : aktuell ? CircleDot : Circle
          return (
            <li key={s.art} className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-sm">
                <Zeichen
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0',
                    s.fertig ? 'text-ok' : aktuell ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                <span className={cn('font-medium', !s.fertig && !aktuell && 'text-muted-foreground')}>
                  {t(`weg.schritt.${s.art}`)}
                </span>
                {s.art === hier && <span className="text-muted-foreground text-xs">· {t('weg.hier')}</span>}
                <span className="text-muted-foreground ml-auto text-xs">
                  {s.fertig ? t('weg.erledigt') : t('weg.stand', { n: erledigt, von: s.punkte.length })}
                </span>
              </div>
              {s.art === hier && !s.fertig && (
                <ul className="flex flex-col gap-1 pl-6">
                  {s.punkte
                    .filter((p) => !p.erledigt)
                    .map((p) => (
                      <li key={p.schluessel} className="flex flex-col text-sm">
                        <span className="flex items-start gap-2">
                          <Circle aria-hidden="true" className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
                          {t(`weg.punkt.${p.schluessel}`)}
                        </span>
                        {p.zusatz && <span className="text-muted-foreground pl-5 text-xs">{p.zusatz}</span>}
                      </li>
                    ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
    </AkteAbschnitt>
  )
}
