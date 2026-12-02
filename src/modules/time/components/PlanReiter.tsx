import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Kurzzeichen } from '@/components/shared/Kurzzeichen'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAktion } from '../hooks/useAktion'
import { usePlan } from '../hooks/useZeit'
import { PLAN_FARBE, planFeld, planGruppen, planWoche, type PlanWahl } from '../lib/plan'
import { heute, plusTage, wochenStart } from '../lib/zeit'
import { planEinteilen, planEntfernen } from '../services/plan'
import type { PlanPerson } from '../types'
import { PlanZelle } from './PlanZelle'
import { PlanWahlDialog } from './PlanWahlDialog'

/** ISO-Kalenderwoche eines Montags (für «Woche 50»). */
function kalenderwoche(montag: string): number {
  const d = new Date(`${plusTage(montag, 3)}T12:00:00Z`)
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  return 1 + Math.round((d.getTime() - jan4.getTime()) / 86_400_000 / 7 - ((jan4.getUTCDay() + 6) % 7) / 7 + 3 / 7)
}

/**
 * «Plan»: die Woche Mo–Fr fürs ganze Team, nach Standort. Projekte, Service, Büro/Lager, Abwesenheiten und
 * Feiertage in einem Blick; wer einteilen darf (Zeit-Leitung, Recht «planung»), klickt ins Feld. Rechts je Person
 * «eingeteilt / Arbeitstage». Projekt und Service landen in deren eigenen Daten (Projekte, Aftersales).
 */
export function PlanReiter({ onAbwesenheit }: { onAbwesenheit: (personId: string, tag: string) => void }) {
  const { t } = useTranslation()
  const [montag, setMontag] = useState(() => wochenStart(heute()))
  const plan = usePlan(montag)
  const { laeuft, aus } = useAktion()
  const [wahl, setWahl] = useState<{ person: PlanPerson; tag: string; art: 'projekt' | 'service' } | null>(null)
  const tage = [0, 1, 2, 3, 4].map((n) => plusTage(montag, n))
  const jetzt = heute()

  if (plan.error) return <Fehlerzustand details={String(plan.error)} onNochmal={() => void plan.refetch()} />
  const d = plan.data

  const waehle = (person: PlanPerson, tag: string, w: PlanWahl) => {
    if (w.art === 'abwesenheit') onAbwesenheit(person.id, tag)
    else if (w.art === 'posten')
      void aus(() => planEinteilen({ person_id: person.id, tag, art: 'posten', ziel: w.ziel }), {
        de: 'Eingeteilt',
        fr: 'Planifié',
      })
    else setWahl({ person, tag, art: w.art })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1">
        <Button
          size="icon"
          variant="ghost"
          aria-label={t('zeit.woche.vorher')}
          onClick={() => {
            setMontag(plusTage(montag, -7))
          }}
        >
          <ChevronLeft />
        </Button>
        <span className="zahlen min-w-56 text-center text-sm font-medium whitespace-nowrap">
          {t('zeit.plan.woche', { nr: kalenderwoche(montag) })} · {formatDatum(montag)} –{' '}
          {formatDatum(plusTage(montag, 4))}
        </span>
        <Button
          size="icon"
          variant="ghost"
          aria-label={t('zeit.woche.nachher')}
          onClick={() => {
            setMontag(plusTage(montag, 7))
          }}
        >
          <ChevronRight />
        </Button>
        {montag !== wochenStart(jetzt) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMontag(wochenStart(jetzt))
            }}
          >
            {t('zeit.plan.dieseWoche')}
          </Button>
        )}
        {d?.darf && <span className="text-muted-foreground ml-auto text-xs">{t('zeit.plan.hinweis')}</span>}
      </div>

      {!d ? (
        <Skelett className="h-96" />
      ) : d.personen.length === 0 ? (
        <Leerzustand icon={CalendarRange} titel={t('zeit.plan.leer')} text={t('zeit.plan.leerText')} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[56rem] table-fixed border-collapse text-sm">
            <colgroup>
              <col className="w-44" />
              {tage.map((tag) => (
                <col key={tag} />
              ))}
              <col className="w-20" />
            </colgroup>
            <thead>
              <tr className="text-muted-foreground text-xs">
                <th scope="col" className="bg-surface sticky left-0 px-2 py-2 text-left font-medium">
                  {t('zeit.plan.person')}
                </th>
                {tage.map((tag) => (
                  <th
                    key={tag}
                    scope="col"
                    className={cn('px-1 py-2 text-left font-medium', tag === jetzt && 'text-foreground')}
                  >
                    {t(`zeit.wochentag.${String(new Date(`${tag}T12:00:00Z`).getUTCDay())}`)}{' '}
                    {formatDatum(tag).slice(0, 6)}
                  </th>
                ))}
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  {t('zeit.plan.eingeteilt')}
                </th>
              </tr>
            </thead>
            {planGruppen(d.personen).map((g) => (
              <tbody key={g.standort ?? '-'}>
                <tr className="bg-muted/40 border-t">
                  <th
                    colSpan={7}
                    scope="colgroup"
                    className="text-muted-foreground px-2 py-1 text-left text-xs font-medium tracking-wide uppercase"
                  >
                    {g.standort
                      ? t(`zeit.plan.standort.${g.standort}`, { defaultValue: g.standort })
                      : t('zeit.plan.ohneStandort')}
                  </th>
                </tr>
                {g.personen.map((p) => {
                  const w = planWoche(d, p, tage)
                  return (
                    <tr key={p.id} className={cn('border-t align-top', p.id === d.ich && 'bg-accent-soft/30')}>
                      <th scope="row" className="bg-surface sticky left-0 px-2 py-1.5 text-left font-normal">
                        <span className="flex items-center gap-2">
                          <Kurzzeichen person={p} />
                          <span className="truncate">{p.name}</span>
                        </span>
                      </th>
                      {tage.map((tag) => (
                        <td key={tag} className={cn('p-1', tag === jetzt && 'bg-accent-soft/20')}>
                          <PlanZelle
                            person={p}
                            tag={tag}
                            feld={planFeld(d, p, tag)}
                            posten={d.posten}
                            darf={d.darf && !laeuft}
                            abwesenheitErlaubt={d.leitung || p.id === d.ich}
                            onWahl={(x) => {
                              waehle(p, tag, x)
                            }}
                            onEntfernen={(e) =>
                              void aus(() => planEntfernen({ person_id: p.id, tag, ...e }), {
                                de: 'Entfernt',
                                fr: 'Retiré',
                              })
                            }
                          />
                        </td>
                      ))}
                      <td
                        className={cn(
                          'zahlen px-2 py-2 text-right text-xs',
                          w.eingeteilt < w.tage && 'text-warn font-medium',
                        )}
                      >
                        {w.eingeteilt} / {w.tage}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        {(['projekt', 'service', 'posten', 'abwesend', 'krank', 'feiertag'] as const).map((k) => (
          <span key={k} className={cn('rounded px-1.5 py-0.5', PLAN_FARBE[k])}>
            {t(`zeit.plan.legende.${k}`)}
          </span>
        ))}
      </div>

      {wahl && (
        <PlanWahlDialog
          art={wahl.art}
          personName={wahl.person.name}
          tag={wahl.tag}
          laeuft={laeuft}
          onSchliessen={() => {
            setWahl(null)
          }}
          onWahl={(ziel, zeit) =>
            void aus(
              () =>
                planEinteilen({
                  person_id: wahl.person.id,
                  tag: wahl.tag,
                  art: wahl.art,
                  ziel,
                  ...(zeit ? { zeit } : {}),
                }),
              { de: 'Eingeteilt', fr: 'Planifié' },
            ).then((ok) => {
              if (ok) setWahl(null)
            })
          }
        />
      )}
    </div>
  )
}
