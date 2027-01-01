import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/schalter'
import { formatChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { fehlendeZahlangaben } from '../lib/zahlteil'
import { ladeTrancheBetrag, ladeTrancheMeilenstein, stellen } from '../services/rechnungen'
import type { RechnungVoll } from '../types'

/**
 * Rückfrage vor dem Stellen: Nummer und Datum sind danach fest. Zeigt, was auffällt (Betrag weicht vom
 * Zahlungsplan ab, noch ohne Erstvisum, keine Zahlungsangaben für das eigene PDF); eine negative Rechnung
 * lässt sich nicht stellen (prüft auch die Datenbank). Ist der Meilenstein der Tranche (z. B. «nach IBN») noch nicht
 * erreicht, braucht es ein ausdrückliches Häkchen: sonst ginge die Schlussrechnung am Tag der Unterschrift hinaus.
 */
export function StellenDialog({ rechnung: r, onSchliessen }: { rechnung: RechnungVoll; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const tranche = useQuery({
    queryKey: ['rechnungen', 'tranche-betrag', r.zahlungsplan_id],
    queryFn: () => ladeTrancheBetrag(r.zahlungsplan_id ?? ''),
    enabled: Boolean(r.zahlungsplan_id),
  })
  const meilenstein = useQuery({
    queryKey: ['rechnungen', 'tranche-meilenstein', r.zahlungsplan_id],
    queryFn: () => ladeTrancheMeilenstein(r.zahlungsplan_id ?? ''),
    enabled: Boolean(r.zahlungsplan_id),
    // Fehlt die Funktion (Cloud noch ohne Update), stellt der Dialog wie bisher, ohne zu warten.
    retry: false,
  })
  const [trotzdem, setTrotzdem] = useState(false)
  const offenerMeilenstein = meilenstein.data && !meilenstein.data.erreicht ? meilenstein.data.grund : null
  const vorMeilenstein = offenerMeilenstein != null
  const negativ = r.total_rappen < 0
  const hinweise = [
    tranche.data != null && tranche.data !== r.total_rappen
      ? t('rechnungen.stellen.abweichung', {
          plan: formatChf(tranche.data, { mitWaehrung: true }),
          rechnung: formatChf(r.total_rappen, { mitWaehrung: true }),
        })
      : null,
    r.projekt_id && !r.visum.am ? t('rechnungen.stellen.ohneVisum') : null,
    ...fehlendeZahlangaben(r.firma_daten, r.mwst_rappen).map((f) => t(`rechnungen.stellen.fehlt.${f}`)),
  ].filter((x): x is string => x !== null)

  async function los() {
    const ok = await aus(() => stellen(r.id), { de: 'Rechnung gestellt', fr: 'Facture émise' })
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
        titel={t('rechnungen.stellen.titel')}
        beschreibung={t('rechnungen.stellen.text', { betrag: formatChf(r.total_rappen, { mitWaehrung: true }) })}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              onClick={() => void los()}
              laedt={laeuft}
              disabled={negativ || tranche.isLoading || meilenstein.isLoading || (vorMeilenstein && !trotzdem)}
            >
              <CheckCircle2 />
              {t('rechnungen.akte.stellen')}
            </Button>
          </>
        }
      >
        {negativ ? (
          <p role="alert" className="text-bad text-sm">
            {t('rechnungen.stellen.negativ')}
          </p>
        ) : vorMeilenstein ? (
          <div role="alert" className="bg-warn-soft flex flex-col gap-2 rounded-md p-3 text-sm">
            <p>
              {t('rechnungen.stellen.vorMeilenstein', {
                meilenstein: t(`rechnungen.verrechnen.meilenstein.${offenerMeilenstein}`),
              })}
            </p>
            {hinweise.length > 0 && (
              <ul className="flex list-disc flex-col gap-1 pl-4">
                {hinweise.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
            <label className="flex items-start gap-2">
              <Checkbox
                checked={trotzdem}
                onCheckedChange={(an) => {
                  setTrotzdem(an === true)
                }}
              />
              <span>{t('rechnungen.stellen.trotzdem')}</span>
            </label>
          </div>
        ) : hinweise.length > 0 ? (
          <ul className="bg-warn-soft flex list-disc flex-col gap-1 rounded-md py-2 pr-3 pl-7 text-sm">
            {hinweise.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">{t('rechnungen.stellen.allesGut')}</p>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
