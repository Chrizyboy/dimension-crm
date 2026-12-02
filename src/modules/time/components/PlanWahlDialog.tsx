import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { usePlanAuswahl } from '../hooks/useZeit'
import { zuerich } from '../lib/zeit'

/**
 * Projekt oder Service-Fall fürs Einteilen wählen: Suche über Nummer, Kunde und Ort, ein Klick wählt. Beim Service
 * kommt die Uhrzeit dazu; hat der Fall schon einen Termin an einem anderen Tag, wird er verschoben (steht dabei).
 */
export function PlanWahlDialog({
  art,
  personName,
  tag,
  laeuft,
  onWahl,
  onSchliessen,
}: {
  art: 'projekt' | 'service'
  personName: string
  tag: string
  laeuft: boolean
  onWahl: (ziel: string, zeit?: string) => void
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const auswahl = usePlanAuswahl(true)
  const [suche, setSuche] = useState('')
  const [zeit, setZeit] = useState('08:00')
  const passt = (...teile: (string | null | undefined)[]) =>
    teile.filter(Boolean).join(' ').toLowerCase().includes(suche.trim().toLowerCase())
  const zeilen =
    art === 'projekt'
      ? (auswahl.data?.projekte ?? [])
          .filter((p) => passt(p.nummer, p.kunde, p.ort))
          .map((p) => ({ id: p.id, titel: [p.nummer, p.kunde].filter(Boolean).join(' · '), zusatz: p.ort }))
      : (auswahl.data?.service ?? [])
          .filter((f) => passt(f.nummer, f.titel, f.kunde))
          .map((f) => {
            const termin = f.termin_am ? zuerich(f.termin_am) : null
            return {
              id: f.id,
              titel: [f.nummer, f.kunde].filter(Boolean).join(' · '),
              zusatz:
                termin && termin.datum !== tag
                  ? t('zeit.plan.terminVerschieben', { datum: formatDatum(termin.datum) })
                  : f.titel,
            }
          })

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t(art === 'projekt' ? 'zeit.plan.aufProjekt' : 'zeit.plan.aufService')}
        beschreibung={`${personName} · ${formatDatum(tag)}`}
        fuss={
          <Button variant="ghost" onClick={onSchliessen}>
            {t('allgemein.abbrechen')}
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 size-4" />
            <Input
              autoFocus
              className="pl-8"
              aria-label={t('zeit.plan.suchen')}
              placeholder={t('zeit.plan.suchen')}
              value={suche}
              onChange={(e) => {
                setSuche(e.target.value)
              }}
            />
          </div>
          {art === 'service' && (
            <Feld id="plan-zeit" label={t('zeit.plan.uhrzeit')}>
              <Input
                id="plan-zeit"
                type="time"
                value={zeit}
                onChange={(e) => {
                  setZeit(e.target.value)
                }}
              />
            </Feld>
          )}
          {!auswahl.data ? (
            <Skelett className="h-40" />
          ) : zeilen.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">{t('zeit.plan.nichtsGefunden')}</p>
          ) : (
            <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border">
              {zeilen.map((z) => (
                <li key={z.id}>
                  <button
                    type="button"
                    disabled={laeuft}
                    className={cn(
                      'hover:bg-muted flex w-full flex-col px-3 py-2 text-left text-sm',
                      laeuft && 'opacity-50',
                    )}
                    onClick={() => {
                      onWahl(z.id, art === 'service' ? zeit : undefined)
                    }}
                  >
                    <span className="font-medium">{z.titel}</span>
                    {z.zusatz && <span className="text-muted-foreground text-xs">{z.zusatz}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
