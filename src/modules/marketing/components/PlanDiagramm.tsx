import { useTranslation } from 'react-i18next'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import type { PlanDaten } from '../lib/plan'

/**
 * Säulen je Monat: Solarguide-Plan (grau), Ziel eigene Anfragen (gold) und tatsächlich eigene (schwarz, nur bis zum
 * laufenden Monat). Ohne Diagramm-Bibliothek, damit es am Handy leicht bleibt.
 */
export function PlanDiagramm({
  plan,
  tatsaechlich,
  bisMonat,
}: {
  plan: PlanDaten
  tatsaechlich: readonly number[]
  bisMonat: number
}) {
  const { t, i18n } = useTranslation()
  const sg = plan.ziele.solarguide_plan_pro_monat
  const ziel = plan.ziele.eigene_anfragen_ziel_pro_monat
  const max = Math.max(1, ...sg, ...ziel, ...tatsaechlich)
  const hoehe = (n: number) => (n > 0 ? `${String(Math.max(2, (n / max) * 100))}%` : '0')
  const reihen = [
    { id: 'sg', klasse: 'bg-border-strong', text: t('marketingplan.diagramm.solarguide') },
    { id: 'ziel', klasse: 'bg-accent', text: t('marketingplan.diagramm.ziel') },
    { id: 'ist', klasse: 'bg-primary', text: t('marketingplan.diagramm.ist') },
  ]
  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('marketingplan.diagramm.titel')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-3">
        <div className="flex h-48 items-end gap-1 sm:gap-2" role="img" aria-label={t('marketingplan.diagramm.titel')}>
          {sg.map((s, i) => (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <div className="flex h-full w-full items-end justify-center gap-px">
                <span className="bg-border-strong w-1/3 rounded-t" style={{ height: hoehe(s) }} title={String(s)} />
                <span className="bg-accent w-1/3 rounded-t" style={{ height: hoehe(ziel[i] ?? 0) }} />
                {i < bisMonat && (
                  <span className="bg-primary w-1/3 rounded-t" style={{ height: hoehe(tatsaechlich[i] ?? 0) }} />
                )}
              </div>
              <span className="text-muted-foreground text-[0.7rem]">
                {new Date(plan.jahr, i, 1).toLocaleDateString(i18n.language, { month: 'narrow' })}
              </span>
            </div>
          ))}
        </div>
        <ul className="text-muted-foreground flex flex-wrap gap-3 text-xs">
          {reihen.map((r) => (
            <li key={r.id} className="flex items-center gap-1.5">
              <span className={`${r.klasse} size-2.5 rounded-sm`} aria-hidden="true" />
              {r.text}
            </li>
          ))}
        </ul>
      </KarteInhalt>
    </Karte>
  )
}
