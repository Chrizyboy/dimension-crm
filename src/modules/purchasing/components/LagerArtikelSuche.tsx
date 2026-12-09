import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { useLager } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'

/** Vergleichbare Form für die Suche: klein, ohne Akzente. */
function normal(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Artikel aus dem Lager wählen (Name, Artikelnummer oder Platz), z. B. um eine Eturnity-Position einmal einem
 * Artikel zuzuordnen. Sucht nur im Lager, damit es auch ohne Recht «preise» geht; zeigt bis zu acht Treffer.
 */
export function LagerArtikelSuche({
  id,
  start,
  onWahl,
}: {
  id: string
  start: string
  onWahl: (z: LagerZeile) => void
}) {
  const { t } = useTranslation()
  const lager = useLager().data ?? []
  const [text, setText] = useState(start)
  const woerter = normal(text)
    .split(/\s+/)
    .filter((w) => w.length > 1)
  // Bewertet nach Anzahl passender Wörter, damit der lange Eturnity-Text als Start schon gute Treffer bringt.
  const treffer = woerter.length
    ? lager
        .map((z) => {
          const t2 = normal(`${z.artikel} ${z.artikelnummer ?? ''} ${z.lagerplatz ?? ''}`)
          return { z, punkte: woerter.filter((w) => t2.includes(w)).length }
        })
        .filter((x) => x.punkte > 0)
        .sort((a, b) => b.punkte - a.punkte || a.z.artikel.localeCompare(b.z.artikel))
        .slice(0, 8)
    : []
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <Search className="text-muted-foreground absolute top-2 left-2.5 size-4" aria-hidden="true" />
        <Input
          id={id}
          className="pl-8"
          value={text}
          autoFocus
          aria-label={t('greifer.suchen')}
          placeholder={t('greifer.suchen')}
          onChange={(e) => {
            setText(e.target.value)
          }}
        />
      </div>
      <ul className="flex flex-col divide-y rounded-md border">
        {treffer.map(({ z }) => (
          <li key={z.id}>
            <button
              type="button"
              className="hover:bg-muted/60 flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-sm"
              onClick={() => {
                onWahl(z)
              }}
            >
              <span className="w-14 shrink-0 font-mono text-xs font-semibold">{z.lagerplatz ?? '–'}</span>
              <span className="min-w-0 flex-1 truncate">{z.artikel}</span>
              <span className="text-muted-foreground zahlen text-xs">
                {formatMenge(z.frei)} {z.einheit}
              </span>
            </button>
          </li>
        ))}
        {treffer.length === 0 && (
          <li className="text-muted-foreground px-2.5 py-1.5 text-sm">{t('greifer.keinTreffer')}</li>
        )}
      </ul>
    </div>
  )
}
