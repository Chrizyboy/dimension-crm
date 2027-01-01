import { CircleCheck, ShieldCheck, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { formatDatumZeit } from '@/lib/format'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useVertragAenderung } from '../hooks/useWerkvertraege'
import { frageFreigabeAn, gibFreigabeZurueck, type VertragFreigabeStand } from '../services/freigabe'
import type { Werkvertrag } from '../types'

/**
 * Freigabe des Werkvertrags (Chris, 1.1.2027): In einem Mandat mit Regel geben nur die Zeichnenden einen Vertrag
 * frei, per E-Mail genauso wie fürs Kundenportal. Alle anderen fragen hier an; die Zeichnenden sehen die Anfrage
 * und können den Vertrag mit Grund zurückgeben. Gesperrt ist es in der Datenbank, hier steht nur, was gilt.
 */
export function VertragFreigabe({ w, stand: f }: { w: Werkvertrag; stand: VertragFreigabeStand | undefined }) {
  const { t } = useTranslation()
  const [notiz, setNotiz] = useState('')
  const [zurueck, setZurueck] = useState(false)
  const [grund, setGrund] = useState('')
  const [fehler, setFehler] = useState<string | null>(null)
  const anfragen = useVertragAenderung(() => frageFreigabeAn(w.id, notiz))
  const geben = useVertragAenderung(() => gibFreigabeZurueck(w.id, grund.trim()))

  if (!f?.regel || w.status === 'storniert') return null
  const namen = f.freigeber.join(', ')
  const am = f.am ? formatDatumZeit(f.am) : ''

  async function frage() {
    try {
      await anfragen.mutateAsync(undefined)
      setNotiz('')
      melde('ok', zweisprachig('werkvertraege.freigabe.angefragtMeldung', { namen }))
    } catch (x) {
      const s = fachFehlerSchluessel(x)
      if (!s) meldeFehler(x, 'werkvertraege.freigabe')
      melde('kritisch', zweisprachig(s ?? 'fachfehler.allgemein'))
    }
  }

  async function gibZurueck() {
    setFehler(null)
    if (!grund.trim()) {
      setFehler(t('fachfehler.stand_grund_fehlt'))
      return
    }
    try {
      await geben.mutateAsync(undefined)
      melde('ok', zweisprachig('werkvertraege.freigabe.zurueckMeldung', { name: f?.angefragtVon ?? '' }))
      setZurueck(false)
      setGrund('')
    } catch (x) {
      const s = fachFehlerSchluessel(x)
      if (!s) meldeFehler(x, 'werkvertraege.freigabe')
      setFehler(t(s ?? 'fachfehler.allgemein'))
    }
  }

  // Freigegeben: für alle dieselbe ruhige Zeile.
  if (f.stand === 'freigegeben') {
    return (
      <p className="bg-ok-soft text-ok mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-sm" role="status">
        <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t(`werkvertraege.freigabe.freigegeben.${f.weg ?? 'hand'}`, { name: f.von ?? '', am })}
      </p>
    )
  }

  // Wer zeichnet, sieht nur etwas, wenn jemand um die Freigabe bittet.
  if (f.darf) {
    // Hat eine Kollegin den Vertrag zurückgegeben, sieht das auch, wer selbst senden dürfte.
    if (f.stand === 'zurueck') {
      return (
        <p className="bg-warn-soft text-warn mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-sm" role="status">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('werkvertraege.freigabe.zurueckgegeben', { name: f.von ?? '', grund: f.grund ?? '' })}
        </p>
      )
    }
    if (f.stand !== 'angefragt') return null
    return (
      <div className="bg-info-soft mt-3 flex flex-col gap-2 rounded-lg px-3 py-2 text-sm" role="status">
        <p className="text-info flex items-start gap-2 font-medium">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('werkvertraege.freigabe.bittet', { name: f.angefragtVon ?? '', am })}
        </p>
        {f.notiz && <p className="whitespace-pre-line">«{f.notiz}»</p>}
        <p className="text-muted-foreground text-xs">
          {t('werkvertraege.freigabe.soGehts', { name: f.angefragtVon ?? '' })}
        </p>
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setZurueck(true)
            }}
          >
            <Undo2 />
            {t('werkvertraege.freigabe.zurueckAn', { name: f.angefragtVon ?? '' })}
          </Button>
        </div>
        {zurueck && (
          <Dialog
            open
            onOpenChange={(offen) => {
              if (!offen) setZurueck(false)
            }}
          >
            <DialogInhalt
              titel={t('werkvertraege.freigabe.zurueckAn', { name: f.angefragtVon ?? '' })}
              beschreibung={`${w.nummer} · ${w.name}`}
              fuss={
                <>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setZurueck(false)
                    }}
                  >
                    {t('allgemein.abbrechen')}
                  </Button>
                  <Button laedt={geben.isPending} onClick={() => void gibZurueck()}>
                    {t('werkvertraege.freigabe.zurueckgeben')}
                  </Button>
                </>
              }
            >
              <Feld
                id="freigabe-grund"
                label={t('werkvertraege.freigabe.grund')}
                pflicht
                fehler={fehler ?? undefined}
                hinweis={t('werkvertraege.freigabe.grundHinweis')}
              >
                <Textarea
                  id="freigabe-grund"
                  rows={3}
                  maxLength={500}
                  value={grund}
                  onChange={(e) => {
                    setGrund(e.target.value)
                  }}
                />
              </Feld>
            </DialogInhalt>
          </Dialog>
        )}
      </div>
    )
  }

  // Alle anderen: anfragen, oder sehen, wo die Anfrage steht.
  if (f.stand === 'angefragt') {
    return (
      <div className="bg-info-soft mt-3 flex flex-col gap-1 rounded-lg px-3 py-2 text-sm" role="status">
        <p className="text-info flex items-start gap-2 font-medium">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('werkvertraege.freigabe.wartet', { namen, am })}
        </p>
        {f.notiz && <p className="whitespace-pre-line">«{f.notiz}»</p>}
        {!f.vonMir && f.angefragtVon && (
          <p className="text-muted-foreground text-xs">
            {t('werkvertraege.freigabe.angefragtVon', { name: f.angefragtVon })}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="border-border mt-3 flex flex-col gap-2 rounded-lg border px-3 py-2 text-sm">
      {f.stand === 'zurueck' ? (
        <p className="text-warn flex items-start gap-2 font-medium" role="status">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('werkvertraege.freigabe.zurueckgegeben', { name: f.von ?? '', grund: f.grund ?? '' })}
        </p>
      ) : (
        <p className="flex items-start gap-2 font-medium">
          <ShieldCheck className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
          {t('werkvertraege.freigabe.regel', { namen })}
        </p>
      )}
      <p className="text-muted-foreground text-xs">{t('werkvertraege.freigabe.regelText')}</p>
      <Feld id="freigabe-notiz" label={t('werkvertraege.freigabe.notiz')}>
        <Textarea
          id="freigabe-notiz"
          rows={2}
          maxLength={500}
          value={notiz}
          onChange={(e) => {
            setNotiz(e.target.value)
          }}
        />
      </Feld>
      <div>
        <Button size="sm" laedt={anfragen.isPending} onClick={() => void frage()}>
          <ShieldCheck />
          {t(f.stand === 'zurueck' ? 'werkvertraege.freigabe.erneut' : 'werkvertraege.freigabe.anfragen')}
        </Button>
      </div>
    </div>
  )
}
