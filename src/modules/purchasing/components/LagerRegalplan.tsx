import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { GESTELLE, type Gestell } from '../lib/lagerGestelle'
import type { LagerZeile } from '../types'

/** Zeilenhöhe je Meter Gestell, damit Schubladen schmal und grosse Fächer hoch bleiben. */
const PX_PRO_M = 300

function Spalte({
  g,
  inhalt,
  gewaehlt,
  onWahl,
}: {
  g: Gestell
  inhalt: Map<string, LagerZeile[]>
  gewaehlt: string | null
  onWahl: (code: string) => void
}) {
  const { t } = useTranslation()
  const rot = g.art === 'regal'
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="mx-auto mb-1 rounded-sm bg-[#ffd400] px-2 font-mono text-sm font-bold text-black">{g.code}</span>
      <div className={cn('flex flex-col gap-1 rounded-lg border-4 p-1', rot ? 'border-[#c8201e]' : 'border-[#232323]')}>
        {g.ebenen.map((e) => (
          <div
            key={e.buchstabe}
            className="flex gap-1"
            style={{ minHeight: Math.max(e.art === 'schublade' ? 34 : 52, (e.y[1] - e.y[0]) * PX_PRO_M) }}
          >
            {Array.from({ length: e.faecher }, (_, i) => {
              const code = `${g.code}${e.buchstabe}${String(i + 1)}`
              const z = inhalt.get(code) ?? []
              const an = code === gewaehlt
              return (
                <button
                  key={code}
                  type="button"
                  aria-label={t('lagerSeite.fachKnopf', { platz: code, count: z.length })}
                  aria-pressed={an}
                  className={cn(
                    'flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md border px-1.5 py-1 text-left transition-colors',
                    an
                      ? 'border-primary bg-primary/15 ring-primary ring-2'
                      : z.length
                        ? 'bg-surface hover:border-primary'
                        : 'bg-surface-2/40 text-muted-foreground hover:border-primary border-dashed',
                  )}
                  onClick={() => {
                    onWahl(code)
                  }}
                >
                  <span className="flex w-full items-baseline justify-between gap-1">
                    <span className="font-mono text-xs font-bold">{code}</span>
                    {z.length > 0 && <span className="zahlen text-muted-foreground text-xs">{z.length}</span>}
                  </span>
                  {e.art !== 'schublade' &&
                    z.slice(0, 2).map((a) => (
                      <span key={a.id} className="w-full truncate text-xs leading-tight">
                        {a.artikel}
                      </span>
                    ))}
                  {e.art !== 'schublade' && z.length > 2 && (
                    <span className="text-muted-foreground text-xs">+{z.length - 2}</span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Regalplan von vorne (Chris 07.12.2026: «das geht besser»): das gewählte Gestell wie auf dem Foto, Ebenen von oben,
 * jedes Fach als Feld mit Code, Anzahl und den ersten Artikeln. Beim Würfelregal alle vier Spalten K1–K4 nebeneinander,
 * weil sie ein Möbel sind. Klick aufs Feld zeigt das Fach in Bild und Liste.
 */
export function LagerRegalplan({
  gestell,
  inhalt,
  gewaehlt,
  onWahl,
}: {
  gestell: string
  /** Artikel je Fach-Code. */
  inhalt: Map<string, LagerZeile[]>
  gewaehlt: string | null
  onWahl: (code: string) => void
}) {
  const g = GESTELLE.find((x) => x.code === gestell)
  if (!g) return null
  const spalten = g.art === 'wuerfel' ? GESTELLE.filter((x) => x.art === 'wuerfel') : [g]
  return (
    <div className="flex gap-1.5">
      {spalten.map((s) => (
        <Spalte key={s.code} g={s} inhalt={inhalt} gewaehlt={gewaehlt} onWahl={onWahl} />
      ))}
    </div>
  )
}
