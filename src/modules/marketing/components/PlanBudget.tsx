import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { formatChf, parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { usePlanKosten, usePlanNeuLaden } from '../hooks/usePlan'
import { postenIst, type BudgetPosten, type PlanDaten } from '../lib/plan'
import { kostenSetzen } from '../services/plan'

/**
 * Budget des Plans mit Ist je Posten: Werbe-Kanäle (Google, Meta, Solarguide, Flyer, Zeitung, Briefe, Messe) kommen
 * aus der Werbe-Kontrolle, die übrigen trägt man je Monat ein. Reserve separat, nur mit Chris' Freigabe.
 */
export function PlanBudget({ plan }: { plan: PlanDaten }) {
  const { t } = useTranslation()
  const kosten = usePlanKosten(plan.jahr, true).data ?? []
  const [offen, setOffen] = useState<BudgetPosten | null>(null)
  const summePlan = plan.budget.posten.reduce((s, p) => s + p.chf * 100, 0)
  const summeIst = plan.budget.posten.reduce((s, p) => s + postenIst(p, kosten), 0)
  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('marketingplan.budget.titel')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-3 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="text-muted-foreground text-left text-xs">
            <tr>
              <th className="py-1 font-medium">{t('marketingplan.budget.posten')}</th>
              <th className="py-1 text-right font-medium">{t('marketingplan.budget.plan')}</th>
              <th className="py-1 text-right font-medium">{t('marketingplan.budget.ist')}</th>
              <th className="py-1" />
            </tr>
          </thead>
          <tbody className="zahlen divide-y">
            {plan.budget.posten.map((p) => (
              <tr key={p.posten}>
                <td className="py-2 pr-2">
                  {p.posten}
                  {p.herleitung && <span className="text-muted-foreground block text-xs">{p.herleitung}</span>}
                </td>
                <td className="py-2 text-right">{formatChf(p.chf * 100)}</td>
                <td className="py-2 text-right">{formatChf(postenIst(p, kosten))}</td>
                <td className="py-2 pl-2 text-right">
                  {p.werbekanal ? (
                    <Badge ton="neutral">{t('marketingplan.budget.automatisch')}</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setOffen(p)
                      }}
                    >
                      {t('marketingplan.budget.erfassen')}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="zahlen font-semibold">
            <tr>
              <td className="pt-2">{t('marketingplan.budget.summe')}</td>
              <td className="pt-2 text-right">{formatChf(summePlan)}</td>
              <td className="pt-2 text-right">{formatChf(summeIst)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
        <p className="bg-muted/40 rounded-lg p-3 text-sm">
          <span className="font-semibold">
            {t('marketingplan.budget.reserve', { betrag: formatChf(plan.budget.reserve_chf * 100) })}
          </span>{' '}
          {plan.budget.reserve_text}
        </p>
        {offen && (
          <KostenDialog
            jahr={plan.jahr}
            posten={offen}
            werte={Array.from({ length: 12 }, (_, i) => postenIst(offen, kosten, i + 1))}
            onSchliessen={() => {
              setOffen(null)
            }}
          />
        )}
      </KarteInhalt>
    </Karte>
  )
}

/** Ist-Kosten eines Postens je Monat eintragen. */
function KostenDialog({
  jahr,
  posten,
  werte,
  onSchliessen,
}: {
  jahr: number
  posten: BudgetPosten
  werte: number[]
  onSchliessen: () => void
}) {
  const { t, i18n } = useTranslation()
  const { laeuft, aus } = useAktion()
  const neuLaden = usePlanNeuLaden()
  const [eingabe, setEingabe] = useState(werte.map((w) => (w ? (w / 100).toFixed(2) : '')))
  async function speichern() {
    const ok = await aus(async () => {
      for (let i = 0; i < 12; i++) {
        const neu = parseChf(eingabe[i] ?? '') ?? 0
        if (neu !== werte[i]) await kostenSetzen(jahr, i + 1, posten.posten, neu)
      }
      return true
    })
    if (ok) {
      void neuLaden()
      onSchliessen()
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={posten.posten}
        beschreibung={t('marketingplan.budget.erfassenText')}
        fuss={
          <Button laedt={laeuft} onClick={() => void speichern()}>
            {t('allgemein.speichern')}
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {eingabe.map((w, i) => {
            const monat = new Date(jahr, i, 1).toLocaleDateString(i18n.language, { month: 'long' })
            return (
              <label key={i} className="flex flex-col gap-1 text-xs capitalize">
                {monat}
                <Input
                  inputMode="decimal"
                  aria-label={monat}
                  value={w}
                  onChange={(e) => {
                    setEingabe(eingabe.map((x, j) => (j === i ? e.target.value : x)))
                  }}
                />
              </label>
            )
          })}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
