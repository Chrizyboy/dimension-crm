import { cn } from '@/lib/utils'

/** Eine Zahl oben in einem Leitstand; mit Klick setzt sie meist den passenden Filter. */
export interface Kennzahlkachel {
  id: string
  wert: number | string
  text: string
  /** Rot, gelb oder grün, wenn die Zahl nicht null ist. */
  ton?: 'kritisch' | 'warnung' | 'ok'
  /** Kleine Zeile darunter, z. B. «3 älter als 30 Tage». */
  zusatz?: string
  /** Gilt als «nichts» und wird ausgeblendet, z. B. ein Betrag von CHF 0.00. */
  leer?: boolean
  aktiv?: boolean
  onKlick?: () => void
}

/** Null oder leer: nichts zu tun. */
function istNull(wert: number | string, leer?: boolean): boolean {
  return leer === true || wert === 0 || wert === ''
}

/**
 * Zahlen-Kacheln über einem Leitstand. Die erste Kachel (die Gesamtzahl) steht immer da, die übrigen nur, wenn
 * sie nicht null sind (Chris 4.11.2026 «zu unübersichtlich», Entscheid 0058): eine Reihe «0 · 0 · 0» sagt nichts.
 * Gewählte Kacheln bleiben stehen, damit man den Filter wieder lösen kann. Ist alles 0, fällt die ganze Reihe weg.
 */
export function Kennzahlleiste({ zahlen, beschriftung }: { zahlen: readonly Kennzahlkachel[]; beschriftung: string }) {
  const sichtbar = zahlen.filter((z, i) => i === 0 || z.aktiv || !istNull(z.wert, z.leer))
  // Steht überall 0, sagt die Reihe nichts; die Liste darunter zeigt dann ihren Leerzustand (Chris 9.12.2026).
  if (sichtbar.length === 1 && sichtbar[0] && !sichtbar[0].aktiv && istNull(sichtbar[0].wert, sichtbar[0].leer))
    return null
  return (
    <div
      role="group"
      aria-label={beschriftung}
      className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]"
    >
      {sichtbar.map((z) => {
        const inhalt = (
          <>
            <span
              className={cn(
                'zahlen text-2xl font-semibold',
                !istNull(z.wert) && z.ton === 'kritisch' && 'text-bad',
                !istNull(z.wert) && z.ton === 'warnung' && 'text-warn',
                !istNull(z.wert, z.leer) && z.ton === 'ok' && 'text-ok',
              )}
            >
              {z.wert}
            </span>
            <span className="text-muted-foreground text-xs">{z.text}</span>
            {z.zusatz && <span className="text-warn text-xs">{z.zusatz}</span>}
          </>
        )
        const klasse = 'bg-surface flex flex-col gap-0.5 rounded-xl border px-3.5 py-2.5 text-left'
        return z.onKlick ? (
          <button
            key={z.id}
            type="button"
            aria-pressed={z.aktiv}
            onClick={z.onKlick}
            className={cn(
              klasse,
              'hover:border-accent focus-visible:ring-ring outline-none focus-visible:ring-2',
              z.aktiv && 'border-accent',
            )}
          >
            {inhalt}
          </button>
        ) : (
          <div key={z.id} className={klasse}>
            {inhalt}
          </div>
        )
      })}
    </div>
  )
}
