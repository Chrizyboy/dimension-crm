import { FileUp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { useAktion } from '../hooks/useAktion'
import { usePlanNeuLaden } from '../hooks/usePlan'
import { planVorbereiten } from '../lib/plan'
import { planEinspielen } from '../services/plan'

/**
 * «Plan einspielen» (nur Administration): marketingplan-2027-daten.json ins CRM holen. Erneutes Einspielen
 * aktualisiert Ziele, Budget und offene Aufgaben; erledigte Aufgaben und der Stand der Kanäle bleiben.
 */
export function PlanEinspielen({ onSchliessen }: { onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const neuLaden = usePlanNeuLaden()
  const [datei, setDatei] = useState<File | null>(null)
  const [anzahl, setAnzahl] = useState<number | null>(null)

  async function los() {
    if (!datei) return
    const n = await aus(async () => {
      const roh = JSON.parse(await datei.text()) as Record<string, unknown>
      return planEinspielen(planVorbereiten(roh))
    })
    if (n !== undefined) {
      setAnzahl(n)
      void neuLaden()
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('marketingplan.einspielen.titel')}
        beschreibung={t('marketingplan.einspielen.text')}
        fuss={
          anzahl === null ? (
            <Button laedt={laeuft} disabled={!datei} onClick={() => void los()}>
              <FileUp />
              {t('marketingplan.einspielen.los')}
            </Button>
          ) : (
            <Button onClick={onSchliessen}>{t('allgemein.schliessen')}</Button>
          )
        }
      >
        {anzahl === null ? (
          <Feld id="plan-datei" label={t('marketingplan.einspielen.datei')}>
            <Input
              id="plan-datei"
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                setDatei(e.target.files?.[0] ?? null)
              }}
            />
          </Feld>
        ) : (
          <p className="text-sm">{t('marketingplan.einspielen.bericht', { anzahl })}</p>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
