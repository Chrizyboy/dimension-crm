import { useTranslation } from 'react-i18next'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/feld'
import { cn } from '@/lib/utils'
import type { VorOrtFeld } from '../lib/vorOrt'

/** Eingabe eines Feldes: Auswahl als Knöpfe (schneller mit dem Finger als eine Liste), sonst grosse Felder; Hinweis darunter. */
export function VorOrtFeldEingabe({
  feld,
  wert,
  sprache,
  onFeld,
}: {
  feld: VorOrtFeld
  wert: string
  sprache: 'de' | 'fr'
  onFeld: (schluessel: string, wert: string) => void
}) {
  const { t } = useTranslation()
  const id = `vor-ort-${feld.schluessel}`
  const hinweis = feld.hinweis && (
    <p id={`${id}-hinweis`} className="text-muted-foreground text-xs">
      {feld.hinweis[sprache]}
    </p>
  )
  const label = (
    <>
      {feld.text[sprache]}
      {feld.einheit ? ` (${feld.einheit})` : ''}
      {feld.pflicht === false && (
        <span className="text-muted-foreground font-normal"> · {t('verkauf.vorOrt.freiwillig')}</span>
      )}
    </>
  )
  if (feld.art === 'wahl') {
    return (
      <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">{label}</legend>
        <div className="flex flex-wrap gap-2">
          {(feld.optionen ?? []).map((o) => {
            const gewaehlt = wert === o.wert
            return (
              <button
                key={o.wert}
                type="button"
                aria-pressed={gewaehlt}
                onClick={() => {
                  onFeld(feld.schluessel, gewaehlt ? '' : o.wert)
                }}
                className={cn(
                  'focus-visible:ring-ring min-h-11 rounded-full border px-4 text-sm outline-none focus-visible:ring-2',
                  gewaehlt
                    ? 'border-transparent bg-[image:var(--akzent-verlauf)] font-semibold text-[#120a00]'
                    : 'border-[var(--glas-rand)] bg-[var(--glas-feld)] hover:bg-[var(--glas-wahl)]',
                )}
              >
                {o[sprache]}
              </button>
            )
          })}
        </div>
        {hinweis}
      </fieldset>
    )
  }
  const lang = feld.art === 'notiz'
  return (
    <div className={cn('flex flex-col gap-1.5', lang && 'sm:col-span-2')}>
      <Label htmlFor={id}>{label}</Label>
      {lang ? (
        <Textarea
          id={id}
          rows={2}
          className="text-base"
          aria-describedby={feld.hinweis ? `${id}-hinweis` : undefined}
          value={wert}
          onChange={(e) => {
            onFeld(feld.schluessel, e.target.value)
          }}
        />
      ) : (
        <Input
          id={id}
          type={feld.art === 'zahl' ? 'number' : feld.art === 'datum' ? 'date' : 'text'}
          inputMode={feld.art === 'zahl' ? 'decimal' : undefined}
          // iOS gibt Datumsfeldern eine feste Mindestbreite; ohne min-w-0/appearance-none ragen sie aus der Karte.
          className={cn('h-11 text-base', feld.art === 'datum' && 'min-w-0 appearance-none text-left')}
          value={wert}
          aria-describedby={feld.hinweis ? `${id}-hinweis` : undefined}
          onChange={(e) => {
            onFeld(feld.schluessel, e.target.value)
          }}
        />
      )}
      {hinweis}
    </div>
  )
}
