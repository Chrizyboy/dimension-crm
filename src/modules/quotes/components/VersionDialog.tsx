import { FilePlus2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input, Textarea } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { batterieMitEinheit, formatChf, parseChf } from '@/lib/format'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useOffertAenderung } from '../hooks/useOfferten'
import { leseEturnityOfferte } from '../lib/eturnity'
import { heuteIso } from '../lib/nachfassen'
import { pdfZeilen } from '../lib/pdfText'
import { erfasseVersion, legePdfAb } from '../services/offerten'
import type { Offerte } from '../types'

/**
 * «Neue Version erfassen» (V67): Datum, Betrag exkl. MWST, kWp, Batterie, «Was wurde geändert?»
 * und das PDF. Ein Eturnity-PDF füllt die Zahlen gleich aus. «Als aktuelle Offerte übernehmen» setzt
 * die Werte; ist die Offerte schon versendet, auch das Datum, und das Nachfassen beginnt neu.
 * Eine Version stellt eine Offerte nie auf «Gesendet» (Prüfung 1.1.2027), das tut nur «Versendet».
 */
export default function VersionDialog({
  o,
  onSchliessen,
  verbindlichVorgabe = false,
}: {
  o: Offerte
  onSchliessen: () => void
  /** «Verbindliche Offerte erstellen» an einer Richtofferte: das Häkchen ist schon gesetzt. */
  verbindlichVorgabe?: boolean
}) {
  const { t } = useTranslation()
  const [datum, setDatum] = useState(heuteIso())
  const [betrag, setBetrag] = useState(o.betragRappen ? formatChf(o.betragRappen) : '')
  const [kwp, setKwp] = useState(o.kwp ? String(o.kwp) : '')
  const [batterie, setBatterie] = useState(o.batterie ?? '')
  const [text, setText] = useState('')
  const [datei, setDatei] = useState<File | null>(null)
  // Angenommene oder abgelehnte Offerten bleiben, wie sie sind: die Version wird nur abgelegt.
  const entschieden =
    o.status === 'angenommen' || o.status === 'verloren' || o.status === 'archiviert' || o.entscheid === 'angenommen'
  const [uebernehmen, setUebernehmen] = useState(!entschieden)
  const [fehler, setFehler] = useState<string | null>(null)
  const [wertFehler, setWertFehler] = useState<{ betrag?: string; kwp?: string }>({})
  // PDF nicht erkannt (kein Eturnity-Total): sagen, dass Betrag und Angaben von Hand stimmen müssen (Prüfrunde 5, S5).
  const [pdfNichtErkannt, setPdfNichtErkannt] = useState(false)
  // Prüfrunde 5 (S4, K5-02): Aus der Richtofferte wird mit dem Eturnity-PDF dieselbe Offerte verbindlich.
  const [verbindlich, setVerbindlich] = useState(o.richtofferte && verbindlichVorgabe)
  const versendet = o.status === 'offeriert'
  const speichern = useOffertAenderung(async () => {
    const dokument = datei ? await legePdfAb(o, datei) : undefined
    return erfasseVersion(o.id, {
      datum,
      text,
      betrag_rappen: betrag.trim() ? parseChf(betrag) : null,
      kwp: leseKwp(kwp),
      batterie: batterieMitEinheit(batterie) ?? '',
      uebernehmen: uebernehmen || verbindlich,
      ...(verbindlich ? { verbindlich: true } : {}),
      ...(dokument ? { dokument } : {}),
    })
  })

  async function nimmPdf(f: File | undefined) {
    if (!f) return
    setDatei(f)
    setPdfNichtErkannt(false)
    try {
      const w = leseEturnityOfferte(await pdfZeilen(f))
      if (!w.betragRappen) setPdfNichtErkannt(true)
      else if (o.richtofferte && !entschieden) setVerbindlich(true)
      if (w.betragRappen) setBetrag(formatChf(w.betragRappen))
      if (w.kwp) setKwp(String(w.kwp))
      if (w.batterie) setBatterie(w.batterie)
      if (w.datum) setDatum(w.datum)
    } catch (e) {
      // Ein PDF, das nicht von Eturnity stammt, wird trotzdem abgelegt; nur das Ausfüllen entfällt.
      setPdfNichtErkannt(true)
      meldeFehler(e, 'offerten.version.pdf')
    }
  }

  async function absenden() {
    setFehler(null)
    // Unsinn wie «abc» oder «-5» nicht still verwerfen, sondern am Feld melden (Prüfung 1.1.2027).
    const rappen = betrag.trim() ? parseChf(betrag) : null
    const leistung = leseKwp(kwp)
    const falsch = {
      ...(betrag.trim() && (rappen === null || rappen <= 0) ? { betrag: t('offerten.versionen.betragFalsch') } : {}),
      ...(kwp.trim() && (leistung === null || leistung <= 0) ? { kwp: t('offerten.versionen.kwpFalsch') } : {}),
    }
    setWertFehler(falsch)
    if (falsch.betrag || falsch.kwp) return
    if (!text.trim()) {
      setFehler(t('fachfehler.offerte_text_fehlt'))
      return
    }
    if (verbindlich && (!datei || rappen === null)) {
      setFehler(t(datei ? 'fachfehler.offerte_verbindlich_betrag' : 'fachfehler.offerte_verbindlich_pdf'))
      return
    }
    try {
      const n = await speichern.mutateAsync(undefined)
      melde('ok', zweisprachig('offerten.versionen.gespeichert', { v: n }))
      onSchliessen()
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'offerten.version')
      setFehler(t(s ?? 'fachfehler.allgemein'))
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(offen) => {
        if (!offen) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('offerten.versionen.neu')}
        beschreibung={`${o.nummer} · ${o.name}`}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button laedt={speichern.isPending} onClick={() => void absenden()}>
              <FilePlus2 />
              {t('offerten.versionen.speichern')}
            </Button>
          </>
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void absenden()
          }}
        >
          <Feld id="version-pdf" label={t('offerten.versionen.pdf')} hinweis={t('offerten.versionen.pdfHinweis')}>
            <Input
              id="version-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => void nimmPdf(e.target.files?.[0])}
            />
          </Feld>
          {pdfNichtErkannt && (
            <p role="status" className="bg-warn-soft text-warn rounded-md p-3 text-sm">
              {t('offerten.versionen.pdfNichtErkannt')}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Feld id="version-datum" label={t('offerten.versionen.datum')} pflicht>
              <Input
                id="version-datum"
                type="date"
                value={datum}
                onChange={(e) => {
                  setDatum(e.target.value)
                }}
              />
            </Feld>
            <Feld
              id="version-betrag"
              label={t('offerten.versionen.betrag')}
              hinweis="CHF 12'500.00"
              fehler={wertFehler.betrag}
            >
              <Input
                id="version-betrag"
                inputMode="decimal"
                value={betrag}
                onChange={(e) => {
                  setBetrag(e.target.value)
                }}
              />
            </Feld>
            <Feld id="version-kwp" label="kWp" fehler={wertFehler.kwp}>
              <Input
                id="version-kwp"
                inputMode="decimal"
                value={kwp}
                onChange={(e) => {
                  setKwp(e.target.value)
                }}
              />
            </Feld>
            <Feld id="version-batterie" label={t('offerten.akte.batterie')}>
              <Input
                id="version-batterie"
                value={batterie}
                onChange={(e) => {
                  setBatterie(e.target.value)
                }}
              />
            </Feld>
          </div>
          <Feld id="version-text" label={t('offerten.versionen.text')} pflicht fehler={fehler ?? undefined}>
            <Textarea
              id="version-text"
              rows={3}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
              }}
            />
          </Feld>
          {o.richtofferte && !entschieden && (
            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={verbindlich}
                onCheckedChange={(an) => {
                  setVerbindlich(an === true)
                }}
              />
              <span>
                <span className="block font-medium">{t('offerten.versionen.verbindlich')}</span>
                <span className="text-muted-foreground block text-xs">
                  {t('offerten.versionen.verbindlichHinweis')}
                </span>
              </span>
            </label>
          )}
          {!entschieden && !verbindlich && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={uebernehmen}
                onCheckedChange={(an) => {
                  setUebernehmen(an === true)
                }}
              />
              {t(versendet ? 'offerten.versionen.uebernehmenVersendet' : 'offerten.versionen.uebernehmen')}
            </label>
          )}
          {o.status === 'in_arbeit' && (
            <p className="text-muted-foreground text-xs">{t('offerten.versionen.nichtGesendet')}</p>
          )}
        </form>
      </DialogInhalt>
    </Dialog>
  )
}

/** kWp aus dem Feld: leer = keine Angabe, sonst Zahl (Komma oder Punkt), «abc» ergibt null. */
function leseKwp(text: string): number | null {
  const t = text.trim().replace(',', '.')
  if (!t) return null
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null
}
