import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Fehlerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Checkbox } from '@/components/ui/schalter'
import { cn } from '@/lib/utils'
import { useAktion } from '../hooks/useAktion'
import { useFreigebende } from '../hooks/useMetricool'
import { usePlanAufgaben, usePlanNeuLaden } from '../hooks/usePlan'
import { aufgabeSpeichern, type PlanAufgabe } from '../services/plan'
import { PlanAufgabeDialog } from './PlanAufgabeDialog'

/** Monate in der Reihenfolge der Liste: im laufenden Jahr ab dem aktuellen Monat, vergangene am Ende. */
function monatsfolge(jahr: number, heute = new Date()): number[] {
  const alle = Array.from({ length: 12 }, (_, i) => i + 1)
  if (jahr !== heute.getFullYear()) return alle
  const m = heute.getMonth() + 1
  return [...alle.filter((x) => x >= m), ...alle.filter((x) => x < m)]
}

/**
 * Aufgaben des Plans nach Monat mit Fokus als Untertitel; abhaken, ändern, hinzufügen. Aufgaben von Chris und Loris
 * stehen zusätzlich in ihren Aufgaben (Mein Tag, Glocke) und werden dort mit erledigt.
 */
export function PlanAufgaben({ jahr, fokus }: { jahr: number; fokus: readonly string[] }) {
  const { t, i18n } = useTranslation()
  const q = usePlanAufgaben(jahr)
  const personen = useFreigebende(true).data ?? []
  const neuLaden = usePlanNeuLaden()
  const { aus } = useAktion()
  const [wer, setWer] = useState<string[]>([])
  const [nurOffen, setNurOffen] = useState(true)
  const [offen, setOffen] = useState<PlanAufgabe | 'neu' | null>(null)
  const name = (a: PlanAufgabe) => personen.find((p) => p.id === a.wer_id)?.name.split(' ')[0] ?? a.wer ?? '–'
  const monatName = (m: number) => new Date(jahr, m - 1, 1).toLocaleDateString(i18n.language, { month: 'long' })
  const heuteMonat = jahr === new Date().getFullYear() ? new Date().getMonth() + 1 : 0

  const leute = useMemo(() => [...new Set((q.data ?? []).map((a) => name(a)))].sort(), [q.data, personen]) // eslint-disable-line react-hooks/exhaustive-deps
  if (q.error) return <Fehlerzustand details={String(q.error)} onNochmal={() => void q.refetch()} />
  if (!q.data) return <Skelett className="h-96" />
  const sichtbar = q.data.filter((a) => (!nurOffen || !a.erledigt_am) && (wer.length === 0 || wer.includes(name(a))))

  async function abhaken(a: PlanAufgabe, erledigt: boolean) {
    await aus(() =>
      aufgabeSpeichern(jahr, { id: a.id, monat: a.monat, text: a.text, wer_id: a.wer_id, notiz: a.notiz, erledigt }),
    )
    void neuLaden()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Filterchips
          beschriftung={t('marketingplan.aufgaben.wer')}
          optionen={leute.map((l) => ({ wert: l, text: l }))}
          gewaehlt={wer}
          onChange={setWer}
        />
        <Filterchips
          beschriftung={t('marketingplan.aufgaben.filter')}
          optionen={[{ wert: 'offen', text: t('marketingplan.aufgaben.nurOffen') }]}
          gewaehlt={nurOffen ? ['offen'] : []}
          onChange={(w) => {
            setNurOffen(w.includes('offen'))
          }}
        />
        <Button
          className="ml-auto"
          onClick={() => {
            setOffen('neu')
          }}
        >
          <Plus />
          {t('marketingplan.aufgaben.neu')}
        </Button>
      </div>
      {monatsfolge(jahr).map((m) => {
        const liste = sichtbar.filter((a) => a.monat === m)
        const alle = q.data.filter((a) => a.monat === m)
        const erledigt = alle.filter((a) => a.erledigt_am).length
        if (liste.length === 0 && nurOffen) return null
        return (
          <section
            key={m}
            aria-label={monatName(m)}
            className={cn('glas flex flex-col gap-2 rounded-xl p-4', m === heuteMonat && 'ring-accent ring-2')}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-semibold capitalize">{monatName(m)}</h3>
              <span className="text-muted-foreground zahlen text-xs">
                {t('marketingplan.aufgaben.stand', { erledigt, alle: alle.length })}
              </span>
            </div>
            {fokus[m - 1] && <p className="text-muted-foreground -mt-1 text-sm">{fokus[m - 1]}</p>}
            <ul className="divide-y">
              {liste.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-2">
                  <Checkbox
                    className="mt-0.5"
                    checked={!!a.erledigt_am}
                    aria-label={a.text}
                    onCheckedChange={(c) => void abhaken(a, c === true)}
                  />
                  <button
                    type="button"
                    className="hover:text-primary flex min-w-0 flex-1 flex-col text-left text-sm"
                    onClick={() => {
                      setOffen(a)
                    }}
                  >
                    <span className={cn(a.erledigt_am && 'text-muted-foreground line-through')}>{a.text}</span>
                    {a.notiz && <span className="text-muted-foreground text-xs">{a.notiz}</span>}
                  </button>
                  <span className="text-muted-foreground shrink-0 text-xs">{name(a)}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {offen && (
        <PlanAufgabeDialog
          jahr={jahr}
          aufgabe={offen === 'neu' ? null : offen}
          personen={personen}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
    </div>
  )
}
