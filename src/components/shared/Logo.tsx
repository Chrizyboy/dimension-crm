import { cn } from '@/lib/utils'
import { useMandat } from '@/stores/mandat'
import { useUi } from '@/stores/ui'

import { HALORA_BUCHSTABEN, HALORA_RING, HALORA_VIEWBOX } from './haloraSchriftzug'

interface LogoProps {
  className?: string
  /** «auto» folgt Hell/Dunkel; «aufDunkel» immer helle Schrift, z.B. auf der marineblauen Seitenleiste. */
  variante?: 'auto' | 'aufDunkel'
  /** Ohne «by Dimension Solaire» und mit kräftigerer Schrift: für kleine Höhen (Seitenleiste, Kopfzeile). */
  kurz?: boolean
}

/** Vorlesetext wie beim bisherigen Logo-Bild (Claim klein, mitten im Satz). */
const ALT = { de: 'smarte Solaranlagen', fr: 'systèmes solaires intelligents' }

/** Signet allein (orange Umriss), für Stellen ohne Platz für den Schriftzug, z.B. eingeklappte Seitenleiste. */
export const SIGNET = './logo/icon-umriss.svg'

/** App-Symbol Halora («h» mit goldenem Punkt), gleich wie `public/icon.svg`. */
const HALORA_SYMBOL = './halora/icon.svg'

/**
 * Logo der App «Dimension Work» (Chris 31.10.2026: Icon von Entwurf 8, Schrift von Entwurf 1): Signet als
 * oranger Umriss, daneben «DIMENSION WORK» und «by Dimension Solaire». Als Bild, damit die Schrift
 * (Montserrat) überall gleich aussieht, ohne eine Schrift nachzuladen. Drucksachen für Kunden behalten das
 * Firmenlogo (`public/logo/logo-*`), weil sie von Dimension Solaire kommen, nicht von der App. Das App-Symbol
 * (Fenster, Taskleiste, Favicon, Handy) ist dasselbe Signet; alle Grössen erzeugt `scripts/icons/icons_erzeugen.py`.
 */
export function Logo({ className, variante = 'auto', kurz = false }: LogoProps) {
  const sprache = useUi((z) => z.sprache)
  const mandant = useMandat((z) => z.aktiv)
  if (mandant === 'halora') return <HaloraLogo className={className} variante={variante} />
  const datei = (ton: 'hell' | 'dunkel') => `./logo/dimension-work-${kurz ? 'kurz-' : ''}${ton}.png`
  return (
    <span
      role="img"
      aria-label={`Dimension Work – Dimension Solaire, ${ALT[sprache]}`}
      className={cn('inline-flex items-center', className)}
    >
      {variante === 'aufDunkel' ? (
        <img src={datei('dunkel')} alt="" className="h-full w-auto" />
      ) : (
        <>
          <img src={datei('hell')} alt="" className="h-full w-auto dark:hidden" />
          <img src={datei('dunkel')} alt="" className="hidden h-full w-auto dark:block" />
        </>
      )}
    </span>
  )
}

/**
 * Schriftzug «hal◉ra» von Halora Energie (Mandat Halora, Entscheid 0068), genau wie auf halora.ch: Buchstaben als
 * Pfade aus der Schrift der Website, Ring mit goldenem Punkt. Schrift und Ring in der Textfarbe (auf der dunklen
 * Seitenleiste hell), der Punkt in Gold.
 */
function HaloraLogo({ className, variante }: { className?: string | undefined; variante: 'auto' | 'aufDunkel' }) {
  return (
    <span
      role="img"
      aria-label="Halora Work – Halora Energie"
      className={cn(
        'inline-flex items-center',
        variante === 'aufDunkel' ? 'text-sidebar-active-foreground' : 'text-foreground',
        className,
      )}
    >
      <svg viewBox={HALORA_VIEWBOX} className="h-full w-auto" aria-hidden="true">
        <path fill="currentColor" d={HALORA_BUCHSTABEN} />
        <g transform={HALORA_RING}>
          <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="20" cy="20" r="6.5" fill="var(--accent)" />
        </g>
      </svg>
    </span>
  )
}

/** Zeichen allein (Handy-Kopfzeile, eingeklappte Seitenleiste), je nach Mandat. */
export function Signet({ className }: { className?: string | undefined }) {
  const mandant = useMandat((z) => z.aktiv)
  if (mandant === 'halora') {
    // Dasselbe Symbol wie die App in Taskleiste, Tab und Handy (Chris 18.12.2026).
    return <img src={HALORA_SYMBOL} alt="Halora Work" className={className} />
  }
  return <img src={SIGNET} alt="Dimension Work" className={className} />
}
