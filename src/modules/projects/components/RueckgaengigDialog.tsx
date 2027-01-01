import { Undo2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { useAktion } from '../hooks/useAktion'
import { bauRueckgaengig } from '../services/projekte'
import type { Projekt } from '../types'

/** Zeitpunkt des letzten Einplanens aus `bau_vorher.am`, lesbar («21.10.2026 14:05»); null, wenn unbekannt. */
function eingeplantAm(vorher: unknown, sprache: string): string | null {
  const am = vorher && typeof vorher === 'object' ? (vorher as { am?: unknown }).am : null
  if (typeof am !== 'string') return null
  return new Date(am).toLocaleString(sprache === 'fr' ? 'fr-CH' : 'de-CH', {
    timeZone: 'Europe/Zurich',
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

/**
 * Rückfrage vor «Letzten Bau-Schritt rückgängig»: sagt, was zurückgesetzt wird und was bleibt (Prüfung 1.1.2027:
 * der Menüeintrag setzte ohne Rückfrage Termin, Einsatz und Bewilligungen zurück).
 */
export function RueckgaengigDialog({ projekt: p, onSchliessen }: { projekt: Projekt; onSchliessen: () => void }) {
  const { t, i18n } = useTranslation()
  const { aus, laeuft } = useAktion()
  const am = eingeplantAm(p.bau_vorher, i18n.language)
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('projekte.akte.rueckgaengigFrage.titel')}
        {...(am ? { beschreibung: t('projekte.akte.rueckgaengigFrage.wann', { am }) } : {})}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              variant="danger"
              laedt={laeuft}
              onClick={() =>
                void aus(() => bauRueckgaengig(p.id), { de: 'Rückgängig gemacht', fr: 'Annulé' }).then((ok) => {
                  if (ok) onSchliessen()
                })
              }
            >
              <Undo2 />
              {t('projekte.akte.rueckgaengig')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 text-sm">
          <p>{t('projekte.akte.rueckgaengigFrage.was')}</p>
          <p className="text-muted-foreground">{t('projekte.akte.rueckgaengigFrage.bleibt')}</p>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
