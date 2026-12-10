import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface Darstellung<T extends string> {
  wert: T
  text: string
  icon?: ReactNode
}

/**
 * Umschalter «wie zeige ich die Liste?» (z. B. Nach Stand | Tabelle, Muri · Bulle | Nach Phase | Liste). Überall
 * gleich: kleine Glas-Pille, die gewählte Darstellung hell hervorgehoben (Chris 3.12.2026: «überall gleich, kinderleicht»).
 * Bewusst anders als Filterchips, weil hier nichts weggefiltert, sondern nur anders angeordnet wird.
 */
export function Darstellungswahl<T extends string>({
  optionen,
  wert,
  onChange,
  beschriftung,
  className,
}: {
  optionen: readonly Darstellung<T>[]
  wert: T
  onChange: (w: T) => void
  beschriftung: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={beschriftung}
      className={cn(
        'wischzeile inline-flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-[var(--glas-rand)] bg-[var(--glas-feld)] p-0.5 shadow-[var(--glas-schatten-klein)]',
        className,
      )}
    >
      {optionen.map((o) => {
        const an = o.wert === wert
        return (
          <button
            key={o.wert}
            type="button"
            aria-pressed={an}
            onClick={() => {
              onChange(o.wert)
            }}
            className={cn(
              'focus-visible:ring-ring inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 [&_svg]:size-3.5',
              an
                ? 'text-foreground bg-[var(--glas-wahl)] shadow-[0_1px_2px_rgb(11_27_46/0.1),0_2px_6px_-3px_rgb(11_27_46/0.14)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.icon}
            {o.text}
          </button>
        )
      })}
    </div>
  )
}
