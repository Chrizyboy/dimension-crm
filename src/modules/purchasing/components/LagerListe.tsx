import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'
import { LagerEtikettKnopf } from './LagerEtikett'

const OHNE = '–'

/**
 * Liste der Seite «Lager» nach Bereich, darin nach Platz sortiert (K5A1 vor K5B1 vor K5K2). Vorne steht der Platz:
 * ein Klick darauf zeigt das Fach im 3D-Bild (und filtert auf dieses Fach), ein Klick auf den Artikel öffnet
 * «Lager buchen», das Drucksymbol das Etikett.
 */
export function LagerListe({
  zeilen,
  zonen,
  gewaehlt,
  bereichText,
  bereichReihenfolge,
  onBuchen,
  onZeigen,
}: {
  zeilen: LagerZeile[]
  /** Zonen-Codes je Zeile (aus dem Platz). */
  zonen: Map<string, string[]>
  gewaehlt: string | null
  bereichText: (schluessel: string) => string
  bereichReihenfolge: string[]
  onBuchen: (z: LagerZeile) => void
  onZeigen: (code: string) => void
}) {
  const { t } = useTranslation()
  const reihenfolge = [...bereichReihenfolge, OHNE]
  const nach = new Map<string, LagerZeile[]>()
  for (const z of zeilen) {
    const b = z.bereich && reihenfolge.includes(z.bereich) ? z.bereich : OHNE
    nach.set(b, [...(nach.get(b) ?? []), z])
  }
  const gruppen = reihenfolge
    .filter((b) => nach.has(b))
    .map((b) => ({
      bereich: b,
      zeilen: (nach.get(b) ?? []).sort(
        (a, c) =>
          (a.lagerplatz ?? '').localeCompare(c.lagerplatz ?? '', 'de', { numeric: true }) ||
          a.artikel.localeCompare(c.artikel, 'de'),
      ),
    }))

  return gruppen.map((g) => (
    <section key={g.bereich} aria-labelledby={`lb-${g.bereich}`} className="flex flex-col gap-1.5">
      <h2 id={`lb-${g.bereich}`} className="font-display flex items-baseline gap-2 text-base font-semibold">
        {g.bereich === OHNE ? t('einkauf.lager.keinBereich') : bereichText(g.bereich)}
        <span className="text-muted-foreground zahlen text-sm font-normal">{g.zeilen.length}</span>
      </h2>
      <ul className="bg-surface divide-y rounded-xl border">
        {g.zeilen.map((z) => {
          const codes = zonen.get(z.id) ?? []
          const code = codes.length === 1 ? codes[0] : null
          return (
            <li key={z.id} className="hover:bg-surface-2 flex items-center gap-1 pr-2 pl-2">
              {code ? (
                <button
                  type="button"
                  className={cn(
                    'w-16 shrink-0 rounded-md px-1.5 py-1 text-left font-mono text-sm font-semibold',
                    code === gewaehlt ? 'bg-primary text-primary-foreground' : 'text-primary hover:bg-surface',
                  )}
                  title={t('lagerSeite.imBildZeigen', { platz: z.lagerplatz ?? '' })}
                  aria-label={t('lagerSeite.imBildZeigen', { platz: z.lagerplatz ?? '' })}
                  onClick={() => {
                    onZeigen(code)
                  }}
                >
                  {z.lagerplatz}
                </button>
              ) : (
                <span
                  className="text-muted-foreground w-16 shrink-0 truncate px-1.5 text-sm"
                  title={z.lagerplatz ?? ''}
                >
                  {z.lagerplatz || '–'}
                </span>
              )}
              <button
                type="button"
                className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 pl-1 text-left"
                onClick={() => {
                  onBuchen(z)
                }}
              >
                <span className="min-w-0">
                  <span className="line-clamp-2 font-medium">{z.artikel}</span>
                  <span className="text-muted-foreground block text-xs">
                    {[
                      z.artikelnummer,
                      z.reserviert > 0
                        ? t('lagerSeite.reserviert', { menge: formatMenge(z.reserviert), einheit: z.einheit })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span className="zahlen w-24 text-right font-semibold">
                  {formatMenge(z.menge)} <span className="text-muted-foreground text-sm font-normal">{z.einheit}</span>
                </span>
              </button>
              <LagerEtikettKnopf
                inhalt={{
                  platz: z.lagerplatz ?? '',
                  bereich: z.bereich ? bereichText(z.bereich) : null,
                  artikel: z.artikel,
                  artikelnummer: z.artikelnummer,
                }}
              />
            </li>
          )
        })}
      </ul>
    </section>
  ))
}
