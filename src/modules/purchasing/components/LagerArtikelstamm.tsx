import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { Filterchips } from '@/components/shared/Filterchips'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { BetragZelle, NummerZelle } from '@/components/shared/Zellen'
import { spaltenHelfer } from '@/lib/tabelle'
import { cn } from '@/lib/utils'
import { useArtikelStamm } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { anfrage, guete } from '../lib/lagerSuche'
import type { ArtikelStammZeile } from '../types'

type Filter = 'alle' | 'lager' | 'preisliste' | 'ohnePreis'
const FILTER: Filter[] = ['alle', 'lager', 'preisliste', 'ohnePreis']
const spalte = spaltenHelfer<ArtikelStammZeile>()
const imLager = (a: ArtikelStammZeile) => a.bestand !== null
const passt = (a: ArtikelStammZeile, f: Filter) =>
  f === 'alle' ||
  (f === 'lager' ? imLager(a) : f === 'preisliste' ? a.in_preisliste && !imLager(a) : imLager(a) && !a.in_preisliste)

/**
 * Artikelstamm (Chris 09.12.2026: «mach ein richtiger Artikelstamm daraus, damit wir unsere Artikel bewirtschaften
 * können»): jeder Artikel einmal, Preisliste und Lager zusammen. Gleiche Ware von verschiedenen Lieferanten ist EIN
 * Artikel; die anderen Nummern (K2, Solarstand …) stehen unter der Hauptnummer und finden ihn in der Suche.
 * Klick: Artikel im Lager → Artikel-Akte, sonst der Artikel in den Preisen.
 */
export function LagerArtikelstamm({
  preise,
  onLager,
}: {
  /** EK zeigen (Recht «preise»). */
  preise: boolean
  /** Artikel mit Bestand: Lagerzeile (Bestand-ID) öffnen. */
  onLager: (lagerbestandId: string) => void
}) {
  const { t } = useTranslation()
  const stamm = useArtikelStamm()
  const [suche, setSuche] = useState('')
  const [filter, setFilter] = useState<Filter>('alle')

  const alle = useMemo(() => stamm.data ?? [], [stamm.data])
  const zeilen = useMemo(() => {
    const a = anfrage(suche)
    return alle
      .filter((z) => passt(z, filter))
      .map((z) => ({
        z,
        g: guete(a, {
          artikel: z.name,
          nummer: z.artikelnummer,
          platz: z.lagerplatz,
          weiteres: `${z.weitere_nummern.join(' ')} ${z.lieferant ?? ''} ${z.kategorie ?? ''}`,
        }),
      }))
      .filter((x) => x.g > 0)
      .sort((x, y) => y.g - x.g || x.z.name.localeCompare(y.z.name, 'de', { numeric: true }))
      .map((x) => x.z)
  }, [alle, suche, filter])

  const spalten = spalte.columns([
    spalte.accessor('artikelnummer', {
      header: t('lagerSeite.spalte.nummer'),
      cell: (c) => {
        const z = c.row.original
        return (
          <span className="flex flex-col">
            <NummerZelle>{z.artikelnummer ?? '–'}</NummerZelle>
            {z.weitere_nummern.map((n) => (
              <span key={n} className="text-muted-foreground font-mono text-xs whitespace-nowrap">
                {n}
              </span>
            ))}
          </span>
        )
      },
    }),
    spalte.accessor('name', {
      header: t('lagerSeite.spalte.artikel'),
      cell: (c) => <span className="font-medium">{c.getValue()}</span>,
    }),
    spalte.accessor('lieferant', {
      header: t('artikelstamm.spalte.lieferant'),
      cell: (c) => {
        const namen = [
          ...new Set((c.row.original.lieferanten ?? []).map((l) => l.lieferant).filter((n): n is string => !!n)),
        ]
        return namen.length ? namen.join(', ') : <span className="text-muted-foreground">–</span>
      },
    }),
    spalte.accessor('lagerplatz', {
      header: t('lagerSeite.spalte.platz'),
      meta: { breite: 'w-20' },
      cell: (c) =>
        c.getValue() ? <NummerZelle>{c.getValue()}</NummerZelle> : <span className="text-muted-foreground">–</span>,
    }),
    spalte.accessor('bestand', {
      header: t('lagerSeite.spalte.bestand'),
      meta: { zahl: true },
      cell: (c) => {
        const z = c.row.original
        if (z.bestand === null) return <span className="text-muted-foreground">–</span>
        return (
          <span
            className={cn('zahlen font-mono text-[13px] whitespace-nowrap', z.bestand === 0 && 'text-muted-foreground')}
          >
            {formatMenge(z.bestand)}
            <span className="text-muted-foreground ml-1 font-sans text-xs">{z.einheit}</span>
          </span>
        )
      },
    }),
    spalte.accessor('mindestmenge', {
      header: t('lagerSeite.spalte.mindest'),
      meta: { zahl: true },
      cell: (c) => (
        <span className="zahlen text-muted-foreground font-mono text-[13px]">
          {c.getValue() === null ? '–' : formatMenge(c.getValue() ?? 0)}
        </span>
      ),
    }),
    ...(preise
      ? [
          spalte.accessor('ek_rappen', {
            header: t('artikelstamm.spalte.ek'),
            meta: { zahl: true },
            cell: (c) => <BetragZelle rappen={c.getValue()} />,
          }),
        ]
      : []),
    spalte.accessor('vk_rappen', {
      header: t('artikelstamm.spalte.vk'),
      meta: { zahl: true },
      cell: (c) => <BetragZelle rappen={c.getValue()} />,
    }),
  ])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Suchfeld
          className="sm:w-80"
          beschriftung={t('artikelstamm.suche')}
          value={suche}
          onChange={(e) => {
            setSuche(e.target.value)
          }}
        />
        <Filterchips
          einzeln
          beschriftung={t('einkauf.filter')}
          optionen={FILTER.map((f) => ({
            wert: f,
            text: `${t(`artikelstamm.filter.${f}`)} ${alle.filter((z) => passt(z, f)).length}`,
          }))}
          gewaehlt={[filter]}
          onChange={([f]) => {
            if (f) setFilter(f as Filter)
          }}
        />
      </div>
      <p className="text-muted-foreground text-sm">{t('artikelstamm.hinweis')}</p>
      <Datentabelle
        key={suche.trim() ? 'treffer' : 'name'}
        daten={zeilen}
        spalten={spalten}
        kennung={(z) => z.id}
        laedt={stamm.isPending}
        fehler={stamm.error}
        onNochmal={() => void stamm.refetch()}
        beschriftung={t('artikelstamm.titel')}
        leer={t('lagerSeite.keinTreffer')}
        onOeffnen={(z) => {
          if (z.lagerbestand_id) onLager(z.lagerbestand_id)
          else window.location.hash = `#/pricing?ansicht=liste&artikel=${z.id}`
        }}
      />
    </div>
  )
}
