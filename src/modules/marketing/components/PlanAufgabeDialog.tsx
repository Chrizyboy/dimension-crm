import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input, Textarea } from '@/components/ui/input'
import { useAktion } from '../hooks/useAktion'
import { usePlanNeuLaden } from '../hooks/usePlan'
import { aufgabeLoeschen, aufgabeSpeichern, type PlanAufgabe } from '../services/plan'

const NIEMAND = '-'

/** Aufgabe des Plans ändern oder neu anlegen: Text, Monat, wer, Notiz; löschen legt sie in den Papierkorb. */
export function PlanAufgabeDialog({
  jahr,
  aufgabe,
  personen,
  onSchliessen,
}: {
  jahr: number
  aufgabe: PlanAufgabe | null
  personen: readonly { id: string; name: string }[]
  onSchliessen: () => void
}) {
  const { t, i18n } = useTranslation()
  const { laeuft, aus } = useAktion()
  const neuLaden = usePlanNeuLaden()
  const [text, setText] = useState(aufgabe?.text ?? '')
  const [monat, setMonat] = useState(String(aufgabe?.monat ?? new Date().getMonth() + 1))
  const [wer, setWer] = useState(aufgabe?.wer_id ?? NIEMAND)
  const [notiz, setNotiz] = useState(aufgabe?.notiz ?? '')

  async function fertig(f: () => Promise<unknown>) {
    const ok = await aus(() => f().then(() => true))
    if (ok) {
      void neuLaden()
      onSchliessen()
    }
  }
  const speichern = () =>
    fertig(() =>
      aufgabeSpeichern(jahr, {
        ...(aufgabe ? { id: aufgabe.id } : {}),
        monat: Number(monat),
        text,
        wer_id: wer === NIEMAND ? null : wer,
        notiz: notiz || null,
        erledigt: !!aufgabe?.erledigt_am,
      }),
    )

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t(aufgabe ? 'marketingplan.aufgaben.bearbeiten' : 'marketingplan.aufgaben.neu')}
        fuss={
          <div className="flex w-full flex-wrap justify-end gap-2">
            {aufgabe && (
              <Button variant="ghost" disabled={laeuft} onClick={() => void fertig(() => aufgabeLoeschen(aufgabe.id))}>
                <Trash2 />
                {t('marketing.post.papierkorb')}
              </Button>
            )}
            <Button laedt={laeuft} disabled={!text.trim()} onClick={() => void speichern()}>
              {t('allgemein.speichern')}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <Feld id="pa-text" label={t('marketingplan.aufgaben.text')}>
            <Input
              id="pa-text"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
              }}
            />
          </Feld>
          <div className="grid gap-3 sm:grid-cols-2">
            <Feld id="pa-monat" label={t('marketingplan.aufgaben.monat')}>
              <Auswahl
                id="pa-monat"
                value={monat}
                onValueChange={setMonat}
                optionen={Array.from({ length: 12 }, (_, i) => ({
                  wert: String(i + 1),
                  text: new Date(jahr, i, 1).toLocaleDateString(i18n.language, { month: 'long' }),
                }))}
              />
            </Feld>
            <Feld id="pa-wer" label={t('marketingplan.aufgaben.wer')}>
              <Auswahl
                id="pa-wer"
                value={wer}
                onValueChange={setWer}
                optionen={[
                  { wert: NIEMAND, text: aufgabe?.wer ?? t('marketingplan.aufgaben.niemand') },
                  ...personen.map((p) => ({ wert: p.id, text: p.name })),
                ]}
              />
            </Feld>
          </div>
          <Feld id="pa-notiz" label={t('marketingplan.aufgaben.notiz')}>
            <Textarea
              id="pa-notiz"
              rows={3}
              value={notiz}
              onChange={(e) => {
                setNotiz(e.target.value)
              }}
            />
          </Feld>
          <p className="text-muted-foreground text-xs">{t('marketingplan.aufgaben.echt')}</p>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
