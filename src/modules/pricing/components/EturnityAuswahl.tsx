import { useTranslation } from 'react-i18next'
import { Checkbox } from '@/components/ui/schalter'

/**
 * Hersteller und Produktgruppen aus dem Eturnity-Export zum Anhaken (Chris 30.12.2026: «ich wähle aus, welche wir
 * brauchen»). Nur die angehakten Zeilen werden verglichen und übernommen.
 */
export function EturnityAuswahl({
  gruppen,
  gewaehlt,
  onWahl,
}: {
  /** Schlüssel «Hersteller · Gruppe» mit Anzahl Artikel. */
  gruppen: readonly { schluessel: string; anzahl: number }[]
  gewaehlt: ReadonlySet<string>
  onWahl: (neu: Set<string>) => void
}) {
  const { t } = useTranslation()
  const alle = gruppen.every((g) => gewaehlt.has(g.schluessel))
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 flex w-full items-center justify-between text-sm font-medium">
        {t('preise.eturnity.gruppen')}
        <button
          type="button"
          className="text-accent-ink text-xs underline-offset-2 hover:underline"
          onClick={() => {
            onWahl(alle ? new Set() : new Set(gruppen.map((g) => g.schluessel)))
          }}
        >
          {t(alle ? 'preise.eturnity.keine' : 'preise.eturnity.alle')}
        </button>
      </legend>
      <div className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
        {gruppen.map((g) => (
          <label key={g.schluessel} className="hover:bg-muted/60 flex items-center gap-2 rounded px-1.5 py-1 text-sm">
            <Checkbox
              checked={gewaehlt.has(g.schluessel)}
              onCheckedChange={(an) => {
                const n = new Set(gewaehlt)
                if (an === true) n.add(g.schluessel)
                else n.delete(g.schluessel)
                onWahl(n)
              }}
            />
            <span className="min-w-0 flex-1 truncate">{g.schluessel}</span>
            <span className="text-muted-foreground zahlen text-xs">{g.anzahl}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
