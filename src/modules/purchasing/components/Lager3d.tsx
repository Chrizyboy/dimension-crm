import { useTranslation } from 'react-i18next'
import { useUi } from '@/stores/ui'
import { useLagerFuellung } from '../hooks/useLagerFuellung'
import { zielImLager } from '../lib/lagerRaum'
import Lager3dAnsicht from './Lager3dAnsicht'

/**
 * 3D-Vorschau des Lagers Bulle im Dialog «Lager buchen»: zeigt, wohin der Artikel kommt (Bereich oder Platz-Code wie
 * «U3» oder «K5E1»). Ziehen dreht, Rad oder zwei Finger zoomen. Eigene Datei, damit three.js erst beim Öffnen lädt.
 */
export default function Lager3d({ bereich, platz }: { bereich: string; platz: string }) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const fuellung = useLagerFuellung()
  const ziel = zielImLager(bereich, platz)
  const einzeln = ziel.length === 1 ? ziel[0] : null
  return (
    <Lager3dAnsicht codes={ziel.map((z) => z.code)} fuellung={fuellung} className="md:h-full md:min-h-72">
      {einzeln ? (
        <>
          <span className="text-primary font-semibold">{einzeln.code}</span> · {einzeln.text[sprache]}
        </>
      ) : ziel.length ? (
        t('einkauf.lager.vorschau3dBereich')
      ) : (
        <span className="text-muted-foreground">{t('einkauf.lager.vorschau3dLeer')}</span>
      )}
    </Lager3dAnsicht>
  )
}
