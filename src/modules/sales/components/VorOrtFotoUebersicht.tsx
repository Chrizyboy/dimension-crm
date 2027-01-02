import { Camera, Check, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { cn } from '@/lib/utils'
import { vorOrtTeilAnker, type VorOrtPunkt, type VorOrtTeil } from '../lib/vorOrt'

interface Props {
  teile: readonly VorOrtTeil[]
  punkte: readonly VorOrtPunkt[]
  sprache: 'de' | 'fr'
}

/**
 * Alle Pflichtfotos des Termins auf einen Blick, je Bereich «3 von 8». Die Fotos stehen bei ihrem Bereich weiter
 * unten; ohne diese Übersicht meint man am Handy, es brauche nur die zwei des gemeinsamen Teils (Chris 01.01.2027).
 */
export function VorOrtFotoUebersicht({ teile, punkte, sprache }: Props) {
  const { t } = useTranslation()
  const fotos = punkte.filter((p) => p.art === 'foto')
  if (!fotos.length) return null
  const fertig = fotos.filter((p) => p.erledigt).length
  const zeilen = teile
    .map((teil) => {
      const eigene = fotos.filter((p) => p.teil === teil.schluessel)
      return { teil, total: eigene.length, erledigt: eigene.filter((p) => p.erledigt).length }
    })
    .filter((z) => z.total > 0)

  return (
    <Karte>
      <KarteKopf>
        <KarteTitel className="flex items-center gap-2">
          <Camera className="size-5" aria-hidden="true" />
          {t('verkauf.vorOrt.fotoUebersicht', { erledigt: fertig, total: fotos.length })}
        </KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-1">
        <p className="text-muted-foreground mb-2 text-sm">{t('verkauf.vorOrt.fotoUebersichtText')}</p>
        <ul className="flex flex-col">
          {zeilen.map(({ teil, total, erledigt }) => (
            <li key={teil.schluessel} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  document.getElementById(vorOrtTeilAnker(teil.schluessel))?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="focus-visible:ring-ring flex min-h-12 w-full items-center gap-3 rounded text-left text-base outline-none focus-visible:ring-2"
              >
                <span className="flex-1">{teil.text[sprache]}</span>
                <span
                  className={cn(
                    'flex items-center gap-1 text-sm tabular-nums',
                    erledigt === total ? 'text-ok' : 'text-muted-foreground',
                  )}
                >
                  {erledigt === total && <Check className="size-4" aria-hidden="true" />}
                  {t('verkauf.vorOrt.vonTotal', { erledigt, total })}
                </span>
                <ChevronRight className="text-muted-foreground size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </KarteInhalt>
    </Karte>
  )
}
