import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { mandatVerschieben, type MandatEintrag, type MandatTabelle } from '@/services/mandate'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { verschiebenZeilen } from './zeilen'

interface Ziel {
  tabelle: MandatTabelle
  id: string
  /** Wie die Akte heisst («L-1023 Komani»), für Rückfrage und Meldung. */
  name: string
  /** Nach dem Verschieben ist die Akte hier nicht mehr sichtbar: zurück zur Liste. */
  onFertig: () => void
}

/**
 * Rückfrage «Zu Halora verschieben» (Chris 16.12.2026): zeigt vorher, was alles mitkommt (ganze Auftrags-Kette)
 * und ob der Kunde kopiert wird, weil er im alten Mandat noch andere Aufträge hat. Erst der Klick verschiebt.
 */
export function MandatVerschiebenDialog({
  tabelle,
  id,
  name,
  ziel,
  onSchliessen,
  onFertig,
}: Ziel & { ziel: MandatEintrag; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const probe = useQuery({
    queryKey: ['mandat-verschieben-probe', tabelle, id, ziel.schluessel],
    queryFn: () => mandatVerschieben(tabelle, id, ziel.schluessel, true),
    gcTime: 0,
  })
  const verschieben = useMutation({
    mutationFn: () => mandatVerschieben(tabelle, id, ziel.schluessel),
    onSuccess: (antwort) => {
      const anzahl = Object.values(antwort.zaehler).reduce((s, n) => s + n, 0)
      const text = t('mandat.verschoben', { kunde: name, name: ziel.name, anzahl })
      melde('ok', { de: text, fr: text })
      onFertig()
    },
    onError: (fehler) => {
      meldeFehler(fehler, 'mandat')
      melde('kritisch', { de: 'Verschieben ging nicht.', fr: 'Le déplacement a échoué.' })
    },
  })
  const p = probe.data
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('mandat.verschieben', { name: ziel.name })}
        beschreibung={t('mandat.verschiebenFrage', { kunde: name, name: ziel.name })}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              laedt={verschieben.isPending}
              disabled={!p}
              onClick={() => {
                verschieben.mutate()
              }}
            >
              {t('mandat.verschiebenKnopf')}
            </Button>
          </>
        }
      >
        {probe.isPending && <Skelett className="h-20 w-full" />}
        {probe.isError && <p className="text-warn text-sm">{t('mandat.probeFehler')}</p>}
        {p && (
          <div className="flex flex-col gap-3 text-sm">
            <div>
              <h3 className="font-medium">{t('mandat.kommtMit')}</h3>
              <ul className="text-muted-foreground mt-1 list-disc pl-5">
                {verschiebenZeilen(p.zaehler).map((z) => (
                  <li key={z.schluessel}>{t(`mandat.zeile.${z.schluessel}`, { count: z.anzahl })}</li>
                ))}
              </ul>
            </div>
            {p.kopiert.length > 0 && (
              <p>
                {t('mandat.kopie', {
                  namen: p.kopiert.map((k) => k.name).join(', '),
                  name: ziel.name,
                })}
              </p>
            )}
          </div>
        )}
      </DialogInhalt>
    </Dialog>
  )
}

/**
 * Knopf «Zu Halora verschieben» für jede Akte (Kunde, Lead, Offerte, Projekt, Service-Fall). Nur anzeigen, wenn
 * `useMandatZiel()` ein Ziel liefert.
 */
export function MandatVerschiebenKnopf({
  ziel,
  size,
  ...akte
}: Ziel & { ziel: MandatEintrag; size?: ButtonProps['size'] }) {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  return (
    <>
      <Button
        variant="ghost"
        size={size}
        onClick={() => {
          setOffen(true)
        }}
      >
        <ArrowRightLeft />
        {t('mandat.verschieben', { name: ziel.name })}
      </Button>
      {offen && (
        <MandatVerschiebenDialog
          {...akte}
          ziel={ziel}
          onSchliessen={() => {
            setOffen(false)
          }}
        />
      )}
    </>
  )
}

// Wie der Papierkorb selten gebraucht: in einer Knopfleiste am PC unter «Mehr».
MandatVerschiebenKnopf.selten = true
