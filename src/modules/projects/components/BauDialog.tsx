import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Checkbox } from '@/components/ui/schalter'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatDatum } from '@/lib/format'
import { melde } from '@/services/meldungen'
import { useAktion } from '../hooks/useAktion'
import { useFeiertage, useNeuLaden, useStandorte } from '../hooks/useProjekte'
import { alsIso, endeNachWerktagen, naechsterWerktag, werktage } from '../lib/zeitplan'
import { bauPlanen, bauRueckgaengig } from '../services/projekte'
import type { Projekt } from '../types'

/**
 * «Auftrag angenommen → Bautermin» (V126): Standort und Termin wählen. Ohne Termin landet die Baustelle als
 * «ausstehend» im Board, mit Termin in der Zukunft im Zeitplan, mit Termin in der Vergangenheit gilt sie als
 * gebaut (alle Schritte bis zur Montage erledigt, Anlage angelegt). Danach immer «Rückgängig» (V134).
 */
export function BauDialog({
  projekt,
  onSchliessen,
  onGeplant,
}: {
  projekt: Projekt
  onSchliessen: () => void
  onGeplant: () => void
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const neuLaden = useNeuLaden()
  const standorte = useStandorte()
  const frei = useFeiertage(projekt.id).data
  const start = useMemo(() => alsIso(naechsterWerktag(new Date(), frei)), [frei])
  const [w, setW] = useState({
    standort: projekt.standort_id ?? '',
    von: '',
    bis: '',
  })
  const tage = projekt.werktage ?? 3
  // Termin vor heute = Altprojekt «als gebaut» (Anlage, IBN, abgeschlossen): nur mit ausdrücklichem Häkchen.
  const [gebaut, setGebaut] = useState(false)
  const bis = w.bis || (w.von ? endeNachWerktagen(w.von, tage, frei) : '')
  // «Heute» wie die Datenbank (Zürich), sonst sind App und Datenbank um Mitternacht verschiedener Meinung.
  const vergangen = Boolean(bis) && bis < new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

  // Hinweise, keine Sperre: Der Bau lässt sich trotzdem planen, aber nicht mehr ohne es zu sehen (Prüfrunde 6, S3/M4).
  const warnungen = [
    w.von && werktage(w.von, w.von, frei) === 0 ? t('projekte.bau.warnKeinWerktag') : null,
    (projekt.stand?.bewilligungen_offen ?? 0) > 0
      ? t('projekte.bau.warnBewilligungen', { count: projekt.stand?.bewilligungen_offen ?? 0 })
      : null,
    projekt.stand?.phasen.some((ph) => ph.phase === 'auftrag' && ph.erledigt < ph.gesamt)
      ? t('projekte.bau.warnAuftrag')
      : null,
  ].filter((x): x is string => Boolean(x))
  const dauer = w.von && bis ? werktage(w.von, bis, frei) : tage

  async function speichern(mitTermin: boolean) {
    let ergebnis = ''
    const ok = await aus(async () => {
      ergebnis = await bauPlanen(projekt.id, {
        ...(w.standort ? { standort_id: w.standort } : {}),
        ...(mitTermin && w.von ? { von: w.von, bis, ...(vergangen && gebaut ? { gebaut: true } : {}) } : {}),
      })
    })
    if (!ok) return
    melde(
      'ok',
      {
        de: `${projekt.kunde}: ${t(`projekte.bau.ergebnis.${ergebnis}`, { lng: 'de' })}`,
        fr: `${projekt.kunde}: ${t(`projekte.bau.ergebnis.${ergebnis}`, { lng: 'fr' })}`,
      },
      {
        aktion: {
          text: { de: 'Rückgängig', fr: 'Annuler' },
          ausfuehren: () => {
            void bauRueckgaengig(projekt.id).then(neuLaden)
          },
        },
      },
    )
    onGeplant()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('projekte.bau.titel')}
        beschreibung={`${projekt.nummer} · ${projekt.kunde}`}
        fuss={
          <>
            <Button variant="ghost" onClick={() => void speichern(false)} disabled={laeuft}>
              {t('projekte.bau.ohneTermin')}
            </Button>
            <Button onClick={() => void speichern(true)} laedt={laeuft} disabled={!w.von || (vergangen && !gebaut)}>
              {t('projekte.bau.planen')}
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Feld id="bau-standort" label={t('projekte.feld.standort')}>
              <Auswahl
                id="bau-standort"
                value={w.standort}
                onValueChange={(v) => {
                  setW({ ...w, standort: v })
                }}
                optionen={(standorte.data ?? []).map((s) => ({ wert: s.id, text: s.name }))}
              />
            </Feld>
          </div>
          <Feld
            id="bau-von"
            label={t('projekte.feld.von')}
            hinweis={t('projekte.bau.vonHinweis', { datum: formatDatum(start) })}
          >
            <Input
              id="bau-von"
              type="date"
              value={w.von}
              onChange={(e) => {
                const von = e.target.value
                setW({ ...w, von, bis: von ? endeNachWerktagen(von, tage, frei) : '' })
              }}
            />
          </Feld>
          <Feld id="bau-bis" label={t('projekte.feld.bis')} hinweis={t('projekte.bau.werktage', { count: dauer })}>
            <Input
              id="bau-bis"
              type="date"
              min={w.von}
              value={w.bis}
              onChange={(e) => {
                setW({ ...w, bis: e.target.value })
              }}
            />
          </Feld>
        </div>
        {warnungen.length > 0 && (
          <ul role="status" className="bg-warn-soft mt-3 flex list-disc flex-col gap-1 rounded-md p-3 pl-7 text-sm">
            {warnungen.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
        {vergangen ? (
          <div role="alert" className="bg-warn-soft mt-3 flex flex-col gap-2 rounded-md p-3 text-sm">
            <p>{t('projekte.bau.vergangen')}</p>
            <label className="flex items-start gap-2">
              <Checkbox
                checked={gebaut}
                onCheckedChange={(an) => {
                  setGebaut(an === true)
                }}
              />
              <span>{t('projekte.bau.gebautBestaetigen')}</span>
            </label>
          </div>
        ) : (
          <p className="text-muted-foreground mt-3 text-sm">{t('projekte.bau.hilfe')}</p>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
