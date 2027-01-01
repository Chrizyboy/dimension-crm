import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { formatChf, parseChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { heuteZuerich, plusTage } from '../lib/rechnung'
import { zahlungErfassen } from '../services/rechnungen'
import type { Rechnung } from '../types'

/**
 * Zahlung von Hand erfassen (V233 «Zahlung erfassen»); vorgeschlagen ist der offene Betrag. Nur positive Beträge und
 * kein Datum in der Zukunft (prüft auch die Datenbank); mehr als offen geht nur mit Häkchen und bleibt als
 * Überzahlung in der Akte sichtbar.
 */
export function ZahlungDialog({ rechnung: r, onSchliessen }: { rechnung: Rechnung; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [betrag, setBetrag] = useState(() => formatChf(r.offen_rappen))
  const [datum, setDatum] = useState(heuteZuerich())
  const [notiz, setNotiz] = useState('')
  const rappen = parseChf(betrag)
  const heute = heuteZuerich()
  const [mehrOk, setMehrOk] = useState(false)
  const gueltig = rappen !== null && rappen > 0
  const zuViel = gueltig && rappen > Math.max(r.offen_rappen, 0)
  const zukunft = datum > heute
  // Wie die Datenbank: nicht über ein Jahr vor der Rechnung (vertipptes Jahr).
  const zuAlt = Boolean(r.datum && datum && datum < plusTage(r.datum, -366))

  async function los() {
    if (!gueltig || zukunft || zuAlt || (zuViel && !mehrOk)) return
    const ok = await aus(
      () => zahlungErfassen({ rechnung_id: r.id, betrag_rappen: rappen, datum, notiz: notiz.trim() || null }),
      { de: 'Zahlung erfasst', fr: 'Paiement enregistré' },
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
        titel={t('rechnungen.zahlung.titel', { nummer: r.nummer })}
        beschreibung={t('rechnungen.zahlung.text', { offen: formatChf(r.offen_rappen, { mitWaehrung: true }) })}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              onClick={() => void los()}
              laedt={laeuft}
              disabled={!gueltig || !datum || zukunft || zuAlt || (zuViel && !mehrOk)}
            >
              {t('rechnungen.zahlung.erfassen')}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld
            id="zahlung-betrag"
            label={t('rechnungen.zahlung.betrag')}
            pflicht
            {...(rappen !== null && rappen <= 0 ? { fehler: t('rechnungen.zahlung.positiv') } : {})}
          >
            <Input
              id="zahlung-betrag"
              inputMode="decimal"
              value={betrag}
              onChange={(e) => {
                setBetrag(e.target.value)
              }}
            />
          </Feld>
          <Feld
            id="zahlung-datum"
            label={t('rechnungen.zahlung.datum')}
            pflicht
            {...(zukunft
              ? { fehler: t('rechnungen.zahlung.zukunft') }
              : zuAlt
                ? { fehler: t('rechnungen.zahlung.zuAlt') }
                : {})}
          >
            <Input
              id="zahlung-datum"
              type="date"
              max={heute}
              value={datum}
              onChange={(e) => {
                setDatum(e.target.value)
              }}
            />
          </Feld>
          <Feld id="zahlung-notiz" label={t('rechnungen.zahlung.notiz')} className="sm:col-span-2">
            <Input
              id="zahlung-notiz"
              value={notiz}
              onChange={(e) => {
                setNotiz(e.target.value)
              }}
            />
          </Feld>
          {zuViel && (
            <label className="bg-warn-soft flex items-start gap-2 rounded-md p-3 text-sm sm:col-span-2">
              <Checkbox
                checked={mehrOk}
                onCheckedChange={(an) => {
                  setMehrOk(an === true)
                }}
              />
              <span>
                {t('rechnungen.zahlung.zuViel', {
                  mehr: formatChf(rappen - Math.max(r.offen_rappen, 0), { mitWaehrung: true }),
                })}
              </span>
            </label>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
