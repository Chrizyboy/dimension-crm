import { Kennzahlleiste } from '@/components/shared/Kennzahlleiste'

export interface Kachel {
  zahl: string
  text: string
  ton?: 'ok' | 'warn' | 'bad'
  onClick?: () => void
}

const TON = { ok: 'ok', warn: 'warnung', bad: 'kritisch' } as const

/**
 * Kopfzahlen über einer Liste; mit Klick setzen sie einen Filter. Gleiche Kacheln wie überall
 * (`Kennzahlleiste`); Beträge von CHF 0.00 und Zahlen mit 0 bleiben weg, die erste Kachel immer.
 */
export function Kacheln({ kacheln, beschriftung = '' }: { kacheln: Kachel[]; beschriftung?: string }) {
  return (
    <Kennzahlleiste
      beschriftung={beschriftung}
      zahlen={kacheln.map((k, i) => ({
        id: `${String(i)}-${k.text}`,
        wert: k.zahl,
        text: k.text,
        leer: /^(CHF\s*)?[-–]?0(\.00)?$/.test(k.zahl.trim()),
        ...(k.ton ? { ton: TON[k.ton] } : {}),
        ...(k.onClick ? { onKlick: k.onClick } : {}),
      }))}
    />
  )
}
