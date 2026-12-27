import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { erfasseWerbekosten } from '../services/werbung'
import type { WerbeKampagne } from '../types'

/** Kosten eines Kanals ohne Schnittstelle (Facebook, Print, Messe …) für einen Monat eintragen; 0 entfernt sie. */
export function WerbeKostenDialog({ kampagne, onSchliessen }: { kampagne: WerbeKampagne; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const jetzt = new Date()
  const [monat, setMonat] = useState(`${String(jetzt.getFullYear())}-${String(jetzt.getMonth() + 1).padStart(2, '0')}`)
  const [betrag, setBetrag] = useState('')
  const [klicks, setKlicks] = useState('')
  const rappen = parseChf(betrag)
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('werbekontrolle.kosten.titel', { name: kampagne.name })}
        beschreibung={t('werbekontrolle.kosten.erklaerung')}
        fuss={
          <Button
            disabled={rappen === null || !/^\d{4}-\d{2}$/.test(monat)}
            laedt={laeuft}
            onClick={() =>
              void aus(() => erfasseWerbekosten(kampagne.id, `${monat}-01`, rappen ?? 0, Number(klicks) || 0)).then(
                onSchliessen,
              )
            }
          >
            {t('allgemein.speichern')}
          </Button>
        }
      >
        <div className="flex flex-col gap-3 px-5 py-4">
          <Feld id="werbekosten-monat" label={t('werbekontrolle.kosten.monat')} pflicht>
            <Input
              id="werbekosten-monat"
              type="month"
              value={monat}
              onChange={(e) => {
                setMonat(e.target.value)
              }}
            />
          </Feld>
          <Feld id="werbekosten-betrag" label={t('werbekontrolle.kosten.betrag')} pflicht>
            <Input
              id="werbekosten-betrag"
              inputMode="decimal"
              value={betrag}
              onChange={(e) => {
                setBetrag(e.target.value)
              }}
            />
          </Feld>
          <Feld
            id="werbekosten-klicks"
            label={t('werbekontrolle.kosten.klicks')}
            hinweis={t('werbekontrolle.kosten.klicksHinweis')}
          >
            <Input
              id="werbekosten-klicks"
              inputMode="numeric"
              value={klicks}
              onChange={(e) => {
                setKlicks(e.target.value)
              }}
            />
          </Feld>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
