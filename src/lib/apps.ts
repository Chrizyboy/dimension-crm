import type { Mandant } from '@/lib/mandat'

/**
 * Externe Apps unten in der Seitenleiste (wie V234 «Apps»): öffnen im Browser bzw. in einem neuen Tab.
 * Nur Adressen, keine Zugangsdaten. Die Kachel-Verläufe stammen aus V234; auf der Kachel steht nur ein Icon,
 * die Beschriftung steht darunter in der Schrift der Seitenleiste.
 */
export interface ExterneApp {
  id: 'website' | 'eturnity' | 'abaninja' | 'landingpage' | 'akquise' | 'messe' | 'vorort'
  url: string
  /** Öffnet einen Bereich von Halora Work selbst (Hash-Adresse) statt einer fremden Seite im neuen Tab. */
  intern?: boolean
  /** CSS-Hintergrund der Kachel. */
  kachel: string
}

/** Apps von Dimension Solaire, Reihenfolge wie in V234. */
export const EXTERNE_APPS: readonly ExterneApp[] = [
  { id: 'website', url: 'https://www.dimension-solaire.ch/', kachel: '#ffffff' },
  { id: 'eturnity', url: 'https://eturnity.com/', kachel: 'linear-gradient(145deg,#1b8a7a,#0f5f6e)' },
  { id: 'abaninja', url: 'https://app.abaninja.ch/', kachel: 'linear-gradient(145deg,#e0523f,#b8322a)' },
  {
    id: 'landingpage',
    url: 'https://claude.ai/artifact/KC8wwMXEi1JHbWq61LPd34',
    kachel: 'linear-gradient(145deg,#f39a2b,#e0701b)',
  },
  {
    id: 'akquise',
    url: 'https://claude.ai/artifact/FrNfB5VXBM7gdh4NU9tQUr',
    kachel: 'linear-gradient(145deg,#3b5ccc,#22337f)',
  },
  {
    id: 'messe',
    url: 'https://claude.ai/artifact/E9h4NnHVo6mFVg8JFb1zT8',
    kachel: 'linear-gradient(145deg,#f39a2b,#c45a10)',
  },
]

/**
 * Apps von Halora Energie (Chris 16.12.2026: «alle Apps, die mit Dimension Solaire zu tun haben, bei Halora für
 * Halora umschreiben, leer»). Website ist die Halora-Website; Eturnity und AbaNinja sind dieselben Dienste (das
 * Konto wählt man dort). Leads, Akquise und Messe kommen dazu, sobald ihre Halora-Fassung steht.
 */
export const HALORA_APPS: readonly ExterneApp[] = [
  { id: 'website', url: 'https://chrizyboy.github.io/halora-website/', kachel: '#111111' },
  { id: 'eturnity', url: 'https://eturnity.com/', kachel: 'linear-gradient(145deg,#1b8a7a,#0f5f6e)' },
  { id: 'abaninja', url: 'https://app.abaninja.ch/', kachel: 'linear-gradient(145deg,#e0523f,#b8322a)' },
  // Kundentermin am Tablet (Chris 31.12.2026): öffnet die Termine von heute im Vor-Ort-Modus.
  { id: 'vorort', url: '#/sales?vorort=1', intern: true, kachel: 'linear-gradient(145deg,#e8a317,#b97c06)' },
]

/** Die Apps des aktiven Mandats; Dimension behält seine bisherigen Apps mit ihren Daten. */
export function appsFuer(mandant: Mandant): readonly ExterneApp[] {
  return mandant === 'halora' ? HALORA_APPS : EXTERNE_APPS
}
