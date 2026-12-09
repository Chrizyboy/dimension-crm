import { ClipboardCheck, History, MapPin, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { BetragZelle, NummerZelle } from '@/components/shared/Zellen'
import { spaltenHelfer } from '@/lib/tabelle'
import { cn } from '@/lib/utils'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'

const spalte = spaltenHelfer<LagerZeile>()
const nachPlatz = (a: string | null, b: string | null) =>
  !a ? (b ? 1 : 0) : !b ? -1 : a.localeCompare(b, 'de', { numeric: true })

/** Zahl mit Einheit, nie umbrochen; 0 grau. */
function Menge({ wert, einheit, className }: { wert: number; einheit?: string; className?: string }) {
  return (
    <span
      className={cn('zahlen font-mono text-[13px] whitespace-nowrap', wert === 0 && 'text-muted-foreground', className)}
    >
      {formatMenge(wert)}
      {einheit && <span className="text-muted-foreground ml-1 font-sans text-xs">{einheit}</span>}
    </span>
  )
}

/**
 * Bestandsliste der Seite «Lager» als Tabelle wie in SAP (Chris 07.12.2026: «orientiere dich bei der Liste an SAP,
 * übersichtlicher»): eine Zeile je Artikel und Platz, Spalten Platz, Bezeichnung (Artikel-Nr. darunter), Bestand,
 * reserviert, frei, Mindestmenge, EKP, Wert; reserviert unter dem Bestand, roter Punkt bei «unter Mindestmenge»; Verlauf und Etikett in der Akte und im Rechtsklick; Klick auf den Spaltentitel sortiert, Klick auf die Zeile
 * öffnet «Lager buchen», der gelbe Platz zeigt das Fach im 3D-Bild.
 */
export function LagerListe({
  zeilen,
  zonen,
  gewaehlt,
  preise,
  sortieren,
  onBuchen,
  onZeigen,
  onVerlauf,
}: {
  zeilen: LagerZeile[]
  /** Zonen-Codes je Zeile (aus dem Platz). */
  zonen: Map<string, string[]>
  gewaehlt: string | null
  /** EKP und Wert zeigen (Recht «preise»). */
  preise: boolean
  /** Nach Platz sortieren; aus, solange die Suche nach Treffergüte ordnet. */
  sortieren: boolean
  onBuchen: (z: LagerZeile) => void
  onZeigen: (code: string) => void
  onVerlauf: (z: LagerZeile) => void
}) {
  const { t } = useTranslation()
  const codeVon = (z: LagerZeile) => {
    const c = zonen.get(z.id) ?? []
    return c.length === 1 ? (c[0] ?? null) : null
  }
  const spalten = spalte.columns([
    spalte.accessor('lagerplatz', {
      header: t('lagerSeite.spalte.platz'),
      sortFn: (a, b) => nachPlatz(a.original.lagerplatz, b.original.lagerplatz),
      cell: (c) => {
        const z = c.row.original
        const code = codeVon(z)
        const platz = z.lagerplatz?.trim()
        if (!platz) return <span className="text-muted-foreground">–</span>
        if (!code) return <NummerZelle>{platz}</NummerZelle>
        return (
          <button
            type="button"
            className={cn(
              'rounded border px-1.5 py-0.5 font-mono text-xs font-semibold whitespace-nowrap',
              code === gewaehlt
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-surface-2 text-foreground hover:border-primary',
            )}
            title={t('lagerSeite.imBildZeigen', { platz })}
            aria-label={t('lagerSeite.imBildZeigen', { platz })}
            onClick={(e) => {
              e.stopPropagation()
              onZeigen(code)
            }}
          >
            {platz}
          </button>
        )
      },
      meta: { breite: 'w-16' },
    }),
    spalte.accessor('artikel', {
      header: t('lagerSeite.spalte.artikel'),
      sortFn: (a, b) => a.original.artikel.localeCompare(b.original.artikel, 'de'),
      cell: (c) => {
        const z = c.row.original
        return (
          <span className="flex max-w-[14rem] min-w-0 flex-col lg:max-w-[13rem] xl:max-w-[16rem] 2xl:max-w-[30rem]">
            <span className="flex min-w-0 items-center gap-1.5">
              {z.unter_mindest && (
                <span
                  className="bg-bad size-2 shrink-0 rounded-full"
                  title={t('lagerSeite.status.unter')}
                  aria-label={t('lagerSeite.status.unter')}
                  role="img"
                />
              )}
              {z.pruefen && (
                <ClipboardCheck
                  className="text-warn size-3.5 shrink-0"
                  aria-label={t('lagerPruefen.hinweis')}
                  role="img"
                >
                  <title>{t('lagerPruefen.hinweis')}</title>
                </ClipboardCheck>
              )}
              {z.gemeldet_am && (
                <TriangleAlert
                  className="text-warn size-3.5 shrink-0"
                  aria-label={t('lagerMeldung.gemeldetKurz')}
                  role="img"
                />
              )}
              <span className="truncate font-medium" title={c.getValue()}>
                {c.getValue()}
              </span>
            </span>
            <span className="text-muted-foreground truncate font-mono text-xs">
              {[z.artikelnummer, ...(z.weitere_nummern ?? [])].filter(Boolean).join(' · ')}
            </span>
          </span>
        )
      },
    }),
    spalte.accessor('menge', {
      header: t('lagerSeite.spalte.bestand'),
      sortDescFirst: true,
      cell: (c) => {
        const z = c.row.original
        return (
          <span className="flex flex-col items-end">
            <Menge wert={z.menge} einheit={z.einheit} className="font-semibold" />
            {z.reserviert > 0 && (
              <span className="text-warn zahlen text-xs whitespace-nowrap">
                {t('lagerSeite.reserviertKurz', { menge: formatMenge(z.reserviert) })}
              </span>
            )}
          </span>
        )
      },
      meta: { zahl: true, breite: 'w-24' },
    }),
    spalte.accessor('frei', {
      header: t('lagerSeite.spalte.frei'),
      sortDescFirst: true,
      cell: (c) => (
        <Menge wert={c.getValue()} className={c.row.original.unter_mindest ? 'text-bad font-semibold' : ''} />
      ),
      meta: { zahl: true, nurBreit: true, breite: 'w-16' },
    }),
    spalte.accessor((z) => z.mindestmenge ?? -1, {
      id: 'mindest',
      header: t('lagerSeite.spalte.mindest'),
      sortDescFirst: true,
      cell: (c) =>
        c.row.original.mindestmenge === null ? (
          <span className="text-muted-foreground">–</span>
        ) : (
          <Menge wert={c.row.original.mindestmenge} />
        ),
      meta: { zahl: true, nurBreit: true, breite: 'w-16' },
    }),
    ...(preise
      ? [
          spalte.accessor((z) => z.ekp_rappen ?? -1, {
            id: 'ekp',
            header: t('lagerSeite.spalte.ekp'),
            sortDescFirst: true,
            cell: (c) =>
              c.row.original.ekp_rappen === null ? (
                <span className="text-muted-foreground" title={t('lagerSeite.ohneEkp')}>
                  –
                </span>
              ) : (
                <BetragZelle rappen={c.row.original.ekp_rappen} />
              ),
            meta: { zahl: true, nurBreit: true, breite: 'w-20' },
          }),
          spalte.accessor((z) => z.lagerwert_rappen ?? -1, {
            id: 'wert',
            header: t('lagerSeite.spalte.wert'),
            sortDescFirst: true,
            cell: (c) => <BetragZelle rappen={c.row.original.lagerwert_rappen} />,
            meta: { zahl: true, nurBreit: true, breite: 'w-24' },
          }),
        ]
      : []),
  ])

  return (
    <Datentabelle
      // Neu aufbauen, wenn die Suche ein- oder ausgeht: mit Suche gilt die Reihenfolge der Treffergüte.
      key={sortieren ? 'platz' : 'treffer'}
      daten={zeilen}
      spalten={spalten}
      kennung={(z) => z.id}
      sortierung={sortieren ? [{ id: 'lagerplatz', desc: false }] : []}
      onOeffnen={onBuchen}
      aktionen={(z) => {
        const code = codeVon(z)
        return [
          {
            text: t('lagerSeite.verlaufArtikel', { artikel: z.artikel }),
            icon: History,
            aktion: () => {
              onVerlauf(z)
            },
          },
          ...(code
            ? [
                {
                  text: t('lagerSeite.imBildZeigen', { platz: z.lagerplatz ?? '' }),
                  icon: MapPin,
                  aktion: () => {
                    onZeigen(code)
                  },
                },
              ]
            : []),
        ]
      }}
      beschriftung={t('lagerSeite.titel')}
    />
  )
}
