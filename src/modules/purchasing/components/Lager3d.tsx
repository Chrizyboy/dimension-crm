import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useUi } from '@/stores/ui'
import { baueLagerSzene, type LagerSzene } from '../lib/lager3dSzene'
import { zielImLager } from '../lib/lagerRaum'

/**
 * 3D-Vorschau des Lagers Bulle im Dialog «Lager buchen»: zeigt, wohin der Artikel kommt (Bereich oder Platz-Code wie
 * «U3»). Ziehen dreht, Rad oder zwei Finger zoomen. Eigene Datei, damit three.js erst beim Öffnen geladen wird.
 */
export default function Lager3d({ bereich, platz }: { bereich: string; platz: string }) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const leinwand = useRef<HTMLCanvasElement>(null)
  const szene = useRef<LagerSzene | null>(null)
  const ziel = zielImLager(bereich, platz)
  const codes = ziel.map((z) => z.code).join(',')

  useEffect(() => {
    if (!leinwand.current) return
    let s: LagerSzene | null = null
    try {
      s = baueLagerSzene(leinwand.current)
    } catch {
      // Ohne WebGL (alte Grafik, Fernzugriff) bleibt die Fläche leer; buchen geht trotzdem.
      return
    }
    szene.current = s
    return () => {
      s.entsorge()
      szene.current = null
    }
  }, [])

  useEffect(() => {
    szene.current?.zeige(codes ? codes.split(',') : [])
  }, [codes])

  const einzeln = ziel.length === 1 ? ziel[0] : null
  return (
    <figure className="flex flex-col gap-1.5">
      <div className="bg-surface-2 relative h-56 overflow-hidden rounded-xl border md:h-full md:min-h-72">
        <canvas
          ref={leinwand}
          className="block h-full w-full touch-none"
          aria-label={t('einkauf.lager.vorschau3dHilfe')}
        />
        <span className="text-muted-foreground bg-surface/80 absolute bottom-2 left-2 rounded-md px-1.5 py-0.5 text-xs">
          {t('einkauf.lager.vorschau3dHilfe')}
        </span>
      </div>
      <figcaption className="text-sm">
        {einzeln ? (
          <>
            <span className="text-primary font-semibold">{einzeln.code}</span> · {einzeln.text[sprache]}
          </>
        ) : ziel.length ? (
          t('einkauf.lager.vorschau3dBereich')
        ) : (
          <span className="text-muted-foreground">{t('einkauf.lager.vorschau3dLeer')}</span>
        )}
      </figcaption>
    </figure>
  )
}
