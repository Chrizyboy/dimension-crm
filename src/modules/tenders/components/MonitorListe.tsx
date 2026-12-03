import { SearchCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Suchfeld, Werkzeugleiste } from '@/components/shared/Werkzeugleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Auswahl } from '@/components/ui/auswahl'
import { Badge } from '@/components/ui/badge'
import { Skelett } from '@/components/ui/diverses'
import { formatDatum } from '@/lib/format'
import { useLeitstand } from '../hooks/useSubmission'
import { fristTon, ortKurz, PRIO_TON } from '../lib/anzeige'
import {
  empfehlung,
  heuteZuerich,
  istJa,
  istOffen,
  istUmgesetzt,
  monitorTag,
  sortiere,
  trifftStatus,
  V234_EMPFEHLUNG,
  V234_STATUS,
  type V234Empfehlung,
  type V234Status,
} from '../lib/v234'
import type { Dossier } from '../types'

const EMPF_TON = { machen: 'ok', beobachten: 'warnung', nicht: 'neutral' } as const

/**
 * Ausschreibungen wie im alten CRM V234 (Entscheid 0067): Kacheln, Filter nach Stand, Empfehlung und Kanton,
 * darunter die Treffer nach Monitor-Tag. Ein Klick öffnet die Akte; dort wird entschieden.
 */
export function MonitorListe({
  onOeffnen,
  onBewilligen,
}: {
  onOeffnen: (id: string) => void
  onBewilligen: () => void
}) {
  const { t } = useTranslation()
  const daten = useLeitstand()
  const [status, setStatus] = useState<V234Status>('offen')
  const [empf, setEmpf] = useState<V234Empfehlung | 'alle'>('alle')
  const [kanton, setKanton] = useState('alle')
  const [suche, setSuche] = useState('')

  const alle = useMemo(() => daten.data ?? [], [daten.data])
  const kantone = useMemo(() => [...new Set(alle.map((d) => d.kanton).filter((k): k is string => !!k))].sort(), [alle])
  const liste = useMemo(() => {
    const s = suche.trim().toLowerCase()
    return sortiere(
      alle.filter(
        (d) =>
          trifftStatus(d, status) &&
          (empf === 'alle' || empfehlung(d) === empf) &&
          (kanton === 'alle' || d.kanton === kanton) &&
          (!s ||
            [d.nummer, d.titel, d.gemeinde, d.vergabestelle, d.bauherr, d.begruendung]
              .join(' ')
              .toLowerCase()
              .includes(s)),
      ),
    )
  }, [alle, status, empf, kanton, suche])

  if (daten.error) return <Fehlerzustand details={String(daten.error)} onNochmal={() => void daten.refetch()} />
  if (daten.isPending) return <Skelett className="h-96" />

  const heute = heuteZuerich()
  const kacheln: { id: string; wert: number; onKlick: () => void }[] = [
    {
      id: 'offen',
      wert: alle.filter(istOffen).length,
      onKlick: () => {
        setStatus('offen')
      },
    },
    { id: 'ja', wert: alle.filter(istJa).length, onKlick: onBewilligen },
    {
      id: 'umgesetzt',
      wert: alle.filter(istUmgesetzt).length,
      onKlick: () => {
        setStatus('entschieden')
      },
    },
    {
      id: 'heute',
      wert: alle.filter((d) => monitorTag(d) === heute).length,
      onKlick: () => {
        setStatus('alle')
      },
    },
  ]

  const tage = new Map<string, Dossier[]>()
  for (const d of liste) tage.set(monitorTag(d), [...(tage.get(monitorTag(d)) ?? []), d])

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kacheln.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={k.onKlick}
            className="glas hover:bg-muted/40 focus-visible:ring-ring flex flex-col items-start gap-0.5 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-2"
          >
            <span className="text-muted-foreground text-xs font-medium">
              {t(`ausschreibungen.v234.kachel.${k.id}`)}
            </span>
            <span className="zahlen text-2xl font-semibold">{k.wert}</span>
            <span className="text-muted-foreground text-xs">{t(`ausschreibungen.v234.kachelText.${k.id}`)}</span>
          </button>
        ))}
      </div>
      <Werkzeugleiste
        suche={
          <Suchfeld
            beschriftung={t('ausschreibungen.v234.suche')}
            value={suche}
            onChange={(e) => {
              setSuche(e.target.value)
            }}
          />
        }
        rechts={
          <Auswahl
            aria-label={t('ausschreibungen.v234.kanton')}
            className="w-40"
            value={kanton}
            onValueChange={setKanton}
            optionen={[
              { wert: 'alle', text: t('ausschreibungen.v234.alleKantone') },
              ...kantone.map((k) => ({ wert: k, text: k })),
            ]}
          />
        }
      >
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Filterchips
            einzeln
            beschriftung={t('ausschreibungen.v234.stand')}
            optionen={V234_STATUS.map((s) => ({ wert: s, text: t(`ausschreibungen.v234.status.${s}`) }))}
            gewaehlt={[status]}
            onChange={([s]) => {
              if (s) setStatus(s as V234Status)
            }}
          />
          <Filterchips
            einzeln
            beschriftung={t('ausschreibungen.v234.empfehlung')}
            optionen={(['alle', ...V234_EMPFEHLUNG] as const).map((e) => ({
              wert: e,
              text: t(`ausschreibungen.v234.empf.${e}`),
            }))}
            gewaehlt={[empf]}
            onChange={([e]) => {
              if (e) setEmpf(e as V234Empfehlung | 'alle')
            }}
          />
        </div>
      </Werkzeugleiste>
      <p className="text-muted-foreground text-sm">
        {t('ausschreibungen.v234.anzahl', { anzahl: liste.length, von: alle.length })}
      </p>
      {liste.length === 0 ? (
        <Leerzustand
          icon={SearchCheck}
          titel={t(alle.length ? 'ausschreibungen.v234.keineTreffer' : 'ausschreibungen.leer')}
          text={t('ausschreibungen.v234.leerText')}
        />
      ) : (
        [...tage].map(([tag, ds]) => (
          <section key={tag} aria-label={t('ausschreibungen.v234.monitorVom', { datum: formatDatum(tag) })}>
            <h3 className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">
              {t('ausschreibungen.v234.monitorVom', { datum: formatDatum(tag) })}
            </h3>
            <ul className="glas divide-y overflow-hidden rounded-xl">
              {ds.map((d) => {
                const e = empfehlung(d)
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onOeffnen(d.id)
                      }}
                      className="hover:bg-muted/40 focus-visible:ring-ring grid w-full gap-x-4 gap-y-1 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
                    >
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex items-center gap-2 font-medium">
                          {d.prioritaet && <Badge ton={PRIO_TON[d.prioritaet]}>{d.prioritaet}</Badge>}
                          <span className="line-clamp-2">{d.titel}</span>
                        </span>
                        <span className="text-muted-foreground truncate text-xs">
                          {[ortKurz(d), t(`ausschreibungen.art.${d.art}`)].join(' · ')}
                        </span>
                        <span className="text-muted-foreground truncate text-xs">
                          {[d.vergabestelle ?? d.bauherr, d.nummer].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <Badge ton={EMPF_TON[e]} className="w-fit">
                          {t(`ausschreibungen.v234.empf.${e}`)}
                        </Badge>
                        {d.begruendung && <span className="line-clamp-2 text-sm">{d.begruendung}</span>}
                      </span>
                      <span className="flex flex-col items-start gap-1 md:items-end">
                        <Badge ton={istOffen(d) ? 'warnung' : 'neutral'}>
                          {t(`ausschreibungen.status.${d.status}`)}
                        </Badge>
                        {d.frist && (
                          <Badge ton={fristTon(d.frist)}>
                            {t('ausschreibungen.v234.frist', { datum: formatDatum(d.frist) })}
                          </Badge>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
