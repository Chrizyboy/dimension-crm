import { Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ratenSumme, type WahlRate } from '@/services/portalWahl'

/** Prozent aus dem Eingabefeld (Komma oder Punkt); leer oder unlesbar = 0. */
const prozentAus = (text: string) => {
  const n = Number(text.replace(',', '.').replace('%', '').trim())
  return Number.isFinite(n) ? n : 0
}

/**
 * Eigene Raten für den Werkvertrag aus dem Portal: je Zeile die Bezeichnung, wie sie im Vertrag steht, und der
 * Anteil in Prozent. Darunter die Summe; mehr Raten als `max` lässt die Datenbank nicht zu.
 */
export function PortalWahlRaten({
  raten,
  max,
  onChange,
}: {
  raten: WahlRate[]
  max: number
  onChange: (r: WahlRate[]) => void
}) {
  const { t } = useTranslation()
  const summe = ratenSumme(raten)
  const aendern = (i: number, teil: Partial<WahlRate>) => {
    onChange(raten.map((r, j) => (j === i ? { ...r, ...teil } : r)))
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-medium">{t('portalWahl.vertrag.raten', { max })}</legend>
      {raten.map((r, i) => {
        const nr = String(i + 1)
        return (
          // Schlüssel mit Anzahl: nach Hinzufügen oder Entfernen starten die Prozentfelder mit den richtigen Werten.
          <div key={`${nr}-${String(raten.length)}`} className="flex items-center gap-2">
            <Input
              aria-label={t('portalWahl.vertrag.rateText', { nr })}
              value={r.text}
              maxLength={120}
              className="min-w-0 flex-1"
              onChange={(e) => {
                aendern(i, { text: e.target.value })
              }}
            />
            <div className="flex items-center gap-1">
              <Input
                aria-label={t('portalWahl.vertrag.rateProzent', { nr })}
                inputMode="decimal"
                className="w-20 text-right"
                defaultValue={String(r.prozent)}
                onChange={(e) => {
                  aendern(i, { prozent: prozentAus(e.target.value) })
                }}
              />
              <span className="text-muted-foreground text-sm">%</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('portalWahl.vertrag.rateEntfernen', { nr })}
              disabled={raten.length <= 1}
              onClick={() => {
                onChange(raten.filter((_, j) => j !== i))
              }}
            >
              <X />
            </Button>
          </div>
        )
      })}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={raten.length >= max}
          onClick={() => {
            onChange([...raten, { text: '', prozent: Math.max(0, Math.round((100 - summe) * 100) / 100) }])
          }}
        >
          <Plus />
          {t('portalWahl.vertrag.rateHinzu')}
        </Button>
        <span className={summe === 100 ? 'text-muted-foreground text-xs' : 'text-bad text-xs'} aria-live="polite">
          {summe === 100 ? t('portalWahl.vertrag.ratenHinweis') : t('portalWahl.vertrag.ratenSumme', { summe })}
        </span>
      </div>
    </fieldset>
  )
}
