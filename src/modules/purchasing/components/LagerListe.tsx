import { History, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { BetragZelle, NummerZelle } from '@/components/shared/Zellen'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { spaltenHelfer } from '@/lib/tabelle'
import { cn } from '@/lib/utils'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'
import { LagerEtikettKnopf } from './LagerEtikett'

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
 * übersichtlicher»): eine Zeile je Artikel und Platz, Spalten Platz, Artikel-Nr., Bezeichnung, Bestand,
 * reserviert, frei, Mindestmenge, EKP, Wert und Status (nur bei Problemen); Klick auf den Spaltentitel sortiert, Klick auf die Zeile
 * öffnet «Lager buchen», der gelbe Platz zeigt das Fach im 3D-Bild.
 */
export function LagerListe({
  zeilen,
  zonen,
  gewaehlt,
  bereichText,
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
  bereichText: (schluessel: string) => string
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
              'rounded px-1.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap',
              code === gewaehlt ? 'bg-primary text-primary-foreground' : 'bg-[#ffd400] text-black hover:brightness-95',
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
      meta: { breite: 'w-20' },
    }),
    spalte.accessor((z) => z.artikelnummer ?? '', {
      id: 'nummer',
      header: t('lagerSeite.spalte.nummer'),
      sortFn: (a, b) =>
        (a.original.artikelnummer ?? '').localeCompare(b.original.artikelnummer ?? '', 'de', { numeric: true }),
      cell: (c) => <NummerZelle>{c.getValue() || '–'}</NummerZelle>,
      meta: { nurBreit: true, breite: 'w-32' },
    }),
    spalte.accessor('artikel', {
      header: t('lagerSeite.spalte.artikel'),
      sortFn: (a, b) => a.original.artikel.localeCompare(b.original.artikel, 'de'),
      cell: (c) => {
        const z = c.row.original
        return (
          <span className="flex max-w-[14rem] min-w-0 flex-col lg:max-w-[15rem] 2xl:max-w-[30rem]">
            <span className="truncate font-medium" title={c.getValue()}>
              {c.getValue()}
            </span>
            <span className="text-muted-foreground truncate text-xs md:hidden">
              {[z.artikelnummer, z.bereich ? bereichText(z.bereich) : null].filter(Boolean).join(' · ')}
            </span>
          </span>
        )
      },
    }),
    spalte.accessor('menge', {
      header: t('lagerSeite.spalte.bestand'),
      sortDescFirst: true,
      cell: (c) => <Menge wert={c.getValue()} einheit={c.row.original.einheit} className="font-semibold" />,
      meta: { zahl: true, breite: 'w-28' },
    }),
    spalte.accessor('reserviert', {
      header: t('lagerSeite.spalte.reserviert'),
      sortDescFirst: true,
      cell: (c) => <Menge wert={c.getValue()} className={c.getValue() > 0 ? 'text-warn' : ''} />,
      meta: { zahl: true, nurBreit: true, breite: 'w-24' },
    }),
    spalte.accessor('frei', {
      header: t('lagerSeite.spalte.frei'),
      sortDescFirst: true,
      cell: (c) => <Menge wert={c.getValue()} />,
      meta: { zahl: true, nurBreit: true, breite: 'w-20' },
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
      meta: { zahl: true, nurBreit: true, breite: 'w-20' },
    }),
    ...(preise
      ? [
          spalte.accessor((z) => z.ekp_rappen ?? -1, {
            id: 'ekp',
            header: t('lagerSeite.spalte.ekp'),
            sortDescFirst: true,
            cell: (c) => <BetragZelle rappen={c.row.original.ekp_rappen} />,
            meta: { zahl: true, nurBreit: true, breite: 'w-24' },
          }),
          spalte.accessor((z) => z.lagerwert_rappen ?? -1, {
            id: 'wert',
            header: t('lagerSeite.spalte.wert'),
            sortDescFirst: true,
            cell: (c) => <BetragZelle rappen={c.row.original.lagerwert_rappen} />,
            meta: { zahl: true, nurBreit: true, breite: 'w-28' },
          }),
        ]
      : []),
    spalte.accessor((z) => (z.unter_mindest ? 0 : preise && z.ekp_rappen === null ? 1 : 2), {
      id: 'status',
      header: t('lagerSeite.spalte.status'),
      cell: (c) => {
        const z = c.row.original
        if (z.unter_mindest)
          return (
            <Badge ton="kritisch" punkt>
              {t('lagerSeite.status.unter')}
            </Badge>
          )
        if (preise && z.ekp_rappen === null)
          return (
            <Badge ton="warnung" punkt>
              {t('lagerSeite.ohneEkp')}
            </Badge>
          )
        return null
      },
      meta: { breite: 'w-28' },
    }),
    spalte.display({
      id: 'aktionen',
      header: () => <span className="sr-only">{t('lagerSeite.spalte.aktionen')}</span>,
      cell: (c) => {
        const z = c.row.original
        return (
          // Klicks hier öffnen nicht die Zeile.
          <span
            className="flex justify-end"
            onClick={(e) => {
              e.stopPropagation()
            }}
            onKeyDown={(e) => {
              e.stopPropagation()
            }}
          >
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={t('lagerSeite.verlaufArtikel', { artikel: z.artikel })}
              title={t('lagerSeite.verlaufArtikel', { artikel: z.artikel })}
              onClick={() => {
                onVerlauf(z)
              }}
            >
              <History />
            </Button>
            <LagerEtikettKnopf
              inhalt={{
                platz: z.lagerplatz ?? '',
                bereich: z.bereich ? bereichText(z.bereich) : null,
                artikel: z.artikel,
                artikelnummer: z.artikelnummer,
              }}
            />
          </span>
        )
      },
      meta: { breite: 'w-20' },
    }),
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
