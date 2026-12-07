import { ClipboardCheck, ListPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatChf } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LagerZeile } from '../types'

/** Was die Liste zeigt: alles oder nur, was Aufmerksamkeit braucht. */
export type LagerFilter = 'alle' | 'unter' | 'reserviert' | 'ohnePreis'

/**
 * Kopf der Lagerbewirtschaftung (Chris 07.12.2026: «alles Notwendige für eine vernünftige Lagerbewirtschaftung»):
 * Artikel, Lagerwert (nur Recht «preise»), unter Mindestmenge, für Projekte reserviert und ohne EKP als Kacheln, die
 * die Liste filtern. Daneben «Inventur» (alles in einem Durchgang zählen) und «Nachbestellen» (Bestellentwürfe für
 * alles unter der Mindestmenge, nur mit Recht «preise»).
 */
export function LagerKennzahlen({
  zeilen,
  preise,
  filter,
  laeuft,
  onFilter,
  onInventur,
  onNachbestellen,
}: {
  zeilen: LagerZeile[]
  preise: boolean
  filter: LagerFilter
  laeuft: boolean
  onFilter: (f: LagerFilter) => void
  onInventur: () => void
  onNachbestellen: () => void
}) {
  const { t } = useTranslation()
  const unter = zeilen.filter((z) => z.unter_mindest).length
  const reserviert = zeilen.filter((z) => z.reserviert > 0).length
  const ohnePreis = zeilen.filter((z) => z.ekp_rappen === null).length
  const wert = zeilen.reduce((s, z) => s + (z.lagerwert_rappen ?? 0), 0)
  const kacheln: { f: LagerFilter; titel: string; wert: string; ton?: string; aus?: boolean }[] = [
    { f: 'alle', titel: t('lagerSeite.kz.artikel'), wert: String(zeilen.length) },
    ...(preise ? [{ f: 'alle' as const, titel: t('lagerSeite.kz.lagerwert'), wert: formatChf(wert), aus: true }] : []),
    { f: 'unter', titel: t('lagerSeite.kz.unter'), wert: String(unter), ton: unter ? 'text-bad' : '' },
    { f: 'reserviert', titel: t('lagerSeite.kz.reserviert'), wert: String(reserviert) },
    ...(preise
      ? [
          {
            f: 'ohnePreis' as const,
            titel: t('lagerSeite.kz.ohnePreis'),
            wert: String(ohnePreis),
            ton: ohnePreis ? 'text-warn' : '',
          },
        ]
      : []),
  ]
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {kacheln.map((k) => {
          const an = !k.aus && filter === k.f && k.f !== 'alle'
          return (
            <button
              key={k.titel}
              type="button"
              aria-pressed={k.aus ? undefined : an}
              disabled={k.aus}
              className={cn(
                'bg-surface flex flex-col items-start rounded-xl border px-3 py-1.5 text-left transition-colors disabled:cursor-default',
                !k.aus && 'hover:border-primary',
                an && 'border-primary ring-primary ring-1',
              )}
              onClick={() => {
                onFilter(an ? 'alle' : k.f)
              }}
            >
              <span className="text-muted-foreground text-xs">{k.titel}</span>
              <span className={cn('zahlen font-display text-base font-semibold', k.ton)}>{k.wert}</span>
            </button>
          )
        })}
      </div>
      <div className="flex gap-2 sm:flex-col">
        <Button variant="secondary" disabled={!zeilen.length} onClick={onInventur}>
          <ClipboardCheck />
          {t('einkauf.inventur.knopf')}
        </Button>
        {preise && (
          <Button variant="secondary" laedt={laeuft} disabled={unter === 0} onClick={onNachbestellen}>
            <ListPlus />
            {t('einkauf.lager.nachbestellen')}
          </Button>
        )}
      </div>
    </div>
  )
}
