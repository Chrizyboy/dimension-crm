import { useQuery } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { formatChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { fehlendeZahlangaben } from '../lib/zahlteil'
import { ladeTrancheBetrag, stellen } from '../services/rechnungen'
import type { RechnungVoll } from '../types'

/**
 * Rückfrage vor dem Stellen: Nummer und Datum sind danach fest. Zeigt, was auffällt (Betrag weicht vom
 * Zahlungsplan ab, noch ohne Erstvisum, keine Zahlungsangaben für das eigene PDF); eine negative Rechnung
 * lässt sich nicht stellen (prüft auch die Datenbank).
 */
export function StellenDialog({ rechnung: r, onSchliessen }: { rechnung: RechnungVoll; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const tranche = useQuery({
    queryKey: ['rechnungen', 'tranche-betrag', r.zahlungsplan_id],
    queryFn: () => ladeTrancheBetrag(r.zahlungsplan_id ?? ''),
    enabled: Boolean(r.zahlungsplan_id),
  })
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
            <Button onClick={() => void los()} laedt={laeuft} disabled={negativ || tranche.isLoading}>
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
