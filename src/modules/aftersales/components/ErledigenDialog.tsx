import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { formatDatum } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { fallNotiz, fallSpeichern } from '../services/service'
import type { ServiceFall } from '../types'

/**
 * «Erledigt» mit Rückfrage: was gemacht wurde, kommt in den Verlauf (Pflicht). Offene Punkte der Checkliste und ein
 * Einsatz, der erst noch kommt, stehen als Hinweis da, damit niemand einen Fall aus Versehen schliesst.
 */
export function ErledigenDialog({ f, onSchliessen }: { f: ServiceFall; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [loesung, setLoesung] = useState('')
  const offen = f.checkliste.filter((c) => !c.erledigt_am).length
  const [jetzt] = useState(() => Date.now())
  const spaeter = f.termin_am && new Date(f.termin_am).getTime() > jetzt ? f.termin_am : null
  const hinweise = [
    offen > 0 ? t('service.erledigen.checkliste', { offen, alle: f.checkliste.length }) : null,
    spaeter ? t('service.erledigen.einsatz', { datum: formatDatum(spaeter) }) : null,
  ].filter((x): x is string => x !== null)

  async function los() {
    const text = loesung.trim()
    if (!text) return
    const ok = await aus(
      async () => {
        // Erst der Stand, dann die Notiz: scheitert der Stand, steht kein «Erledigt: …» auf einem offenen Fall.
        await fallSpeichern({ status: 'erledigt' }, f.id)
        await fallNotiz(f.id, `${t('service.erledigen.vermerk', { lng: 'de' })}: ${text}`)
      },
      { de: `${f.nummer} erledigt`, fr: `${f.nummer} terminé` },
    )
    if (ok) onSchliessen()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('service.erledigen.titel', { nummer: f.nummer })}
        beschreibung={f.titel}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button onClick={() => void los()} laedt={laeuft} disabled={!loesung.trim()}>
              <CheckCircle2 />
              {t('service.akte.erledigt')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {hinweise.length > 0 && (
            <ul className="bg-warn-soft flex list-disc flex-col gap-1 rounded-md py-2 pr-3 pl-7 text-sm">
              {hinweise.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
          <Feld id="erledigen-loesung" label={t('service.erledigen.loesung')} pflicht>
            <Textarea
              id="erledigen-loesung"
              rows={3}
              value={loesung}
              onChange={(e) => {
                setLoesung(e.target.value)
              }}
            />
          </Feld>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
