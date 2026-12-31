import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Label } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import type { VorOrtFoto } from '../lib/vorOrt'

interface Props {
  foto: VorOrtFoto | null
  sprache: 'de' | 'fr'
  onSchliessen: () => void
  onGrund: (grund: string) => void
}

/** Schnelle Gründe; die Übergabe an den Innendienst zeigt sie als offenen Punkt. */
const GRUENDE = ['nichtZugaenglich', 'verschlossen', 'kundeNein', 'gefaehrlich'] as const

/**
 * «Foto geht nicht»: Ein Pflichtfoto darf nie dazu verleiten, etwas Gefährliches zu öffnen oder zu betreten.
 * Statt des Fotos kommt ein Grund, und Andy sieht ihn als offenen Punkt.
 */
export function VorOrtFotoOhne({ foto, sprache, onSchliessen, onGrund }: Props) {
  const { t } = useTranslation()
  const [anderer, setAnderer] = useState('')
  return (
    <Dialog
      open={!!foto}
      onOpenChange={(offen) => {
        if (!offen) {
          setAnderer('')
          onSchliessen()
        }
      }}
    >
      <DialogInhalt
        titel={t('verkauf.vorOrt.gehtNichtTitel', { foto: foto?.text[sprache] ?? '' })}
        beschreibung={t('verkauf.vorOrt.gehtNichtText')}
        fuss={
          <Button
            disabled={!anderer.trim()}
            onClick={() => {
              onGrund(anderer.trim())
              setAnderer('')
            }}
          >
            {t('verkauf.vorOrt.gehtNichtSpeichern')}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {GRUENDE.map((g) => (
              <Button
                key={g}
                size="lg"
                variant="secondary"
                onClick={() => {
                  onGrund(t(`verkauf.vorOrt.grund_${g}`))
                }}
              >
                {t(`verkauf.vorOrt.grund_${g}`)}
              </Button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vor-ort-ohne">{t('verkauf.vorOrt.andererGrund')}</Label>
            <Input
              id="vor-ort-ohne"
              className="h-11 text-base"
              value={anderer}
              onChange={(e) => {
                setAnderer(e.target.value)
              }}
            />
          </div>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
