import { useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { zeigePapierkorbFehler } from '@/components/shared/papierkorb/usePapierkorb'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { holeAusPapierkorb, legeInPapierkorb } from '@/services/papierkorb'
import type { Geschaeft } from '../types'

interface SammelPapierkorbProps {
  gewaehlt: Geschaeft[]
  onFertig: () => void
}

/**
 * «In den Papierkorb» für alle gewählten Leads (Chris 27.12.2026: in der Auswahl-Leiste löschen können).
 * Jeder Lead geht einzeln über `papierkorb_legen`, damit die Datenbank Recht und Stand je Lead prüft;
 * danach 10 Sekunden «Rückgängig» für alle, die weggelegt wurden.
 */
export function SammelPapierkorb({ gewaehlt, onFertig }: SammelPapierkorbProps) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [offen, setOffen] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const ids = gewaehlt.flatMap((g) => (g.verkaufschanceId ? [g.verkaufschanceId] : []))

  async function zurueckholen(weg: string[]) {
    try {
      for (const id of weg) await holeAusPapierkorb('verkaufschancen', id)
      await qc.invalidateQueries()
      melde('ok', zweisprachig('verkauf.sammel.zurueck', { count: weg.length }))
    } catch (f) {
      zeigePapierkorbFehler(f)
    }
  }

  async function wegwerfen() {
    setLaeuft(true)
    const weg: string[] = []
    try {
      for (const id of ids) {
        await legeInPapierkorb('verkaufschancen', id)
        weg.push(id)
      }
    } catch (f) {
      zeigePapierkorbFehler(f)
    } finally {
      setLaeuft(false)
      setOffen(false)
    }
    if (weg.length === 0) return
    onFertig()
    await qc.invalidateQueries()
    melde('ok', zweisprachig('verkauf.sammel.gelegt', { count: weg.length }), {
      text: zweisprachig('papierkorb.gelegtText'),
      aktion: { text: zweisprachig('allgemein.rueckgaengig'), ausfuehren: () => void zurueckholen(weg) },
    })
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        disabled={ids.length === 0}
        onClick={() => {
          setOffen(true)
        }}
      >
        <Trash2 />
        {t('papierkorb.knopf')}
      </Button>
      {offen && (
        <Dialog open onOpenChange={setOffen}>
          <DialogInhalt
            titel={t('papierkorb.frageTitel')}
            fuss={
              <>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setOffen(false)
                  }}
                >
                  {t('allgemein.abbrechen')}
                </Button>
                <Button variant="danger" laedt={laeuft} onClick={() => void wegwerfen()}>
                  <Trash2 />
                  {t('papierkorb.knopf')}
                </Button>
              </>
            }
          >
            <p className="text-muted-foreground text-sm">{t('verkauf.sammel.frageText', { count: ids.length })}</p>
          </DialogInhalt>
        </Dialog>
      )}
    </>
  )
}
