import { ArrowLeft, PackagePlus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useUi } from '@/stores/ui'
import { GESTELLE } from '../lib/lagerGestelle'
import { ZONEN } from '../lib/lagerRaum'

/**
 * Was unter dem 3D-Bild steht (Chris 07.12.2026: «ich klicke auf das rote Gestell, dann kommt das Rote, dann klicke
 * ich auf K7A1 und es kommt die Auflistung»): beim Gestell alle Fächer als Knöpfe mit Anzahl Artikel, beim Fach
 * Code, Beschreibung, «Hier einlagern» und zurück zum Gestell; ohne Wahl ein Hinweis.
 */
export function LagerAuswahl({
  gewaehlt,
  anzahl,
  suche,
  leuchten,
  kannBuchen,
  onWahl,
  onEinlagern,
}: {
  gewaehlt: string | null
  /** Artikel je Zonen-Code (ganzes Lager, ohne Suche). */
  anzahl: Map<string, number>
  suche: boolean
  leuchten: number
  kannBuchen: boolean
  onWahl: (code: string | null) => void
  onEinlagern: (platz: string, bereich: string) => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const gestell = GESTELLE.find((g) => g.code === gewaehlt)
  const zone = gewaehlt ? ZONEN.find((z) => z.code === gewaehlt) : undefined
  const alleZeigen = (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => {
        onWahl(null)
      }}
    >
      <X />
      {t('lagerSeite.auswahlAufheben')}
    </Button>
  )

  if (gestell) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            <span className="text-primary font-semibold">{gestell.code}</span> ·{' '}
            {t(gestell.art === 'wuerfel' ? 'lagerSeite.gestellWuerfel' : 'lagerSeite.gestellRot')} ·{' '}
            <span className="text-muted-foreground">{t('lagerSeite.fachWaehlen')}</span>
          </span>
          {alleZeigen}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ZONEN.filter((z) => z.fach?.gestell === gestell.code).map((z) => {
            const n = anzahl.get(z.code) ?? 0
            return (
              <button
                key={z.code}
                type="button"
                title={z.text[sprache]}
                className={cn(
                  'hover:border-primary flex items-baseline gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm',
                  n > 0 ? 'bg-surface font-semibold' : 'text-muted-foreground border-dashed',
                )}
                onClick={() => {
                  onWahl(z.code)
                }}
              >
                {z.code}
                <span className="zahlen text-muted-foreground font-sans text-xs font-normal">{n}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (zone) {
    const g = zone.fach?.gestell
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {g && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              onWahl(g)
            }}
          >
            <ArrowLeft />
            {g}
          </Button>
        )}
        <span>
          <span className="text-primary font-semibold">{zone.code}</span> · {zone.text[sprache]} ·{' '}
          {t('lagerSeite.artikelImFach', { count: anzahl.get(zone.code) ?? 0 })}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={!kannBuchen}
          onClick={() => {
            onEinlagern(zone.code, zone.bereich)
          }}
        >
          <PackagePlus />
          {t('lagerSeite.hierEinlagern')}
        </Button>
        {alleZeigen}
      </div>
    )
  }

  return (
    <p className="text-muted-foreground">
      {suche ? t('lagerSeite.leuchten', { count: leuchten }) : t('lagerSeite.hinweis3d')}
    </p>
  )
}
