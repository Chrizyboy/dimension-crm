import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUi } from '@/stores/ui'
import { baueLagerSzene, type LagerSzene } from '../lib/lager3dSzene'
import { ZONEN } from '../lib/lagerRaum'

/**
 * 3D-Bild des Lagers Bulle (three.js). `codes` leuchten, `fuellung` (Zone → 0…1) zeigt, wie voll ein Platz ist; leere bleiben leer. Mit `onWahl` kann man eine Zone
 * anklicken (Seite «Lager», Chris 07.12.2026); unter der Maus steht dann ihr Name. Ohne WebGL bleibt die Fläche leer.
 * Eigene Datei, damit three.js erst geladen wird, wenn das Bild gebraucht wird.
 */
export default function Lager3dAnsicht({
  codes,
  leise = false,
  fuellung,
  onWahl,
  className,
  children,
}: {
  codes: readonly string[]
  /** Nur hinfahren, nicht leuchten (ganzes Gestell gewählt). */
  leise?: boolean
  /** Füllstand je Zone aus dem aktuellen Bestand (`fuellstaende`); ändert sich mit jeder Buchung. */
  fuellung?: ReadonlyMap<string, number>
  onWahl?: (code: string | null) => void
  className?: string
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const leinwand = useRef<HTMLCanvasElement>(null)
  const szene = useRef<LagerSzene | null>(null)
  const wahl = useRef(onWahl)
  useEffect(() => {
    wahl.current = onWahl
  }, [onWahl])
  const mitWahl = !!onWahl
  const [ueber, setUeber] = useState<string | null>(null)
  const ziel = codes.join(',')
  const voll = [...(fuellung ?? [])].map(([c, a]) => `${c}:${a}`).join(',')

  useEffect(() => {
    if (!leinwand.current) return
    let s: LagerSzene | null = null
    try {
      s = baueLagerSzene(leinwand.current, mitWahl ? { onWahl: (c) => wahl.current?.(c), onUeber: setUeber } : {})
    } catch {
      // Ohne WebGL (alte Grafik, Fernzugriff) bleibt die Fläche leer; Liste und Buchen gehen trotzdem.
      return
    }
    szene.current = s
    return () => {
      s.entsorge()
      szene.current = null
    }
  }, [mitWahl])

  useEffect(() => {
    const stand = new Map<string, number>()
    for (const teil of voll ? voll.split(',') : []) {
      const [c = '', a = '0'] = teil.split(':')
      stand.set(c, Number(a))
    }
    szene.current?.belege(stand)
  }, [voll, mitWahl])

  useEffect(() => {
    szene.current?.zeige(ziel ? ziel.split(',') : [], leise)
  }, [ziel, leise])

  const zone = ueber ? ZONEN.find((z) => z.code === ueber) : null
  return (
    <figure className="flex flex-col gap-1.5">
      <div className={cn('bg-surface-2 relative h-56 overflow-hidden rounded-xl border', className)}>
        <canvas
          ref={leinwand}
          className="block h-full w-full touch-none"
          aria-label={t('einkauf.lager.vorschau3dHilfe')}
        />
        {zone && (
          <span className="bg-surface/90 absolute top-2 left-2 max-w-[90%] rounded-md px-2 py-1 text-sm shadow-sm">
            <span className="text-primary font-semibold">{zone.code}</span> · {zone.text[sprache]}
          </span>
        )}
        <span className="text-muted-foreground bg-surface/80 absolute bottom-2 left-2 rounded-md px-1.5 py-0.5 text-xs">
          {t(mitWahl ? 'lagerSeite.hilfe3d' : 'einkauf.lager.vorschau3dHilfe')}
        </span>
      </div>
      {children && <figcaption className="text-sm">{children}</figcaption>}
    </figure>
  )
}
