import { useTranslation } from 'react-i18next'
import { formatChf } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LagerZeile } from '../types'

/** Was die Liste zeigt: alles oder nur, was Aufmerksamkeit braucht. */
export type LagerFilter = 'alle' | 'unter' | 'reserviert' | 'ohnePreis'

/**
 * Kopf der Lagerbewirtschaftung (Chris 07.12.2026: «alles Notwendige für eine vernünftige Lagerbewirtschaftung»):
 * Artikel, Lagerwert (nur Recht «preise»), unter Mindestmenge, für Projekte reserviert und ohne EKP. Seit 08.12.2026
 * («beruhige das Ganze») eine ruhige Zeile statt fünf Kacheln; Zahlen mit Handlungsbedarf filtern die Liste per Klick.
 * «Inventur» und «Nachbestellen» stehen oben neben «Lager buchen».
 */
export function LagerKennzahlen({
  zeilen,
  preise,
  filter,
  onFilter,
}: {
  zeilen: LagerZeile[]
  preise: boolean
  filter: LagerFilter
  onFilter: (f: LagerFilter) => void
}) {
  const { t } = useTranslation()
  const unter = zeilen.filter((z) => z.unter_mindest).length
  const reserviert = zeilen.filter((z) => z.reserviert > 0).length
  const ohnePreis = zeilen.filter((z) => z.ekp_rappen === null).length
  const wert = zeilen.reduce((s, z) => s + (z.lagerwert_rappen ?? 0), 0)
  const werte: { f: LagerFilter | null; titel: string; wert: string; ton?: string }[] = [
    { f: null, titel: t('lagerSeite.kz.artikel'), wert: String(zeilen.length) },
    ...(preise ? [{ f: null, titel: t('lagerSeite.kz.lagerwert'), wert: formatChf(wert) }] : []),
    { f: 'unter', titel: t('lagerSeite.kz.unter'), wert: String(unter), ...(unter ? { ton: 'text-bad' } : {}) },
    { f: 'reserviert', titel: t('lagerSeite.kz.reserviert'), wert: String(reserviert) },
    ...(preise ? [{ f: 'ohnePreis' as const, titel: t('lagerSeite.kz.ohnePreis'), wert: String(ohnePreis) }] : []),
  ]
  return (
    <div className="bg-surface rounded-xl border px-3 py-1.5">
      <dl className="flex flex-wrap items-center gap-y-1">
        {werte.map((k, i) => {
          const an = k.f !== null && filter === k.f
          const inhalt = (
            <>
              <dt className="text-muted-foreground text-xs">{k.titel}</dt>
              <dd className={cn('zahlen text-sm font-semibold', k.ton)}>{k.wert}</dd>
            </>
          )
          return (
            <div key={k.titel} className="flex items-center">
              {i > 0 && <span aria-hidden className="bg-border mx-2 h-6 w-px" />}
              {k.f === null ? (
                <div className="flex flex-col px-1">{inhalt}</div>
              ) : (
                <button
                  type="button"
                  aria-pressed={an}
                  className={cn(
                    'hover:bg-surface-2 flex flex-col rounded-md px-1.5 py-0.5 text-left',
                    an && 'bg-surface-2 ring-primary ring-1',
                  )}
                  onClick={() => {
                    onFilter(an ? 'alle' : (k.f ?? 'alle'))
                  }}
                >
                  {inhalt}
                </button>
              )}
            </div>
          )
        })}
      </dl>
    </div>
  )
}
