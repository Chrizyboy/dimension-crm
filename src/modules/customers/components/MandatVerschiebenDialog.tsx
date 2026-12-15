import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import type { MandatEintrag } from '@/services/mandate'
import { kundeVerschieben } from '@/services/mandate'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'

/**
 * Kunde mit allem, was an ihm hängt, ins andere Mandat verschieben (Chris 15.12.2026: z. B. Komani zu Halora).
 * Danach ist er im aktuellen Mandat nicht mehr sichtbar, darum geht es zurück zur Liste.
 */
export function MandatVerschiebenDialog({
  kontaktId,
  kunde,
  ziel,
  onSchliessen,
  onFertig,
}: {
  kontaktId: string
  kunde: string
  ziel: MandatEintrag
  onSchliessen: () => void
  onFertig: () => void
}) {
  const { t } = useTranslation()
  const verschieben = useMutation({
    mutationFn: () => kundeVerschieben(kontaktId, ziel.schluessel),
    onSuccess: (zaehler) => {
      const anzahl = Object.values(zaehler).reduce((s, n) => s + n, 0)
      const text = t('mandat.verschoben', { kunde, name: ziel.name, anzahl })
      melde('ok', { de: text, fr: text })
      onFertig()
    },
    onError: (fehler) => {
      meldeFehler(fehler, 'mandat')
      melde('kritisch', { de: 'Verschieben ging nicht.', fr: 'Le déplacement a échoué.' })
    },
  })
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('mandat.verschieben', { name: ziel.name })}
        beschreibung={t('mandat.verschiebenFrage', { kunde, name: ziel.name })}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              laedt={verschieben.isPending}
              onClick={() => {
                verschieben.mutate()
              }}
            >
              {t('mandat.verschiebenKnopf')}
            </Button>
          </>
        }
      />
    </Dialog>
  )
}
