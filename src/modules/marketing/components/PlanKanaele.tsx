import { ChevronDown, Star } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { formatChf } from '@/lib/format'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAktion } from '../hooks/useAktion'
import { usePlanNeuLaden, usePlanZahlen } from '../hooks/usePlan'
import { kanalIst, type PlanDaten } from '../lib/plan'
import { kostenSichtbar } from '../lib/rechte'
import { kanalStand } from '../services/plan'
import { PlanBudget } from './PlanBudget'

const STAENDE = ['geplant', 'läuft', 'pausiert', 'erledigt', 'weglassen']

/**
 * Kanäle des Plans nach Gruppe (ohne Werbegeld, kostet Geld) mit Sternen, wer, Start, Ziel und dem Ist aus den
 * Leads (über die Herkunft); Stand änderbar, ein Klick zeigt Einsatz und Beispiel. Darunter das Budget.
 */
export function PlanKanaele({ plan }: { plan: PlanDaten }) {
  const { t } = useTranslation()
  const darf = kostenSichtbar(useAnmeldung((z) => z.ich))
  const zahlen = usePlanZahlen(plan.jahr).data ?? []
  const neuLaden = usePlanNeuLaden()
  const { aus } = useAktion()
  const [offen, setOffen] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-4">
      {(['ohne_werbegeld', 'kostet_geld'] as const).map((g) => (
        <Karte key={g}>
          <KarteKopf>
            <KarteTitel>{t(`marketingplan.kanaele.${g}`)}</KarteTitel>
          </KarteKopf>
          <KarteInhalt className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead className="text-muted-foreground text-left text-xs">
                <tr>
                  <th className="py-1 font-medium">{t('marketingplan.kanaele.kanal')}</th>
                  <th className="py-1 font-medium">{t('marketingplan.kanaele.wer')}</th>
                  <th className="py-1 font-medium">{t('marketingplan.kanaele.start')}</th>
                  <th className="py-1 font-medium">{t('marketingplan.kanaele.ziel')}</th>
                  <th className="py-1 text-right font-medium">{t('marketingplan.kanaele.ist')}</th>
                  <th className="w-36 py-1 font-medium">{t('marketingplan.kanaele.stand')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {plan.kanaele
                  .filter((k) => k.gruppe === g)
                  .map((k) => {
                    const ist = kanalIst(k, zahlen)
                    return (
                      <Fragment key={k.id}>
                        <tr className={k.stand === 'weglassen' ? 'opacity-60' : undefined}>
                          <td className="py-2 pr-2 align-top">
                            <button
                              type="button"
                              aria-expanded={offen === k.id}
                              className="flex items-start gap-1 text-left font-medium"
                              onClick={() => {
                                setOffen(offen === k.id ? null : k.id)
                              }}
                            >
                              <ChevronDown
                                className={`mt-0.5 size-4 shrink-0 transition-transform ${offen === k.id ? 'rotate-180' : ''}`}
                                aria-hidden="true"
                              />
                              <span>
                                {k.name}
                                <span
                                  className="text-accent ml-1 inline-flex align-middle"
                                  aria-label={t('marketingplan.kanaele.sterne', { n: k.sterne ?? 0 })}
                                >
                                  {Array.from({ length: k.sterne ?? 0 }, (_, i) => (
                                    <Star key={i} className="size-3 fill-current" aria-hidden="true" />
                                  ))}
                                </span>
                                {k.kurz && (
                                  <span className="text-muted-foreground block text-xs font-normal">{k.kurz}</span>
                                )}
                              </span>
                            </button>
                          </td>
                          <td className="py-2 pr-2 align-top text-xs">{k.wer}</td>
                          <td className="py-2 pr-2 align-top text-xs">{k.start}</td>
                          <td className="py-2 pr-2 align-top text-xs">{k.ziel_text}</td>
                          <td className="zahlen py-2 pr-2 text-right align-top text-xs">
                            {ist.erkennbar ? (
                              <>
                                {t('marketingplan.kanaele.istWert', {
                                  anfragen: ist.anfragen,
                                  ziel: k.ziel_anfragen ?? 0,
                                })}
                                <span className="text-muted-foreground block">
                                  {t('marketingplan.kanaele.auftraege', { n: ist.auftraege })}
                                  {ist.wert > 0 && ` · ${formatChf(ist.wert)}`}
                                </span>
                              </>
                            ) : (
                              <span className="text-muted-foreground">{t('marketingplan.kanaele.nichtErkennbar')}</span>
                            )}
                          </td>
                          <td className="py-2 align-top">
                            <Auswahl
                              aria-label={t('marketingplan.kanaele.stand')}
                              value={k.stand}
                              onValueChange={(s) => {
                                void aus(() => kanalStand(plan.jahr, k.id, s)).then(() => neuLaden())
                              }}
                              optionen={STAENDE.map((s) => ({ wert: s, text: t(`marketingplan.stand.${s}`) }))}
                            />
                          </td>
                        </tr>
                        {offen === k.id && (
                          <tr>
                            <td colSpan={6} className="bg-muted/30 rounded-lg p-3 text-sm">
                              {k.einsatz && <p>{k.einsatz}</p>}
                              {k.beispiel && <p className="text-muted-foreground mt-2 text-xs">{k.beispiel}</p>}
                              {k.kosten && (
                                <p className="mt-2 text-xs">
                                  {t('marketingplan.kanaele.kosten')}: {k.kosten}
                                </p>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
              </tbody>
            </table>
          </KarteInhalt>
        </Karte>
      ))}
      {darf && <PlanBudget plan={plan} />}
    </div>
  )
}
