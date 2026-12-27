import { useTranslation } from 'react-i18next'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { startMonat, type PlanDaten } from '../lib/plan'

/**
 * Jahresplan als Balken: oben die vier Teile des Jahres, darunter jeder Kanal ab seinem Start (weggelassene und
 * erledigte grau). Monate als Raster, damit man sieht, was gleichzeitig läuft.
 */
export function PlanJahresplan({ plan }: { plan: PlanDaten }) {
  const { t, i18n } = useTranslation()
  const monate = Array.from({ length: 12 }, (_, i) =>
    new Date(plan.jahr, i, 1).toLocaleDateString(i18n.language, { month: 'short' }),
  )
  const kanaele = plan.kanaele.filter((k) => k.stand !== 'weglassen')
  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('marketingplan.jahresplan')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="overflow-x-auto">
        <div className="grid min-w-[44rem] grid-cols-[12rem_repeat(12,minmax(0,1fr))] gap-y-1 text-xs">
          <span />
          {monate.map((m) => (
            <span key={m} className="text-muted-foreground text-center">
              {m}
            </span>
          ))}
          {(plan.quartale ?? []).map((q, i) => (
            <div key={q.thema} className="contents">
              <span className="truncate pr-2 font-semibold">{q.thema}</span>
              <span
                className="bg-accent text-accent-foreground truncate rounded-md px-2 py-0.5 font-medium"
                style={{ gridColumn: `${String(2 + i * 3)} / span 3` }}
              >
                {q.zeitraum}
              </span>
            </div>
          ))}
          {kanaele.map((k) => {
            const s = startMonat(k.start)
            return (
              <div key={k.id} className="contents">
                <span className="text-muted-foreground truncate pr-2" title={k.name}>
                  {k.name}
                </span>
                <span
                  className={`h-3 self-center rounded-full ${k.stand === 'erledigt' || k.stand === 'pausiert' ? 'bg-border-strong' : k.gruppe === 'kostet_geld' ? 'bg-primary' : 'bg-accent/70'}`}
                  style={{ gridColumn: `${String(1 + s)} / 14` }}
                />
              </div>
            )
          })}
        </div>
      </KarteInhalt>
    </Karte>
  )
}
